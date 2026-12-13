import unittest

from model_tasks import update


class ModelTasks(unittest.TestCase):
    def apply(self, models, dev=None, router=None, previous=None):
        return update(models, previous or {}, dev or {}, router or {}, '2026-12-13')

    def test_provider_exact_match(self):
        rows = [dict(p=p, id='glm-tts', source='https://example.org') for p in ['zai-api-cn', 'other']]
        self.assertEqual(self.apply(rows), {'tts': 1, 'unknown': 1})
        self.assertEqual(rows[0]['tasks'][0]['outputs'], ['audio'])
        self.assertNotIn('tasks', rows[1])

    def test_speech_paths(self):
        rows = [dict(p='zai-api-cn', id=i, source='https://example.org')
                for i in ['glm-tts', 'glm-tts-clone', 'glm-asr-2512']]
        self.assertEqual(self.apply(rows), {'tts': 1, 'voice-cloning': 1, 'asr': 1})
        self.assertEqual(rows[2]['tasks'][0]['inputs'], ['audio'])

    def test_channel_and_sync(self):
        model = dict(p='vercel-ai-gateway', id='abc')
        dev = {'vercel': {'models': {'abc': {'modalities': {'input': ['text', 'video'], 'output': ['text']}}}}}
        expected = {'text-generation': 1, 'video-understanding': 1}
        self.assertEqual(self.apply([model], dev), expected)
        self.assertEqual(self.apply([model], dev), expected)
        self.assertEqual(self.apply([dict(p=model['p'], id=model['id'])],
                                    previous={(model['p'], model['id']): model}), expected)

    def test_music_and_image(self):
        rows = [dict(p='openrouter', id='google/lyria-3-clip-preview'),
                dict(p='openai', id='gpt-image-1', imageGeneration=True)]
        self.assertEqual(self.apply(rows), {'music-generation': 1, 'image-generation': 1, 'image-editing': 1})
        self.assertEqual(rows[0]['tasks'][0]['outputs'], ['audio'])

    def test_code_does_not_require_sota_or_follow_text_alone(self):
        specs = {
            'workhorse': 'For creative writing and agentic coding.',
            'coding-model': 'For writing and chat.',
            'guard': 'Safety classifier for coding requests.',
            'negative': 'Does not support code generation.',
            'vector': 'Embedding model for programming.',
        }
        dev = {'test': {'models': {
            k: dict(description=v, tool_call=True,
                    modalities=dict(input=['text'], output=['vector' if k == 'vector' else 'text']))
            for k, v in specs.items()}}}
        rows = [dict(p='test', id=k) for k in specs]
        self.assertEqual(self.apply(rows, dev)['code-generation'], 1)
        self.assertEqual(rows[0]['tasks'][1]['basis'], 'description')
        self.assertNotIn('tasks', rows[-1])

    def test_provider_names_and_case_collisions(self):
        text = dict(modalities=dict(input=['text'], output=['text']), description='Software engineering')
        models = {'Lab/A': text, 'LAB/B': text, 'Lab/B': text}
        rows = [dict(p='together', id=k) for k in ('lab/a', 'lab/b', 'Lab/B')]
        rows.append(dict(p='cloudflare-ai-gateway', id='claude-haiku-4-5'))
        dev = {'togetherai': {'models': models},
               'cloudflare-ai-gateway': {'models': {'anthropic/claude-haiku-4.5': text}}}
        self.assertEqual(self.apply(rows, dev)['code-generation'], 3)
        self.assertNotIn('tasks', rows[1])

    def test_review_needs_exact_entry_and_compatible_modalities(self):
        rows = [dict(p=p, id='gpt-4o-mini') for p in ('openai', 'other')]
        text = dict(modalities=dict(input=['text'], output=['text']))
        dev = {p: {'models': {'gpt-4o-mini': text}} for p in ('openai', 'other')}
        self.assertEqual(self.apply(rows, dev),
                         {'text-generation': 2, 'translation': 1, 'code-generation': 1})
        paths = {task['id']: task for task in rows[0]['tasks']}
        self.assertEqual(paths['code-generation']['basis'], 'model')
        self.assertIn('gpt-4o-mini-', paths['code-generation']['source'])
        self.assertEqual(paths['translation']['basis'], 'family')
        self.assertEqual([t['id'] for t in rows[1]['tasks']], ['text-generation'])
        text['modalities']['output'] = ['vector']
        self.assertEqual(self.apply(rows, dev, previous={('openai', rows[0]['id']): rows[0].copy()}),
                         {'unknown': 2})
        self.assertNotIn('tasks', rows[0])

    def test_coding_review_distinguishes_versions_and_preserves_sources(self):
        cases = {
            'openai/gpt-4o-mini:batch': ('model', 'gpt-4o-mini-'),
            'openai/gpt-5.2:batch': ('model', 'introducing-gpt-5-2'),
            'openai/gpt-5.2-chat': ('family', 'introducing-gpt-5-2'),
            'qwen/qwen3-vl-30b-a3b-instruct': ('model', 'Qwen3-VL-30B-A3B'),
            'mistralai/ministral-8b-2512': ('family', 'Ministral-3'),
            '~anthropic/claude-haiku-latest': ('family', 'claude.com'),
        }
        rows = [dict(p='openrouter', id=k) for k in cases]
        api = {k: dict(architecture=dict(input_modalities=['text'], output_modalities=['text']))
               for k in cases}
        api['openai/gpt-4o-mini:batch']['description'] = 'For coding and writing.'
        self.apply(rows, router=api)
        for row in rows:
            with self.subTest(model=row['id']):
                basis, url = cases[row['id']]
                path, = [t for t in row['tasks'] if t['id'] == 'code-generation']
                self.assertEqual(path['basis'], basis)
                self.assertIn(url, path['source'])
                self.assertEqual(path['inputs'], ['text'])
                self.assertEqual(path['outputs'], ['text'])

    def test_channel_restrictions_override_coding_reviews(self):
        rows = [dict(p='openrouter', id=k) for k in ('openai/gpt-4o-mini', 'openai/gpt-5.2-chat')]
        api = {m['id']: dict(architecture=dict(input_modalities=['text'], output_modalities=['text']),
                             description='Code generation is disabled on this endpoint.') for m in rows}
        self.assertNotIn('code-generation', self.apply(rows, router=api))
        api['openai/gpt-5.2-chat']['description'] = 'Supports programming.'
        self.assertEqual(self.apply(rows, router=api)['code-generation'], 1)
        self.assertIn('description', [t.get('basis') for t in rows[1]['tasks']])

    def test_dedicated_endpoints_override_generic_chat(self):
        keys = ['tencent/hy-mt2-7b', 'openrouter/auto-code', 'meta-llama/llama-guard-4-12b',
                'relace/relace-apply-3', 'scaledown/toolcall:free']
        rows = [dict(p='openrouter', id=k) for k in keys]
        router = {k: dict(architecture=dict(input_modalities=['text'], output_modalities=['text']),
                          description='Tools for coding.') for k in keys}
        self.assertEqual(self.apply(rows, router=router),
                         {'translation': 1, 'routing': 1, 'moderation': 1, 'code-editing': 1, 'tool-selection': 1})

    def test_gateway_modalities_and_features_win(self):
        model = dict(p='vercel-ai-gateway', id='example', features=['tools'])
        dev = {'vercel': {'models': {'example': dict(tool_call=True, modalities=dict(
            input=['image', 'text', 'audio'], output=['text']))}}}
        gateway = {'example': dict(tags=['structured-output'], modalities=dict(
            input=['text', 'pdf'], output=['text']), description='Code generation')}
        counts = update([model], {}, dev, {}, '2026-12-13', gateway)
        self.assertEqual(counts, {'text-generation': 1, 'code-generation': 1})
        self.assertEqual(model['tasks'][0]['inputs'], ['text', 'document'])
        self.assertEqual(model['features'], ['structured'])

    def test_image_pricing_is_not_editing_evidence(self):
        rows = [dict(p='openai', id='image', imageGeneration=True, imagePricing={'input': 1})]
        self.assertEqual(self.apply(rows), {'image-generation': 1})

    def test_3d_and_video_inputs(self):
        rows = [dict(p='volcengine', id=k) for k in (
            'hyper3d-gen2-260112', 'doubao-seed3d-2-0-260328', 'doubao-seedance-2-5-260628')]
        self.assertEqual(self.apply(rows), {'3d-generation': 2, 'video-generation': 1, 'video-editing': 1})
        self.assertEqual(rows[0]['tasks'][0]['inputs'], ['text', 'image'])
        self.assertEqual(rows[1]['tasks'][0]['inputs'], ['image'])
        self.assertIn('video', rows[2]['tasks'][0]['inputs'])
