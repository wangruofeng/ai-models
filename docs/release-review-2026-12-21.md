# 2026-12-21 发布日期专项复核

本轮以修复 Artificial Analysis 数据源后的目录为基线。计数单位为供应商和完整模型 ID 组成的入口。48 个供应商、1,915 个入口的顺序和价格均不变。

| 范围 | 修正 | 补齐 | 保留 |
| --- | ---: | ---: | ---: |
| 212 个原有来源分歧 | 9 | 0 | 203 |
| 263 个原来缺少日期的入口 | 0 | 96 | 167 |
| 同版本其他渠道 | 2 | 0 | 其余不变 |

## 如何取舍

- [DeepSeek 更新日志](https://api-docs.deepseek.com/updates/)明确写出 12 月 14 日起直连 `deepseek-flash` 指向 1214 版。OpenCode 和 OpenCode Go 的名称也明确标出 1214。固定 1017 版仍为 10 月 17 日，未注明快照的 V4.1 Flash 基础版仍为 9 月 10 日。按不同快照分组，保留同一榜单位置。
- [MiniMax 模型日志](https://platform.minimax.io/docs/release-notes/models)记录 M4 在 12 月 3 日发布。原投资者关系首页未指明版本，改用模型日志。Highspeed 缺少独立依据。
- [Qwen 团队公告](https://qwenlm.github.io/blog/qwen3-coder/)明确首发 480B-A35B-Instruct 的日期为 2025 年 7 月 22 日。同步修正 Amazon Bedrock 的相同版本。Qwen3-Coder-Next 单独按其公告核对。
- Gemini Carbon、Argon 取 Google 首发公告。Gemini 2.5 和 3.1 的正式版取对应稳定 ID 的发布记录，预览版另计。Mistral Large 4 正式版采用厂商列出的 10 月 29 日版本，10 月 6 日为预览版。
- OpenRouter 自研路由只在其官方页面明确给出产品发布日期时登记，日期仅代表路由自身。其他厂商模型不套用 OpenRouter 上架日。火山引擎按官方月报中明确列为新发布或新版本的记录补到月，不从 ID 推算日。
- Sonar 和 Sonar Pro 的原日期仍只有第三方依据，保留 `secondary`。Grok 4.3 的不同目录分别给出 4 月 17 日、4 月 30 日、5 月 6 日，未找到足以裁决的厂商首发公告，继续留空。

## 如何理解冲突数量

脚本保留所有与任一候选来源不同的记录。原 212 条中，8 条修正后不再有差异，204 条仍有来源差异。另有 12 条补齐或联动修正的记录与某个目录不同，所以复跑显示 216 条。下表保留来源差异供复查。此次修改与人工证据表没有日期冲突。

## 修正的 11 个入口

| 供应商和型号 | 原日期 | 采用日期及来源 |
| --- | --- | --- |
| `amazon-bedrock qwen.qwen3-coder-480b-a35b-v1:0` | 2025-07-23 | [2025-07-22](https://qwenlm.github.io/blog/qwen3-coder/) |
| `deepseek deepseek-flash` | 2026-10-17 | [2026-12-14](https://api-docs.deepseek.com/updates/) |
| `huggingface qwen/qwen3-coder-480b-a35b-instruct` | 2025-07-23 | [2025-07-22](https://qwenlm.github.io/blog/qwen3-coder/) |
| `minimax minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) |
| `minimax-cn minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) |
| `opencode deepseek-v4.1-flash` | 2026-10-17 | [2026-12-14](https://api-docs.deepseek.com/updates/) |
| `opencode-go deepseek-v4.1-flash` | 2026-10-17 | [2026-12-14](https://api-docs.deepseek.com/updates/) |
| `opencode-go minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) |
| `openrouter minimax/minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) |
| `openrouter qwen/qwen3-coder` | 2025-07-23 | [2025-07-22](https://qwenlm.github.io/blog/qwen3-coder/) |
| `vercel-ai-gateway minimax/minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) |

## 补齐的 96 个入口

其中 89 个精确到日，7 个仅精确到月。相同来源和日期合并展示。

| 采用日期及来源 | 数量 | 供应商和型号 |
| --- | ---: | --- |
| [2026-12-18](https://www.primeintellect.ai/blog/intellect-4) | 2 | `openrouter prime-intellect/intellect-4`、`openrouter prime-intellect/intellect-4:free` |
| [2026-12-17](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) | 1 | `huggingface mistralai/nemochonk-nano-95b-a7b-preview` |
| [2026-12-17](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview) | 1 | `huggingface mistralai/nemochonk-flash-422b-a24b-preview` |
| [2026-12-17](https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview) | 8 | `mistral mistral-5-flash`、`mistral mistral-5-nano`、`openrouter mistralai/mistral-5-flash`、`openrouter mistralai/mistral-5-nano`、`radius mistral-5-flash`、`radius mistral-5-nano`、`vercel-ai-gateway mistral/mistral-5-flash`、`vercel-ai-gateway mistral/mistral-5-nano` |
| [2026-12-15](https://quiver.ai/blog/introducing-arrow-2-5-and-icons) | 2 | `vercel-ai-gateway quiverai/arrow-2.5`、`vercel-ai-gateway quiverai/arrow-2.5-telos` |
| [2026-12-14](https://api-docs.deepseek.com/updates/) | 28 | `baseten deepseek-ai/deepseek-v4.1-flash-1214`、`baseten deepseek-ai/deepseek-v4.1-flash-1214-fast`、`cloudflare-ai-gateway workers-ai/@cf/deepseek-ai/deepseek-v4.1-flash-1214`、`cloudflare-workers-ai @cf/deepseek-ai/deepseek-v4.1-flash-1214`、`fireworks accounts/fireworks/models/deepseek-v4p1-flash-1214`、`fireworks accounts/fireworks/routers/deepseek-v4p1-flash-1214-us`、`fireworks accounts/fireworks/routers/deepseek-v4p1-flash-1214-flex`、`fireworks accounts/fireworks/routers/deepseek-v4p1-flash-1214-flex-spot`、`fireworks accounts/fireworks/routers/deepseek-v4p1-flash-1214-spot`、`fireworks accounts/fireworks/routers/deepseek-v4p1-flash-1214-us-spot`、`fireworks accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast`、`huggingface deepseek-ai/deepseek-v4.1-flash-1214`、`minimax deepseek-flash`、`minimax-cn deepseek-flash`、`opencode deepseek-v4.1-flash-fast`、`opencode deepseek-v4.1-flash-free`、`opencode deepseek-v4.1-flash-ultra-fast`、`opencode-go deepseek-v4.1-flash-fast`、`openrouter deepseek/deepseek-v4.1-flash-1214`、`openrouter deepseek/deepseek-v4.1-flash-1214:tee`、`qwen-token-plan deepseek-v4.1-flash-1214`、`qwen-token-plan-cn deepseek-v4.1-flash-1214`、`radius deepseek-v4.1-flash-1214`、`together deepseek-ai/deepseek-v4.1-flash-1214`、`together deepseek-ai/deepseek-v4.1-flash-1214-fast`、`together deepseek-ai/deepseek-v4.1-flash-1214-spot`、`vercel-ai-gateway deepseek/deepseek-v4.1-flash-1214`、`vercel-ai-gateway deepseek/deepseek-v4.1-flash-1214-fast` |
| [2026-12-11](https://developers.openai.com/api/docs/changelog) | 4 | `azure gpt-6-luna-healthcare`、`azure gpt-6.1-terra-healthcare`、`azure gpt-6.3-astra-healthcare`、`radius gpt-6.3-astra` |
| [2026-12-08](https://research.meta.ai/blog/muse-ember-1-1) | 1 | `opencode-go muse-ember-1.1` |
| [2026-12-04](https://help.aliyun.com/zh/model-studio/newly-released-models) | 1 | `nvidia qwen/qwen4-35b-a3b` |
| [2026-12-03](https://www.upstage.ai/blog/en/solar-mini-4-5) | 1 | `openrouter upstage/solar-mini-4-5` |
| [2026-12-03](https://platform.minimax.io/docs/release-notes/models) | 1 | `fireworks accounts/fireworks/models/minimax-m4` |
| [2026-12-02](https://docs.subq.ai/using-the-api/release-notes/) | 3 | `opencode subq-savant-1.4-free`、`opencode-go subq-savant-1.4-free`、`vercel-ai-gateway subquadratic/subq-savant-1.4` |
| [2026-11-22](https://developer.ant-ling.com/zh-CN/blogs/lingsante-3.1-air-vl) | 2 | `huggingface inclusionai/lingsante-3.1-air-vl`、`openrouter inclusionai/lingsante-3.1-air-vl` |
| [2026-11-05](https://thinkingmachines.ai/news/inkling-2-small/) | 1 | `cerebras inkling-2-small` |
| [2026-11-05](https://openrouter.ai/openrouter/auto-code) | 1 | `openrouter openrouter/auto-code` |
| [2026-10-23](https://www.kimi.com/code/docs/en/kimi-code/whats-new.html) | 1 | `github-copilot kimi-k3.1-pro` |
| [2026-10-19](https://platform.minimax.io/docs/release-notes/models) | 1 | `fireworks accounts/fireworks/routers/minimax-m3p1-flash-spot` |
| [2026-10-15](https://www.daily.co/blog/phonellm-alpha-2/) | 2 | `cloudflare-ai-gateway workers-ai/@cf/daily-co/phonellm-mini-alpha-2`、`cloudflare-workers-ai @cf/daily-co/phonellm-mini-alpha-2` |
| [2026-10-07](https://www.anthropic.com/claude-haiku-5-5) | 1 | `amazon-bedrock in.anthropic.claude-haiku-5-5` |
| [2026-08-28](https://developer.ant-ling.com/zh-CN/blogs/ling-3.0-flash-fin) | 1 | `vercel-ai-gateway inclusionai/ling-3.0-flash-fin` |
| [2026-08-14](https://z.ai/blog/glm-5.3) | 1 | `openrouter z-ai/glm-5.3:free` |
| [2026-07-17](https://openrouter.ai/openrouter/auto-beta) | 1 | `openrouter openrouter/auto-beta` |
| [2026-07-16](https://www.kimi.com/code/docs/en/kimi-code/whats-new.html) | 1 | `openrouter moonshotai/kimi-k3:tee` |
| [2026-07-06](https://www.tencent.com/zh-hk/tencent-hunyuan-officially-releases-hy3-advancing-agent-capabilities-and-deeper-product-integration/) | 1 | `vercel-ai-gateway tencent/hy3` |
| [2026-07-02](https://www.poolside.ai/blog/introducing-laguna-xs-2-1) | 1 | `nvidia poolside/laguna-xs-2.1` |
| [2026-06-13](https://openrouter.ai/openrouter/fusion) | 1 | `openrouter openrouter/fusion` |
| [2026-04](https://docs.volcengine.com/docs/ark/model-release-announcement?lang=zh) | 2 | `volcengine hyper3d-gen2-260112`、`volcengine hitem3d-2-0-251223` |
| [2026-04-21](https://openrouter.ai/openrouter/pareto-code) | 1 | `openrouter openrouter/pareto-code` |
| [2026-04-16](https://fast.inference.net/blog/schematron-v2/) | 2 | `openrouter inference-net/schematron-v2-turbo`、`openrouter inference-net/schematron-v2-small` |
| [2026-02-01](https://openrouter.ai/openrouter/free) | 1 | `openrouter openrouter/free` |
| [2025-12](https://docs.volcengine.com/docs/ark/model-release-announcement-2025?lang=zh) | 1 | `volcengine doubao-embedding-vision-251215` |
| [2025-12-10](https://docs.bigmodel.cn/cn/update/new-releases) | 2 | `zai-api glm-asr-2512`、`zai-api-cn glm-asr-2512` |
| [2025-12-02](https://docs.mistral.ai/resources/release-notes/2025-12-02-mistral-large-3-and-ministral-3-release) | 1 | `vercel-ai-gateway mistral/ministral-14b` |
| [2025-11](https://docs.volcengine.com/docs/ark/model-release-announcement-2025?lang=zh) | 1 | `volcengine doubao-seedream-4-5-251128` |
| [2025-10](https://docs.volcengine.com/docs/ark/model-release-announcement-2025?lang=zh) | 1 | `volcengine doubao-seedance-1-0-pro-fast-251015` |
| [2025-09](https://docs.volcengine.com/docs/ark/model-release-announcement-2025?lang=zh) | 1 | `volcengine doubao-seed-translation-250915` |
| [2025-07-15](https://docs.bigmodel.cn/cn/update/new-releases) | 2 | `zai-api cogvideox-3`、`zai-api-cn cogvideox-3` |
| [2025-07-03](https://www.tngtech.com/en/about-us/news/release-of-deepseek-tng-r1t2-chimera/) | 1 | `openrouter tngtech/deepseek-r1t2-chimera` |
| [2025-06](https://docs.volcengine.com/docs/ark/model-release-announcement-2025?lang=zh) | 1 | `volcengine doubao-seedance-1-0-pro-250528` |
| [2025-04-28](https://venice.ai/blog/introducing-dolphin-mistral-24b-venice-edition-the-most-uncensored-ai-model-yet) | 1 | `openrouter cognitivecomputations/dolphin-mistral-24b-venice-edition` |
| [2025-04-14](https://github.com/zai-org/GLM-4#readme) | 1 | `zai-api glm-4-32b-0414-128k` |
| [2025-04-14](https://docs.bigmodel.cn/cn/update/new-releases) | 2 | `zai-api-cn glm-4-air-250414`、`zai-api-cn glm-4-flash-250414` |
| [2025-03-13](https://cohere.com/blog/command-a) | 1 | `huggingface coherelabs/c4ai-command-a-03-2025` |
| [2024-12-13](https://cohere.com/blog/command-r7b) | 1 | `huggingface coherelabs/c4ai-command-r7b-12-2024` |
| [2024-10-16](https://mistral.ai/news/ministraux/) | 2 | `vercel-ai-gateway mistral/ministral-3b`、`vercel-ai-gateway mistral/ministral-8b` |
| [2024-08-30](https://docs.cohere.com/v1/changelog/command-gets-refreshed) | 2 | `huggingface coherelabs/c4ai-command-r-08-2024`、`huggingface coherelabs/c4ai-command-r-plus-08-2024` |

## 原有 212 个冲突入口逐项对照

候选列来自同步时的原始数据。dev 为 models.dev，llma 为 Artificial Analysis，llmstats 为 LLM Stats，其他代号见[来源表](../scripts/release_sources.py)。采用日期链接指向证据。

| 供应商和型号 | 原日期 | 采用日期 | 原候选 | 处理 |
| --- | --- | --- | --- | --- |
| `amazon-bedrock global.openai.gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04 | 保留 |
| `amazon-bedrock minimax.minimax-m2.1` | 2025-12-22 | [2025-12-22](https://platform.minimax.io/docs/release-notes/models) | dev 2025-12-23 | 保留 |
| `amazon-bedrock mistral.magistral-small-2509` | 2025-09-17 | [2025-09-17](https://docs.mistral.ai/getting-started/changelog) | dev 2025-09-18 | 保留 |
| `amazon-bedrock openai.gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04 | 保留 |
| `amazon-bedrock qwen.qwen3-32b-v1:0` | 2025-04-29 | [2025-04-29](https://github.com/QwenLM/Qwen3#readme) | dev 2025-04-28 | 保留 |
| `amazon-bedrock qwen.qwen3-coder-next` | 2026-02-02 | [2026-02-02](https://qwen.ai/blog?id=qwen3-coder-next) | dev 2026-02-03 | 保留 |
| `amazon-bedrock us.openai.gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04 | 保留 |
| `anthropic claude-fable-5` | 2026-06-09 | [2026-06-09](https://platform.claude.com/docs/en/release-notes/overview) | dev 2026-06-07,2026-06-09、ant 2026-06-09、llma 2026-06-09、llmstats 2026-06-09 | 保留 |
| `anthropic claude-opus-4-6` | 2026-02-05 | [2026-02-05](https://platform.claude.com/docs/en/release-notes/overview) | dev 2026-02-04、llma 2026-02-05、llmstats 2026-02-05 | 保留 |
| `anthropic claude-opus-4-7` | 2026-04-16 | [2026-04-16](https://platform.claude.com/docs/en/release-notes/overview) | dev 2026-04-14、llma 2026-04-16、llmstats 2026-04-16 | 保留 |
| `anthropic claude-sonnet-5` | 2026-06-30 | [2026-06-30](https://platform.claude.com/docs/en/release-notes/overview) | dev 2026-06-29,2026-06-30、ant 2026-06-30、llma 2026-06-30、llmstats 2026-06-30 | 保留 |
| `azure gpt-5.1` | 2025-11-12 | [2025-11-12](https://openai.com/index/gpt-5-1/) | dev 2025-11-14 | 保留 |
| `azure gpt-5.3-codex` | 2026-02-05 | [2026-02-05](https://openai.com/index/introducing-gpt-5-3-codex/) | dev 2026-02-24 | 保留 |
| `azure gpt-5.5` | 2026-04-23 | [2026-04-23](https://openai.com/index/introducing-gpt-5-5/) | dev 2026-04-24 | 保留 |
| `azure gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04 | 保留 |
| `azure gpt-6.3-astra` | 2026-12-11 | [2026-12-11](https://developers.openai.com/api/docs/changelog) | dev 2026-12-15 | 保留 |
| `deepseek deepseek-flash` | 2026-10-17 | [2026-12-14](https://api-docs.deepseek.com/updates/) | dev 2026-12-14 | 修正 |
| `deepseek deepseek-v4-pro` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | dev 2026-04-24,2026-08-13、llma 2026-08-13 | 保留 |
| `github-copilot gemini-4-carbon` | 2026-10-28 | [2026-10-28](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/) | dev 2026-11-10 | 保留 |
| `github-copilot gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04 | 保留 |
| `google gemini-2.5-flash` | 2025-06-17 | [2025-06-17](https://ai.google.dev/gemini-api/docs/changelog) | dev 2025-06-17、google 2025-06-17、llma 2025-05-20 | 保留 |
| `google gemini-2.5-flash-lite` | 2025-07-22 | [2025-07-22](https://ai.google.dev/gemini-api/docs/changelog) | dev 2025-07-22、google 2025-07-22、llma 2025-06-17 | 保留 |
| `google gemini-2.5-pro` | 2025-06-17 | [2025-06-17](https://ai.google.dev/gemini-api/docs/changelog) | dev 2025-06-17、google 2025-06-17、llma 2025-06-05、llmstats 2025-05-20 | 保留 |
| `google gemini-3.1-flash-lite` | 2026-05-07 | [2026-05-07](https://ai.google.dev/gemini-api/docs/changelog) | dev 2026-05-07、google 2026-05-07、llma 2026-03-03 | 保留 |
| `google gemini-4-argon` | 2026-09-30 | [2026-09-30](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/) | dev 2026-10-13、google 2026-10-13、llma 2026-09-30、llmstats 2026-09-30 | 保留 |
| `google gemini-4-carbon` | 2026-10-28 | [2026-10-28](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/) | dev 2026-11-10、google 2026-11-10、llma 2026-10-28、llmstats 2026-10-28 | 保留 |
| `google-ai-ultra gemini-4-carbon` | 2026-10-28 | [2026-10-28](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/) | dev 2026-11-10、google 2026-11-10、llma 2026-10-28、llmstats 2026-10-28 | 保留 |
| `google-vertex gemini-4-argon` | 2026-09-30 | [2026-09-30](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/) | dev 2026-10-13 | 保留 |
| `google-vertex gemini-4-carbon` | 2026-10-28 | [2026-10-28](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/) | dev 2026-11-10 | 保留 |
| `huggingface deepseek-ai/deepseek-v4-flash` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | llma 2026-07-31、dev 2026-04-24 | 保留 |
| `huggingface deepseek-ai/deepseek-v4-pro` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | dev 2026-04-24,2026-08-13、llma 2026-08-13 | 保留 |
| `huggingface deepseek-ai/deepseek-v4.1-flash` | 2026-09-10 | [2026-09-10](https://api-docs.deepseek.com/updates/) | ds 2026-09-10、llma 2026-12-14、dev 2026-09-10 | 保留 |
| `huggingface moonshotai/kimi-k3.1-pro` | 2026-10-23 | [2026-10-23](https://www.kimi.com/code/docs/en/kimi-code/whats-new.html) | kb 2026-10-24、llma 2026-10-23、llmstats 2026-10-23、dev 2026-10-23 | 保留 |
| `huggingface qwen/qwen3-14b` | 2025-04-29 | [2025-04-29](https://github.com/QwenLM/Qwen3#readme) | alirel 2025-04-28、dev 2025-04-28 | 保留 |
| `huggingface qwen/qwen3-30b-a3b` | 2025-04-29 | [2025-04-29](https://github.com/QwenLM/Qwen3#readme) | llmstats 2025-04-29、dev 2025-04-28 | 保留 |
| `huggingface qwen/qwen3-30b-a3b-instruct-2507` | 2025-07-30 | [2025-07-30](https://github.com/QwenLM/Qwen3#readme) | alirel 2025-07-29、dev 2025-07-28 | 保留 |
| `huggingface qwen/qwen3-32b` | 2025-04-29 | [2025-04-29](https://github.com/QwenLM/Qwen3#readme) | llmstats 2025-04-29、dev 2025-04-28 | 保留 |
| `huggingface qwen/qwen3-coder-480b-a35b-instruct` | 2025-07-23 | [2025-07-22](https://qwenlm.github.io/blog/qwen3-coder/) | llma 2025-07-22、llmstats 2025-01-31 | 修正 |
| `huggingface qwen/qwen3-coder-next` | 2026-02-02 | [2026-02-02](https://qwen.ai/blog?id=qwen3-coder-next) | alirel 2026-02-19,2026-02-20、llma 2026-02-03、dev 2026-02-03 | 保留 |
| `huggingface qwen/qwen3-vl-30b-a3b-instruct` | 2025-10-04 | [2025-10-04](https://github.com/QwenLM/Qwen3-VL#readme) | llma 2025-10-03、dev 2025-10-04 | 保留 |
| `huggingface qwen/qwen3-vl-8b-instruct` | 2025-10-15 | [2025-10-15](https://github.com/QwenLM/Qwen3-VL#readme) | llma 2025-10-14、dev 2025-10-15 | 保留 |
| `huggingface qwen/qwen3.5-27b` | 2026-02-24 | [2026-02-24](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-02-24、llmstats 2026-02-24、dev 2026-02-23 | 保留 |
| `huggingface qwen/qwen3.5-35b-a3b` | 2026-02-24 | [2026-02-24](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-02-24、dev 2026-02-23 | 保留 |
| `huggingface qwen/qwen3.5-397b-a17b` | 2026-02-16 | [2026-02-16](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-02-16、dev 2026-02-15 | 保留 |
| `huggingface qwen/qwen3.5-9b` | 2026-03-02 | [2026-03-02](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-03-02、dev 2026-02-23 | 保留 |
| `huggingface qwen/qwen3.6-27b` | 2026-04-22 | [2026-04-22](https://github.com/QwenLM/Qwen3.8#readme) | alirel 2026-04-22、llma 2026-04-22、llmstats 2026-04-21、dev 2026-04-22 | 保留 |
| `huggingface qwen/qwen3.6-35b-a3b` | 2026-04-16 | [2026-04-16](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-04-16、dev 2026-04-17 | 保留 |
| `huggingface qwen/qwen3.8-27b` | 2026-08-14 | [2026-08-14](https://github.com/QwenLM/Qwen3.8#readme) | alirel 2026-08-17、llma 2026-08-14、dev 2026-08-14 | 保留 |
| `huggingface zai-org/glm-5` | 2026-02-12 | [2026-02-12](https://docs.z.ai/release-notes/new-released) | glm 2026-02-12、llma 2026-02-11、llmstats 2026-02-11、dev 2026-02-12 | 保留 |
| `huggingface zai-org/glm-5.3` | 2026-08-14 | [2026-08-14](https://z.ai/blog/glm-5.3) | glm 2026-08-18、llma 2026-08-18、llmstats 2026-08-14、dev 2026-08-14 | 保留 |
| `meta muse-spark-1.1` | 2026-07-09 | [2026-07-09](https://research.meta.ai/blog/introducing-muse-spark-meta-model-api) | dev 2026-04-08、llma 2026-07-09、llmstats 2026-07-09 | 保留 |
| `minimax minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) | llma 2026-12-03、llmstats 2026-12-03、dev 2026-12-03 | 修正 |
| `mistral mistral-large-4` | 2026-10-29 | [2026-10-29](https://legal.mistral.ai/ai-governance/models/mistral-large-4/) | dev 2026-10-05、llma 2026-10-29、llmstats 2026-10-06 | 保留 |
| `moonshotai kimi-k3.1-pro` | 2026-10-23 | [2026-10-23](https://www.kimi.com/code/docs/en/kimi-code/whats-new.html) | kb 2026-10-24、llma 2026-10-23、llmstats 2026-10-23、dev 2026-10-23 | 保留 |
| `moonshotai-cn kimi-k3.1-pro` | 2026-10-23 | [2026-10-23](https://www.kimi.com/code/docs/en/kimi-code/whats-new.html) | kb 2026-10-24、llma 2026-10-23、llmstats 2026-10-23、dev 2026-10-23 | 保留 |
| `nvidia stepfun-ai/step-5-preview` | 2026-09-20 | [2026-09-20](https://www.stepfun.com/news/step-5-preview) | dev 2026-09-16 | 保留 |
| `openai gpt-4o` | 2024-05-13 | [2024-05-13](https://developers.openai.com/api/docs/changelog) | dev 2024-05-13、llma 2024-11-20 | 保留 |
| `openai gpt-5.1` | 2025-11-12 | [2025-11-12](https://openai.com/index/gpt-5-1/) | dev 2025-11-13、log 2025-11-13、llma 2025-11-13 | 保留 |
| `openai gpt-5.3-codex` | 2026-02-05 | [2026-02-05](https://openai.com/index/introducing-gpt-5-3-codex/) | dev 2026-02-05、log 2026-02-24、llma 2026-02-05、llmstats 2026-02-05 | 保留 |
| `openai gpt-5.5` | 2026-04-23 | [2026-04-23](https://openai.com/index/introducing-gpt-5-5/) | dev 2026-04-23、log 2026-04-24、llma 2026-04-23、llmstats 2026-04-23 | 保留 |
| `openai gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04、log 2026-09-03、llma 2026-09-03、llmstats 2026-09-04 | 保留 |
| `opencode deepseek-v4.1-flash` | 2026-10-17 | [2026-12-14](https://api-docs.deepseek.com/updates/) | dev 2026-12-14 | 修正 |
| `opencode gemini-4-argon` | 2026-09-30 | [2026-09-30](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/) | dev 2026-10-13 | 保留 |
| `opencode gemini-4-carbon` | 2026-10-28 | [2026-10-28](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/) | dev 2026-11-10 | 保留 |
| `opencode gpt-5.1` | 2025-11-12 | [2025-11-12](https://openai.com/index/gpt-5-1/) | dev 2025-11-13 | 保留 |
| `opencode gpt-5.1-codex-max` | 2025-11-19 | [2025-11-19](https://openai.com/index/gpt-5-1-codex-max/) | dev 2025-11-13 | 保留 |
| `opencode gpt-5.2-codex` | 2025-12-18 | [2025-12-18](https://openai.com/index/introducing-gpt-5-2-codex/) | dev 2025-12-11 | 保留 |
| `opencode gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04 | 保留 |
| `opencode grok-build-0.1` | 2026-05-19 | [2026-05-19](https://docs.x.ai/developers/release-notes) | dev 2026-04-16 | 保留 |
| `opencode mistral-large-4` | 2026-10-29 | [2026-10-29](https://legal.mistral.ai/ai-governance/models/mistral-large-4/) | dev 2026-10-05 | 保留 |
| `opencode qwen3.5-plus` | 2026-02-15 | [2026-02-15](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-02-16 | 保留 |
| `opencode qwen3.6-plus` | 2026-04-01 | [2026-04-01](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-04-02 | 保留 |
| `opencode qwen3.8-max` | 2026-08-02 | [2026-08-02](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-08-03 | 保留 |
| `opencode-go deepseek-v4.1-flash` | 2026-10-17 | [2026-12-14](https://api-docs.deepseek.com/updates/) | dev 2026-12-14 | 修正 |
| `opencode-go gemini-4-argon` | 2026-09-30 | [2026-09-30](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/) | dev 2026-10-13 | 保留 |
| `opencode-go glm-5.4` | 2026-11-23 | [2026-11-23](https://z.ai/blog/glm-5.4?lang=en) | dev 2026-12-03 | 保留 |
| `opencode-go hy4-flash` | 2026-11-16 | [2026-11-16](https://www.tencent.com/tencent-launches-hy4-flash-to-power-high-speed-cost-efficient-ai-deployment-for-everyday-workflows/) | dev 2026-11-30 | 保留 |
| `opencode-go longcat-2.5` | 2026-11-01 | [2026-11-01](https://longcat.ai/blog/longcat-2.5) | dev 2026-11-02 | 保留 |
| `opencode-go minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) | dev 2026-12-03 | 修正 |
| `opencode-go qwen3.7-plus` | 2026-06-01 | [2026-06-01](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-06-02 | 保留 |
| `opencode-go qwen3.8-max` | 2026-08-02 | [2026-08-02](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-08-03 | 保留 |
| `openrouter amazon/nova-lite-v1` | 2024-12-03 | [2024-12-03](https://aws.amazon.com/blogs/aws/introducing-amazon-nova-frontier-intelligence-and-industry-leading-price-performance/) | dev 2024-12-05 | 保留 |
| `openrouter amazon/nova-micro-v1` | 2024-12-03 | [2024-12-03](https://aws.amazon.com/blogs/aws/introducing-amazon-nova-frontier-intelligence-and-industry-leading-price-performance/) | dev 2024-12-05 | 保留 |
| `openrouter amazon/nova-pro-v1` | 2024-12-03 | [2024-12-03](https://aws.amazon.com/blogs/aws/introducing-amazon-nova-frontier-intelligence-and-industry-leading-price-performance/) | dev 2024-12-05 | 保留 |
| `openrouter anthropic/claude-fable-5` | 2026-06-09 | [2026-06-09](https://platform.claude.com/docs/en/release-notes/overview) | dev 2026-06-07,2026-06-09、ant 2026-06-09、llma 2026-06-09、llmstats 2026-06-09 | 保留 |
| `openrouter anthropic/claude-sonnet-5` | 2026-06-30 | [2026-06-30](https://platform.claude.com/docs/en/release-notes/overview) | dev 2026-06-29,2026-06-30、ant 2026-06-30、llma 2026-06-30、llmstats 2026-06-30 | 保留 |
| `openrouter bytedance/ui-tars-1.5-7b` | 2025-04-17 | [2025-04-17](https://seed.bytedance.com/en/blog/%E5%AD%97%E8%8A%82-seed-%E6%99%BA%E8%83%BD%E4%BD%93%E6%A8%A1%E5%9E%8B-ui-tars-1-5-%E5%BC%80%E6%BA%90-%E5%A4%9A%E9%A1%B9-benchmark-%E5%8F%96%E5%BE%97-sota-%E8%A1%A8%E7%8E%B0) | dev 2025-04-16 | 保留 |
| `openrouter deepseek/deepseek-chat` | 2024-12-26 | [2024-12-26](https://api-docs.deepseek.com/updates/) | dev 2025-12-01、llmstats 2025-12-01 | 保留 |
| `openrouter deepseek/deepseek-v4-flash` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | llma 2026-07-31、dev 2026-04-24 | 保留 |
| `openrouter deepseek/deepseek-v4-pro` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | dev 2026-04-24,2026-08-13、llma 2026-08-13 | 保留 |
| `openrouter deepseek/deepseek-v4.1-flash` | 2026-09-10 | [2026-09-10](https://api-docs.deepseek.com/updates/) | ds 2026-09-10、llma 2026-12-14、dev 2026-09-10 | 保留 |
| `openrouter fireworks/ember-1` | 2026-09-23 | [2026-09-23](https://fireworks.ai/blog/ember-1) | dev 2026-09-22 | 保留 |
| `openrouter google/gemini-2.5-flash-lite` | 2025-07-22 | [2025-07-22](https://ai.google.dev/gemini-api/docs/changelog) | dev 2025-07-22、google 2025-07-22、llma 2025-06-17 | 保留 |
| `openrouter google/gemini-3-pro-image` | 2025-11-20 | [2025-11-20](https://blog.google/innovation-and-ai/products/nano-banana-pro/) | dev 2026-05-28 | 保留 |
| `openrouter google/gemini-3.1-flash-lite` | 2026-05-07 | [2026-05-07](https://ai.google.dev/gemini-api/docs/changelog) | dev 2026-05-07、google 2026-05-07、llma 2026-03-03 | 保留 |
| `openrouter google/gemini-4-argon` | 2026-09-30 | [2026-09-30](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/) | dev 2026-10-13、google 2026-10-13、llma 2026-09-30、llmstats 2026-09-30 | 保留 |
| `openrouter google/gemini-4-carbon` | 2026-10-28 | [2026-10-28](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/) | dev 2026-11-10、google 2026-11-10、llma 2026-10-28、llmstats 2026-10-28 | 保留 |
| `openrouter google/gemma-2-27b-it` | 2024-06-27 | [2024-06-27](https://blog.google/technology/developers/google-gemma-2/) | dev 2024-07-13 | 保留 |
| `openrouter inclusionai/ling-3.1-flash` | 2026-09-30 | [2026-09-30](https://www.ant-ling.com/en/) | dev 2026-09-29 | 保留 |
| `openrouter meta/muse-spark-1.1` | 2026-07-09 | [2026-07-09](https://research.meta.ai/blog/introducing-muse-spark-meta-model-api) | dev 2026-04-08、llma 2026-07-09、llmstats 2026-07-09 | 保留 |
| `openrouter minimax/minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) | llma 2026-12-03、llmstats 2026-12-03、dev 2026-12-03 | 修正 |
| `openrouter mistralai/mistral-large-4-0` | 2026-10-29 | [2026-10-29](https://legal.mistral.ai/ai-governance/models/mistral-large-4/) | dev 2026-10-05 | 保留 |
| `openrouter mistralai/mistral-medium-3-5` | 2026-04-28 | [2026-04-28](https://docs.mistral.ai/getting-started/changelog) | dev 2026-04-28、llma 2026-04-29、llmstats 2026-04-29 | 保留 |
| `openrouter moonshotai/kimi-k3.1-pro` | 2026-10-23 | [2026-10-23](https://www.kimi.com/code/docs/en/kimi-code/whats-new.html) | kb 2026-10-24、llma 2026-10-23、llmstats 2026-10-23、dev 2026-10-23 | 保留 |
| `openrouter openai/gpt-4o` | 2024-05-13 | [2024-05-13](https://developers.openai.com/api/docs/changelog) | dev 2024-05-13、llma 2024-11-20 | 保留 |
| `openrouter openai/gpt-5.1` | 2025-11-12 | [2025-11-12](https://openai.com/index/gpt-5-1/) | dev 2025-11-13、log 2025-11-13、llma 2025-11-13 | 保留 |
| `openrouter openai/gpt-5.1-codex-max` | 2025-11-19 | [2025-11-19](https://openai.com/index/gpt-5-1-codex-max/) | dev 2025-11-13、log 2025-12-04 | 保留 |
| `openrouter openai/gpt-5.2-codex` | 2025-12-18 | [2025-12-18](https://openai.com/index/introducing-gpt-5-2-codex/) | dev 2025-12-11、log 2026-01-14、llma 2025-12-11、llmstats 2026-01-14 | 保留 |
| `openrouter openai/gpt-5.3-codex` | 2026-02-05 | [2026-02-05](https://openai.com/index/introducing-gpt-5-3-codex/) | dev 2026-02-05、log 2026-02-24、llma 2026-02-05、llmstats 2026-02-05 | 保留 |
| `openrouter openai/gpt-5.5` | 2026-04-23 | [2026-04-23](https://openai.com/index/introducing-gpt-5-5/) | dev 2026-04-23、log 2026-04-24、llma 2026-04-23、llmstats 2026-04-23 | 保留 |
| `openrouter openai/gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04、log 2026-09-03、llma 2026-09-03、llmstats 2026-09-04 | 保留 |
| `openrouter openai/gpt-6-astra-pro` | 2026-09-03 | [2026-09-03](https://openai.com/index/gpt-6-astra/) | dev 2026-09-04 | 保留 |
| `openrouter perplexity/sonar` | 2025-01-21 | [2025-01-21](https://llmdb.com/models/sonar) | dev 2025-01-27 | 保留第三方依据 |
| `openrouter perplexity/sonar-pro` | 2025-01-21 | [2025-01-21](https://llmdb.com/models/sonar-pro) | dev 2025-03-07 | 保留第三方依据 |
| `openrouter prism-ml/ternary-bonsai-2-27b` | 2026-09-17 | [2026-09-17](https://prismml.com/news/bonsai-2-27b) | dev 2026-09-18 | 保留 |
| `openrouter prism-ml/ternary-bonsai-2-9b` | 2026-10-15 | [2026-10-15](https://prismml.com/news/bonsai-2-family) | dev 2026-10-16 | 保留 |
| `openrouter qwen/qwen2.5-vl-72b-instruct` | 2025-01-28 | [2025-01-28](https://github.com/QwenLM/Qwen3-VL#readme) | dev 2025-01-26 | 保留 |
| `openrouter qwen/qwen3-14b` | 2025-04-29 | [2025-04-29](https://github.com/QwenLM/Qwen3#readme) | alirel 2025-04-28、dev 2025-04-28 | 保留 |
| `openrouter qwen/qwen3-30b-a3b` | 2025-04-29 | [2025-04-29](https://github.com/QwenLM/Qwen3#readme) | llmstats 2025-04-29、dev 2025-04-28 | 保留 |
| `openrouter qwen/qwen3-30b-a3b-instruct-2507` | 2025-07-30 | [2025-07-30](https://github.com/QwenLM/Qwen3#readme) | alirel 2025-07-29、dev 2025-07-28 | 保留 |
| `openrouter qwen/qwen3-32b` | 2025-04-29 | [2025-04-29](https://github.com/QwenLM/Qwen3#readme) | llmstats 2025-04-29、dev 2025-04-28 | 保留 |
| `openrouter qwen/qwen3-coder` | 2025-07-23 | [2025-07-22](https://qwenlm.github.io/blog/qwen3-coder/) | dev 2025-07-22 | 修正 |
| `openrouter qwen/qwen3-coder-flash` | 2025-07-29 | [2025-07-29](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2025-07-28、alirel 2025-07-29,2025-08-05 | 保留 |
| `openrouter qwen/qwen3-coder-next` | 2026-02-02 | [2026-02-02](https://qwen.ai/blog?id=qwen3-coder-next) | alirel 2026-02-19,2026-02-20、llma 2026-02-03、dev 2026-02-03 | 保留 |
| `openrouter qwen/qwen3-vl-30b-a3b-instruct` | 2025-10-04 | [2025-10-04](https://github.com/QwenLM/Qwen3-VL#readme) | llma 2025-10-03、dev 2025-10-04 | 保留 |
| `openrouter qwen/qwen3-vl-8b-instruct` | 2025-10-15 | [2025-10-15](https://github.com/QwenLM/Qwen3-VL#readme) | llma 2025-10-14、dev 2025-10-15 | 保留 |
| `openrouter qwen/qwen3.5-122b-a10b` | 2026-02-24 | [2026-02-24](https://github.com/QwenLM/Qwen3.8#readme) | dev 2026-02-23、llma 2026-02-24 | 保留 |
| `openrouter qwen/qwen3.5-27b` | 2026-02-24 | [2026-02-24](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-02-24、llmstats 2026-02-24、dev 2026-02-23 | 保留 |
| `openrouter qwen/qwen3.5-27b:tee` | 2026-02-24 | [2026-02-24](https://github.com/QwenLM/Qwen3.8#readme) | dev 2026-02-23 | 保留 |
| `openrouter qwen/qwen3.5-35b-a3b` | 2026-02-24 | [2026-02-24](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-02-24、dev 2026-02-23 | 保留 |
| `openrouter qwen/qwen3.5-397b-a17b` | 2026-02-16 | [2026-02-16](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-02-16、dev 2026-02-15 | 保留 |
| `openrouter qwen/qwen3.5-9b` | 2026-03-02 | [2026-03-02](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-03-02、dev 2026-02-23 | 保留 |
| `openrouter qwen/qwen3.5-flash-02-23` | 2026-02-23 | [2026-02-23](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-02-25 | 保留 |
| `openrouter qwen/qwen3.5-plus-02-15` | 2026-02-15 | [2026-02-15](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-02-16 | 保留 |
| `openrouter qwen/qwen3.5-plus-20260420` | 2026-04-23 | [2026-04-23](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-04-27 | 保留 |
| `openrouter qwen/qwen3.6-27b` | 2026-04-22 | [2026-04-22](https://github.com/QwenLM/Qwen3.8#readme) | alirel 2026-04-22、llma 2026-04-22、llmstats 2026-04-21、dev 2026-04-22 | 保留 |
| `openrouter qwen/qwen3.6-35b-a3b` | 2026-04-16 | [2026-04-16](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-04-16、dev 2026-04-17 | 保留 |
| `openrouter qwen/qwen3.6-flash` | 2026-04-16 | [2026-04-16](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-04-27、alirel 2026-04-16,2026-04-17 | 保留 |
| `openrouter qwen/qwen3.6-plus` | 2026-04-01 | [2026-04-01](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-04-02、alirel 2026-04-01、llma 2026-04-02、llmstats 2026-03-31 | 保留 |
| `openrouter qwen/qwen3.7-flash` | 2026-07-21 | [2026-07-21](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-07-15、alirel 2026-07-21 | 保留 |
| `openrouter qwen/qwen3.7-max` | 2026-05-20 | [2026-05-20](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-05-21、alirel 2026-05-20,2026-05-21、llma 2026-05-19、llmstats 2026-05-19 | 保留 |
| `openrouter qwen/qwen3.7-plus` | 2026-06-01 | [2026-06-01](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-06-02、alirel 2026-06-01,2026-08-28,2026-12-08、llma 2026-06-01 | 保留 |
| `openrouter qwen/qwen3.8-27b` | 2026-08-14 | [2026-08-14](https://github.com/QwenLM/Qwen3.8#readme) | alirel 2026-08-17、llma 2026-08-14、dev 2026-08-14 | 保留 |
| `openrouter qwen/qwen3.8-flash` | 2026-08-26 | [2026-08-26](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-08-26、alirel 2026-08-26,2026-10-03,2026-10-27、llmstats 2026-08-26 | 保留 |
| `openrouter qwen/qwen3.8-omni-flash` | 2026-09-17 | [2026-09-17](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-09-17、alirel 2026-09-17,2026-12-07 | 保留 |
| `openrouter qwen/qwen4-max` | 2026-11-16 | [2026-11-16](https://qwen.ai/blog?id=qwen4-max) | dev 2026-11-16、alirel 2026-11-16,2026-11-20、llma 2026-11-16 | 保留 |
| `openrouter reflection/beam-1.0-501b-a23b` | 2026-10-16 | [2026-10-16](https://reflection.ai/blog/beam-is-available) | dev 2026-10-05 | 保留 |
| `openrouter sakana/fugu-ultra` | 2026-06-22 | [2026-06-22](https://sakana.ai/fugu-release/) | dev 2026-06-15 | 保留 |
| `openrouter upstage/solar-pro4` | 2026-08-20 | [2026-08-20](https://www.upstage.ai/news/upstage-ai-unveils-solar-pro-4-scoring-42-on-artificial-analysis-index-to-rank) | dev 2026-08-06 | 保留 |
| `openrouter x-ai/grok-4.20` | 2026-03-10 | [2026-03-10](https://docs.x.ai/developers/release-notes) | dev 2026-03-31、llma 2026-04-07 | 保留 |
| `openrouter x-ai/grok-4.20-multi-agent` | 2026-03-10 | [2026-03-10](https://docs.x.ai/developers/release-notes) | dev 2026-03-09 | 保留 |
| `openrouter x-ai/grok-4.5` | 2026-07-08 | [2026-07-08](https://docs.x.ai/developers/release-notes) | dev 2026-07-08、llma 2026-07-08、llmstats 2026-07-16 | 保留 |
| `openrouter z-ai/glm-5` | 2026-02-12 | [2026-02-12](https://docs.z.ai/release-notes/new-released) | glm 2026-02-12、llma 2026-02-11、llmstats 2026-02-11、dev 2026-02-12 | 保留 |
| `openrouter z-ai/glm-5.3` | 2026-08-14 | [2026-08-14](https://z.ai/blog/glm-5.3) | glm 2026-08-18、llma 2026-08-18、llmstats 2026-08-14、dev 2026-08-14 | 保留 |
| `openrouter z-ai/glm-5.4` | 2026-11-23 | [2026-11-23](https://z.ai/blog/glm-5.4?lang=en) | dev 2026-11-23、llma 2026-12-02、llmstats 2026-12-02 | 保留 |
| `openrouter z-ai/glm-5v-turbo` | 2026-04-02 | [2026-04-02](https://github.com/zai-org/GLM-V#readme) | dev 2026-04-02、llma 2026-04-01 | 保留 |
| `vercel-ai-gateway alibaba/qwen3-coder-next` | 2026-02-02 | [2026-02-02](https://qwen.ai/blog?id=qwen3-coder-next) | alirel 2026-02-19,2026-02-20、llma 2026-02-03、dev 2026-02-03 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.6-27b` | 2026-04-22 | [2026-04-22](https://github.com/QwenLM/Qwen3.8#readme) | alirel 2026-04-22、llma 2026-04-22、llmstats 2026-04-21、dev 2026-04-22 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.6-35b-a3b` | 2026-04-16 | [2026-04-16](https://github.com/QwenLM/Qwen3.8#readme) | llma 2026-04-16、dev 2026-04-17 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.6-plus` | 2026-04-01 | [2026-04-01](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-04-02、alirel 2026-04-01、llma 2026-04-02、llmstats 2026-03-31 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.7-flash` | 2026-07-21 | [2026-07-21](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-07-15、alirel 2026-07-21 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.7-max` | 2026-05-20 | [2026-05-20](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-05-21、alirel 2026-05-20,2026-05-21、llma 2026-05-19、llmstats 2026-05-19 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.7-plus` | 2026-06-01 | [2026-06-01](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-06-02、alirel 2026-06-01,2026-08-28,2026-12-08、llma 2026-06-01 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.8-27b` | 2026-08-14 | [2026-08-14](https://github.com/QwenLM/Qwen3.8#readme) | alirel 2026-08-17、llma 2026-08-14、dev 2026-08-14 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.8-flash` | 2026-08-26 | [2026-08-26](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-08-26、alirel 2026-08-26,2026-10-03,2026-10-27、llmstats 2026-08-26 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.8-max` | 2026-08-02 | [2026-08-02](https://help.aliyun.com/zh/model-studio/newly-released-models) | alirel 2026-08-02,2026-10-08、llma 2026-09-02、llmstats 2026-08-02 | 保留 |
| `vercel-ai-gateway alibaba/qwen3.8-omni-flash` | 2026-09-17 | [2026-09-17](https://help.aliyun.com/zh/model-studio/newly-released-models) | dev 2026-09-17、alirel 2026-09-17,2026-12-07 | 保留 |
| `vercel-ai-gateway alibaba/qwen4-max` | 2026-11-16 | [2026-11-16](https://qwen.ai/blog?id=qwen4-max) | dev 2026-11-16、alirel 2026-11-16,2026-11-20、llma 2026-11-16 | 保留 |
| `vercel-ai-gateway anthropic/claude-fable-5` | 2026-06-09 | [2026-06-09](https://platform.claude.com/docs/en/release-notes/overview) | dev 2026-06-07,2026-06-09、ant 2026-06-09、llma 2026-06-09、llmstats 2026-06-09 | 保留 |
| `vercel-ai-gateway anthropic/claude-sonnet-5` | 2026-06-30 | [2026-06-30](https://platform.claude.com/docs/en/release-notes/overview) | dev 2026-06-29,2026-06-30、ant 2026-06-30、llma 2026-06-30、llmstats 2026-06-30 | 保留 |
| `vercel-ai-gateway deepseek/deepseek-r1` | 2025-01-20 | [2025-01-20](https://api-docs.deepseek.com/updates/) | llma 2025-05-28 | 保留 |
| `vercel-ai-gateway deepseek/deepseek-v4-flash` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | llma 2026-07-31、dev 2026-04-24 | 保留 |
| `vercel-ai-gateway deepseek/deepseek-v4-pro` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | dev 2026-04-24,2026-08-13、llma 2026-08-13 | 保留 |
| `vercel-ai-gateway deepseek/deepseek-v4.1-flash` | 2026-09-10 | [2026-09-10](https://api-docs.deepseek.com/updates/) | ds 2026-09-10、llma 2026-12-14、dev 2026-09-10 | 保留 |
| `vercel-ai-gateway google/gemini-2.5-flash` | 2025-06-17 | [2025-06-17](https://ai.google.dev/gemini-api/docs/changelog) | dev 2025-06-17、google 2025-06-17、llma 2025-05-20 | 保留 |
| `vercel-ai-gateway google/gemini-2.5-flash-lite` | 2025-07-22 | [2025-07-22](https://ai.google.dev/gemini-api/docs/changelog) | dev 2025-07-22、google 2025-07-22、llma 2025-06-17 | 保留 |
| `vercel-ai-gateway google/gemini-2.5-pro` | 2025-06-17 | [2025-06-17](https://ai.google.dev/gemini-api/docs/changelog) | dev 2025-06-17、google 2025-06-17、llma 2025-06-05、llmstats 2025-05-20 | 保留 |
| `vercel-ai-gateway google/gemini-3.1-flash-lite` | 2026-05-07 | [2026-05-07](https://ai.google.dev/gemini-api/docs/changelog) | dev 2026-05-07、google 2026-05-07、llma 2026-03-03 | 保留 |
| `vercel-ai-gateway google/gemini-4-argon` | 2026-09-30 | [2026-09-30](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/) | dev 2026-10-13、google 2026-10-13、llma 2026-09-30、llmstats 2026-09-30 | 保留 |
| `vercel-ai-gateway google/gemini-4-carbon` | 2026-10-28 | [2026-10-28](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/) | dev 2026-11-10、google 2026-11-10、llma 2026-10-28、llmstats 2026-10-28 | 保留 |
| `vercel-ai-gateway meta/muse-spark-1.1` | 2026-07-09 | [2026-07-09](https://research.meta.ai/blog/introducing-muse-spark-meta-model-api) | dev 2026-04-08、llma 2026-07-09、llmstats 2026-07-09 | 保留 |
| `vercel-ai-gateway minimax/minimax-m2.1` | 2025-12-22 | [2025-12-22](https://platform.minimax.io/docs/release-notes/models) | llma 2025-12-23、llmstats 2025-12-23 | 保留 |
| `vercel-ai-gateway minimax/minimax-m4` | 2026-12-04 | [2026-12-03](https://platform.minimax.io/docs/release-notes/models) | llma 2026-12-03、llmstats 2026-12-03、dev 2026-12-03 | 修正 |
| `vercel-ai-gateway mistral/mistral-large-4` | 2026-10-29 | [2026-10-29](https://legal.mistral.ai/ai-governance/models/mistral-large-4/) | dev 2026-10-05、llma 2026-10-29、llmstats 2026-10-06 | 保留 |
| `vercel-ai-gateway mistral/mistral-medium-3.5` | 2026-04-28 | [2026-04-28](https://docs.mistral.ai/getting-started/changelog) | llma 2026-04-29 | 保留 |
| `vercel-ai-gateway moonshotai/kimi-k3.1-pro` | 2026-10-23 | [2026-10-23](https://www.kimi.com/code/docs/en/kimi-code/whats-new.html) | kb 2026-10-24、llma 2026-10-23、llmstats 2026-10-23、dev 2026-10-23 | 保留 |
| `vercel-ai-gateway openai/gpt-4o` | 2024-05-13 | [2024-05-13](https://developers.openai.com/api/docs/changelog) | dev 2024-05-13、llma 2024-11-20 | 保留 |
| `vercel-ai-gateway openai/gpt-5-codex` | 2025-09-15 | [2025-09-15](https://openai.com/index/introducing-upgrades-to-codex/) | llma 2025-09-23 | 保留 |
| `vercel-ai-gateway openai/gpt-5.1-codex-max` | 2025-11-19 | [2025-11-19](https://openai.com/index/gpt-5-1-codex-max/) | dev 2025-11-13、log 2025-12-04 | 保留 |
| `vercel-ai-gateway openai/gpt-5.2-codex` | 2025-12-18 | [2025-12-18](https://openai.com/index/introducing-gpt-5-2-codex/) | dev 2025-12-11、log 2026-01-14、llma 2025-12-11、llmstats 2026-01-14 | 保留 |
| `vercel-ai-gateway openai/gpt-5.3-codex` | 2026-02-05 | [2026-02-05](https://openai.com/index/introducing-gpt-5-3-codex/) | dev 2026-02-05、log 2026-02-24、llma 2026-02-05、llmstats 2026-02-05 | 保留 |
| `vercel-ai-gateway openai/gpt-5.5` | 2026-04-23 | [2026-04-23](https://openai.com/index/introducing-gpt-5-5/) | dev 2026-04-23、log 2026-04-24、llma 2026-04-23、llmstats 2026-04-23 | 保留 |
| `vercel-ai-gateway openai/gpt-6-astra` | 2026-09-03 | [2026-09-03](https://developers.openai.com/api/docs/changelog) | dev 2026-09-04、log 2026-09-03、llma 2026-09-03、llmstats 2026-09-04 | 保留 |
| `vercel-ai-gateway zai/glm-5` | 2026-02-12 | [2026-02-12](https://docs.z.ai/release-notes/new-released) | glm 2026-02-12、llma 2026-02-11、llmstats 2026-02-11、dev 2026-02-12 | 保留 |
| `vercel-ai-gateway zai/glm-5.3` | 2026-08-14 | [2026-08-14](https://z.ai/blog/glm-5.3) | glm 2026-08-18、llma 2026-08-18、llmstats 2026-08-14、dev 2026-08-14 | 保留 |
| `vercel-ai-gateway zai/glm-5.4` | 2026-11-23 | [2026-11-23](https://z.ai/blog/glm-5.4?lang=en) | dev 2026-11-23、llma 2026-12-02、llmstats 2026-12-02 | 保留 |
| `vercel-ai-gateway zai/glm-5v-turbo` | 2026-04-02 | [2026-04-02](https://github.com/zai-org/GLM-V#readme) | dev 2026-04-02、llma 2026-04-01 | 保留 |
| `volcengine doubao-seed-2-0-lite-260428` | 2026-04 | [2026-04](https://console.volcengine.com/ark/region%3Acn-beijing/docs/model-release-announcement) | dev 2026-02-14 | 保留到月 |
| `volcengine doubao-seed-2-0-mini-260428` | 2026-04 | [2026-04](https://console.volcengine.com/ark/region%3Acn-beijing/docs/model-release-announcement) | dev 2026-02-14 | 保留到月 |
| `volcengine doubao-seed-2-1-pro-260915` | 2026-09 | [2026-09](https://docs.volcengine.com/docs/ark/model-release-announcement?lang=zh) | dev 2026-06-23 | 保留到月 |
| `volcengine-coding-plan deepseek-v4-flash` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | dev 2026-07-31 | 保留 |
| `volcengine-coding-plan deepseek-v4-pro` | 2026-04-24 | [2026-04-24](https://api-docs.deepseek.com/updates/) | dev 2026-08-13 | 保留 |
| `volcengine-coding-plan deepseek-v4.1-flash` | 2026-09-10 | [2026-09-10](https://api-docs.deepseek.com/updates/) | dev 2026-12-14 | 保留 |
| `volcengine-coding-plan doubao-seed-2.1-pro` | 2026-09 | [2026-09](https://docs.volcengine.com/docs/ark/model-release-announcement?lang=zh) | dev 2026-06-23 | 保留到月 |
| `xai grok-4.5` | 2026-07-08 | [2026-07-08](https://docs.x.ai/developers/release-notes) | dev 2026-07-08、llma 2026-07-08、llmstats 2026-07-16 | 保留 |
| `zai glm-5.3` | 2026-08-14 | [2026-08-14](https://z.ai/blog/glm-5.3) | glm 2026-08-18、llma 2026-08-18、llmstats 2026-08-14、dev 2026-08-14 | 保留 |
| `zai glm-5.4` | 2026-11-23 | [2026-11-23](https://z.ai/blog/glm-5.4?lang=en) | dev 2026-11-23、llma 2026-12-02、llmstats 2026-12-02 | 保留 |
| `zai-api glm-5` | 2026-02-12 | [2026-02-12](https://docs.z.ai/release-notes/new-released) | glm 2026-02-12、llma 2026-02-11、llmstats 2026-02-11、dev 2026-02-12 | 保留 |
| `zai-api glm-5.3` | 2026-08-14 | [2026-08-14](https://z.ai/blog/glm-5.3) | glm 2026-08-18、llma 2026-08-18、llmstats 2026-08-14、dev 2026-08-14 | 保留 |
| `zai-api-cn glm-5` | 2026-02-12 | [2026-02-12](https://docs.z.ai/release-notes/new-released) | glm 2026-02-12、llma 2026-02-11、llmstats 2026-02-11、dev 2026-02-12 | 保留 |
| `zai-api-cn glm-5.3` | 2026-08-14 | [2026-08-14](https://z.ai/blog/glm-5.3) | glm 2026-08-18、llma 2026-08-18、llmstats 2026-08-14、dev 2026-08-14 | 保留 |
| `zai-api-cn glm-5v-turbo` | 2026-04-02 | [2026-04-02](https://github.com/zai-org/GLM-V#readme) | dev 2026-04-02、llma 2026-04-01 | 保留 |

## 仍待核实的 167 个入口

按自动匹配结果分组。未映射包含需要单独确认的变体和渠道，不能认定其没有发布公告。

### 浮动别名（56）

- `azure chat-latest`
- `azure gpt-daybreak-blue-latest`
- `azure gpt-daybreak-red-latest`
- `fireworks accounts/fireworks/routers/deepseek-flash-latest`
- `fireworks accounts/fireworks/routers/glm-fast-latest`
- `fireworks accounts/fireworks/routers/glm-flash-latest`
- `fireworks accounts/fireworks/routers/glm-latest`
- `fireworks accounts/fireworks/routers/kimi-fast-latest`
- `fireworks accounts/fireworks/routers/kimi-latest`
- `fireworks accounts/fireworks/routers/minimax-latest`
- `fireworks accounts/fireworks/routers/qwen-max-latest`
- `google gemini-flash-latest`
- `google gemini-flash-lite-latest`
- `google gemini-pro-latest`
- `mistral codestral-latest`
- `mistral magistral-medium-latest`
- `mistral ministral-14b-latest`
- `mistral ministral-3b-latest`
- `mistral ministral-8b-latest`
- `mistral mistral-large-latest`
- `mistral mistral-medium-latest`
- `mistral mistral-small-latest`
- `mistral voxtral-small-latest`
- `openai chat-latest`
- `openai gpt-daybreak-blue-latest`
- `openai gpt-daybreak-red-latest`
- `openai chatgpt-image-latest`
- `openrouter ~anthropic/claude-fable-latest`
- `openrouter ~anthropic/claude-haiku-latest`
- `openrouter ~anthropic/claude-opus-latest`
- `openrouter ~anthropic/claude-sonnet-latest`
- `openrouter ~deepseek/deepseek-flash-latest`
- `openrouter ~deepseek/deepseek-flash-latest:tee`
- `openrouter ~deepseek/deepseek-pro-latest`
- `openrouter ~deepseek/deepseek-v4-flash-latest`
- `openrouter ~google/gemini-carbon-latest`
- `openrouter ~google/gemini-flash-latest`
- `openrouter ~google/gemini-helium-latest`
- `openrouter ~google/gemini-neon-latest`
- `openrouter ~google/gemini-pro-latest`
- `openrouter ~moonshotai/kimi-latest`
- `openrouter ~moonshotai/kimi-pro-latest`
- `openrouter ~openai/gpt-astra-latest`
- `openrouter openai/gpt-chat-latest`
- `openrouter ~openai/gpt-luna-latest`
- `openrouter ~openai/gpt-mini-latest`
- `openrouter ~openai/gpt-sol-latest`
- `openrouter ~openai/gpt-terra-latest`
- `openrouter ~recursive/flint-latest:free`
- `openrouter ~x-ai/grok-latest`
- `openrouter ~z-ai/glm-flash-latest`
- `openrouter ~z-ai/glm-flash-latest:tee`
- `openrouter ~z-ai/glm-latest`
- `openrouter ~z-ai/glm-latest:free`
- `volcengine-coding-plan ark-code-latest`
- `volcengine-agent-plan ark-code-latest`

### 候选日期分歧（2）

- `openrouter x-ai/grok-4.3`
- `xai grok-4.3`

### 单一候选来源（8）

- `openrouter qwen/qwen3.8-max-prime`
- `openrouter z-ai/glm-5.3-flashx-legal`
- `openrouter z-ai/glm-5.3-prime`
- `openrouter mistralai/pixtral-large-2502`
- `vercel-ai-gateway zai/glm-5.3-flashx-legal`
- `vercel-ai-gateway alibaba/qwen3.8-max-prime`
- `zai-api glm-5.3-flashx-legal`
- `zai-api-cn glm-5.3-flashx-legal`

### 无数字型号缺少官方日志匹配（3）

- `openrouter qwen/qwen-plus`
- `vercel-ai-gateway mistral/codestral`
- `vercel-ai-gateway mistral/mistral-small`

### 未匹配日期（15）

- `minimax minimax-m4-highspeed`
- `vercel-ai-gateway zai/glm-4.7-flashx`
- `vercel-ai-gateway alibaba/qwen3-vl-instruct`
- `zai-api glm-4.7-flashx`
- `zai-api glm-4.5-x`
- `zai-api glm-4.5-airx`
- `zai-api glm-4.5-flash`
- `zai-api glm-4.6v-flashx`
- `zai-api-cn glm-4.7-flashx`
- `zai-api-cn glm-4-plus`
- `zai-api-cn glm-4-long`
- `zai-api-cn glm-4-flashx-250414`
- `zai-api-cn glm-4.6v-flashx`
- `zai-api-cn embedding-3`
- `zai-api-cn embedding-2`

### 未映射到明确版本（83）

- `amazon-bedrock xai.grok-4.3`
- `amazon-bedrock mistral.pixtral-large-2502-v1:0`
- `amazon-bedrock eu.mistral.pixtral-large-2502-v1:0`
- `amazon-bedrock us.mistral.pixtral-large-2502-v1:0`
- `fireworks accounts/fireworks/models/ultramarine-1-flash`
- `fireworks accounts/fireworks/models/ultramarine-1-flash-us`
- `huggingface xiaomimimo/mimo-v2.6-flash-rl`
- `huggingface xiaomimimo/mimo-v2.6-flash-mopd`
- `huggingface xiaomimimo/mimo-v2.6-pro-rl`
- `kimi-coding kimi-for-coding-highspeed`
- `kimi-coding kimi-for-coding`
- `minimax-cn minimax-m4-highspeed`
- `opencode big-pickle`
- `opencode flint-v1.1-free`
- `opencode iceman-free`
- `opencode-go beam-contributor`
- `opencode-go iceman-contributor-free`
- `openrouter aion-labs/aion-3.5`
- `openrouter aion-labs/aion-3.5-mini`
- `openrouter aion-labs/aion-2.0`
- `openrouter aion-labs/aion-3.0`
- `openrouter aion-labs/aion-3.0-mini`
- `openrouter auto`
- `openrouter openrouter/auto`
- `openrouter baidu/ernie-5.5-flash-preview`
- `openrouter baidu/ernie-light-dt-1.0-intl`
- `openrouter elorian/glimpse`
- `openrouter kt/midm-k-3.0-pro`
- `openrouter motif-technologies/motif-3`
- `openrouter nex-agi/nex-ic`
- `openrouter particle-ai/particle-1`
- `openrouter recursive/flint-v1.1:free`
- `openrouter relace/relace-search`
- `openrouter scaledown/toolcall:free`
- `openrouter scaledown/toolcall-fast:free`
- `openrouter x-ai/grok-4.3:batch`
- `openrouter typesafe/jev-router`
- `openrouter upstage/solar-pro-4-contributor`
- `openrouter xiaomi/mimo-v2.6-flash-mopd`
- `openrouter ricursiveai/ripple-65b-preview`
- `openrouter scaledown/summarize`
- `openrouter scaledown/extract`
- `openrouter perplexity/sonar-pro-search`
- `openrouter thedrummer/cydonia-24b-v4.1`
- `openrouter relace/relace-apply-3`
- `openrouter nousresearch/hermes-4-405b`
- `openrouter morph/morph-v3-large`
- `openrouter morph/morph-v3-fast`
- `openrouter thedrummer/skyfall-36b-v2`
- `openrouter perplexity/sonar-reasoning-pro`
- `openrouter perplexity/sonar-deep-research`
- `openrouter aion-labs/aion-rp-llama-3.1-8b`
- `openrouter thedrummer/unslopnemo-12b`
- `openrouter sao10k/l3-lunaris-8b`
- `openrouter gryphe/mythomax-l2-13b`
- `openrouter juice/juice-1`
- `together elorian-labs/glimpse-1.0`
- `together ricursive-ai/ripple-65b-preview`
- `vercel-ai-gateway humansand/ampersand-v0.1`
- `vercel-ai-gateway callstack/apex`
- `vercel-ai-gateway reflection/beam-contributor`
- `vercel-ai-gateway recursive/flint-v1.1`
- `vercel-ai-gateway stealth/glyph-cluster`
- `vercel-ai-gateway spacexai/grok-4.3`
- `vercel-ai-gateway spacexai/grok-4.3-batch`
- `vercel-ai-gateway interfaze/interfaze-beta`
- `vercel-ai-gateway inclusionai/ling-3.0-flash-sante`
- `vercel-ai-gateway particle/particle-1`
- `vercel-ai-gateway mixedbread/toast-1`
- `vercel-ai-gateway scaledown/toolcall`
- `vercel-ai-gateway paperinstruments/ultramarine-1-flash`
- `volcengine doubao-seedance-2-0-fast-260128`
- `volcengine doubao-seedance-2-0-mini-260615`
- `volcengine doubao-seedream-5-0-260128`
- `volcengine doubao-embedding-vision-250615`
- `volcengine-coding-plan deepseek-v4.1-flash-economy`
- `volcengine-agent-plan deepseek-v4.1-flash-economy`
- `volcengine-agent-plan doubao-embedding-vision`
- `volcengine-agent-plan doubao-seedance-2.0-fast`
- `volcengine-agent-plan doubao-seedance-2.0-mini`
- `volcengine-agent-plan doubao-seed-tts-2.0`
- `volcengine-agent-plan doubao-seed-asr-2.0`
- `zai-api-cn rerank`
