"""导入多方独立成绩及 LiveBench 2.0 原榜，不改写目录或 SOTA。"""
import argparse
import csv
import io
import json
from pathlib import Path
from datetime import date, datetime
from zoneinfo import ZoneInfo
from math import isfinite
from subprocess import check_output
from benchmark_sources import add_benchmarks

ROOT = Path(__file__).resolve().parents[1]
RELEASE = '2026-12-16'
SOURCE = 'https://livebench.ai/data/' + RELEASE.replace('-', '') + '/'
SUITES = ['Long Agentic', 'Coding', 'Reasoning', 'Research', 'Data Analysis', 'Browser', 'Design']

# 按该版原榜核对显示名、研发方与推理档位。新增 ID 需先人工确认，不能套用相邻版本。
MODELS = {
    'claude-fable-5.2': ('Claude Fable 5.2', 'Anthropic', 'xhigh'),
    'claude-haiku-5.5': ('Claude Haiku 5.5', 'Anthropic', 'max'),
    'claude-opus-5.5': ('Claude Opus 5.5', 'Anthropic', 'max'),
    'claude-opus-5.6': ('Claude Opus 5.6', 'Anthropic', 'max'),
    'claude-sonnet-5.5': ('Claude Sonnet 5.5', 'Anthropic', 'max'),
    'claude-sonnet-5.6': ('Claude Sonnet 5.6', 'Anthropic', 'max'),
    'deepseek-v4.1-flash-1017': ('DeepSeek V4.1 Flash 1017', 'DeepSeek', 'max'),
    'deepseek-v4.1-flash-1214': ('DeepSeek V4.1 Flash 1214', 'DeepSeek', 'max'),
    'ergo-1.0': ('Ergo 1.0', 'Amazon', 'max'),
    'gemini-4-carbon': ('Gemini 4 Carbon', 'Google', 'high'),
    'gemini-4-hydrogen': ('Gemini 4 Hydrogen', 'Google', 'xhigh'),
    'gemini-4-neon': ('Gemini 4 Neon', 'Google', 'xhigh'),
    'gemini-helium': ('Gemini Helium', 'Google', 'xhigh'),
    'glm-5.3-flash': ('GLM-5.3 Flash', 'Z.AI', 'max'),
    'glm-5.4': ('GLM-5.4', 'Z.AI', 'max'),
    'gpt-6-luna': ('GPT-6 Luna', 'OpenAI', 'max'),
    'gpt-6.1-terra': ('GPT-6.1 Terra', 'OpenAI', 'max'),
    'gpt-6.2-sol': ('GPT-6.2 Sol', 'OpenAI', 'max'),
    'gpt-6.3-astra': ('GPT-6.3 Astra', 'OpenAI', 'max'),
    'grok-4.7': ('Grok 4.7', 'xAI', 'xhigh'),
    'inkling-2-mini': ('Inkling 2 Mini', 'Thinking Machines', 'xhigh'),
    'inkling-2-small': ('Inkling 2 Small', 'Thinking Machines', 'xhigh'),
    'kimi-k3.1-pro': ('Kimi K3.1 Pro', 'Moonshot AI', 'max'),
    'mimo-v2.6-pro': ('MiMo V2.6 Pro', 'Xiaomi', 'high'),
    'minimax-m3.1-flash': ('MiniMax M3.1 Flash', 'MiniMax', 'max'),
    'minimax-m4': ('MiniMax M4', 'MiniMax', 'max'),
    'mistral-5-flash': ('Mistral 5 Flash (Preview)', 'Mistral AI', 'max'),
    'mistral-5-nano': ('Mistral 5 Nano (Preview)', 'Mistral AI', 'max'),
    'mistral-large-4-0': ('Mistral Large 4 1029', 'Mistral AI', 'high'),
    'muse-ember-1.1': ('Muse Ember 1.1', 'Meta', 'max'),
    'muse-spark-1.3': ('Muse Spark 1.3', 'Meta', 'max'),
    'muse-wonder-1.0': ('Muse Wonder 1.0', 'Meta', 'max'),
    'nemotron-super-vl-3.5-nvfp4': ('Nemotron 3.5 Super VL (NVFP4)', 'NVIDIA', 'max'),
    'nemotron-super-vl-3.5': ('Nemotron 3.5 Super VL', 'NVIDIA', 'max'),
    'qwen4-35b-a3b': ('Qwen4-35B-A3B', 'Alibaba', 'max'),
    'qwen4-max': ('Qwen4-Max', 'Alibaba', 'xhigh'),
}

# 原榜与目录 ID 不同的型号。无对应精度的入口不跳转。
CATALOG_IDS = {
    'claude-fable-5.2': 'claude-fable-5-2',
    'claude-haiku-5.5': 'claude-haiku-5-5',
    'claude-opus-5.5': 'claude-opus-5-5',
    'claude-opus-5.6': 'claude-opus-5-6',
    'claude-sonnet-5.5': 'claude-sonnet-5-5',
    'claude-sonnet-5.6': 'claude-sonnet-5-6',
    'ergo-1.0': 'amazon/ergo-1.0',
    'inkling-2-mini': 'thinkingmachines/inkling-2-mini',
    'mistral-large-4-0': 'mistral-large-4',
    'nemotron-super-vl-3.5-nvfp4': None,
    'nemotron-super-vl-3.5': 'nvidia/nvidia-nemotron-3.5-super-vl-120b-a12b-bf16',
    'qwen4-35b-a3b': 'qwen/qwen4-35b-a3b',
}

# 价格只读指定渠道的精确 ID，不在不同地区、套餐或临时优惠中自动挑最低价。
DIRECT = {
    'Anthropic': 'anthropic', 'Google': 'google', 'OpenAI': 'openai', 'xAI': 'xai',
    'Xiaomi': 'xiaomi', 'Meta': 'meta', 'Moonshot AI': 'moonshotai', 'MiniMax': 'minimax',
    'Mistral AI': 'mistral', 'Z.AI': 'zai-api', 'NVIDIA': 'huggingface',
}
ROUTED = {
    'deepseek-v4.1-flash-1017': 'deepseek/deepseek-v4.1-flash-1017',
    'deepseek-v4.1-flash-1214': 'deepseek/deepseek-v4.1-flash-1214',
    'ergo-1.0': 'amazon/ergo-1.0',
    'glm-5.4': 'z-ai/glm-5.4',
    'inkling-2-mini': 'thinkingmachines/inkling-2-mini',
    'inkling-2-small': 'thinkingmachines/inkling-2-small',
    'qwen4-35b-a3b': 'qwen/qwen4-35b-a3b',
    'qwen4-max': 'qwen/qwen4-max',
}
# 榜单筛选按研发方及该版 LiveBench 的 Open weights 标记，独立于目录 traits。
CHINESE_DEVELOPERS = {'DeepSeek', 'Alibaba', 'MiniMax', 'Xiaomi', 'Moonshot AI', 'Z.AI'}
OPEN_WEIGHTS = {
    'deepseek-v4.1-flash-1017', 'deepseek-v4.1-flash-1214', 'ergo-1.0', 'glm-5.3-flash',
    'inkling-2-mini', 'inkling-2-small', 'kimi-k3.1-pro', 'mimo-v2.6-pro', 'minimax-m3.1-flash',
    'minimax-m4', 'mistral-5-flash', 'mistral-5-nano', 'mistral-large-4-0',
    'nemotron-super-vl-3.5-nvfp4', 'nemotron-super-vl-3.5', 'qwen4-35b-a3b',
}


def score(value, *, part=None):
    number = float(value)
    # 该版本 breakdown.json 的实测值，保留原值，不以 100 封顶。
    if (part == ('gpt-6.3-astra', 'Performance Optimisation') and number == 104.9) or (
            part == ('claude-opus-5.6', 'Performance Optimisation') and number == 109.7):
        return number
    if not 0 <= number <= 100 or round(number, 1) != number:
        raise ValueError(f'分数异常 {value}')
    return number


def build(table, categories, breakdown):
    rows = list(csv.DictReader(io.StringIO(table)))
    ids = {row['model'] for row in rows}
    if len(rows) != len(ids) or ids != MODELS.keys():
        raise ValueError(f'存在重复或未经复核的模型变更 {ids ^ MODELS.keys()}')
    if set(categories) != {*SUITES, '_overall_weights'} or set(breakdown) != set(SUITES):
        raise ValueError('评测维度有变更，需重新核对')
    weights = categories['_overall_weights']
    if weights != {'Long Agentic': 2, 'Coding': 1.5, 'Design': 1.5}:
        raise ValueError('权重有变更，需重新核对计分说明')
    suites = []
    for name in SUITES:
        key, = categories[name]
        group = breakdown[name]
        parts = [{'name': p['name'], 'tasks': p['tasks']} for p in group['parts']]
        if group['models'].keys() != ids or not parts or any(p['tasks'] <= 0 for p in parts):
            raise ValueError(f'{name} 缺少任务或模型')
        suites.append(dict(id=key, name=name, weight=weights.get(name, 1), parts=parts))

    models = []
    for row in rows:
        mid = row['model']
        name, developer, effort = MODELS[mid]
        scores, details = {}, {}
        for suite in suites:
            key = suite['id']
            scores[key] = score(row[key])
            values = breakdown[suite['name']]['models'][mid]['scores']
            details[key] = [score(values[p['name']], part=(mid, p['name'])) for p in suite['parts']]
        catalog_id = CATALOG_IDS.get(mid, mid)
        price = None
        if catalog_id:
            price = (['openrouter', ROUTED[mid]] if mid in ROUTED else [DIRECT[developer], catalog_id])
        models.append(dict(id=mid, name=name, developer=developer, effort=effort,
                           catalogId=catalog_id, priceKey=price, china=developer in CHINESE_DEVELOPERS,
                           openWeights=mid in OPEN_WEIGHTS, scores=scores, details=details))
    return dict(release=RELEASE, source=SOURCE, suites=suites, models=models)


def fetch(name, url):
    if name == 'tb40.json':
        return check_output(['node', str(ROOT / 'scripts/read-terminal-board.cjs'), url], timeout=60)
    return check_output(['curl', '-fsSL', '--compressed', '--retry', '2', '--max-time', '45', url])


def snapshot(read, checked, review=None):
    def live(name):
        return read(name, SOURCE + name).decode('utf-8-sig')

    board = build(live('table.csv'), json.loads(live('categories.json')), json.loads(live('breakdown.json')))
    add_benchmarks(board, read, checked.isoformat(), review)
    fx = json.loads(read('fx.json', 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY'))
    rate = float(fx['rates']['CNY'])
    age = (checked - date.fromisoformat(fx['date'])).days
    if fx['base'] != 'USD' or fx.get('amount', 1) != 1 or not isfinite(rate) or rate <= 0 or not 0 <= age <= 7:
        raise ValueError('请复核 Frankfurter 美元兑人民币的基准、报价和日期')
    board['fx'] = {'date': fx['date'], 'rate': rate}
    print('LiveBench', RELEASE, len(board['models']), '款模型', len(board['suites']), '项评测',
          sum(p['tasks'] for s in board['suites'] for p in s['parts']), '项任务')
    return board


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sources-dir', type=Path, help='离线读取原版文件')
    parser.add_argument('--save-sources', type=Path, help='保留下载文件供离线复现，须使用新目录')
    parser.add_argument('--checked', type=date.fromisoformat, help='来源采集日，回放时使用原日期')
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    if args.sources_dir and not args.checked:
        parser.error('离线回放请用 --checked YYYY-MM-DD 指定来源采集日')

    if args.save_sources:
        if args.sources_dir:
            parser.error('离线回放无需 --save-sources')
        args.save_sources.mkdir(parents=True, exist_ok=False)

    def read(name, url):
        if args.sources_dir:
            return (args.sources_dir / name).read_bytes()
        raw = fetch(name, url)
        if args.save_sources:
            (args.save_sources / name).write_bytes(raw)
        return raw

    board = snapshot(read, args.checked or datetime.now(ZoneInfo('Asia/Shanghai')).date())
    if args.write:
        (ROOT / 'leaderboard.json').write_text(json.dumps(board, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
