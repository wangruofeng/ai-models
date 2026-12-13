"""只刷新当前在库入口的任务和能力。默认预览，--write 写入，--sources-dir 读取离线快照。"""
import argparse
from collections import Counter
from datetime import datetime
import json
from pathlib import Path
from zoneinfo import ZoneInfo

import catalog_sources
import model_tasks

ROOT = Path(__file__).resolve().parents[1]


def refresh(data, folder):
    dev, router = catalog_sources.fetch_models(folder)
    gateway = catalog_sources.fetch_gateway(folder)
    models = data['models']
    previous = {(m['p'], m['id']): m.copy() for m in models}
    if not models or len(models) != len(previous):
        raise ValueError('目录为空或存在重复入口')
    today = datetime.now(ZoneInfo('Asia/Shanghai')).date().isoformat()
    counts = model_tasks.update(models, previous, dev, router, today, gateway)
    changes = sum(m != previous[m['p'], m['id']] for m in models)
    return dict(total=len(models), changed=changes, counts=counts,
                coding=Counter(t.get('basis', 'unspecified') for m in models
                               for t in m.get('tasks', []) if t['id'] == 'code-generation'),
                pending=[[m['p'], m['id']] for m in models if not m.get('tasks')])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sources-dir', type=Path)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    path = ROOT / 'data.json'
    raw = path.read_text()
    data = json.loads(raw)
    report = refresh(data, args.sources_dir)
    print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))
    if args.write and report['changed']:
        if path.read_text() != raw:
            raise SystemExit('目录已被其他任务更新，请重新运行')
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
