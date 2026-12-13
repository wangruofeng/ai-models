"""按渠道和精确 ID 应用计费证据，不用零价推断免费资格。"""
import argparse
from collections import Counter
from datetime import date, datetime, timedelta
import json
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'scripts/billing-evidence.json'
RATES = ('in', 'out', 'cr', 'cw')
KINDS = {'free', 'quota', 'limited', 'subscription', 'paid', 'unknown'}
ZERO_OFFERS = {'free', 'limited', 'quota'}


def load_rules(path=EVIDENCE):
    rules = {}
    for group in json.loads(path.read_text()):
        if group['kind'] not in KINDS or not group['source'].startswith('https://'):
            raise ValueError(f'计费类型或依据错误：{group}')
        if not group.get('zh') or not group.get('en') or not group['ids']:
            raise ValueError(f'缺少双语说明或入口 ID：{group}')
        checked = date.fromisoformat(group['verifiedAt'])
        # 复核期限不是厂商承诺的有效期。已知活动截止日取更早者。
        deadline = checked + timedelta(days=7 if group['kind'] == 'limited' else 30)
        if group.get('endsAt'):
            deadline = min(deadline, date.fromisoformat(group['endsAt']))
        for mid in group['ids']:
            key = group['provider'], mid
            if key in rules:
                raise ValueError(f'重复计费依据：{key}')
            rules[key] = {k: v for k, v in group.items() if k not in ('provider', 'ids')}
            rules[key]['reviewBy'] = deadline.isoformat()
    return rules


def zero_tokens(m):
    return all(type(m.get(k)) in (float, int) and m[k] == 0 for k in ('in', 'out'))


def compatible(m, feeds):
    image = m.get('imagePricing')
    if image is not None and image.get('input') != 0:
        return False
    if any(v not in (None, 0) for v in (m.get('cr'), m.get('cw'), (image or {}).get('cachedInput'))):
        return False
    if m['p'] not in feeds:
        return True
    prices = feeds[m['p']].get(m['id'], {}).get('pricing') or {}
    keys = ('prompt', 'completion') if m['p'] == 'openrouter' else ('input', 'output')
    return all(str(prices.get(k)) in ('0', '0.0') for k in keys) and all(
        str(v) in ('0', '0.0') for v in prices.values())


def update(models, *, feeds=None, today=None):
    now = today or datetime.now(ZoneInfo('Asia/Shanghai')).date().isoformat()
    rules = load_rules()
    pending, counts = [], Counter()
    for m in models:
        key = m['p'], m['id']
        rule = rules.pop(key, None)
        previous = m.pop('billing', None)
        zero = zero_tokens(m)
        if not rule and not zero and not previous:
            continue
        billing = dict(rule or {})
        kind = billing.get('kind', 'unknown')
        reason = None
        if not rule:
            reason = 'no-evidence'
        elif not billing['verifiedAt'] <= now <= billing['reviewBy']:
            reason = 'expired'
        elif kind in ZERO_OFFERS and (not zero or not compatible(m, feeds or {})):
            reason = 'conflict'
        elif kind == 'unknown':
            reason = 'unconfirmed'
        if reason:
            kind = 'unknown'
            if reason != 'unconfirmed':
                billing = {k: v for k, v in billing.items() if k in ('source', 'verifiedAt', 'reviewBy')}
            billing.update(kind=kind, reason=reason)
            pending.append([*key, reason])
        if zero and kind == 'paid' and billing.get('variable'):
            m.update({'in': 'Varies', 'out': 'Varies', 'cr': None, 'cw': None})
        elif zero and kind not in ZERO_OFFERS and not billing.get('toolOnly'):
            for field in RATES:
                if m.get(field) == 0:
                    m[field] = None
        m['billing'] = billing
        counts[kind] += 1
    return {'counts': dict(counts), 'pending': pending, 'missing': sorted(rules)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--router', type=Path)
    parser.add_argument('--gateway', type=Path)
    args = parser.parse_args()
    if args.write and not (args.router and args.gateway):
        parser.error('写入需同时提供 --router 和 --gateway 最新官方目录')
    path = ROOT / 'data.json'
    data = json.loads(path.read_text())
    feeds = {}
    for provider, file in [('openrouter', args.router), ('vercel-ai-gateway', args.gateway)]:
        if file:
            rows = json.loads(file.read_text())['data']
            feeds[provider] = {row['id']: row for row in rows}
            field = 'prompt' if provider == 'openrouter' else 'input'
            if len(feeds[provider]) != len(rows) or not any(field in (r.get('pricing') or {}) for r in rows):
                raise ValueError(f'{provider} 清单重复、为空或价格结构异常')
    print(json.dumps(update(data['models'], feeds=feeds), ensure_ascii=False))
    if args.write:
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
