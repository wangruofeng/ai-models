#!/usr/bin/env python3
"""同步多源模型目录；默认仅预览，--write 才写入。仅使用 Python 标准库。"""
import argparse
from collections import Counter
from datetime import datetime
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

# pi.dev 于 2026-12-22 改版：目录页改为客户端渲染，完整数据在 JSON API。
# 页面仍展示模型总数，同步时用于交叉核对，防止 API 返回不完整数据。
URL = 'https://pi.dev/api/models'
PAGE_URL = 'https://pi.dev/models'
ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / 'scripts'))
import billing
import catalog_sources
import model_tasks
import release_archive
import release_dates
import sota_audit

FIELDS = ['context', 'input', 'output', 'cacheRead', 'cacheWrite']

# DeepSeek 未单独公布缓存写入价。上下文采用官方 /models 文档的精确值。
# Gemini 4 Neon 仅支持隐式缓存、无缓存写入价（priceNote 已人工核实，源站 0 为误标）。
# 条目被源站下架后此处会残留，同步时打印警告提醒清理。
def flash_price_note(provider, model_id):
    """Official Standard rates, with route-specific lifecycle facts."""
    direct = provider == 'google'
    zh = ('Google Gemini API Standard 付费档' if direct else 'Vertex AI Standard Global 付费档')
    en = ('Google Gemini API Standard paid tier' if direct else 'Vertex AI Standard Global paid tier')
    source = ('https://aistudio.google.com/docs/pricing#' +
              ('gemini-3.8-flash' if model_id == 'gemini-3.7-flash' else model_id)
              if direct else 'https://cloud.google.com/model-garden/pricing')
    references = []
    if direct and model_id == 'gemini-3.7-flash':
        zh += '：3.7 已弃用，AI Studio 不可选，API 请求自动转至 3.8；以下为 3.8 费率，不是独立 3.7 定价。'
        en += ': 3.7 is deprecated and unavailable in the AI Studio picker; API requests route to 3.8. These are 3.8 rates, not independent 3.7 pricing.'
        references.append('https://aistudio.google.com/docs/models/gemini-3.7-flash')
    else:
        zh += '：'
        en += ': '
    zh += ('输入／输出（含思考）／缓存读取截至 2026-12-31 为 $0.75/$3.75/$0.075；'
           '2027-01-01 起为 $1.50/$7.50/$0.15（美元／百万 tokens）。目录显示后者；切换时区未明确。')
    en += ('Input/output (including thinking)/cache read: $0.75/$3.75/$0.075 per M tokens through 2026-12-31; '
           '$1.50/$7.50/$0.15 from 2027-01-01. Catalog displays the latter; cutover time zone is unspecified.')
    if not direct:
        zh += ' 非 Global 区域费率另计。'
        en += ' Non-global regional rates differ.'
        if model_id in ('gemini-3.6-flash', 'gemini-3.7-flash'):
            zh += ' Vertex 该型号于 2027-01-28 退役。'
            en += ' This Vertex model retires on 2027-01-28.'
            if model_id == 'gemini-3.6-flash':
                zh += ' 自 2026-11-19 起已限制新建及非活跃项目。'
                en += ' New and inactive projects have been blocked since 2026-11-19.'
            references.append('https://docs.cloud.google.com/gemini/platform/models/gemini/' +
                              model_id.removeprefix('gemini-').replace('.', '-'))
    note = {'zh': zh, 'en': en, 'source': source, 'verifiedAt': '2026-12-31'}
    if references:
        note['references'] = references
    return note


MANUAL_OVERRIDES = {
    ('deepseek', 'deepseek-v4-pro'): {'ctx': 1048576, 'cw': None},
    ('deepseek', 'deepseek-flash'): {'ctx': 1048576, 'cw': None},
    ('google', 'gemini-4-neon'): {'cw': None},
    # Cloudflare AI Gateway official model cards verify cached-input prices.
    # Pro cards list only standard input/output; cache rates are undisclosed.
    ('cloudflare-ai-gateway', 'gpt-4o'): {'cr': 0.625},
    ('cloudflare-ai-gateway', 'gpt-4o-mini'): {'cr': 0.0375},
    ('cloudflare-ai-gateway', 'gpt-5.4-pro'): {'cr': None, 'cw': None},
    ('cloudflare-ai-gateway', 'gpt-5.5-pro'): {'cr': None, 'cw': None},
    # Moonshot international API: default five-minute cache writes are separately billed.
    # The one-hour alternatives are documented in the route-specific priceNote.
    ('moonshotai', 'kimi-k3.1-pro'): {'cw': 2},
    ('moonshotai', 'kimi-k3.1-pro-highspeed'): {'cw': 4},
    ('moonshotai', 'kimi-k3'): {'cw': 3},
    ('moonshotai', 'kimi-k3.2-flash'): {'cw': 0.3, 'priceNote': {
        'zh': '国际 API 缓存写入按默认 5 分钟 TTL：$0.30/百万 tokens；1 小时 TTL：$0.60/百万 tokens。缓存写入单独按 TTL 计费。',
        'en': 'International API cache write: $0.30/M tokens at the default 5-minute TTL; $0.60/M tokens at 1-hour TTL. Cache writes are billed separately by TTL.',
        'source': 'https://platform.kimi.ai/docs/pricing/chat', 'verifiedAt': '2026-12-31',
    }},
    ('moonshotai-cn', 'kimi-k3.2-flash'): {'priceNote': {
        'zh': '中国 API 缓存写入按默认 5 分钟 TTL：¥2/百万 tokens；1 小时 TTL：¥4/百万 tokens。美元栏沿用本入口已归一化的同价普通输入汇率；原币为人民币。',
        'en': 'China API cache write: CNY ¥2/M tokens at the default 5-minute TTL; CNY ¥4/M tokens at 1-hour TTL. USD uses the same route’s normalized regular-input rate (equal CNY price); native currency is CNY.',
        'source': 'https://platform.kimi.com/docs/pricing/chat', 'verifiedAt': '2026-12-31',
    }},
    **{(provider, model_id): {'priceNote': flash_price_note(provider, model_id)}
       for provider in ('google', 'google-vertex')
       for model_id in ('gemini-3.6-flash', 'gemini-3.7-flash', 'gemini-3.8-flash')},
}
def apply_manual_overrides(model):
    key = (model['p'], model['id'])
    model.update(MANUAL_OVERRIDES.get(key, {}))
    if key == ('moonshotai-cn', 'kimi-k3.2-flash'):
        # Official CNY 2/M prices for both regular input and default 5m writes.
        # Pi already converts this precise route's input to USD; reuse that
        # normalization instead of locking the exchange rate or using US price.
        value = model.get('in')
        model['cw'] = value if type(value) in (int, float) and value > 0 else None


SUBSCRIPTION_PROVIDERS = {'zai', 'zai-coding-cn'}

# OpenRouter 路由条目按请求动态计价；JSON API 中这类入口价格为 0，沿用旧版页面的 Varies 标注。
VARIES_OVERRIDES = {('openrouter', 'auto'), ('openrouter', 'openrouter/auto'), ('openrouter', 'openrouter/fusion')}


def load_source(api_text):
    catalog = json.loads(api_text)
    # 空分组（如尚未上架模型的供应商占位）不产生入口，跳过。
    providers = [{'provider': name, 'count': len(models)} for name, models in catalog.items() if models]
    models = []
    for name, entries in catalog.items():
        for model_id, model in entries.items():
            cost = model.get('cost') or {}
            models.append({
                'provider': name, 'id': model_id,
                'name': model.get('name') or model_id,
                'href': f'/models/{name}/{model_id}'.replace(':', '-'),
                'context': model.get('contextWindow'),
                'input': cost.get('input'), 'output': cost.get('output'),
                'cacheRead': cost.get('cacheRead'), 'cacheWrite': cost.get('cacheWrite'),
            })
    return providers, models


def number(value):
    if isinstance(value, (int, float)):
        return value
    value = value.replace(',', '').replace('$', '').strip()
    if value == 'Varies':
        return value
    if value in ('—', '–', '-', 'N/A', ''):
        return None
    if not re.fullmatch(r'\d+(?:\.\d+)?', value):
        raise ValueError(f'无法识别的数值：{value!r}')
    return float(value) if '.' in value else int(value)


def keyed(models):
    result = {(m['p'], m['id']): m for m in models}
    if len(result) != len(models):
        raise ValueError('存在重复 provider/model ID')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--html', type=Path, help='使用本地原始 JSON（pi.dev/api/models 响应），跳过网络请求')
    parser.add_argument('--sources-dir', type=Path, help='离线读取目录和发布日期快照，文件名见 SKILL.md')
    args = parser.parse_args()
    headers = {'User-Agent': 'ai-models-catalog-sync/1.0'}
    if args.html:
        api_text = args.html.read_text()
        expected = None
    else:
        with urlopen(Request(URL, headers=headers), timeout=60) as response:
            api_text = response.read().decode('utf-8')
        with urlopen(Request(PAGE_URL, headers=headers), timeout=60) as response:
            page = response.read().decode('utf-8')
        shown = re.search(r'data-filter-region="filter-bar-results">Show ([\d,]+) models', page)
        if not shown:
            raise ValueError('无法确认源站完整模型总数')
        expected = int(shown[1].replace(',', ''))
    table_providers, table_models = load_source(api_text)
    if expected is None:
        expected = sum(p['count'] for p in table_providers)
    counts = Counter(m['provider'] for m in table_models)
    if not expected or len(table_models) != expected:
        raise ValueError('源站模型总数与提取结果不一致')
    if len(table_providers) != len(counts) or any(counts[p['provider']] != p['count'] for p in table_providers):
        raise ValueError('provider 分组与提取数量不一致')
    if len({p['provider'] for p in table_providers}) != len(table_providers):
        raise ValueError('provider 分组重复')
    old = json.loads((ROOT / 'data.json').read_text())
    previous = keyed(old['models'])
    # pi.dev API 保留原始大小写（如 HF 仓库名），目录沿用旧版页面的小写规范 ID。
    # 同一 provider 下仅大小写不同的 ID 视为同一入口，沿用目录现有写法，
    # 避免 sota、billing、release 等按精确 (provider, id) 保留的字段断链。
    fold = {(p.lower(), i.lower()): (p, i) for p, i in previous}
    for m in table_models:
        canonical = fold.get((m['provider'].lower(), m['id'].lower()))
        if canonical and canonical[1] != m['id']:
            m['id'] = canonical[1]
            m['href'] = f'/models/{canonical[0]}/{canonical[1]}'.replace(':', '-')
    models = []
    for m in table_models:
        values = [m['provider'], m['name'], m['id']]
        if (m['provider'], m['id']) in VARIES_OVERRIDES:
            values += [number(m['context'])] + ['Varies'] * 4
        else:
            values += [number(m[k]) for k in FIELDS]
        models.append(dict(zip(['p', 'n', 'id', 'ctx', 'in', 'out', 'cr', 'cw'], values)))
    source = keyed(models)
    for model in models:
        prior = previous.get((model['p'], model['id']), {})
        for field in ('sota', 'traits', 'imageGeneration', 'release', 'priceNote'):
            if field in prior:
                model[field] = prior[field]
        apply_manual_overrides(model)
        if model['p'] in SUBSCRIPTION_PROVIDERS:
            model.update({'in': None, 'out': None, 'cr': None, 'cw': None})
    stale = MANUAL_OVERRIDES.keys() - source.keys()
    if stale:
        print(f'警告：人工覆盖的条目已不在源站，请清理 MANUAL_OVERRIDES：{sorted(stale)}', file=sys.stderr)
    log = catalog_sources.read('log', args.sources_dir)
    dev, router, official = catalog_sources.fetch(args.sources_dir, log=log)
    supplements, report = catalog_sources.merge(source, previous, dev, router, official)
    report['new_pi'] = sorted(source.keys() - previous.keys())
    print(json.dumps({k: len(v) for k, v in report.items()}, ensure_ascii=False))
    print('新增入口（需核实旗舰定位）：', report['added'] + report['new_pi'])
    print('OpenAI 待核对：', [i for p, i, _ in report['review'] if p == 'openai' and i.startswith('gpt-')])
    if args.write:
        print('核对清单：reference/catalog-review.json')
    providers = [p['provider'] for p in table_providers]
    for model in supplements:
        if model['p'] not in providers:
            providers.append(model['p'])
        index = max((i + 1 for i, m in enumerate(models) if m['p'] == model['p']), default=len(models))
        models.insert(index, model)
    report['sota'] = sota_audit.reconcile(models)
    vercel = catalog_sources.fetch_gateway(args.sources_dir)
    report['billing'] = billing.update(models, feeds={'openrouter': router, 'vercel-ai-gateway': vercel})
    print('计费核查：', report['billing'])
    report['tasks'] = model_tasks.update(models, previous, dev, router,
                                         datetime.now(ZoneInfo('Asia/Shanghai')).date().isoformat(), vercel)
    print('模型任务：', report['tasks'])
    print('旗舰覆盖：', report['sota']['by_provider'])
    print('待核查的同名入口：', report['sota']['review'])
    dates = release_dates.update(models, args.sources_dir, dev, log)
    report['releases'] = {key: dates[key] for key in ('summary', 'warnings')}
    current = keyed(models)
    counts = Counter(m['p'] for m in models)
    data = {'providers': [{'name': p, 'count': counts[p]} for p in providers], 'models': models}
    raw = {'providers': table_providers, 'models': table_models, 'total': expected}
    date = datetime.now(ZoneInfo('Asia/Shanghai')).strftime('%Y-%m-%d')
    readme_path = ROOT / 'README.md'
    readme = readme_path.read_text()
    note = f'最近同步：{date}。pi.dev/models 源站共 {expected} 个模型，另合并 {len(supplements)} 个多源补充条目，合计 {len(models)} 个模型入口、{len(providers)} 个供应商入口。同一型号在不同供应商或套餐下分别计数。'
    readme, replacements = re.subn(r'(?m)^## 数据\n\n最近同步：[^\n]*$', f'## 数据\n\n{note}', readme)
    if replacements != 1:
        raise ValueError('README 的「数据」章节需要且只能有一条同步摘要')
    summary = {'source': expected, 'supplements': len(supplements), 'total': len(models), 'providers': len(providers),
               'added': len(current.keys() - previous.keys()), 'removed': len(previous.keys() - current.keys()),
               'updated': sum(current[k] != previous[k] for k in current.keys() & previous.keys()), 'written': args.write}
    if args.write:
        release_archive.update(old['models'], models)
        release_dates.save_report(dates)
        (ROOT / 'data.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
        (ROOT / 'reference').mkdir(exist_ok=True)
        (ROOT / 'reference/pi-models-data.json').write_text(json.dumps(raw, ensure_ascii=False, indent=2) + '\n')
        (ROOT / 'reference/catalog-review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
        readme_path.write_text(readme)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError) as error:
        raise SystemExit(f'更新失败：{error}')
