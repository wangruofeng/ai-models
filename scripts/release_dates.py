"""补齐在库入口的发布日期，默认仅预览。仅 --write 写数据与复核清单。"""
import argparse
from collections import Counter, defaultdict
from datetime import date, datetime
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

import catalog_sources
import release_sources as feeds

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'scripts/release-evidence.json'


def entry(row):
    return row['p'] + ' ' + row['id']


def valid(day, today):
    if not isinstance(day, str) or not re.fullmatch(r'20\d\d-\d\d(?:-\d\d)?', day):
        return False
    try:
        return date.fromisoformat(day + '-01' if len(day) == 7 else day) <= today
    except ValueError:
        return False


def reviewed(groups, today):
    """人工判定只对登记过的精确入口生效。多个 models.dev 入口只算一个来源。"""
    index = {}
    for group in groups:
        source = urlsplit(group['source'])
        day = group['date']
        if (source.scheme != 'https' or not source.hostname or not valid(day, today)
                or not group['entries'] or group.get('sourceType') not in (None, 'secondary')):
            raise ValueError('无效的发布依据 ' + group['model'])
        if group.get('sourceType') == 'secondary':
            agreeing = {k.partition(':')[0] for k, v in group['checks'].items() if v == day}
            if len(agreeing & {'aa', 'stats', 'dev', 'shice', 'llmdb'}) < 2:
                raise ValueError('缺少独立的第三方日期依据 ' + group['model'])
        for key in group['entries']:
            if key in index:
                raise ValueError('发布依据入口重复 ' + key)
            index[key] = group
    return index


def identity(row):
    """新增型号须具有明确的研发方和版本。特殊路由、快照别名交给人工映射。"""
    provider, model = row['p'], row['id'].lower()
    if provider in ('openrouter', 'vercel-ai-gateway', 'huggingface'):
        provider, _, model = model.partition('/')
    owner = feeds.OWNER.get(provider)
    if (not owner or not re.fullmatch(r'[a-z0-9][a-z0-9._-]*', model)
            or 'latest' in model or model in ('auto', 'free', 'router', 'rerank')
            or re.search(r'-(?:auto|fast|free|batch|spot|router)$', model)):
        return None
    return owner, model


def lookup(row, sources, dev):
    hits = {}
    exact = dev.get(row['p'], {}).get('models', {}).get(row['id'], {})
    if exact.get('id') == row['id'] and isinstance(exact.get('release_date'), str) and exact['release_date']:
        hits['dev'] = [exact['release_date']]
    key = identity(row)
    if key:
        for source, dates in sources.items():
            # AA 使用连字符表示小数点，仅做同研发方下的整串匹配。
            lookup_key = (key[0], key[1].replace('.', '-')) if source == 'llma' else key
            if dates.get(lookup_key):
                hits[source] = sorted(dates[lookup_key])
    return hits


def automatic(hits, today):
    days = {day for values in hits.values() for day in values}
    if len(days) > 1:
        return None, 'conflict'
    if len(hits) < 2 or not days:
        return None, 'single' if hits else 'missing'
    day = next(iter(days))
    if not valid(day, today) or len(day) != 10:
        return None, 'invalid'
    primary = sorted(hits.keys() - feeds.SECONDARY)
    if primary:
        return {'date': day, 'source': feeds.URLS[primary[0]]}, 'official'
    source = 'llma' if 'llma' in hits else 'llmstats'
    return {'date': day, 'source': feeds.URLS[source], 'sourceType': 'secondary'}, 'secondary'


def reconcile(models, groups, sources, dev, today, archive=()):
    index = reviewed(groups, today)
    archived = {entry(row): row for row in archive}
    report = {'added': [], 'pending': [], 'conflicts': [], 'sources': feeds.URLS}
    known = defaultdict(set)
    candidates = defaultdict(lambda: defaultdict(set))
    for row in models:
        key = identity(row)
        release = row.get('release') or index.get(entry(row)) or archived.get(entry(row), {}).get('release')
        if key and release:
            known[key].add(release['date'])
        if key:
            for source, values in lookup(row, sources, dev).items():
                candidates[key][source].update(values)

    for row in models:
        key = entry(row)
        group = index.get(key)
        model_key = identity(row)
        hits = ({source: sorted(values) for source, values in candidates[model_key].items()}
                if model_key else lookup(row, sources, dev))
        # 已保存的日期不自动改写，包括月份和人工纠错。
        release = row.get('release')
        if release:
            method = 'retained'
        elif group:
            release = {k: group[k] for k in ('date', 'source', 'sourceType') if k in group}
            method = 'reviewed'
        elif key in archived and archived[key]['n'] == row['n'] and 'latest' not in row['id']:
            release = archived[key]['release']
            method = 'archive'
        elif model_key:
            # 无数字名称更容易与常驻别名混淆，必须命中研发方的精确发布事件。
            if not re.search(r'\d', model_key[1]) and not (hits.keys() - feeds.SECONDARY):
                release, method = None, 'needs-official'
            else:
                release, method = automatic(hits, today)
            existing = known[model_key]
            if release and existing and existing != {release['date']}:
                release, method = None, 'conflict'
        else:
            method = 'alias' if 'latest' in row['id'] else 'unmapped'

        record = {'entry': key, 'method': method, 'candidates': hits}
        if not release:
            report['pending'].append(record)
            continue
        if method != 'retained':
            row['release'] = release
            report['added'].append({**record, 'release': release})
        if group and release['date'] != group['date']:
            record['reviewed'] = group['date']
        if 'reviewed' in record or any(not (d.startswith(release['date']) or release['date'].startswith(d))
                                       for values in hits.values() for d in values):
            report['conflicts'].append({**record, 'adopted': release})
    report['summary'] = {
        'dated': sum(bool(m.get('release')) for m in models),
        'added': len(report['added']), 'pending': len(report['pending']),
        'reasons': dict(Counter(item['method'] for item in report['pending'])),
        'conflicts': len(report['conflicts']),
    }
    return report


def update(models, folder=None, dev=None, log=None):
    if dev is None:
        dev = json.loads(catalog_sources.read('dev', folder))
    sources, warnings = feeds.fetch(folder, log)
    archive = ROOT / 'release-archive.json'
    report = reconcile(models, json.loads(EVIDENCE.read_text()), sources, dev,
                       datetime.now(ZoneInfo('Asia/Shanghai')).date(),
                       json.loads(archive.read_text()) if archive.exists() else [])
    report['warnings'] = warnings
    print('发布日期核对', json.dumps(report['summary'], ensure_ascii=False))
    if warnings:
        print('日期来源未能读取，请复核', warnings)
    return report


def save_report(report):
    path = ROOT / 'reference/release-review.json'
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--sources-dir', type=Path, help='只读取本地来源快照')
    args = parser.parse_args()
    path = ROOT / 'data.json'
    data = json.loads(path.read_text())
    report = update(data['models'], args.sources_dir)
    if args.write:
        save_report(report)
        if report['added']:
            path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
