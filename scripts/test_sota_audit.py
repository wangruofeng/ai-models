from copy import deepcopy
import unittest
from sota_audit import reconcile


class SotaAuditTests(unittest.TestCase):
    def setUp(self):
        self.original = dict(p='lab', id='x', release={'date': '2026-11-01'},
                             sota={'categories': ['general'], 'verifiedAt': '2026-12-13'})
        self.other = dict(p='host', id='lab/x')
        self.groups = {'Lab': dict(developer='Lab', brand='openai', entries=['lab x', 'host lab/x'])}

    def test_missing_marker_and_repeat(self):
        rows = [self.other, self.original]
        result = reconcile(rows, self.groups)
        self.assertEqual(result['marked'], 2)
        self.assertEqual(result['groups'], 1)
        self.assertIn('display', self.original['sota'])
        self.assertNotIn('display', self.other['sota'])
        self.assertEqual(reconcile(rows, self.groups)['changed'], [])

    def test_no_dedicated_logo_keeps_catalog_markers_only(self):
        rows = [self.original, self.other]
        reconcile(rows, self.groups)
        for brand in ('model', 'missing-logo', None):
            with self.subTest(brand=brand):
                self.groups['Lab']['brand'] = brand
                result = reconcile(rows, self.groups)
                self.assertEqual(result['groups'], 0)
                self.assertEqual(result['marked'], 2)
                for row in rows:
                    self.assertNotIn('display', row['sota'])
                    self.assertEqual(row['sota']['verifiedAt'], '2026-12-13')
                self.assertEqual(reconcile(rows, self.groups)['changed'], [])

    def test_third_party_only(self):
        reconcile([self.other, self.original], self.groups)
        self.assertEqual(reconcile([self.other], self.groups)['missing'], ['lab x'])
        self.assertIn('display', self.other['sota'])

    def test_different_release_requires_verification(self):
        self.other['release'] = {'date': '2026-12-11'}
        with self.assertRaises(ValueError):
            reconcile([self.original, self.other], self.groups)

    def test_stale_marker(self):
        stale = deepcopy(self.original)
        stale['id'] = 'old'
        with self.assertRaises(ValueError):
            reconcile([stale, self.original], self.groups)

    def test_unverified_alias(self):
        other = dict(p='unknown', id='lab/x')
        self.assertEqual(reconcile([self.original, other], self.groups)['review'], ['unknown lab/x'])
        self.assertNotIn('sota', other)
