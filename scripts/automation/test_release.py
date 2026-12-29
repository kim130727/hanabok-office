import unittest

import package_release as release


class ReleaseTest(unittest.TestCase):
    def test_direct_storage_markers(self):
        for code in (b"indexedDB.open('draft')", b"localStorage?.getItem('x')",
                     b"localStorage['x']", b'import "firebase/auth"', b'import "@firebase/app"'):
            self.assertTrue(release.STORAGE.search(code))
        self.assertFalse(release.STORAGE.search(b"port.save(document)"))

    def test_matching_tag(self):
        release.check_version("0.1.1", "v0.1.1", "a" * 40)
        release.check_version("0.1.0", None, "a" * 40)

    def test_tag_conflicts(self):
        for version, tag in [("0.1.0", "v0.1.0"), ("0.0.9", "v0.0.9"),
                             ("0.1.1", "v0.1.2"), ("1.0.0", "1.0.0"),
                             ("1.0.0-beta", "v1.0.0-beta"), ("01.1.0", "v01.1.0")]:
            with self.subTest(tag=tag), self.assertRaises(ValueError):
                release.check_version(version, tag, "b" * 40)

    def test_short_commit(self):
        with self.assertRaises(ValueError):
            release.check_version("0.1.1", "v0.1.1", "a" * 7)

    def test_snapshot(self):
        self.assertEqual(release.contract_hash(), release.CONTRACT)

    def test_file_policy(self):
        files = {"package.json", "README.md", "LICENSE", "dist/index.js", "dist/index.d.ts",
                 "dist/serverAccess.js", "dist/serverAccess.d.ts", "dist/office.css"}
        release.check_files(files)
        for bad in ("dist/demo/a.js", "dist/.env", "dist/../a.js", "dist/data.json",
                    "dist/node_modules/test.js", "demo/index.js"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                release.check_files(files | {bad})
        with self.assertRaises(ValueError):
            release.check_files(files - {"dist/office.css"})

    def test_credential_marker(self):
        self.assertTrue(release.SECRET.search(b"-----BEGIN RSA PRIVATE KEY-----"))
        self.assertTrue(release.SECRET.search(b"ghp_" + b"A"*36))
