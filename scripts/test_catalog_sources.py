import unittest
from catalog_sources import merge, URLS


class MergeTests(unittest.TestCase):
    def setUp(self):
        self.dev = {p: {'models': {}} for p in ('openai', 'openrouter')}
        self.official = {'gpt-new': URLS['oa']}
        self.key = ('openai', 'gpt-new')
        self.item = {'id': 'gpt-new', 'name': 'New', 'limit': {'context': 1000},
                     'cost': {'input': 8, 'output': 40}, 'modalities': {'output': ['text']}}
        self.dev['openai']['models']['gpt-new'] = self.item
        self.router = {}

    def run_merge(self, pi=None, old=None):
        return merge(pi or {}, old or {}, self.dev, self.router, self.official)

    def test_pi_lag_and_repeat(self):
        rows, report = self.run_merge()
        self.assertEqual(report['added'], [['openai', 'gpt-new']])
        self.assertIsNone(rows[0]['cw'])
        self.assertNotIn('sota', rows[0])
        again, report = self.run_merge(old={self.key: rows[0]})
        self.assertEqual(again, rows)
        self.assertFalse(report['added'])

    def test_pi_catches_up(self):
        manual = dict(self.run_merge()[0][0], sota={'categories': ['coding']})
        pi = {self.key: dict(manual, ctx=500, sota=None)}
        rows, report = self.run_merge(pi, {self.key: manual})
        self.assertEqual(rows, [])
        self.assertEqual(pi[self.key], manual)
        self.assertTrue(report['conflicts'])

    def test_only_one_source(self):
        self.official.clear()
        self.assertFalse(self.run_merge()[0])

    def test_disappearance(self):
        old = self.run_merge()[0][0]
        self.official.clear()
        rows, report = self.run_merge(old={self.key: old})
        self.assertEqual(rows, [old])
        self.assertEqual(report['retained'], [self.key])

    def test_router_units_and_conflict(self):
        i = 'openai/gpt-new'
        self.router[i] = {'name': 'Other', 'context_length': 1000,
                          'architecture': {'output_modalities': ['text']},
                          'pricing': {'prompt': '0.000004', 'completion': '0.000020'}}
        rows, _ = self.run_merge()
        self.assertEqual([x['in'] for x in rows], [8, 4])
        self.dev['openrouter']['models'][i] = dict(self.item, id=i)
        rows, report = self.run_merge()
        self.assertEqual(len(rows), 1)
        self.assertTrue(report['conflicts'])

    def test_bad_cost_and_non_text(self):
        self.item['cost']['input'] = -1
        self.assertFalse(self.run_merge()[0])
        self.item['cost']['input'] = 0
        self.item['modalities']['output'] = ['image']
        self.assertFalse(self.run_merge()[0])
