"""Build portable release bundles with the Python stdlib only."""
import os
import shutil
import sys
import tarfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "release-artifacts"
LAUNCHERS = ROOT / "scripts" / "launchers"

COMMON = ["package.json", "package-lock.json", "README.md", "LICENSE", "INSTALL.md"]
VARIANTS = {
    "macos": ("start-mac.command", "INSTALL-macos.md"),
    "linux": ("start-linux.sh", "INSTALL-linux.md"),
    "windows": ("start-windows.bat", "INSTALL-windows.md"),
}


def copy_payload(destination: Path) -> None:
    shutil.copytree(ROOT / "dist", destination / "dist")
    for folder in ("server", "src"):
        shutil.copytree(ROOT / folder, destination / folder, ignore=shutil.ignore_patterns("__pycache__", "*.log"))
    (destination / "scripts").mkdir()
    for name in ("generate-fixtures.py", "stop.sh"):
        shutil.copy2(ROOT / "scripts" / name, destination / "scripts" / name)
    for name in ("package.json", "package-lock.json", "README.md", "LICENSE"):
        shutil.copy2(ROOT / name, destination / name)


def build_stage(version: str, variant: str, launcher: str, install_doc: str) -> Path:
    stage = OUT / f"traxer-{version}-{variant}"
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)
    copy_payload(stage)
    shutil.copy2(LAUNCHERS / launcher, stage / launcher)
    shutil.copy2(LAUNCHERS / install_doc, stage / "INSTALL.md")
    return stage


def build_app(version: str) -> None:
    """Traxer.app: double-clickable, dock icon, drag into /Applications."""
    app = OUT / "Traxer.app"
    if app.exists():
        shutil.rmtree(app)
    shutil.copytree(LAUNCHERS / "Traxer.app", app)
    resources = app / "Contents" / "Resources"
    resources.mkdir(parents=True, exist_ok=True)
    copy_payload(resources)
    shutil.copy2(LAUNCHERS / "traxer.icns", resources / "traxer.icns")
    plist = app / "Contents" / "Info.plist"
    plist.write_text(plist.read_text(encoding="utf-8").replace("0.0.0", version), encoding="utf-8")
    os.chmod(app / "Contents" / "MacOS" / "traxer", 0o755)
    archive_path = OUT / f"traxer-{version}-mac-app.zip"
    with zipfile.ZipFile(archive_path, "w", zipfile.ZIP_DEFLATED) as archive:
        for file in sorted(app.rglob("*")):
            if file.is_file():
                archive.write(file, file.relative_to(OUT))



def main() -> None:
    version = sys.argv[1] if len(sys.argv) > 1 else "0.0.0"
    if not (ROOT / "dist" / "index.html").exists():
        raise SystemExit("dist/ missing — run `npm run build` first")
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()

    all_launchers = [item[0] for item in VARIANTS.values()]
    universal = build_stage(version, "all", "start-mac.command", "INSTALL-macos.md")
    for name in all_launchers[1:]:
        shutil.copy2(LAUNCHERS / name, universal / name)

    for variant, (launcher, install_doc) in VARIANTS.items():
        stage = build_stage(version, variant, launcher, install_doc)
        with zipfile.ZipFile(OUT / f"traxer-{version}-{variant}.zip", "w", zipfile.ZIP_DEFLATED) as archive:
            for file in sorted(stage.rglob("*")):
                if file.is_file():
                    archive.write(file, file.relative_to(OUT))
        if variant == "linux":
            with tarfile.open(OUT / f"traxer-{version}-linux.tar.gz", "w:gz") as archive:
                archive.add(stage, arcname=stage.name)

    with zipfile.ZipFile(OUT / f"traxer-{version}-all.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        for file in sorted(universal.rglob("*")):
            if file.is_file():
                archive.write(file, file.relative_to(OUT))
    build_app(version)
    for artifact in sorted(OUT.glob("traxer-*.zip")) + sorted(OUT.glob("traxer-*.tar.gz")):
        print(f"{artifact.name}  {artifact.stat().st_size} bytes")


if __name__ == "__main__":
    main()