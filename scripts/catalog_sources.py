"""多源目录归并。所有比对均在同一 provider 的精确 ID 下进行。"""
import json
import re
from decimal import Decimal
from math import isfinite
from urllib.request import Request, urlopen

import model_tasks

URLS = {
    'dev': model_tasks.DEV,
    'or': model_tasks.ROUTER,
    'vercel': model_tasks.VERCEL,
    'log': 'https://developers.openai.com/api/docs/changelog',
    'oa': 'https://developers.openai.com/api/docs/models/all',
}
FIELDS = ('ctx', 'in', 'out', 'cr', 'cw')


def read(key, folder, urls=URLS):
    if folder:
        return (folder / key).read_text(encoding='utf-8')
    with urlopen(Request(urls[key], headers={'User-Agent': 'ai-models-catalog-sync/2'}), timeout=45) as r:
        return r.read().decode()


def indexed_source(key, folder):
    rows = json.loads(read(key, folder))['data']
    indexed = {row['id']: row for row in rows}
    if not indexed or len(indexed) != len(rows):
        raise ValueError(f'{key} 来源为空或存在重复 ID，停止写入')
    return indexed


def fetch_gateway(folder):
    rows = indexed_source('vercel', folder)
    if not any(r.get('modalities', {}).get('output') for r in rows.values()):
        raise ValueError('无法识别 Vercel 输出模态')
    return rows


def fetch_models(folder):
    dev = json.loads(read('dev', folder))
    router = indexed_source('or', folder)
    if not all(dev[k]['models'] for k in ('openai', 'openrouter')):
        raise ValueError('models.dev 来源为空')
    if not any(r.get('architecture', {}).get('output_modalities') for r in router.values()):
        raise ValueError('无法识别 OpenRouter 输出模态')
    return dev, router


def fetch(folder, *, log=None):
    dev, router = fetch_models(folder)
    official = set(re.findall(r'href="/api/docs/models/([\w.-]+)/*"', read('oa', folder)))
    if not official:
        raise ValueError('无法识别 OpenAI 目录')
    if log is None:
        log = read('log', folder)
    announcements = set(re.findall(r'>(gpt-[a-z0-9.-]+)</div>', log))
    if not announcements:
        raise ValueError('无法识别 OpenAI 发布日志')
    return dev, router, {**dict.fromkeys(announcements, URLS['log']), **dict.fromkeys(official, URLS['oa'])}


def prices(record, router=False):
    costs = record.get('pricing' if router else 'cost') or {}
    ctx = record.get('context_length') if router else record.get('limit', {}).get('context')
    if type(ctx) is not int or ctx <= 0:
        return None
    keys = (('prompt', 'completion', 'input_cache_read', 'input_cache_write') if router
            else ('input', 'output', 'cache_read', 'cache_write'))
    result = {'ctx': ctx}
    for field, key in zip(FIELDS[1:], keys):
        raw = costs.get(key)
        if raw is None:
            result[field] = None
            continue
        if not re.fullmatch(r'\d+(?:\.\d+)?(?:[eE][+-]?\d+)?', str(raw)):
            return None
        value = float(Decimal(str(raw)) * (1000000 if router else 1))
        if not isfinite(value):
            return None
        result[field] = int(value) if value.is_integer() else value
    return result if None not in (result['in'], result['out']) else None


def merge(pi, previous, dev, router, official):
    report = {'review': [], 'conflicts': [], 'added': [], 'retained': []}
    # 后续补发布日期时不应污染更新前的基线，否则会漏计已补日期的入口。
    extras = {k: dict(v) for k, v in previous.items() if 'source' in v}
    for key, prior in extras.items():
        if key in pi:
            diff = {f: [pi[key].get(f), prior.get(f)] for f in FIELDS if pi[key].get(f) != prior.get(f)}
            if diff:
                report['conflicts'].append([*key, 'Pi / retained', diff])
            pi[key].update(prior)
    candidates = [('openai', i) for i in sorted(official)]
    candidates += [('openrouter', i) for i in router]
    verified = set()
    for (p, i), row in pi.items():
        if p not in dev or p in ('openrouter', 'openai'):
            continue
        other = prices(dev[p]['models'].get(i, {}))
        if other:
            diff = {f: [row.get(f), other[f]] for f in FIELDS if row.get(f) != other[f]}
            if diff:
                report['conflicts'].append([p, i, 'catalog / models.dev', diff])
    for key in candidates:
        p, i = key
        item = dev[p]['models'].get(i)
        remote = router.get(i) if p == 'openrouter' else None
        current = pi.get(key) or extras.get(key)
        values = prices(item) if item and item.get('id') == i else None
        evidence = [URLS['or'] if remote else official[i], URLS['dev']]
        # models.dev 尚未上架时，官方目录可证明同名 OpenRouter 模型身份。
        # 仅采用该平台公布的价格，绝不反推原厂价格。
        if remote and not item and i.startswith('openai/') and i[7:] in official:
            evidence = [URLS['or'], official[i[7:]]]
            values = prices(remote, True)
        if not values:
            if not current:
                report['review'].append([p, i, 'missing data'])
            continue
        if remote:
            actual = prices(remote, True)
            if actual is None or any(actual[f] != values[f] for f in FIELDS[:3]):
                report['conflicts'].append([p, i, 'OpenRouter / models.dev', actual, values])
                continue
            if actual != values:
                report['conflicts'].append([p, i, 'cache: OpenRouter / models.dev', actual, values])
            values = actual
        if current:
            diff = {f: [current.get(f), values[f]] for f in FIELDS if current.get(f) != values[f]}
            if diff:
                report['conflicts'].append([p, i, 'catalog / candidate', diff])
        if key in pi or (current and not current.get('catalogSources')):
            continue
        outputs = (item.get('modalities', {}).get('output') if item else
                   remote.get('architecture', {}).get('output_modalities'))
        if (i.startswith('text-embedding-') or outputs != ['text'] or not re.fullmatch(r'[\w./:-]+', i) or '..' in i
                or (remote and remote.get('architecture', {}).get('output_modalities') != ['text'])):
            report['review'].append([p, i, 'modality or ID'])
            continue
        if current and (current.get('verifiedAt') or current.get('priceNote') or current.get('sota')):
            verified.add(key)
            continue
        link = ('https://openrouter.ai/' if remote else 'https://developers.openai.com/api/docs/models/') + i
        if not remote and official[i] == URLS['log']:
            link = URLS['log']
        row = dict(current or {})
        row.update(p=p, id=i, n=(remote or item)['name'], source=link,
                   catalogSources=evidence, **values)
        extras[key] = row
        verified.add(key)
        if key not in previous:
            report['added'].append([p, i])
    for key, row in extras.items():
        if row.get('catalogSources') and key not in verified and key not in pi:
            report['retained'].append(key)
    # 汇总其余供应商的新候选，避免把不同平台的同名入口或价格直接合并。
    listed = set(candidates)
    for p in sorted({p for p, _ in pi} & dev.keys()):
        for i in sorted(dev[p]['models']):
            if (p, i) not in listed and (p, i) not in pi and (p, i) not in extras:
                report['review'].append([p, i, 'models.dev only'])
    supplements = [v for k, v in extras.items() if k not in pi]
    return supplements, report
