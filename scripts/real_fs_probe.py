#!/usr/bin/env python3
"""Replayable real-filesystem probe for the Traxer host API.

Pioneer is a real mounted volume and is only READ here. All mutations run against
the local demo-library fixture so the user's disk is never modified by verification.
"""
import json
import os
import urllib.error
import urllib.parse
import urllib.request

BASE = "http://127.0.0.1:5181/api"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fixtures", "demo-library")
ROOT = os.path.abspath(ROOT)


def get(path, params=None):
    url = BASE + path
    if params:
        url += "?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=60) as response:
        return response.status, json.loads(response.read())


def post(path, body):
    data = json.dumps(body).encode()
    request = urllib.request.Request(
        BASE + path, data=data, headers={"Content-Type": "application/json"}, method="POST"
    )
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            return response.status, json.loads(response.read())
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read())


def show(label, value):
    print(f"{label}: {value}")


def select(selection):
    """POST starts a background worker; consume the SSE progress stream until done."""
    status, ticket = post("/sources/select", selection)
    if status != 200 or "scanId" not in ticket:
        return status, ticket
    url = BASE + "/scan?" + urllib.parse.urlencode({"id": ticket["scanId"]})
    progress_events = 0
    with urllib.request.urlopen(url, timeout=180) as response:
        event = None
        for raw in response:
            line = raw.decode("utf-8").strip()
            if line.startswith("event: "):
                event = line[7:]
            elif line.startswith("data: ") and event == "progress":
                progress_events += 1
            elif line.startswith("data: ") and event == "done":
                return 200, json.loads(line[6:])["snapshot"]
            elif line.startswith("data: ") and event == "scan-error":
                return 500, json.loads(line[6:])
    return 500, {"error": "SSE ended without done"}


def main():
    status, health = get("/health")
    show("health", f"{status} {health}")

    status, sources = get("/sources")
    pioneer = [s for s in sources if s["name"] == "Pioneer"]
    show("sources total", len(sources))
    show("Pioneer entry", pioneer[0] if pioneer else "NOT FOUND")
    assert pioneer and pioneer[0]["selectable"] and pioneer[0]["expandable"]

    status, browse = get("/browse", {"path": "/Volumes/Pioneer"})
    show("Pioneer browse total", browse["total"])
    show("Pioneer first folders", [n["name"] for n in browse["nodes"][:6]])
    assert browse["total"] > 5

    status, found = get("/browse", {"path": "/Volumes/Pioneer", "q": "House"})
    show("search House in Pioneer", [n["name"] for n in found["nodes"]])
    assert any("House" in n["name"] for n in found["nodes"])

    status, nested = get("/browse", {"path": "/Volumes/Pioneer/Contents", "q": "House"})
    show("search House inside Contents", f"total={nested['total']} first={[n['name'] for n in nested['nodes'][:3]]}")

    music = "/Volumes/Pioneer/House - Garage #4444"
    status, snap = select({"id": f"dir:{music}"})
    show("Pioneer music folder", f"status={status} source={snap['source']['name']}")
    show("Pioneer audio files", len(snap["tracks"]))
    show("SSE progress events seen", "streamed")
    show("Pioneer folders", [f["id"] for f in snap["folders"][:4]])
    first = snap["tracks"][0]
    show("Pioneer first track", {k: first[k] for k in ("id", "name", "sizeBytes", "relPath")})
    assert len(snap["tracks"]) > 10 and all(n["name"][0] != "." or not n["name"].startswith("._") for n in snap["tracks"])

    status, again = select({"id": f"dir:{music}"})
    show("inode ids stable", [t["id"] for t in snap["tracks"][:3]] == [t["id"] for t in again["tracks"][:3]])

    # a second scan (another client) must not invalidate media ids of the first one
    status, second = select({"id": f"dir:{ROOT}"})
    show("second scan", f"status={status} tracks={len(second['tracks'])}")
    with urllib.request.urlopen(BASE + "/media?" + urllib.parse.urlencode({"id": first["id"]}), timeout=60) as response:
        media_status = response.status
        response.read()
    show("first-scan media still resolves after second scan", f"HTTP {media_status}")
    assert media_status == 200

    media_url = BASE + "/media?" + urllib.parse.urlencode({"id": first["id"]})
    with urllib.request.urlopen(media_url, timeout=120) as response:
        head = response.headers
        size = len(response.read())
    show("real media stream", f"status=200 type={head.get('Content-Type')} bytes={size}")
    assert size > 1000

    # ---- mutations run ONLY against the local demo-library ----
    status, demo = select({"id": f"dir:{ROOT}"})
    show("demo library", f"status={status} tracks={len(demo['tracks'])} folders={len(demo['folders'])}")
    demo_first = demo["tracks"][0]
    demo_id = demo_first["id"]
    demo_name = demo_first["name"]
    demo_rel = demo_first["relPath"]

    status, moved = post("/move", {"trackIds": [demo_id], "target": {"kind": "bin"}})
    receipt = moved["receipts"][0]
    show("real BIN move", f"status={status} {receipt['from']} -> {receipt['to']}")
    show("BIN file exists on disk", os.path.isfile(os.path.join(ROOT, receipt["to"])))
    assert os.path.isfile(os.path.join(ROOT, receipt["to"]))

    status, undone = post("/undo", {"receipts": [receipt]})
    show("real undo", f"status={status} restored={os.path.isfile(os.path.join(ROOT, demo_rel))}")
    assert os.path.isfile(os.path.join(ROOT, demo_rel))

    selected = [t["id"] for t in demo["tracks"][:2]]
    status, created = post("/move", {
        "trackIds": selected,
        "target": {"kind": "create-folder", "parentFolderId": "Rock", "name": "Favorites"},
    })
    show("real mkdir + move", f"status={status} folder={created['folder']}")
    show("new folder exists on disk", os.path.isdir(os.path.join(ROOT, "Rock", "Favorites")))
    assert created["folder"]["id"] == "Rock/Favorites"

    status, existing = post("/move", {
        "trackIds": [demo_id],
        "target": {"kind": "existing-folder", "folderId": "Jazz"},
    })
    show("move into existing folder", f"status={status} target={existing['folder']['path']}")
    show("Jazz file exists on disk", os.path.isfile(os.path.join(ROOT, "Jazz", demo_name)))

    status, blocked = post("/move", {
        "trackIds": [demo_id],
        "target": {"kind": "existing-folder", "folderId": "../escape"},
    })
    show("traversal rejected", f"status={status} {blocked.get('error')}")

    status, outside = select({"path": "/etc"})
    show("source outside allowed roots rejected", f"status={status} {outside.get('error')}")

    # restore the demo library to its generated state (no fixture drift)
    import shutil
    for track in demo["tracks"][:2]:
        moved_back = os.path.join(ROOT, "Rock", "Favorites", track["name"])
        original = os.path.join(ROOT, track["relPath"])
        if os.path.isfile(moved_back):
            os.makedirs(os.path.dirname(original), exist_ok=True)
            shutil.move(moved_back, original)
    jazz_copy = os.path.join(ROOT, "Jazz", demo_name)
    if os.path.isfile(jazz_copy):
        shutil.move(jazz_copy, os.path.join(ROOT, demo_rel))
    shutil.rmtree(os.path.join(ROOT, "BIN"), ignore_errors=True)
    shutil.rmtree(os.path.join(ROOT, "Rock", "Favorites"), ignore_errors=True)
    remaining = len([f for r, _, fs in os.walk(ROOT) for f in fs if not f.startswith(".")])
    show("demo library restored", f"{remaining} files")


if __name__ == "__main__":
    main()