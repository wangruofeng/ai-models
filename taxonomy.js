// 任务标识与数据同步脚本共用。每条路径独立匹配，避免拼接不同任务的输入和输出。
const taxonomy = (() => {
  const groups = [
    ['文本与代码', 'Text & code', ['text-generation', 'code-generation', 'translation']],
    ['图像与 3D', 'Images & 3D', ['image-generation', 'image-editing', 'image-understanding', 'ocr', '3d-generation']],
    ['视频', 'Video', ['video-generation', 'video-editing', 'video-understanding']],
    ['语音', 'Speech', ['tts', 'asr', 'voice-cloning', 'speech-to-speech']],
    ['音乐与音频', 'Music & audio', ['music-generation', 'sound-generation', 'audio-understanding']],
    ['向量与检索', 'Retrieval', ['embedding', 'rerank', 'code-search']],
    ['专用接口', 'Specialized', ['code-editing', 'moderation', 'extraction', 'summarization', 'tool-selection', 'routing']]
  ];
  const taskGroups = new Map(groups.flatMap(group => group[2].map(id => [id, group])));
  const names = {
    'text-generation': ['对话与写作', 'Text generation', '对话', '写作', '文本生成', 'chat'],
    'code-generation': ['代码生成', 'Code generation', '编程', '代码', 'coding', '生成代码', '写代码', '代码编写', 'generate code', 'programming'],
    translation: ['翻译', 'Translation', '文本翻译', 'translate'],
    '3d-generation': ['3D 生成', '3D generation', '3d生成', '生成3d'],
    '3d': ['3D 模型', '3D model'], tool: ['工具调用请求', 'Tool call'],
    'code-search': ['代码检索', 'Code search', '代码搜索'],
    'code-editing': ['代码补丁合并', 'Code patching', '代码合并'],
    moderation: ['内容审核', 'Moderation', '安全审核'],
    extraction: ['专用信息抽取', 'Data extraction', '信息抽取'],
    summarization: ['专用摘要', 'Summarization', '摘要'],
    'tool-selection': ['工具选择', 'Tool selection'],
    routing: ['模型路由', 'Model routing', '路由'],
    evidence: ['依据', 'Evidence'], direct: ['排除系列推断', 'Exclude family inferences'],
    flagship: ['编程旗舰资料', 'Coding flagship documentation'],
    family: ['系列推断', 'Inferred from family'], modality: ['输入输出', 'Modalities'],
    description: ['型号说明', 'Model description'], model: ['型号资料', 'Model documentation'],
    'image-generation': ['图片生成', 'Image generation', '生图', '图像生成'],
    'image-editing': ['图片编辑', 'Image editing', '图像编辑'],
    'image-understanding': ['图像理解', 'Image understanding', '图片理解', '识图'],
    ocr: ['文字识别 OCR', 'OCR', '文字识别'],
    'video-generation': ['视频生成', 'Video generation', '生视频', '生成视频'],
    'video-editing': ['视频编辑', 'Video editing'],
    'video-understanding': ['视频理解', 'Video understanding'],
    tts: ['语音合成 TTS', 'Text to speech', '语音合成', '配音', '文字转语音', 'text-to-speech'],
    asr: ['语音识别 ASR', 'Speech recognition', '语音识别', '转写', '语音转文字', 'stt', 'speech-to-text'],
    'voice-cloning': ['声音克隆', 'Voice cloning', '音色复刻', '语音克隆'],
    'speech-to-speech': ['语音对话', 'Voice chat'],
    'music-generation': ['音乐生成', 'Music generation', '生成音乐'],
    'sound-generation': ['音效生成', 'Sound generation', '生成音效'],
    'audio-understanding': ['音频理解', 'Audio understanding'],
    embedding: ['向量化', 'Embedding', '向量', '嵌入'],
    rerank: ['重排序', 'Rerank', '重排'],
    unknown: ['任务待核实', 'Unclassified'],
    text: ['文本', 'Text'], image: ['图片', 'Image'], audio: ['音频', 'Audio'], video: ['视频', 'Video'],
    document: ['文档', 'Document'], vector: ['向量', 'Vector'], score: ['分数', 'Score'], voice: ['音色', 'Voice ID'],
    tasks: ['模型任务', 'Tasks'], inputs: ['输入', 'Input'], outputs: ['输出', 'Output'],
    features: ['能力', 'Features'], reasoning: ['推理', 'Reasoning'], tools: ['工具调用', 'Tool use'],
    structured: ['结构化输出', 'Structured output']
  };
  const keys = ['tasks', 'inputs', 'outputs', 'features', 'evidence'];
  const blank = () => Object.fromEntries(keys.map(key => [key, []]));
  const active = s => keys.some(key => s[key].length);
  const label = id => {
    if (document.documentElement.lang === 'zh-CN') return names[id][0];
    return names[id][1] + (['tts','asr'].includes(id) ? ' ('+id.toUpperCase()+')' : '');
  };
  const aliases = new Map();
  for (const id of [...groups.flatMap(g => g[2]), 'unknown']) {
    for (const word of [id, ...names[id]]) aliases.set(word.toLowerCase(), [id]);
  }
  for (const [words, id, input] of [
    [['文生3d', 'text-to-3d'], '3d-generation', 'text'],
    [['图生3d', 'image-to-3d'], '3d-generation', 'image'],
    [['文生图', 'text-to-image'], 'image-generation', 'text'],
    [['文生视频', 'text-to-video'], 'video-generation', 'text'],
    [['图生视频', 'image-to-video'], 'video-generation', 'image']
  ]) for (const word of words) aliases.set(word, [id, input]);
  const phrases = [...aliases.keys()].filter(word => word.includes(' ')).sort((a,b) => b.length-a.length);
  const tokens = new RegExp('(?:' + phrases.join('|') + ')(?=\\s|$)|\\S+', 'g');
  const included = (path, s) => path.basis !== 'family' || !s?.evidence?.includes('direct');
  function matchingPath(path, s, skip) {
    return included(path, s) && (skip || !s.tasks.length || s.tasks.includes(path.id)) &&
      (!s.inputs.length || s.inputs.some(v => path.inputs.includes(v))) &&
      (!s.outputs.length || s.outputs.some(v => path.outputs.includes(v)));
  }
  function matches(m, s, skip) {
    if (s.features.length && !s.features.some(f => m.features?.includes(f))) return false;
    if (!m.tasks?.length) return !s.inputs.length && !s.outputs.length &&
      (skip || !s.tasks.length || s.tasks.includes('unknown'));
    return m.tasks.some(path => matchingPath(path, s, skip));
  }
  function search(m, word, s) {
    if (word === '生成声音') return m.tasks?.some(t => ['tts','music-generation','sound-generation'].includes(t.id)) || false;
    if (!aliases.has(word)) return null;
    const [id, input] = aliases.get(word);
    if (id === 'unknown') return !m.tasks?.length;
    return m.tasks?.some(t => included(t, s) && t.id === id && (!input || t.inputs.includes(input))) || false;
  }
  function orderedTasks(m, s, query) {
    const terms = query.toLowerCase().match(tokens) || [];
    const searched = terms.map(term => aliases.get(term)?.[0]);
    function priority(path) {
      if (s.tasks.length && matchingPath(path, s)) return 4;
      if (searched.includes(path.id)) return 3;
      if ((s.inputs.length || s.outputs.length) && matchingPath(path, s)) return 2;
      return ['text-generation', 'code-generation'].includes(path.id) ? 1 : 0;
    }
    return (m.tasks || []).filter(path => included(path, s)).sort((a,b) => priority(b) - priority(a));
  }
  const taskLabel = path => label(path.id) + (path.basis === 'family' ? '*' : '');
  const options = blank();
  function init(models, prior, change) {
    const paths = models.flatMap(m => m.tasks || []);
    options.tasks = [...new Set(paths.map(t => t.id)), 'unknown'];
    options.evidence = ['direct'];
    options.features = [...new Set(models.flatMap(m => m.features || []))];
    for (const k of ['inputs','outputs']) options[k] = [...new Set(paths.flatMap(t => t[k]))];
    const restored = blank();
    for (const k of keys) restored[k] = options[k].filter(v => Array.isArray(prior[k]) && prior[k].includes(v));
    if (prior.image === true) restored.tasks = ['image-generation'];
    for (const id of ['task-filter','task-advanced','task-chips']) {
      document.getElementById(id).onclick = e => {
        const target = e.target.closest('[data-facet]');
        if (target && !target.disabled) change(target.dataset.facet, target.dataset.values.split(','));
      };
    }
    return restored;
  }
  function render(models, s) {
    // 每个模型在每个任务和分组中至多计一次，输入输出仍须匹配同一条路径。
    const counts = new Map();
    for (const model of models) {
      if (!matches(model, s, true)) continue;
      const seen = new Set();
      if (!model.tasks?.length) seen.add('unknown');
      for (const path of model.tasks || []) {
        if (!matchingPath(path, s, true)) continue;
        seen.add(path.id);
        seen.add(taskGroups.get(path.id));
      }
      for (const key of seen) counts.set(key, (counts.get(key) || 0) + 1);
    }
    const zh = document.documentElement.lang === 'zh-CN';
    function choice(k, ids, title, group=false) {
      const selected = ids.every(id => s[k].includes(id));
      const key = group ? taskGroups.get(ids[0]) : ids[0];
      const count = k === 'tasks' ? counts.get(key) || 0 : null;
      return '<button type="button" data-facet="'+k+'" data-values="'+ids.join(',')+'" aria-pressed="'+selected+'"'+
        (group ? ' class="task-group"' : '')+(count === 0 && !selected ? ' disabled' : '')+'>'+title+
        (count === null ? '' : '<small>'+count+'</small>')+'</button>';
    }
    function fill(id, html) {
      const root = document.getElementById(id);
      const focus = root.contains(document.activeElement) ? document.activeElement.dataset : null;
      if (root.innerHTML !== html) root.innerHTML = html;
      if (focus?.facet) root.querySelector('[data-facet="'+focus.facet+'"][data-values="'+focus.values+'"]')?.focus({preventScroll:true});
    }
    const summary = document.querySelector('#task-filter summary');
    summary.textContent = label('tasks') + (s.tasks.length ? ' · '+s.tasks.length : '');
    summary.classList.toggle('chosen', !!(s.tasks.length || s.evidence.length));
    const note = zh ? '* 表示根据系列资料推断，详情见模型旁的 ⓘ。' :
      '* Inferred from family documentation. See ⓘ for details.';
    fill('task-filter-panel', '<div class="task-note"><span>'+note+'</span>'+
      choice('evidence',['direct'],label('direct'))+'</div>'+groups.map(g => {
      const ids = g[2].filter(id => options.tasks.includes(id));
      return ids.length ? '<section>'+choice('tasks', ids, g[zh ? 0 : 1], true)+'<div>'+
        ids.map(id => choice('tasks',[id],label(id))).join('')+'</div></section>' : '';
    }).join(''));
    fill('task-advanced', keys.slice(1, -1).map(k => options[k].length ? '<section><strong>'+label(k)+'</strong><div>'+
      options[k].map(id => choice(k,[id],label(id))).join('')+'</div></section>' : '').join('')+
      choice('tasks',['unknown'],label('unknown')));
    fill('task-chips', keys.flatMap(k => s[k].map(v => '<button data-facet="'+k+'" data-values="'+v+'">'+
      (['tasks','evidence'].includes(k) ? '' : label(k)+' · ')+label(v)+' ×</button>')).join(''));
  }
  return {blank, active, matches, init, render, label, search, tokens, orderedTasks, taskLabel};
})();
