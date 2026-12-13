"""按精确供应商和型号归档已离开目录的发布记录。仅重建时读取本地 Git。"""
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / 'release-archive.json'
FIELDS = ('p', 'id', 'n', 'ctx', 'release')


def key(model):
    return model['p'], model['id']


def collect(snapshots, current):
    records = {}
    for models in snapshots:
        for model in models:
            if model.get('release', {}).get('source') and model['release'].get('date'):
                records[key(model)] = {k: model[k] for k in FIELDS}
    for model in current:
        records.pop(key(model), None)
    return [records[k] for k in sorted(records)]


def save(records):
    ARCHIVE.write_text(json.dumps(records, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def update(previous, current):
    archived = json.loads(ARCHIVE.read_text(encoding='utf-8')) if ARCHIVE.exists() else []
    save(collect((archived, previous), current))


def history():
    def git(*args):
        return subprocess.check_output(['git', *args], cwd=ROOT)
    for rev in git('log', '--reverse', '--format=%H', '--', 'data.json').decode().splitlines():
        yield json.loads(git('show', rev + ':data.json'))['models']


if __name__ == '__main__':
    current = json.loads((ROOT / 'data.json').read_text())['models']
    save(collect(history(), current))
