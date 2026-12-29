"""Build an Office release pair in a fresh directory. No uploads or credentials."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tarfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
# kim130727/saenuree3@4f82c3e38dd45cead23753e631a367df2ef976f5
CONTRACT = "2bcd1822ad2db94f0912c8b94f52fe91d169b4a08613efb7b566d44ea1d2eece"
VERSION = r"(0|[1-9][0-9]*)(?:\.(0|[1-9][0-9]*)){2}"
SECRET = re.compile(rb"-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36}|"
                    rb"github_pat_[a-zA-Z0-9_]{50,}|AKIA[A-Z0-9]{16}")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def contract_hash():
    digest = hashlib.sha256()
    for name in ("contracts/v1/ports.ts", "contracts/v1/routes.json"):
        data = (HERE / name).read_bytes().replace(b"\r\n", b"\n")
        digest.update(name.encode() + b"\0" + str(len(data)).encode() + b"\0" + data)
    require(digest.hexdigest() == CONTRACT, "Unexpected contract snapshot")
    return digest.hexdigest()


def check_version(version, tag, commit):
    require(re.fullmatch(VERSION, version) and len(version) <= 64, "Invalid stable version")
    require(re.fullmatch("[a-f0-9]{40}", commit), "Expected full commit SHA")
    if tag is not None:
        require(tag == "v" + version, "Tag/version mismatch")
        require(tuple(map(int, version.split("."))) > (0, 1, 0), "Reserved legacy version")


def check_files(files):
    required = {"package.json", "README.md", "LICENSE", "dist/index.js", "dist/index.d.ts",
                "dist/serverAccess.js", "dist/serverAccess.d.ts", "dist/office.css"}
    require(required <= files, "Missing Office exports or documentation")
    for name in files - {"package.json", "README.md", "LICENSE"}:
        require(re.fullmatch(r"dist/(?:[\w-]+/)*[\w.-]+\.(?:js|css|d\.ts|otf|wasm)", name)
                and not any(part.lower() in {"demo", "node_modules", "dist-demo"}
                            or part.startswith(".") for part in name.split("/")),
                "Unexpected distribution file")


STORAGE = re.compile(rb"(?:indexedDB|localStorage)\s*(?:\?\.|\.|\[)|"
                     rb"""(?:firebaseapp\.com|firestore\.googleapis\.com|["']@?firebase[/\"'])""", re.I)


def inspect(asset, files, meta):
    seen = set()
    with tarfile.open(asset, "r:gz") as archive:
        for entry in archive:
            name = entry.name.removeprefix("package/")
            require(entry.isfile() and entry.name.startswith("package/") and
                    name in files and name not in seen and entry.size > 0, "Unexpected tar entry")
            seen.add(name)
            data = archive.extractfile(entry).read()
            require(not SECRET.search(data), "Possible credential in package")
            if name.endswith(".js"):
                require(not STORAGE.search(data),
                        "Product must delegate persistent storage to the host")
            if name == "package.json":
                require(json.loads(data) == meta, "Packed metadata changed")
            elif name == "dist/office.css":
                fonts = re.findall(r"fonts/[\w-]+\.otf", data.decode())
                require(fonts and all("dist/" + font in files for font in fonts), "Missing font")
    require(seen == files, "Dry run and packed file lists differ")


def check_wasm(root):
    paths = ("@betteroffice/docx/dist/generated/parse/docx_parse_bg.wasm",
             "@betteroffice/xlsx/dist/generated/xlsx_wasm_bg.wasm",
             "@betteroffice/pptx/dist/generated/pptx_wasm_bg.wasm",
             "@betteroffice/fonts/dist/decoder/fontpack.wasm", "@rhwp/core/rhwp_bg.wasm")
    for path in paths:
        with (root / "node_modules" / path).open("rb") as stream:
            require(stream.read(4) == b"\x00asm", "Invalid WASM dependency")


def build(root, output, commit, tag=None):
    meta = json.loads((root / "package.json").read_text("utf8"))
    version = meta["version"]
    check_version(version, tag, commit)
    require(meta["name"] == "@hanabok/office", "Unexpected package")
    require({"react", "react-dom"} <= meta["peerDependencies"].keys(), "Missing peers")
    require(not {"preinstall", "install", "postinstall"} & meta["scripts"].keys(), "Install hook")
    for target in meta["exports"].values():
        for ref in ([target] if isinstance(target, str) else target.values()):
            require(ref.startswith("./dist/") and ".." not in ref and
                    any(root.glob(ref[2:])), "Missing export target")
    digest = contract_hash()
    output.mkdir(parents=True, exist_ok=False)

    def pack(*args):
        result = subprocess.run([shutil.which("npm"), "pack", "--json", "--ignore-scripts",
                                 "--pack-destination", str(output), *args],
                                cwd=root, check=True, stdout=subprocess.PIPE)
        return json.loads(result.stdout)[0]

    preview = pack("--dry-run")
    files = {item["path"] for item in preview["files"]}
    check_files(files)
    filename = f"hanabok-office-{version}.tgz"
    require(pack()["filename"] == filename, "Unexpected npm archive name")
    asset = output / filename
    inspect(asset, files, meta)
    manifest = dict(schemaVersion=1, product="office", repository="kim130727/hanabok-office",
                    package=meta["name"], version=version, tag="v" + version, commit=commit,
                    api="v1", asset=filename, sha256=hashlib.sha256(asset.read_bytes()).hexdigest(),
                    contractHash=digest, requiresHost={"contract": "v1"})
    (output / "release-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", "utf8")
    print("Release" if tag else "Preview only", filename, manifest["sha256"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--tag")
    args = parser.parse_args()
    check_wasm(ROOT)
    head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    build(ROOT, args.output.resolve(), head, args.tag)
