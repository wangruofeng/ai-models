import unittest
from billing import load_rules, update


class BillingTests(unittest.TestCase):
    def classify(self, provider='openrouter', mid='openrouter/free', feeds=None, **prices):
        row = {'p': provider, 'id': mid, 'in': 0, 'out': 0, **prices}
        rule = load_rules().get((provider, mid))
        update([row], feeds=feeds, today=rule['verifiedAt'] if rule else '2026-12-13')
        return row

    def test_no_free_inference(self):
        for p, mid in [('new','openrouter/free'), ('openrouter','future:free')]:
            m = self.classify(p, mid)
            self.assertEqual(m['billing']['kind'], 'unknown')
            self.assertIsNone(m['in'])

    def test_free_checks_all_prices(self):
        self.assertEqual(self.classify()['billing']['kind'], 'free')
        for extra in [dict(cr=2), dict(cw=1), dict(out=3), dict(out=None),
                      dict(imagePricing={'input': 0, 'cachedInput': 2}), dict(imagePricing={'input': 1})]:
            self.assertEqual(self.classify(**extra)['billing']['reason'], 'conflict')

    def test_conflicting_or_missing_feed(self):
        for pricing in [{}, {'prompt':'-1','completion':'-1'},
                        {'prompt':'0','completion':'0','request':'0.1'}]:
            feeds = {'openrouter': {'openrouter/free': {'pricing': pricing}}}
            self.assertEqual(self.classify(feeds=feeds)['billing']['kind'], 'unknown')
        self.assertEqual(self.classify(feeds={'openrouter': {}})['billing']['kind'], 'unknown')

    def test_subscription_does_not_leak_to_direct_api(self):
        mid = 'mimo-v2.6-pro'
        plan = self.classify('xiaomi-token-plan-cn', mid)
        self.assertEqual(plan['billing']['kind'], 'subscription')
        self.assertIsNone(plan['out'])
        self.assertNotIn('billing', self.classify('xiaomi', mid, out=1))
        self.assertEqual(self.classify(mid='openrouter/auto-code')['in'], 'Varies')

    def test_expiry_and_repeat(self):
        m = self.classify('opencode', 'big-pickle')
        self.assertEqual(m['billing']['kind'], 'limited')
        update([m], today='2099-01-01')
        self.assertEqual(m['billing']['reason'], 'expired')
        self.assertIsNone(m['out'])
        snapshot = dict(m)
        update([m], today='2099-01-01')
        self.assertEqual(snapshot, m)
