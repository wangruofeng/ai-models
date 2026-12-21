"""从发行日志、模型评测目录读取明确的发布日期，不使用平台上架或更新时间。"""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from html.parser import HTMLParser
from http.client import HTTPException
import json
import re

import catalog_sources

URLS = {
    'dev': catalog_sources.URLS['dev'],
    'log': catalog_sources.URLS['log'],
    'ant': 'https://platform.claude.com/docs/en/release-notes/overview',
    'google': 'https://ai.google.dev/gemini-api/docs/changelog',
    'glm': 'https://docs.z.ai/release-notes/new-released',
    'ds': 'https://api-docs.deepseek.com/updates/',
    'kb': 'https://www.kimi.com/blog/',
    'alirel': 'https://help.aliyun.com/zh/model-studio/newly-released-models',
    'llma': 'https://artificialanalysis.ai/models/releases',
    'llmstats': 'https://llm-stats.com/models',
}
SECONDARY = {'llma', 'llmstats', 'dev'}
# 仅匹配经确认的研发方和命名空间，不把托管平台名称当成研发方。
OWNERS = {
    'openai': ('openai',), 'anthropic': ('anthropic',), 'google': ('google', 'google-ai-ultra'),
    'zai': ('zai', 'zai-org', 'z-ai', 'zai-api', 'zai-api-cn'), 'deepseek': ('deepseek', 'deepseek-ai'),
    'kimi': ('kimi', 'moonshotai', 'moonshotai-cn'), 'alibaba': ('alibaba', 'qwen'),
    'xai': ('xai', 'x-ai'), 'minimax': ('minimax',), 'mistral': ('mistral', 'mistralai'),
    'meta': ('meta', 'meta-llama'), 'nvidia': ('nvidia',), 'cohere': ('cohere',),
}
OWNER = {name: creator for creator, names in OWNERS.items() for name in names}


class Blocks(HTMLParser):
    """保留公告的标题和段落边界，跳过页面脚本及重复的水合数据。"""
    breaks = {'h1', 'h2', 'h3', 'h4', 'article', 'li', 'tr', 'p', 'hr', 'br'}

    def __init__(self):
        super().__init__()
        self.parts = []
        self.hidden = False

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'svg'):
            self.hidden = True
        if tag in self.breaks:
            self.parts.append('\n')

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'svg'):
            self.hidden = False
        if tag in self.breaks:
            self.parts.append('\n')

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data.replace('\n', ' ').replace('\u200b', ''))

    def lines(self, html):
        self.feed(html)
        return [' '.join(s.split()) for s in ''.join(self.parts).splitlines() if s.strip()]


def official(key, html):
    """只识别发行事件，避免在定价、下线和说明文字中匹配被引用的旧模型。"""
    if key == 'google':
        # Gemini 日志内嵌的 Markdown 保留了代码格式的模型 ID。
        for day, body in re.findall(r'(?ms)^## ([A-Z][a-z]+ \d+, \d{4})[^\n]*\n(.*?)(?=^## |\Z)', html):
            launches = re.findall(r'(?m)^\* +(?:Released|Launched) [^\n`]{0,60}`(gemini-[\w.-]+)`', body)
            launches += re.findall(
                r'(?m)^\* +\*\*Gemini [^\n`]{1,60}\(`(gemini-[\w.-]+)`\) generally available \(GA\)\*\*: Released',
                body)
            for model in launches:
                yield 'google', model, datetime.strptime(day, '%B %d, %Y').date().isoformat()
        return
    day = month = None
    lines = Blocks().lines(html)
    for line, following in zip(lines, lines[1:] + ['']):
        if key == 'log':
            if re.fullmatch(r'[A-Z][a-z]+, 20\d\d', line):
                month = datetime.strptime(line, '%B, %Y')
            header = re.match(r'([A-Z][a-z]{2}) (\d+)Feature(gpt-\S+)', line)
            if month and header and header[1] == month.strftime('%b'):
                day = month.replace(day=int(header[2])).date().isoformat()
                badges = header[3].split('v1/')[0]
                for model in re.split(r'(?<=\w)(?=gpt-)', badges):
                    name = model.replace('-', ' ')
                    body = following.lower().replace('-', ' ')
                    if re.match(r'(released |introduced |launched )?' + re.escape(name)
                                + r'(?: is (?:now )?available| to | for |,| and |$)', body):
                        yield 'openai', model, day
        elif key == 'ant':
            if re.fullmatch(r'[A-Z][a-z]+ \d+, 20\d\d', line):
                day = datetime.strptime(line, '%B %d, %Y').date().isoformat()
            match = re.match(r"We[’']ve (?:launched|released) Claude [\w. ]+ \((claude-[a-z0-9.-]+)", line)
            if day and match:
                yield 'anthropic', match[1], day
        elif key == 'ds':
            match = re.fullmatch(r'Date: (20\d\d-\d\d-\d\d)', line)
            launch = re.fullmatch(r'(DeepSeek-[\w.-]+) Release', following)
            if match and launch:
                yield 'deepseek', launch[1].lower(), match[1]
        elif key == 'glm':
            match = re.fullmatch(r'(20\d\d-\d\d-\d\d) (GLM-[\w.-]+)', line)
            if match:
                yield 'zai', match[2].lower(), match[1]
        elif key == 'kb' and re.fullmatch(r'Kimi K[0-9.]+(?: (?:Pro|Thinking|Code))?', line):
            yield 'kimi', line.lower().replace(' ', '-'), following
        elif key == 'alirel' and re.fullmatch(r'20\d\d-\d\d-\d\d', line):
            if re.fullmatch(r'qwen[\d.]+-[\w.-]+', following):
                yield 'alibaba', following, line


def third_party(key, html):
    # 仅解码两个页面公开的 JSON 数组，不执行远程 JS。
    stream = ''.join(json.loads(s) for s in re.findall(r'self\.__next_f\.push\(\[1,(".*?")\]\)', html))
    field = '"releases":' if key == 'llma' else '"initialData":{"llm":{"models":'
    if field not in stream:
        raise ValueError(f'{URLS[key]} 未找到 {field}，请检查发布数据所在页面及字段')
    start = stream.index(field) + len(field)
    rows, _ = json.JSONDecoder().raw_decode(stream, start)
    for row in rows:
        if key == 'llma':
            yield row['creator']['slug'], row['slug'], (row.get('releaseDate') or '')[:10]
        else:
            yield row['organization_id'], row['id'], row.get('release_date')


def fetch(folder=None, log=None):
    """可选网站失效时保留缺口并明确告警。离线模式绝不回退到联网。"""
    def load(key):
        try:
            raw = log if key == 'log' and log is not None else catalog_sources.read(key, folder, URLS)
            records = defaultdict(set)
            for org, model, day in (third_party if key in SECONDARY else official)(key, raw):
                if org and model and day and re.fullmatch(r'20\d\d-\d\d-\d\d', day):
                    records[OWNER.get(org, org), model].add(day)
            if not records:
                raise ValueError('未识别发布日期，请检查页面结构')
            return key, records, None
        except (OSError, HTTPException, ValueError, KeyError, TypeError, AttributeError) as error:
            return key, {}, str(error)

    sources, warnings = {}, {}
    with ThreadPoolExecutor(max_workers=5) as pool:
        for key, rows, error in pool.map(load, [key for key in URLS if key != 'dev']):
            sources[key] = rows
            if error:
                warnings[key] = error
    return sources, warnings
