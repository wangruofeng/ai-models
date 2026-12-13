"""按渠道匹配任务证据。专用接口优先，模态和编程旗舰各自只证明部分能力。"""
from collections import Counter, defaultdict
import json
from pathlib import Path
import re

DEV = 'https://models.dev/api.json'
ROUTER = 'https://openrouter.ai/api/v1/models'
VERCEL = 'https://ai-gateway.vercel.sh/v1/models'
ARK = 'https://docs.volcengine.com/docs/ark/'
REVIEW_DATE = '2026-12-13'

# 只转换已核对的渠道名。Coding Plan 与按量 API 分开。
CHANNELS = {
    'vercel-ai-gateway': 'vercel', 'fireworks': 'fireworks-ai', 'together': 'togetherai',
    'zai-api-cn': 'zhipuai', 'zai-api': 'zai', 'zai': 'zai-coding-plan',
    'zai-coding-cn': 'zhipuai-coding-plan', 'ant-ling': 'bailing',
    'kimi-coding': 'kimi-code-plan-global', 'qwen-token-plan': 'alibaba-token-plan',
    'qwen-token-plan-cn': 'alibaba-token-plan-cn',
}
# Pi 在这些渠道将上游 ID 转为小写。冲突时只接受完整精确匹配。
FOLDED = {'huggingface', 'together', 'baseten', 'minimax', 'minimax-cn', 'ant-ling',
          'qwen-token-plan', 'qwen-token-plan-cn'}
ZAI = {
    'glm-asr-2512': ('asr', 'audio', 'text'),
    'glm-tts': ('tts', 'text', 'audio'),
    'glm-tts-clone': ('voice-cloning', 'audio', 'voice'),
    'glm-ocr': ('ocr', 'image', 'text'),
    'cogvideox-3': ('video-generation', 'text image', 'video'),
    'embedding-2': ('embedding', 'text', 'vector'),
    'embedding-3': ('embedding', 'text', 'vector'),
    'rerank': ('rerank', 'text', 'score'),
}
SEED = {
    'doubao-seed-tts-2.0': ('tts', 'text', 'audio'),
    'doubao-seed-asr-2.0': ('asr', 'audio', 'text'),
    'doubao-seed-translation-250915': ('translation', 'text', 'text'),
    **{key: ('embedding', 'text image', 'vector') for key in (
        'doubao-embedding-vision', 'doubao-embedding-vision-251215', 'doubao-embedding-vision-250615')},
}
VIDEO = {
    'doubao-seedance-2-0-260128', 'doubao-seedance-2-0-fast-260128', 'doubao-seedance-2-0-mini-260615',
    'doubao-seedance-2.0', 'doubao-seedance-2.0-fast', 'doubao-seedance-2.0-mini',
    'doubao-seedance-2-5-260628', 'doubao-seedance-2.5',
}
IMAGE_EDIT = {
    'doubao-seedream-5-5-261028', 'doubao-seedream-5-0-pro-260628', 'doubao-seedream-5-0-flash-260915',
    'doubao-seedream-5-0-260128', 'doubao-seedream-4-5-251128', 'doubao-seedream-4-0-250828',
    'doubao-seedream-5-0-pro', 'doubao-seedream-5.0-flash',
}
GPT_IMAGES = {
    'chatgpt-image-latest', 'gpt-image-1', 'gpt-image-1-mini', 'gpt-image-1.5', 'gpt-image-2',
    'gpt-image-2-2026-04-21', 'gpt-image-2.5-flare', 'gpt-image-2.5-flare-2026-09-08',
    'gpt-image-2.5-sunburst', 'gpt-image-2.5-sunburst-2026-09-08',
    'gpt-image-2.6-sunburst', 'gpt-image-2.6-flare',
}
BANANA = {'google/gemini-nano-banana-2.1', 'google/gemini-nano-banana-2.1:batch',
          'google/gemini-nano-banana-3', 'google/gemini-3-pro-image'}
# 这些端点返回文本或结构化结果，但不接受普通对话请求。
SPECIAL_ROUTER = {
    'tencent/hy-mt2-1.8b': 'translation', 'tencent/hy-mt2-7b': 'translation',
    'tencent/hy-mt2-30b-a3b': 'translation', 'meta-llama/llama-guard-4-12b': 'moderation',
    'inference-net/schematron-v2-small': 'extraction', 'inference-net/schematron-v2-turbo': 'extraction',
    'scaledown/extract': 'extraction', 'scaledown/summarize': 'summarization',
    'scaledown/toolcall:free': 'tool-selection', 'relace/relace-search': 'code-search',
    'relace/relace-apply-3': 'code-editing', 'morph/morph-v3-fast': 'code-editing',
    'morph/morph-v3-large': 'code-editing',
    **dict.fromkeys(['openrouter/auto', 'openrouter/auto-beta', 'openrouter/auto-code',
                     'openrouter/free', 'openrouter/pareto-code', 'typesafe/jev-router'], 'routing'),
}

# 仅检查精确入口的能力描述，不匹配模型名、ID、工具调用或单独的 code 字样。
CODING = re.compile(r'\b(coding|programming|code generation|generat(?:e|es|ing) code|'
                    r'code completion|code model|software (?:engineering|development)|writing code)\b', re.I)
EXCLUDE = re.compile(r"\b(no|not|without|cannot|can.t|unable|unsupported|medical coding|"
                     r"code search|router|moderation|classifier|embedding|transcription)\b", re.I)
NO_CODING = re.compile(r"\b(?:(?:does not support|doesn't support|not for) (?:coding|code generation)|"
                       r"no (?:coding|code generation) support|"
                       r"(?:cannot|can't|unable to) (?:generate|write) code|"
                       r"(?:coding|code generation) (?:is )?(?:not supported|disabled))\b", re.I)


def reviewed():
    rows = defaultdict(list)
    for group in json.loads(Path(__file__).with_name('task-evidence.json').read_text()):
        if 'chatInputs' not in group and group.get('basis') not in ('model', 'family'):
            raise ValueError('任务依据缺少来源类型')
        for p, ids in group['entries'].items():
            for key in ids:
                for old in rows[p, key]:
                    if ('chatInputs' in group and 'chatInputs' in old or
                            set(group.get('tasks', {})).intersection(old.get('tasks', {}))):
                        raise ValueError(f'任务依据重复：{p} {key}')
                rows[p, key].append(group)
    return rows


REVIEW = reviewed()


def channel_rows(dev, p):
    rows = dev.get(CHANNELS.get(p, p), {}).get('models', {})
    if p not in FOLDED:
        return rows
    counts = Counter(k.casefold() for k in rows)
    return {**{k.casefold(): v for k, v in rows.items() if counts[k.casefold()] == 1}, **rows}


def channel_id(p, key):
    if p == 'cloudflare-ai-gateway':
        if key.startswith('claude-'):
            return 'anthropic/' + re.sub(r'-(\d)-(\d)$', r'-\1.\2', key)
        if key.startswith(('gpt-', 'o3', 'o4-')):
            return 'openai/' + key
    return key


def metadata(m, row, remote, today):
    p, key = m['p'], m['id']
    review = REVIEW.get((p, key), [])
    source, date = DEV, today
    modes = row.get('modalities') or {}
    fallback = None
    if remote:
        arch = remote.get('architecture') or {}
        remote_modes = (dict(input=arch.get('input_modalities'), output=arch.get('output_modalities'))
                        if p == 'openrouter' else remote.get('modalities') or {})
        if remote_modes.get('input') or remote_modes.get('output'):
            source = ROUTER if p == 'openrouter' else VERCEL
            modes = remote_modes
    inputs, outputs = modes.get('input') or [], modes.get('output') or []
    if not inputs and not outputs:
        fallback = next((g for g in review if 'chatInputs' in g), None)
        if fallback:
            inputs, outputs = fallback['chatInputs'], ['text']
            source, date = fallback['source'], fallback['verifiedAt']

    # 网关明确列出的支持项优先，避免引入上游模型有、该接口未提供的能力。
    flags = [('reasoning', 'reasoning', 'reasoning', 'reasoning'), ('tools', 'tool_call', 'tools', 'tool-use'),
             ('structured', 'structured_output', 'structured_outputs', 'structured-output')]
    if isinstance(remote.get('supported_parameters'), list):
        features = [name for name, _, param, _ in flags if param in remote['supported_parameters']]
    elif isinstance(remote.get('tags'), list):
        features = [name for name, _, _, tag in flags if tag in remote['tags']]
    elif fallback:
        features = fallback.get('features', [])
    else:
        features = [name for name, field, _, _ in flags if row.get(field) is True]
    if features:
        m['features'] = features
    else:
        m.pop('features', None)
    return inputs, outputs, source, date


def classify(m, row, remote, today):
    p, key = m['p'], m['id']
    review = REVIEW.get((p, key), [])
    inputs, outputs, source, date = metadata(m, row, remote, today)
    tasks = []

    def add(task, incoming, outgoing, url=None, checked=None, basis=None):
        if any(t['id'] == task for t in tasks):
            return
        path = dict(id=task, inputs=incoming.split(), outputs=outgoing.split(),
                    source=url or source, verifiedAt=checked or date)
        if basis:
            path['basis'] = basis
        tasks.append(path)

    seed = p in ('volcengine', 'volcengine-agent-plan')
    special = ZAI.get(key) if p in ('zai-api', 'zai-api-cn') else SEED.get(key) if seed else None
    router = p == 'openrouter'
    vercel = p == 'vercel-ai-gateway'
    if router and key in ('google/lyria-3-clip-preview', 'google/lyria-3-pro-preview'):
        add('music-generation', 'text image', 'audio', 'https://openrouter.ai/' + key, m.get('verifiedAt'))
    elif special and m.get('source'):
        add(*special, m['source'], m.get('verifiedAt'))
    elif seed and key in VIDEO:
        version = '2-5' if key in ('doubao-seedance-2-5-260628', 'doubao-seedance-2.5') else '2-0'
        url = ARK + 'seedance-' + version + '?lang=zh'
        add('video-generation', 'text image audio video', 'video', url, REVIEW_DATE)
        add('video-editing', 'video', 'video', url, REVIEW_DATE)
    elif seed and key in ('doubao-seedance-1-0-pro-250528', 'doubao-seedance-1-0-pro-fast-251015'):
        add('video-generation', 'text image', 'video', ARK + 'seedance-1-0-pro-pro-fast?lang=zh', REVIEW_DATE)
    elif seed and key in ('doubao-seed3d-2-0-260328', 'hyper3d-gen2-260112', 'hitem3d-2-0-251223'):
        add('3d-generation', 'text image' if key == 'hyper3d-gen2-260112' else 'image', '3d',
            ARK + '3d-generation?lang=zh', REVIEW_DATE)
    elif key == 'ark-code-latest' and p in ('volcengine-coding-plan', 'volcengine-agent-plan') and m.get('source'):
        add('routing', 'text', 'text', m['source'], m.get('verifiedAt'))
    elif router and key == 'auto':
        add('routing', 'text', 'text', 'https://openrouter.ai/openrouter/auto', REVIEW_DATE)
    elif router and key in SPECIAL_ROUTER:
        task = SPECIAL_ROUTER[key]
        # 保留专用接口可处理的附件，不能把它们计到通用的图片/音频理解任务中。
        incoming = ' '.join(dict.fromkeys('document' if mode in ('pdf', 'file') else mode
                                         for mode in inputs if mode in ('text', 'image', 'video', 'audio', 'pdf', 'file')))
        incoming = incoming or 'text'
        add(task, incoming, 'tool' if task == 'tool-selection' else 'text', 'https://openrouter.ai/' + key, REVIEW_DATE)
    elif vercel and key == 'scaledown/toolcall':
        add('tool-selection', 'text', 'tool', VERCEL, REVIEW_DATE)
    elif row.get('family') in ('gpt-oss-safeguard', 'llama-guard'):
        add('moderation', 'text image' if 'image' in inputs else 'text', 'text', DEV, today)
    elif (m.get('imageGeneration') or (router and key in BANANA and 'image' in outputs)
          or (p == 'openai' and key in GPT_IMAGES) or (seed and key in IMAGE_EDIT)):
        url = m.get('source') or (source if 'image' in outputs else
                                  (m.get('sota') or {}).get('source') or 'https://pi.dev/models')
        add('image-generation', 'text', 'image', url, m.get('verifiedAt'))
        if seed and key in IMAGE_EDIT:
            add('image-editing', 'image text', 'image', ARK + 'image-generation-tutorial?lang=zh', REVIEW_DATE)
        elif router and key in BANANA and 'image' in inputs:
            add('image-editing', 'image text', 'image', 'https://openrouter.ai/' + key, today)
        elif p == 'openai' and key in GPT_IMAGES:
            add('image-editing', 'image text', 'image', 'https://developers.openai.com/api/docs/guides/images-vision', REVIEW_DATE)
    elif ((router and key in ('openai/gpt-audio', 'openai/gpt-audio-mini')) or
          (vercel and key == 'spacexai/grok-voice-3.0')) and 'audio' in inputs and 'audio' in outputs:
        add('speech-to-speech', 'audio text', 'audio text')
        add('text-generation', 'text', 'text')
        add('audio-understanding', 'audio', 'text')
    else:
        sota = m.get('sota') or {}
        categories = sota.get('categories', []) if sota.get('source') and sota.get('verifiedAt') else []
        text_path = 'text' in outputs and 'text' in inputs
        if text_path:
            incoming = 'text document' if {'pdf', 'file', 'document'}.intersection(inputs) else 'text'
            add('text-generation', incoming, 'text', basis='modality')
            for mode in ('image', 'video', 'audio'):
                if mode in inputs:
                    add(mode + '-understanding', mode, 'text', basis='modality')
        elif not inputs and not outputs and 'general' in categories:
            add('text-generation', 'text', 'text', sota['source'], sota['verifiedAt'])
        direct = remote.get('description') or ''
        description = row.get('description') or ''
        allows_code = not NO_CODING.search(direct or description)
        if (allows_code and 'coding' in categories and
                (not outputs or 'text' in outputs) and (not inputs or 'text' in inputs)):
            add('code-generation', 'text', 'text', sota['source'], sota['verifiedAt'], 'flagship')
        elif text_path and allows_code:
            # 网关补充描述后仍保留具体型号的原始出处。系列推断继续让位于渠道说明。
            coding = next((g for g in review if 'code-generation' in g.get('tasks', {})), None)
            if coding and coding['basis'] == 'model':
                add('code-generation', 'text', 'text', coding['tasks']['code-generation'],
                    coding['verifiedAt'], 'model')
            elif CODING.search(direct) and not EXCLUDE.search(direct):
                add('code-generation', 'text', 'text', ROUTER if router else VERCEL, today, 'description')
            elif (CODING.search(description) and not EXCLUDE.search(description)
                  and not re.search(r'role[- ]?play', direct, re.I)):
                add('code-generation', 'text', 'text', DEV, today, 'description')
            elif coding:
                add('code-generation', 'text', 'text', coding['tasks']['code-generation'],
                    coding['verifiedAt'], 'family')
        if text_path:
            # 先有渠道的输入输出，再补白名单中的任务。系列资料不扩展接口可接收的模态。
            for group in review:
                for task, url in group.get('tasks', {}).items():
                    if task == 'code-generation':
                        continue
                    required = {'ocr': 'image', 'asr': 'audio'}.get(task, 'text')
                    if required in inputs:
                        add(task, required, 'text', url, group['verifiedAt'], group['basis'])
    return tasks


def update(models, previous, dev, router, today, vercel=None):
    counts, channels = Counter(), {}
    gateways = {'openrouter': router, 'vercel-ai-gateway': vercel or {}}
    for model in models:
        p, key = model['p'], model['id']
        if p not in channels:
            channels[p] = channel_rows(dev, p)
        row = channels[p].get(channel_id(p, key), {})
        remote = gateways.get(p, {}).get(key, {})
        prior = previous.get((p, key), {})
        tasks = classify(model, row, remote, today)
        # 仅来源完全缺席时保留同一入口的历史证据，不让旧标签覆盖已知的模态变化。
        if not tasks and not row and not remote:
            tasks = prior.get('tasks', [])
            if prior.get('features'):
                model['features'] = prior['features']
        if tasks:
            model['tasks'] = tasks
            counts.update({task['id'] for task in tasks})
            if any(task['id'] == 'image-generation' for task in tasks):
                model['imageGeneration'] = True
        else:
            model.pop('tasks', None)
            counts['unknown'] += 1
    return dict(counts)
