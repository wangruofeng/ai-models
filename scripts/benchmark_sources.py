"""用核实过的跨来源型号表合并原始成绩。LiveBench 原榜单独保留。"""
from collections import defaultdict
import json
from pathlib import Path

from ranking_feeds import collect, DOMAINS, FAMILIES, SOURCES

REGISTRY = Path(__file__).with_name('benchmark-models.json')


def add_benchmarks(board, read, checked, review=None):
    registry = json.loads(REGISTRY.read_text(encoding='utf-8'))
    live = {m['id']: m for m in board['models']}
    if not live.keys() <= registry.keys():
        raise ValueError('未核对 LiveBench 新型号')
    keys = [k for _, items in DOMAINS.values() for k in items]
    families = {key: name for name, items in FAMILIES.items() for key in items}
    if len(keys) != len(set(keys)) or sum(w for w, _ in DOMAINS.values()) != 100:
        raise ValueError('评测项目重复或领域权重异常')
    # 每个型号在同一榜上固定一个版本或档位，不能按最高分挑选。
    aliases = defaultdict(dict)
    for mid, model in registry.items():
        for source, name in model['versions'].items():
            if not name or name in aliases[source]:
                raise ValueError(f'{source} 型号映射冲突 {name}')
            aliases[source][name] = mid

    tests = collect(read)
    if review:
        review(tests, aliases)
    matched = defaultdict(set)
    for test in tests.values():
        source = test.get('versionKey', test['source'])
        mapping = aliases[source]
        matched[source].update(mapping.keys() & test['values'].keys())
        test['values'] = {mapping[name]: value for name, value in test['values'].items() if name in mapping}
    for source, mapping in aliases.items():
        missing = mapping.keys() - matched[source]
        if missing:
            raise ValueError(f'{source} 已登记版本缺失，请先核对更名、档位或下架情况 {sorted(missing)}')
    for s in board['suites']:
        key = s['id']
        if key in keys:
            tests[key] = dict(source='live', name='LiveBench 2.0 · ' + s['name'], unit='points',
                              date=board['release'], url='https://livebench.ai/#/release/' + board['release'],
                              values={mid: m['scores'][key] for mid, m in live.items()})
    if set(keys) != tests.keys() or {t['source'] for t in tests.values()} != SOURCES.keys():
        raise ValueError('来源或评测清单不完整')

    # 先合并已核对的原始成绩，再决定能否参加分榜和综合榜。零分仍是有效记录。
    sources, tasks = defaultdict(set), defaultdict(set)
    for key, test in tests.items():
        test['family'] = families.get(key, key)
        for mid in test['values']:
            sources[mid].add(test['source'])
            tasks[mid].add(test['family'])
    anchors = sorted(mid for mid in sources if len(sources[mid]) >= 2 and len(tasks[mid]) >= 4)
    for key, test in tests.items():
        values = test['values']
        sample = [values[mid] for mid in anchors if mid in values]
        print(key, len(values), '款模型，参照样本', len(sample))
        if len(values) < 20 or len(sample) < 10 or len(set(sample)) < 2:
            raise ValueError(f'{key} 有效覆盖或区分度不足')
        if test['source'] == 'live':
            del test['values']  # 直接复用原始记录，其他来源新增的型号不补 LiveBench 分数。

    extra = []
    for mid, row in registry.items():
        if mid in live:
            live[mid]['versions'] = row['versions']
        elif mid in sources:
            extra.append(dict(id=mid, **row))
    board['benchmarking'] = dict(checked=checked, providers=SOURCES, anchors=anchors, tests=tests,
        extra=extra, domains=[dict(id=key, weight=w, tests=keys) for key, (w, keys) in DOMAINS.items()])
    print(len(SOURCES), '个来源', len(tests), '项评测', len(sources), '款候选', len(anchors), '款参照模型')
