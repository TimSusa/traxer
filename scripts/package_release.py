"""Build portable release bundles with the Python stdlib only."""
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


def build_stage(version: str, variant: str, launcher: str, install_doc: str) -> Path:
    stage = OUT / f"traxer-{version}-{variant}"
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)
    shutil.copytree(ROOT / "dist", stage / "dist")
    for folder in ("server", "src"):
        shutil.copytree(ROOT / folder, stage / folder, ignore=shutil.ignore_patterns("__pycache__", "*.log"))
    (stage / "scripts").mkdir()
    shutil.copy2(ROOT / "scripts" / "generate-fixtures.py", stage / "scripts" / "generate-fixtures.py")
    for name in ("package.json", "package-lock.json", "README.md", "LICENSE"):
        shutil.copy2(ROOT / name, stage / name)
    shutil.copy2(LAUNCHERS / launcher, stage / launcher)
    shutil.copy2(LAUNCHERS / install_doc, stage / "INSTALL.md")
    return stage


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
    for artifact in sorted(OUT.glob("traxer-*.zip")) + sorted(OUT.glob("traxer-*.tar.gz")):
        print(f"{artifact.name}  {artifact.stat().st_size} bytes")


if __name__ == "__main__":
    main()
