"""第三方公开成绩表。每个条目保留上游原始型号、单位、版本和来源，不读聚合站分数。"""
import csv
import html
import io
import json
import math
import re
from datetime import date
from tempfile import NamedTemporaryFile
from zipfile import ZipFile

EPOCH_ZIP = 'https://epoch.ai/data/benchmark_data.zip'
NYT = 'https://raw.githubusercontent.com/lechmazur/nyt-connections/master/README.md'
BULL = 'https://raw.githubusercontent.com/petergpt/bullshit-benchmark/main/data/v2/latest/leaderboard.csv'
AA = 'https://artificialanalysis.ai/'
VALS = 'https://www.vals.ai/benchmarks/'
COMPASS = 'https://cdn.opencompass.org.cn/assets/lm/data-lm-ability_official.json'
ARENA = 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset'
TAP = 'https://maker.taptap.cn/leaderboard/'
EDITION = '2026-12-15-v6-ds-v41-flash-1214'
MONTH = '2026-12'
SOURCES = {
    'aa': ('Artificial Analysis', AA + 'leaderboards/models'),
    'vals': ('Vals AI', VALS.rstrip('/')),
    'terminal': ('Terminal-Bench', 'https://www.tbench.ai/?version=4.0'),
    'live': ('LiveBench', 'https://livebench.ai/'),
    'epoch': ('Epoch AI', 'https://epoch.ai/benchmarks/use-this-data'),
    'cognition': ('Cognition', 'https://cognition.com/frontiercode'),
    'proximal': ('Proximal Labs', 'https://www.frontierswe.com/'),
    'tap': ('TapTap Maker', TAP + 'index.html?edition=' + EDITION),
    'logic': ('llm2014', 'https://llm2014.github.io/llm_benchmark/'),
    'oc': ('OpenCompass', 'https://rank.opencompass.org.cn/leaderboard/lm'),
    'mazur': ('Lech Mazur', 'https://github.com/lechmazur/nyt-connections#leaderboard-extended-version'),
    'bull': ('BullshitBench', 'https://github.com/petergpt/bullshit-benchmark/blob/main/data/v2/latest/leaderboard.csv'),
    'arena': ('LMArena', ARENA),
}
# 同一任务的各家复跑共享一份权重。保留各自版本、原始量纲和分数。
DOMAINS = {
    'coding': (38, ['aa_terminal', 'terminal', 'tb40', 'coding', 'long_agentic', 'program',
                    'mirror', 'vibe', 'aa_code', 'cognition', 'proximal', 'tap']),
    'reasoning': (19, ['math', 'reasoning', 'logic', 'oc_reason', 'oc_abstract', 'critpt',
                       'chess', 'game', 'mystery', 'science', 'aa_science', 'bio']),
    'office': (19, ['gdp', 'briefcase', 'automation', 'finance', 'harvey', 'aa_harvey',
                    'data_analysis', 'legal', 'tax', 'excel']),
    'knowledge': (14, ['omniscience', 'simpleqa', 'oc_knowledge', 'connections', 'bull', 'mlcr']),
    'arena': (10, ['text', 'webdev']),
}
FAMILIES = {
    'terminal': ['aa_terminal', 'terminal', 'tb40'], 'frontiercode': ['cognition', 'aa_code'],
    'terminal_science': ['science', 'aa_science'], 'harvey': ['harvey', 'aa_harvey'],
    'logic': ['reasoning', 'logic', 'oc_reason'],
}
VALS_TESTS = {
    'terminal': ('terminal-bench-4', '4.0'), 'vibe': ('vibe-code-v1-1-1', '1.1.1'),
    'excel': ('emb-v1-1', '1.1'), 'finance': ('fabv2-1', '2.1'),
    'legal': ('legal_research', '2'), 'tax': ('tax_agent_bench', '1'),
    'program': ('programbench', '1'), 'science': ('terminal-bench-science', '0.1'),
    'mystery': ('mysterymechanism', '1'), 'bio': ('biomysterybench', '1'), 'harvey': ('hlab', '1.1'),
}
EPOCH_TESTS = {
    'math': ('frontiermath_tiers_1_3_v2', 'FrontierMath v2 · Tiers 1–3'),
    'chess': ('chess_puzzles', 'Chess Puzzles'), 'game': ('mystery_game_puzzles', 'Mystery Game Puzzles'),
    'simpleqa': ('simpleqa_verified', 'SimpleQA Verified'), 'mirror': ('mirrorcode', 'MirrorCode'),
}
AA_TESTS = {
    'aa_terminal': ('terminalbench-4-1', 'Terminal-Bench 4.1', '%'),
    'aa_code': ('frontiercode-2-0', 'FrontierCode 2.0', '%'),
    'critpt': ('critpt-v2-hard', 'CritPt v2 Hard', '%'),
    'aa_science': ('terminal-bench-science', 'Terminal-Bench Science', '%'),
    'gdp': ('gdpval-aa-normalized', 'GDPval-AA', 'rating'),
    'briefcase': ('aa-briefcase', 'AA-Briefcase', 'rating'),
    'automation': ('automationbench-aa', 'AutomationBench-AA', '%'),
    'aa_harvey': ('harvey-lab-aa', 'Harvey LAB-AA 1.1', '%'),
    'omniscience': ('omniscience', 'AA-Omniscience v1.1', 'signed'),
    'mlcr': ('mlcr-aa', 'MLCR-AA', '%'),
}


def next_data(page, key):
    # 仅解析页面嵌入的公开 JSON，不执行页面脚本。
    chunks = re.findall(r'self\.__next_f\.push\(\[1,(".*?")\]\)', page)
    data = ''.join(json.loads(chunk) for chunk in chunks)
    return json.JSONDecoder().raw_decode(data.split('"' + key + '":', 1)[1])[0]


def values(rows, unit='%'):
    out = {}
    for version, score in rows:
        if version in out or not version:
            raise ValueError(f'重复或缺失原始型号 {version}')
        n = float(score)
        if not math.isfinite(n) or (unit in ('%', 'signed') and not (-100 if unit == 'signed' else 0) <= n <= 100):
            raise ValueError(f'无效成绩 {version} {n}')
        out[version] = round(n, 8)
    return out


def feed(source, name, rows, *, url=None, unit='%', **kwargs):
    return dict(source=source, name=name, url=url or SOURCES[source][1],
                unit=unit, values=values(rows, unit), **kwargs)


def arena_table(raw, kind):
    import duckdb
    # 使用官方发布的 overall 切片；重名且无法唯一定位的记录不自动选取。
    from collections import Counter
    with NamedTemporaryFile(suffix='.parquet') as tmp, duckdb.connect(':memory:') as db:
        tmp.write(raw)
        tmp.flush()
        table = db.read_parquet(tmp.name)
        rows = table.filter("category = 'overall'").select(
            'model_name, rating, leaderboard_publish_date, vote_count').fetchall()
    dates = {str(r[2]) for r in rows}
    if len(dates) != 1:
        raise ValueError(f'Arena {kind} 需要单次发布的成绩')
    counts = Counter(r[0] for r in rows)
    return feed('arena', 'Arena Text' if kind == 'text' else 'Arena WebDev',
                ((m, v) for m, v, _, votes in rows if counts[m] == 1 and votes > 0),
                unit='rating', date=date.fromisoformat(dates.pop()).isoformat(), versionKey=kind,
                url=ARENA + '/viewer/' + kind + '/latest')


def collect(read):
    def text(key, url=None):
        return read(key + '.html', url or SOURCES[key][1]).decode('utf-8-sig')

    tests = {}
    for key, (slug, version) in VALS_TESTS.items():
        page = text(key, VALS + slug)
        match = re.search(r'props="(\{&quot;benchmarkView&quot;[^"]+)"', page)
        if not match:
            raise ValueError(f'{slug} 未找到公开评测数据')
        view = json.loads(html.unescape(match[1]))['benchmarkView'][1]
        meta = view['metadata'][1]
        scores = view['tasks'][1]['overall'][1]
        if (meta['slug'][1] != slug or meta['version'][1] != version or meta['archived'][1]
                or len(scores) != meta['total_models'][1]):
            raise ValueError(f'{slug} 评测版本或数量变化')
        tests[key] = feed('vals', meta['benchmark'][1],
                          ((k, r[1]['accuracy'][1]) for k, r in scores.items()),
                          url=VALS + slug, date=date.fromisoformat(meta['updated'][1]).isoformat())
    with ZipFile(io.BytesIO(read('epoch.zip', EPOCH_ZIP))) as archive:
        for key, (filename, name) in EPOCH_TESTS.items():
            with archive.open(filename + '.csv') as stream:
                records = csv.DictReader(io.TextIOWrapper(stream, encoding='utf-8-sig'))
                tests[key] = feed('epoch', name, ((r['Model version'], float(r['mean_score'])*100)
                                                  for r in records), file=filename + '.csv')
    markdown = read('nyt.md', NYT).decode()
    tests['connections'] = feed('mazur', 'Extended NYT Connections · 940',
                                re.findall(r'(?m)^\|\d+\|([^|]+)\|([\d.]+)\|940\|\s*$', markdown))

    models = next_data(text('aa'), 'initialModels')
    for key, (metric, name, unit) in AA_TESTS.items():
        # 知识分有负数；等级分和百分数不可混用。空字段不是零分。
        rows = [(m['name'], m['omniscience'] if key == 'omniscience' else m['scores'].get(metric)) for m in models]
        slug = {'critpt':'critpt-v2', 'gdp':'gdpval-aa'}.get(key, metric)
        tests[key] = feed('aa', name, ((k, v * (100 if unit == '%' else 1)) for k, v in rows if v is not None),
                          url=AA + 'evaluations/' + slug, unit=unit)

    tb = json.loads(read('tb40.json', SOURCES['terminal'][1]))
    if tb['leaderboard']['name'] != '4-0-0':
        raise ValueError('Terminal-Bench 官方榜版本不一致')
    trials = []
    for row in tb['rows']:
        m = row['metadata']
        if m.get('is_router') or row['status'] != 'display':
            continue
        run = ' · '.join([m['model_display']['label'], m['agent_display']['label'], m['reasoning_effort']])
        trials.append((run, row['metrics']['accuracy']))
    tests['tb40'] = feed('terminal', 'Terminal-Bench 4.0', trials, date=tb['leaderboard']['updated_at'][:10])
    cog = next_data(text('cog', SOURCES['cognition'][1]), 'payload')
    tests['cognition'] = feed('cognition', 'FrontierCode 2.0',
        ((name + ' · ' + effort, row['main']['new_score'] * 100)
         for name, levels in cog['data'].items() for effort, row in levels.items()))
    entries = next_data(text('fs', SOURCES['proximal'][1]), 'entries')
    tests['proximal'] = feed('proximal', 'FrontierSWE v2 · mean@5',
        ((r['model'], r['overall']) for r in entries['abs']['mean'] if r['harness'] == 'proximus'))
    tap = json.loads(read('tap.json', TAP + 'data/editions/' + EDITION + '.json'))
    if tap['edition']['id'] != EDITION or tap['snapshot_version'] != 1:
        raise ValueError('TapTap 榜单版本变化')
    tests['tap'] = feed('tap', 'TapTap Maker · L2',
        ((' · '.join([r['model'],r['agent'],r['reasoning_effort'] or 'default']), r['l2']['rate']*100)
         for r in tap['main_board']), date=tap['edition']['published_at'])
    logic = SOURCES['logic'][1] + 'data/logic/' + MONTH + '.csv'
    rows = csv.DictReader(io.StringIO(read('llm.csv', logic).decode('utf-8-sig')))
    tests['logic'] = feed('logic', '致知 · ' + MONTH,
        ((r['模型'], r['中位分数']) for r in rows if 'estimated' not in r['模型'].lower()),
        unit='points', url=logic, date=MONTH)
    oc = json.loads(read('opencompass.json', COMPASS))
    updated = oc['globalData']['commonTableMeta']['tableDesc']['zh-CN'][:10]
    for key, metric in [('oc_reason','Reasoning'), ('oc_abstract','Abstraction'), ('oc_knowledge','Knowledge')]:
        tests[key] = feed('oc', 'OpenCompass · ' + metric,
            ((oc['modelBase'][r['key']]['model'], r['Average']) for r in oc[metric + 'Table']),
            date=date.fromisoformat(updated).isoformat(), file='data-lm-ability_official.json')
    bull = csv.DictReader(io.StringIO(read('bull.csv', BULL).decode('utf-8-sig')))
    tests['bull'] = feed('bull', 'BullshitBench v2',
        ((r['model'], float(r['green_rate'])*100) for r in bull if not int(r['error_count'])))
    for kind in ('text','webdev'):
        url = ARENA + '/resolve/main/' + kind + '/latest-00000-of-00001.parquet'
        tests[kind] = arena_table(read(kind + '.parquet', url), kind)
    return tests
