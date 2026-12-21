// 按模型品牌识别研发方，避免把托管平台当作研发方。
const brands = [
  ['OpenAI', /^(openai|gpt|chatgpt|o[134]\b|dall-e|sora)/],
  ['Anthropic', /^(anthropic|claude)/],
  ['Google', /^(google|gemini|gemma|nano banana|imagen|veo)/],
  ['Meta', /^(meta|llama|muse (ember|glimmer))/],
  ['Alibaba', /^(alibaba|qwen|qwq|wan\b)/],
  ['DeepSeek', /^deepseek/], ['xAI', /^(xai|grok)/],
  ['ByteDance', /^(bytedance|doubao|seedance|seedream)/],
  ['Tencent', /^(tencent|hunyuan|hy3)/], ['Baidu', /^(baidu|ernie)/],
  ['Microsoft', /^(microsoft|phi-|mai[- ])/], ['Amazon', /^(amazon|nova\b)/],
  ['NVIDIA', /^(nvidia|nemotron)/], ['Xiaomi', /^(xiaomi|mimo)/],
  ['Moonshot AI', /^(moonshot|kimi)/], ['Z.ai', /^(z\.ai|zhipu|glm)/],
  ['MiniMax', /^minimax/], ['Mistral AI', /^(mistral|codestral|magistral)/]
];
function identity(m) {
  const name = (m.n || m.id).replace(/^[^:]+:\s+/, '').replace(/^(AU|EU|US|Global) /i, '')
    .replace(/( \((global|us|eu|batch|free|fast|tee|india)\)| (Free|Spot|Flex|Latest))+$/gi, '');
  const key = name.toLowerCase().replace(/[\s_-]/g, '');
  return { name, key };
}
function recentModels(snapshots, current, today, exactDate) {
  // 同一 ID 在不同平台可能使用不同展示名。
  const aliases = new Map();
  function resolve(m) {
    const id = m.id.split('/').pop().replace(/:(batch|free)$/, '');
    if (!aliases.has(id)) aliases.set(id, identity(m));
    return aliases.get(id);
  }
  current.models.forEach(resolve);
  const first = new Map();
  for (const snapshot of [...snapshots, { date: today, data: current }]) {
    for (const m of snapshot.data.models) {
      const { key } = resolve(m);
      if (!first.has(key)) first.set(key, snapshot === snapshots[0] ? null : snapshot.date);
    }
  }
  const groups = new Map();
  for (const m of current.models) {
    const { name, key } = resolve(m);
    const brand = brands.find(([, pattern]) => pattern.test((m.n?.split(/:\s+/)[0] || name).toLowerCase()))?.[0];
    const row = groups.get(key) || { name, brand, added: first.get(key), providers: [] };
    if (!row.providers.includes(m.p)) row.providers.push(m.p);
    const date = m.release?.date;
    if (exactDate(date) && date <= today && (!row.released || date < row.released)) {
      row.released = date;
      row.source = m.release.source;
    }
    groups.set(key, row);
  }
  function list(field) {
    const rows = [...groups.values()].filter(row => row[field])
      .sort((a,b) => b[field].localeCompare(a[field]) || a.name.localeCompare(b.name));
    return { featured: rows.filter(row => row.brand).slice(0, 8),
      others: rows.filter(row => !row.brand).slice(0, 8) };
  }
  return { added: list('added'), released: list('released') };
}
module.exports = { recentModels };
