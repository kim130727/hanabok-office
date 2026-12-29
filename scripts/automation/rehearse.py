"""Rehearse with temporary metadata and the sibling host verifier, without a tag."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from package_release import ROOT, build, check_wasm


def rehearse(host, version):
    check_wasm(ROOT)
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        for file in ("LICENSE", "README.md"):
            shutil.copy2(ROOT / file, root / file)
        shutil.copytree(ROOT / "dist", root / "dist")
        meta = json.loads((ROOT / "package.json").read_text("utf8"))
        meta["version"] = version
        (root / "package.json").write_text(json.dumps(meta), "utf8")
        output = root / "preview"
        commit = "a" * 40
        build(root, output, commit)
        subprocess.run([sys.executable, str(host / "scripts/hanabok/verify_release.py"),
                        str(output / "release-manifest.json"),
                        str(output / f"hanabok-office-{version}.tgz"),
                        "--product", "office", "--repository", "kim130727/hanabok-office",
                        "--tag", "v" + version, "--commit", commit], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("host", type=Path)
    parser.add_argument("--version", default="0.1.1")
    args = parser.parse_args()
    rehearse(args.host, args.version)
