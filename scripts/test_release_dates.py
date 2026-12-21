import json
from copy import deepcopy
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import release_dates as dates
import release_sources as feeds


TODAY = date(2026, 12, 13)
DAY = '2026-09-02'


def model(provider='openai', mid='gpt-7.1'):
    return {'p': provider, 'id': mid, 'n': 'Test model', 'ctx': 1000, 'in': 3}


class ReleaseDateTests(unittest.TestCase):
    def setUp(self):
        self.m = model()
        self.gateway = model('openrouter', 'openai/gpt-7.1')
        self.dev = {'openai': {'models': {'gpt-7.1': {'id': 'gpt-7.1', 'release_date': DAY}}}}
        self.feeds = {'log': {('openai', 'gpt-7.1'): {DAY}}}
        self.group = {'model': 'gpt-7.1', 'date': DAY, 'source': feeds.URLS['log'],
                      'checks': {}, 'entries': ['openai gpt-7.1']}

    def test_new_model_corroborated_across_gateways_then_idempotent(self):
        rows = [self.gateway, self.m]
        before = deepcopy(rows)
        result = dates.reconcile(rows, [], self.feeds, self.dev, TODAY)
        self.assertEqual(result['summary']['added'], 2)
        self.assertFalse(dates.reconcile(rows, [], self.feeds, self.dev, TODAY)['added'])
        for row in rows:
            self.assertEqual(row.pop('release'), {'date': DAY, 'source': feeds.URLS['log']})
        self.assertEqual(before, rows)

    def test_named_release_with_google_ga_and_independent_confirmation(self):
        log = """## September 2, 2026 {#09-02-2026}
*   **Gemini Helium (`gemini-helium`) generally available (GA)**: Released
    Succeeding `gemini-4-hydrogen`.
*   **Gemini Old (`gemini-old`) generally available (GA)**: Pricing update"""
        records = list(feeds.official('google', log))
        self.assertEqual(records, [('google', 'gemini-helium', DAY)])
        sources = {'google': {('google', 'gemini-helium'): {DAY}}}
        rows = [model('google', 'gemini-helium'), model('google-ai-ultra', 'gemini-helium'),
                model('openrouter', 'google/gemini-helium')]
        dev = {'google': {'models': {'gemini-helium': {'id': 'gemini-helium', 'release_date': DAY}}}}
        self.assertFalse(dates.reconcile(rows, [], sources, {}, TODAY)['added'])
        secondary = {'llmstats': sources['google']}
        self.assertFalse(dates.reconcile(rows, [], secondary, dev, TODAY)['added'])
        dates.reconcile(rows, [], sources, dev, TODAY)
        for row in rows:
            self.assertEqual(row['release'], {'date': DAY, 'source': feeds.URLS['google']})

    def test_named_routes_are_not_versions(self):
        for mid in ('auto', 'free', 'router', 'rerank', 'gemini-helium-latest',
                    'gemini-helium:batch', 'gemini-helium-fast', 'gemini-helium-free'):
            self.assertIsNone(dates.identity(model('google', mid)), mid)
        self.assertIsNone(dates.identity(model('openrouter', '~google/gemini-helium-latest')))

    def test_dev_alone_or_twice_is_not_a_second_source(self):
        self.dev['openrouter'] = {'models': {'openai/gpt-7.1': {'id': 'openai/gpt-7.1', 'release_date': DAY}}}
        rows = [self.m, self.gateway]
        report = dates.reconcile(rows, [], {}, self.dev, TODAY)
        self.assertEqual(report['summary']['reasons'], {'single': 2})
        self.assertFalse(report['added'])

    def test_only_secondary_sources_require_agreement_and_label(self):
        sources = {'llma': {('openai', 'gpt-7-1'): {DAY}}}
        dates.reconcile([self.m], [], sources, self.dev, TODAY)
        self.assertEqual(self.m['release'], {'date': DAY, 'source': feeds.URLS['llma'], 'sourceType': 'secondary'})
        sources.update(self.feeds)
        sources['log'][('openai', 'gpt-7.1')] = {'2026-09-01'}
        report = dates.reconcile([self.gateway, self.m], [], sources, self.dev, TODAY)
        self.assertEqual(report['pending'][0]['method'], 'conflict')
        self.assertEqual(self.m['release']['date'], DAY)
        self.assertTrue(report['conflicts'])

    def test_unknown_owner_snapshot_routing_alias_and_timestamp_ignored(self):
        rows = [model('openrouter', 'someone/gpt-7.1'), model('unknown'), model('openai','gpt-7.1-2026-09-02'),
                model('openai','gpt-7.1-latest'), model('openrouter', 'openai/gpt-7.1:free')]
        self.dev['openai']['models']['gpt-7.1'] = dict(id='gpt-7.1', created=1700000000, last_updated=DAY)
        report = dates.reconcile(rows + [self.m], [], self.feeds, self.dev, TODAY)
        self.assertFalse(report['added'])

    def test_reviewed_month_offline_and_existing_dates(self):
        self.group['date'] = '2026-09'
        original = dict(date='2026-08-29', source='https://example.org/announcement')
        self.m['release'] = original
        new = model()
        dates.reconcile([new], [self.group], {}, {}, TODAY)
        self.assertEqual(new['release']['date'], '2026-09')
        report = dates.reconcile([self.m], [self.group], self.feeds, self.dev, TODAY)
        self.assertEqual(self.m['release'], original)
        self.assertEqual(report['conflicts'][0]['reviewed'], '2026-09')

    def test_relisted_model_must_keep_identity(self):
        old = dict(self.m, release={'date': DAY, 'source': feeds.URLS['log']})
        dates.reconcile([self.m], [], {}, {}, TODAY, [old])
        self.assertEqual(self.m['release'], old['release'])
        other = dict(model(), n='New model')
        dates.reconcile([other], [], {}, {}, TODAY, [old])
        self.assertNotIn('release', other)

    def test_reject_invalid_dates_and_insufficient_manual_reviews(self):
        for bad in ('2025-02-29', '2026-12-14', '2026-13', '2026-2-1', 'not a date'):
            self.assertFalse(dates.valid(bad, TODAY))
        for groups in ([self.group, self.group], [dict(self.group, source='http://untrusted')],
                       [dict(self.group, sourceType='secondary', checks={'dev:a': DAY, 'dev:b': DAY})]):
            with self.assertRaises(ValueError):
                dates.reviewed(groups, TODAY)
        self.assertTrue(dates.reviewed(json.loads(dates.EVIDENCE.read_text()), date.today()))

    def test_launch_logs_do_not_use_deprecations_and_price_changes(self):
        html = ('<h3>September, 2026</h3><li>Sep 2Feature<div>gpt-7.1</div>v1/responses'
                '<p>GPT-7.1 is now available in the API.</p></li>'
                '<li>Sep 3Featuregpt-7.1v1/responses<p>Updated pricing.</p></li>')
        self.assertEqual(list(feeds.official('log', html)), [('openai', 'gpt-7.1', DAY)])
        ant = '<h3>September 2, 2026</h3><li>We’ve launched Claude Opus 7 (claude-opus-7).</li>'
        self.assertEqual(list(feeds.official('ant', ant)), [('anthropic', 'claude-opus-7', DAY)])
        google = '## September 2, 2026\n* Released `gemini-5-pro`\n* Deprecated `gemini-4-pro`'
        self.assertEqual(list(feeds.official('google', google)), [('google', 'gemini-5-pro', DAY)])

    def test_aa_release_page_and_leaderboard_without_dates(self):
        self.assertEqual(feeds.URLS['llma'], 'https://artificialanalysis.ai/models/releases')
        def page(payload):
            return 'self.__next_f.push([1,' + json.dumps(json.dumps(payload, separators=(',', ':'))) + '])'
        release = {'slug': 'gemini-helium', 'creator': {'slug': 'google'}, 'releaseDate': '2026-12-18'}
        self.assertEqual(list(feeds.third_party('llma', page({'releases': [release]}))),
                         [('google', 'gemini-helium', '2026-12-18')])
        with self.assertRaisesRegex(ValueError, '未找到.*releases'):
            list(feeds.third_party('llma', page({'models': [{'release': {'slug': 'gemini-helium'}}]})))

    def test_public_json_chunks_and_offline_missing_feeds(self):
        stream = '"releases":[{"creator":{"slug":"openai"},"slug":"gpt-7-1","releaseDate":"2026-09-02T00:00:00Z"}]'
        raw = ''.join('self.__next_f.push([1,' + json.dumps(s) + '])' for s in (stream[:20], stream[20:]))
        with TemporaryDirectory() as tmp, patch('catalog_sources.urlopen', side_effect=AssertionError):
            Path(tmp, 'llma').write_text(raw)
            Path(tmp, 'llmstats').write_text('page layout changed')
            sources, warnings = feeds.fetch(Path(tmp))
        self.assertEqual(sources['llma'][('openai', 'gpt-7-1')], {DAY})
        self.assertIn('llmstats', warnings)
        self.assertIn('log', warnings)
