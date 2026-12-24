import importlib.util
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('audit', Path(__file__).with_name('site_integrity_audit.py'))
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)

class ImageHistoryAuditTests(unittest.TestCase):
    def test_alias_chain_requires_real_destination(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            data = root / 'src/data'
            data.mkdir(parents=True)
            (data / 'assetAliases.json').write_text('{"/assets/a.webp":"/assets/b.webp"}')
            release = data / 'releaseAssetAliases.json'
            release.write_text('{"/assets/b.webp":"/assets/c.webp"}')
            issues = []
            audit.check_image_refs(root, issues)
            self.assertTrue(any(i[1] == 'missing-asset' for i in issues))
            target = root / 'public/assets/c.webp'
            target.parent.mkdir(parents=True)
            target.write_bytes(b'fixture')
            issues.clear()
            audit.check_image_refs(root, issues)
            self.assertEqual(issues, [])
            release.write_text('{"/assets/b.webp":"/assets/a.webp"}')
            with self.assertRaises(ValueError):
                audit.check_image_refs(root, [])

    def test_missing_active_image_is_still_an_error(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            page = root / 'src/content/food/dish.md'
            page.parent.mkdir(parents=True)
            page.write_text('hero_image: "/assets/missing.webp"\n')
            issues = []
            audit.check_image_refs(root, issues)
            self.assertEqual(len(issues), 1)
            self.assertEqual(issues[0][1], 'missing-asset')

    def test_archived_exclusions_do_not_hide_following_active_fields(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            page = root / 'src/content/food/dish.md'
            page.parent.mkdir(parents=True)
            page.write_text('gallery_exclude:\n  - "/assets/archived.webp"\nhero_image: "/assets/active-missing.webp"\n')
            registry = root / 'src/data/imageRejections.json'
            registry.parent.mkdir(parents=True)
            registry.write_text('{"path": "/assets/archived.webp"}')
            issues = []
            audit.check_image_refs(root, issues)
            self.assertEqual(len(issues), 1)
            self.assertIn('active-missing.webp', issues[0][2])

    def test_owner_omission_registry_does_not_mask_real_page_references(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            registry = root / 'src/data/owner-photo-locks-20261201.json'
            registry.parent.mkdir(parents=True)
            registry.write_text('{"assets":{"public/assets/omitted.webp":{"status":"omit"}}}')
            issues = []
            audit.check_image_refs(root, issues)
            self.assertEqual(issues, [])
            page = root / 'src/content/page.md'
            page.parent.mkdir(parents=True)
            page.write_text('hero_image: "/assets/omitted.webp"')
            audit.check_image_refs(root, issues)
            self.assertEqual(len(issues), 1)
            self.assertEqual(issues[0][1], 'missing-asset')

if __name__ == '__main__':
    unittest.main()
