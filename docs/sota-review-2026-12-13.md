# 2026-12-13 旗舰核对

以 cf5a9a5 的工作区为基线，扫描 1840 个入口、48 个 provider。新增 27、移除 25、更新已有标记 98，最终 178 个入口覆盖 42 个 provider。仅改模型的 sota 与 release 字段。参考 [AIHOT 综合榜](https://aihot.news/leaderboard) 12 月 13 日 08:05 更新，评测覆盖程度不同，按研发方定位判断。

## 更替与缺口

- [OpenAI](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.3-astra) 指定 GPT-6.3 Astra 为旗舰。移除 14 个 6.2 Astra 入口的标记，保留历史发布信息。新型号不在快照内，待目录同步。
- [MiniMax M4](https://www.minimax.io/blog/m4) 是厂商迄今最强模型，5 个入口接替 10 个 M3.1 Flash 入口。AIHOT 记录上线日为 12 月 3 日，采用[厂商公告列表](https://ir.minimax.io/)的 12 月 4 日。
- [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/) 将 12 月 8 日发布的 Nano Banana 3 定为最强图像模型。替换 Nano Banana Pro 及页面唯一代表入口。[Neon 和 Carbon](https://aistudio.google.com/docs/choosing-a-model) 分别保留通用与编程、推理定位。
- [GLM-5.4](https://z.ai/blog/glm-5.4?lang=en) 采用 11 月 23 日官方发布日，补齐 Bedrock 区域及其他明确入口。[Step 5](https://www.stepfun.com/news/step-5) 正式版为 12 月 1 日，补齐 Together。
- 核对 [Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2)、[Grok 4.7](https://docs.x.ai/developers/models)、[Qwen4 Max](https://docs.qwencloud.com/developer-guides/getting-started/latest-model)、[DeepSeek 1017](https://api-docs.deepseek.com/news/news261017/)、[Kimi](https://www.kimi.com/en/blog/kimi-k3-1-pro)、[Inkling](https://thinkingmachines.ai/inkling/)、[LongCat](https://huggingface.co/meituan-longcat/LongCat-2.5) 和 [MiMo](https://mimo.mi.com/models/en-US/mimo-v2.6-pro-ultraspeed)。UltraSpeed 官方明确与 Pro 性能相当。未扩展到未确认的 spot、TEE、免费或动态别名。
- Mythos 5.2 访问受限，保留 Fable 为通用旗舰。[Muse Ember 1.1](https://research.meta.ai/blog/muse-ember-1-1) 偏重子任务，未取代 Wonder。[Amazon Ergo](https://www.aboutamazon.com/amazon-ergo) 强调成本与速度，暂无足够旗舰依据。其他未复核厂商沿用原记录。

## 日期和验收

新增 39 条发布信息，另将 2 条 GLM 日期来源从次级资料换成官方公告，日期不变。包含上述旗舰及 [Ergo](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html)、Ember 1.1 和 Mythos 5.2。各入口链接见 data.json。175 条旗舰记录精确到日，3 条 Seed 2.1 Pro 保留 2026-09，[发布公告](https://console.volcengine.com/ark/region%3Acn-beijing/docs/model-release-announcement)未确认该版本的具体日期。未核实变体不补日期。

校验脚本通过。Chrome 在 1440 和 390 像素宽度分别验证英文亮色与中文暗色，均显示 27 个唯一型号，54 个 HTTPS 来源链接，日期倒序。新型号可见，三个旧旗舰均已移除，无横向溢出或控制台错误。

## 同日首次多源补录

上文为当天首次核对。Pi 仍为 1695 个入口，新增 44 个自动补充入口和 1 个手动核实的 Batch 入口，目录合计 1885 个入口、48 个 provider。原有 1840 个入口不变。

[OpenAI 发布日志](https://developers.openai.com/api/docs/changelog)记录 12 月 11 日发布 GPT-6.3 Astra。[模型卡](https://developers.openai.com/api/docs/models/gpt-6.3-astra)、[OpenRouter](https://openrouter.ai/openai/gpt-6.3-astra) 和 [models.dev](https://models.dev/api.json) 交叉核对后，收录官方标准、Healthcare、OpenRouter 标准与 Batch。上下文 1,050,000，超过 272,000 输入 tokens 触发整次请求长上下文价格。标准档每百万 tokens 输入 $8、输出 $40、缓存读取 $0.40、30 分钟写入 $10。Batch 半价。Healthcare 为单独配置，不继承旗舰。其他平台单方记录不直接标记。

新增 3 个旗舰入口、4 个发布日期。此阶段 181 个旗舰入口覆盖 43 个 provider，其中 178 个精确到日。Chrome 桌面和移动端中英文亮暗主题复测，搜索返回 4 行、3 个标记。SOTA 页 28 个唯一型号，56 个 HTTPS 链接，按发布时间倒序，GPT-6.3 Astra 仅展示一次。

## 跨平台复核后的最终结果

全量扫描 1897 个入口，198 个标记覆盖 46/48 个供应商，独立页展示 32 项。与 1885 条的本地基线相比新增 12 个入口、17 个标记。新增 18 条发布时间，2 个 Kimi Code 入口对齐 K3.1 Pro 能力分类。原有核实日期不会因为展示字段调整而刷新。线上核对时仍是旧目录 1840 条，OpenAI 和 Codex 都没有旗舰标记。

- [OpenAI 模型卡](https://developers.openai.com/api/docs/models/gpt-6.3-astra)与[更新日志](https://developers.openai.com/api/docs/changelog)确认 Astra，新增 [Codex](https://developers.openai.com/codex/models)、[Azure](https://ai.azure.com/catalog/models/gpt-6.3-astra?publisher=openai)、[Cloudflare](https://developers.cloudflare.com/ai/models/openai/gpt-6.3-astra/)、[Copilot](https://docs.github.com/en/copilot/reference/ai-models/supported-models)、[OpenCode](https://opencode.ai/docs/console/models/)、[Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-openai-gpt-6-3-astra.html) 三个 ID、[Vercel 标准](https://vercel.com/ai-gateway/models/openai/gpt-6.3-astra)和 [Fast](https://vercel.com/ai-gateway/models/openai/gpt-6.3-astra-fast)。同版本共 13 个已标记入口。平台规格参考 [models.dev](https://models.dev/api.json)，未确认的价格或窗口留空。可见性受套餐、区域和权限影响。
- 11 月 4 日发布的 [GPT Image 2.6 Sunburst](https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst) 和 [Flare](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare) 均已入库。按精细编辑能力选择 Sunburst 为图像旗舰，保留 Flare 作为快速迭代型号。
- [Baseten Beam](https://www.baseten.co/resources/changelog/beam-10-available-on-baseten/)、[NVIDIA BF16](https://huggingface.co/nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-BF16)、[Arrow 2](https://quiver.ai/models) 补标。榜单补齐 Arrow 2、Telos、[Mercury 3](https://www.inceptionlabs.ai/blog/introducing-mercury-3) 等仅有第三方入口的型号。[Ling 官网](https://www.ant-ling.com/en/)仍标记 3.1 Flash 为旗舰，对齐原厂、[OpenRouter](https://openrouter.ai/inclusionai/ling-3.1-flash) 和 [Vercel](https://vercel.com/ai-gateway/models/inclusionai/ling-3.1-flash)；1019 快照保留独立日期，共用榜单位置。
- [DeepSeek 1017](https://api-docs.deepseek.com/news/news261017/) 与 [9 月版](https://openrouter.ai/deepseek/deepseek-v4.1-flash) 存在同名风险。11 个普通别名未确认指向新版，不传播标记。Cerebras 和 Groq 现有目录仅有 GPT-OSS、Qwen 3.8 等旧款，未强行补标。扫描覆盖所有入口，未逐个实测 API 可用性。
- Chrome 1440/390 两种宽度、中英文及亮暗主题，逐入口核对目录标记与筛选，验证星标双向同步和刷新持久性、桌面 PK、两种榜单视图、发布日期排序及去重。

### 各供应商 SOTA 入口数

| 供应商 | 数量 |
|---|---:|
| amazon-bedrock | 13 |
| ant-ling | 1 |
| anthropic | 1 |
| azure | 1 |
| baseten | 4 |
| cerebras | 0 |
| cloudflare-ai-gateway | 4 |
| cloudflare-workers-ai | 2 |
| deepseek | 1 |
| fireworks | 7 |
| github-copilot | 5 |
| google | 2 |
| google-ai-ultra | 2 |
| google-vertex | 2 |
| groq | 0 |
| huggingface | 9 |
| kimi-coding | 2 |
| meta | 1 |
| minimax | 1 |
| minimax-cn | 1 |
| mistral | 3 |
| moonshotai | 2 |
| moonshotai-cn | 2 |
| nvidia | 4 |
| openai | 2 |
| openai-codex | 1 |
| opencode | 9 |
| opencode-go | 10 |
| openrouter | 32 |
| qwen-token-plan | 4 |
| qwen-token-plan-cn | 4 |
| qwen-token-plan-individual | 2 |
| qwen-token-plan-individual-cn | 2 |
| radius | 7 |
| together | 6 |
| vercel-ai-gateway | 28 |
| volcengine | 4 |
| volcengine-agent-plan | 2 |
| volcengine-coding-plan | 2 |
| xai | 1 |
| xiaomi | 2 |
| xiaomi-token-plan-ams | 2 |
| xiaomi-token-plan-cn | 2 |
| xiaomi-token-plan-sgp | 2 |
| zai | 1 |
| zai-api | 1 |
| zai-api-cn | 1 |
| zai-coding-cn | 1 |

## 发布历史补录

新增发布历史页时，根据 [OpenAI 官方公告](https://openai.com/index/introducing-gpt-oss/)补齐 16 个 GPT-OSS 120B 和 20B 入口的原始发布日期 2025-08-05，包括原先没有日期记录的 Cerebras 和 Groq。未扩展到 Safeguard、区域快照或批处理变体。本次仅新增 `release`，198 个 SOTA 标记与 32 个榜单代表型号保持不变。

随后对 1,453 个缺少日期的入口做了[单独的发布日期核对](release-review-2026-12-13.md)，补齐其中 1,245 个。此次复核区分了 GPT-OSS 与 [Safeguard 的独立发布](https://openai.com/index/introducing-gpt-oss-safeguard/)，同样保留全部旗舰标记及榜单代表型号。

## 榜单展示范围调整

按页面实际使用的图标核对，Inception、QuiverAI、RadixArk、Reflection、Thinking Machines Lab 和 Upstage 共 7 款模型使用通用占位图标，已移出独立榜单。Cohere、美团 LongCat、StepFun 和腾讯已有专属图标，补齐分组映射后继续展示。榜单从 25 家研发方、32 款模型调整为 19 家、25 款。仅修改 `sota.display`，保留目录中的 198 个旗舰标记和原核对日期。
