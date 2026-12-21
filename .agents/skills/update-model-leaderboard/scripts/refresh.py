"""预览榜单，保存可离线复核的原始响应，仅写入通过测试的同一份候选数据。"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from datetime import date, datetime
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(ROOT / 'scripts'))
import import_livebench as live
import ranking_feeds as feeds

BOARD = ROOT / 'leaderboard.json'
CATALOG = ROOT / 'data.json'


def encode(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2) + '\n').encode()


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def editions(read):
    """核对三个有独立期次索引的榜单，防止固定链接仍能访问但数据已经换期。"""
    home = feeds.SOURCES['live'][1]
    page = read('live.html', home).decode()
    main, = re.findall(r'src="\.?/(static/js/main\.[\w.-]+\.js)"', page)
    bundle = read('live.js', home + main).decode()
    releases, = re.findall(r'\["20\d{6}"(?:,"20\d{6}")+\]', bundle)
    release = datetime.strptime(max(json.loads(releases)), '%Y%m%d').date().isoformat()
    tap = json.loads(read('tap-latest.json', feeds.TAP + 'data/latest.json'))['latest']
    logic = json.loads(read('llm.json', feeds.SOURCES['logic'][1] + 'data/datasets.json'))
    month = max(row['reportDate'] for row in logic['datasets'] if row['category'] == 'logic'
                and row['csv'] == 'data/logic/' + row['reportDate'] + '.csv')
    current = {'LiveBench': live.RELEASE, 'TapTap': feeds.EDITION, 'llm2014': feeds.MONTH}
    newest = {'LiveBench': release, 'TapTap': tap, 'llm2014': month}
    print('来源版本', newest)
    if current != newest:
        raise ValueError(f'来源换期，请核对适配后重新采集。当前配置 {current}，官方索引 {newest}')
    read('notes.json', live.SOURCE + 'notes.json')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--replay', type=Path, help='离线复用预览目录，可在复核映射后重建预览')
    parser.add_argument('--write', action='store_true', help='复算并写入已预览的同一批数据')
    args = parser.parse_args()
    if args.write and not args.replay:
        parser.error('写入时请用 --replay 指定已复核的预览目录')
    now = datetime.now(ZoneInfo('Asia/Shanghai'))
    folder = args.replay.resolve() if args.replay else ROOT / 'reference' / now.strftime('ranking-%Y%m%d-%H%M%S-%f')
    manifest = folder / 'run.json'
    if args.replay:
        run = json.loads(manifest.read_bytes())
    else:
        folder.mkdir(parents=True, exist_ok=False)
        run = {'checked': now.date().isoformat(), 'files': {}}
    print('快照目录', folder, flush=True)
    checked = date.fromisoformat(run['checked'])
    state = {'previous': digest(BOARD.read_bytes()), 'catalog': digest(CATALOG.read_bytes())}

    def read(name, url):
        path = folder / name
        if args.replay:
            raw = path.read_bytes()
            if run['files'].get(name) != {'url': url, 'sha256': digest(raw)}:
                raise ValueError(f'{name} 内容或来源发生变化，请重新采集')
        else:
            print('采集', name, url, flush=True)
            raw = live.fetch(name, url)
            path.write_bytes(raw)
            run['files'][name] = {'url': url, 'sha256': digest(raw)}
            manifest.write_bytes(encode(run))
        return raw

    def review(tests, aliases):
        unknown = {}
        for key, test in tests.items():
            source = test.get('versionKey', test['source'])
            for name in sorted(test['values'].keys() - aliases[source].keys()):
                unknown.setdefault(source, {}).setdefault(name, []).append(key)
        (folder / 'unmatched.json').write_bytes(encode(unknown))

    editions(read)
    board = live.snapshot(read, checked, review)
    candidate = folder / 'candidate.json'
    payload = encode(board)
    state['candidate'] = digest(payload)
    if args.write:
        if run.get('preview') != state or candidate.read_bytes() != payload:
            raise ValueError('榜单、目录或候选结果已变化。先用 --replay 重新预览，再核对差异')
        if checked < date.fromisoformat(json.loads(BOARD.read_bytes())['benchmarking']['checked']):
            raise ValueError('该批次早于现有榜单，请使用新采集的数据')
    else:
        candidate.write_bytes(payload)
    subprocess.run(['node', '--test', 'scripts/benchmarking.test.cjs'], cwd=ROOT, check=True,
                   env={**os.environ, 'LEADERBOARD_CANDIDATE': str(candidate)})
    subprocess.run(['node', str(HERE / 'report.cjs'), str(folder)], cwd=ROOT, check=True)
    if not args.write:
        run['preview'] = state
        manifest.write_bytes(encode(run))
        print('预览通过。复核 report.json 和 unmatched.json 后可追加 --replay', folder, '--write')
        return
    if state['previous'] != digest(BOARD.read_bytes()) or state['catalog'] != digest(CATALOG.read_bytes()):
        raise ValueError('校验期间榜单或价格目录发生变化，请重新预览')
    if state['candidate'] == state['previous']:
        print('校验通过，榜单文件无变化')
        return
    (folder / 'previous.json').write_bytes(BOARD.read_bytes())
    # 在项目所在的文件系统内原子替换，保留复核过的候选和上一个版本。
    from tempfile import NamedTemporaryFile
    with NamedTemporaryFile(dir=ROOT, suffix='.tmp', delete=False) as stream:
        stream.write(payload)
        tmp = Path(stream.name)
    try:
        tmp.chmod(BOARD.stat().st_mode & 0o777)
        tmp.replace(BOARD)
    finally:
        tmp.unlink(missing_ok=True)
    print('榜单快照已更新', BOARD)


if __name__ == '__main__':
    main()
