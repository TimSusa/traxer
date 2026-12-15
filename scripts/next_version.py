"""Compute the next SemVer tag from v* tags + conventional commits, and write CHANGELOG.md."""
import datetime
import re
import subprocess
from pathlib import Path


def git(*args: str) -> str:
    return subprocess.check_output(["git", *args], text=True).strip()


def main() -> None:
    tags = [
        tag
        for tag in git("tag", "--list", "v[0-9]*").splitlines()
        if re.fullmatch(r"v\d+\.\d+\.\d+", tag)
    ]
    tags.sort(key=lambda tag: tuple(int(part) for part in tag[1:].split(".")))
    last = tags[-1] if tags else None
    if last:
        major, minor, patch = (int(part) for part in last[1:].split("."))
    else:
        major = minor = patch = 0
    commit_range = f"{last}..HEAD" if last else "HEAD"
    log = git("log", commit_range, "--pretty=format:%s%n%b%n")

    breaking = "BREAKING CHANGE" in log or bool(re.search(r"^\w+(\(.+\))?!:", log, re.M))
    feature = bool(re.search(r"^feat(\(.+\))?:", log, re.M))
    if not last:
        version = "0.1.0"
    elif breaking:
        version = f"{major + 1}.0.0"
    elif feature:
        version = f"{major}.{minor + 1}.0"
    else:
        version = f"{major}.{minor}.{patch + 1}"

    sections = (
        ("Features", r"^feat(\(.+\))?:"),
        ("Fixes", r"^fix(\(.+\))?:"),
        ("Other", r"^(chore|docs|refactor|test|build|ci|perf)(\(.+\))?:"),
    )
    lines = ["# Changelog", "", f"## v{version} — {datetime.date.today().isoformat()}", ""]
    for title, pattern in sections:
        entries = [line.strip() for line in log.splitlines() if re.match(pattern, line)]
        if entries:
            lines += [f"### {title}", ""] + [f"- {entry}" for entry in entries] + [""]
    if not last and not any(entry for _, pattern in sections for entry in log.splitlines() if re.match(pattern, entry)):
        lines += ["- Initial public release", ""]
    Path("CHANGELOG.md").write_text("\n".join(lines).rstrip("\n") + "\n", encoding="utf-8")
    print(version)


if __name__ == "__main__":
    main()