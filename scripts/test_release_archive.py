import unittest
from unittest.mock import patch
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import release_archive


class ReleaseArchiveTest(unittest.TestCase):
    def setUp(self):
        self.old = dict(p='direct', id='m', n='Model', ctx=100, release=dict(
            date='2026-09', source='https://example.org/release'), sota={'flag': True}, out=3)

    def test_exact_provider_and_id_and_latest_sourced_correction(self):
        other = dict(self.old, p='platform')
        corrected = dict(self.old, ctx=110, release=dict(self.old['release'], date='2026-09-15'))
        archive = release_archive.collect([[self.old, other], [corrected]], [other])
        self.assertEqual(len(archive), 1)
        self.assertEqual(archive[0]['p'], 'direct')
        self.assertEqual(archive[0]['release'], corrected['release'])
        self.assertEqual(archive[0]['ctx'], 110)
        self.assertNotIn('sota', archive[0])
        self.assertNotIn('out', archive[0])

    def test_sync_keeps_only_dated_absent_models_and_handles_return(self):
        with TemporaryDirectory() as folder:
            path = Path(folder) / 'release-archive.json'
            with patch.object(release_archive, 'ARCHIVE', path):
                release_archive.update([self.old, dict(p='other', id='undated')], [])
                release_archive.update([], [])
                self.assertEqual(json.loads(path.read_text())[0]['release']['date'], '2026-09')
                release_archive.update([], [self.old])
                self.assertEqual(json.loads(path.read_text()), [])
