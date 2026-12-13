// 只生成可复制的示例文本，不请求第三方接口，也不读取用户的密钥。
function apiExample(endpoint, model, language) {
  const base = endpoint.baseUrl.replace(/\/+$/, '');
  const responses = endpoint.protocol === 'openai-responses';
  const anthropic = endpoint.protocol === 'anthropic-messages';
  const google = endpoint.protocol === 'google-generative-ai';
  const key = google ? 'GOOGLE_API_KEY' : anthropic ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY';
  const path = google ? '/models/' + model + ':generateContent' :
    anthropic ? '/v1/messages' : responses ? '/responses' : '/chat/completions';
  const body = google ? { contents: [{ parts: [{ text: 'Hello!' }] }] } :
    responses ? { model, input: 'Hello!' } :
    { model, ...(anthropic ? { max_tokens: 512 } : {}), messages: [{ role: 'user', content: 'Hello!' }] };
  const auth = google ? 'x-goog-api-key' : anthropic ? 'x-api-key' : 'Authorization';
  const prefix = anthropic || google ? '' : 'Bearer ';
  const version = anthropic ? { 'anthropic-version': '2023-06-01' } : {};
  const json = JSON.stringify;
  const url = json(base + path);
  if (language === 'cURL') {
    const quote = text => "'" + text.replaceAll("'", "'\\''") + "'";
    const headers = Object.entries({ 'Content-Type': 'application/json', ...version })
      .map(([name, value]) => '-H ' + quote(name + ': ' + value));
    return ['curl ' + quote(base + path), ...headers, `-H "${auth}: ${prefix}$${key}"`,
      '--data ' + quote(json(body, null, 2))].join(' \\\n  ');
  }
  if (language === 'JavaScript') {
    return `const response = await fetch(${url}, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    ${anthropic ? '"anthropic-version": "2023-06-01",\n    ' : ''}"${auth}": ${prefix ? '"Bearer " + ' : ''}process.env.${key},
  },
  body: JSON.stringify(${json(body, null, 2).replaceAll('\n','\n  ')}),
})

console.log(await response.json())`;
  }
  if (!anthropic && !google) {
    return `from openai import OpenAI

client = OpenAI(base_url=${json(base)})

response = client.${responses ? 'responses' : 'chat.completions'}.create(
    model=${json(model)},
    ${responses ? 'input="Hello!"' : 'messages=' + json(body.messages)}
)
print(response.${responses ? 'output_text' : 'choices[0].message.content'})`;
  }
  return `import os
import requests

response = requests.post(
    ${url},
    headers={
        "${auth}": os.environ["${key}"],${anthropic ? '\n        "anthropic-version": "2023-06-01",' : ''}
    },
    json=${json(body)},
    timeout=60,
)
response.raise_for_status()
print(response.json())`;
}
