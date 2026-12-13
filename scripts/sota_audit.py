"""从已核实的精确映射生成唯一榜单入口，检查所有平台的旗舰一致性。"""
import argparse
from collections import Counter
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def reconcile(models, groups=None):
    if groups is None:
        groups = json.loads(Path(__file__).with_name('sota-groups.json').read_text())
    index = {m['p'] + ' ' + m['id']: m for m in models}
    if len(index) != len(models):
        raise ValueError('重复入口')
    mapped, aliases, missing, changes = set(), set(), [], []
    for family, rule in groups.items():
        parent = rule.get('listedWith')
        if parent and (parent not in groups or groups[parent].get('listedWith')
                       or rule['developer'] != groups[parent]['developer']):
            raise ValueError('无效的榜单归并：' + family)
        keys = rule['entries']
        if len(set(keys)) != len(keys) or mapped.intersection(keys):
            raise ValueError('重复的旗舰映射：' + family)
        mapped.update(keys)
        aliases.update(k.split(' ', 1)[1].split('/')[-1] for k in keys)
        rows = [index[k] for k in keys if k in index]
        missing.extend(k for k in keys if k not in index)
        if not rows:
            raise ValueError('整组旗舰缺失，请核查替代关系：' + family)
        # 顺序仅决定展示。核实日期、第三方上架日不能决定版本新旧。
        ref = next((x for x in rows if x.get('sota') and x.get('release')), None)
        if not ref:
            raise ValueError('缺少核实依据：' + family)
        # 榜单只收录有专属图标的研发方，目录仍保留所有已核实的旗舰标记。
        brand = rule.get('brand')
        listed = (not parent and brand and brand != 'model'
                  and (ROOT / 'assets' / 'brands' / f'{brand}.svg').is_file())
        for row in rows:
            key = row['p'] + ' ' + row['id']
            marker = row.get('sota') or {}
            if (marker and set(marker['categories']) != set(ref['sota']['categories'])
                    or row.get('release', {}).get('date', ref['release']['date']) != ref['release']['date']):
                raise ValueError('跨平台能力或发布日期冲突，先核查官方来源：' + key)
            updated = dict(marker or ref['sota'])
            updated.pop('display', None)
            if row is rows[0] and listed:
                updated['display'] = {'developer': rule['developer'], 'brand': brand}
            if marker != updated or not row.get('release'):
                changes.append(key)
                row['sota'] = updated
                row.setdefault('release', ref['release'])
    unknown = [k for k, m in index.items() if m.get('sota') and k not in mapped]
    if unknown:
        raise ValueError('存在未归组或已过期的旗舰：' + str(unknown))
    candidates = [k for k, m in index.items() if k not in mapped and m['id'].split('/')[-1] in aliases]
    counts = Counter(m['p'] for m in models if m.get('sota'))
    displayed = sum('display' in m['sota'] for m in models if m.get('sota'))
    return dict(groups=displayed, marked=sum(counts.values()), providers=len(counts),
                by_provider={p: counts[p] for p in sorted({m['p'] for m in models})},
                changed=changes, missing=missing, review=candidates)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    path = ROOT / 'data.json'
    data = json.loads(path.read_text())
    report = reconcile(data['models'])
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if args.write:
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    elif report['changed']:
        raise SystemExit('标记与榜单不同步，核实映射后执行 --write')
