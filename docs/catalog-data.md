# 数据来源与维护口径

## 数据来源与人工补充

每次同步读取 [Pi](https://pi.dev/models)、[OpenAI 目录](https://developers.openai.com/api/docs/models/all)与[发布日志](https://developers.openai.com/api/docs/changelog)、[OpenRouter](https://openrouter.ai/api/v1/models) 和 [models.dev](https://models.dev/api.json)。按 (provider, id) 去重，同一型号在不同平台分别计价。目录统计按入口计算。12 月 13 日合并 1695 个 Pi 入口和 204 个补充入口。

- Pi 提供基础分组和顺序。OpenAI 目录或发布日志确认 ID、models.dev 提供同平台上下文与报价时，可补入文本输出型号。发布日志覆盖部分未进入模型目录的配置。官方 ID 只证明身份，价格仍需核对模型卡。
- OpenRouter 每 token 价格乘以一百万，与 models.dev 的同平台上下文、输入和输出价格一致才自动补入。缓存以平台为准，差异记入清单。若 models.dev 暂无该入口，允许 OpenAI 官方精确 ID 与 OpenRouter 交叉核实该分发入口，不把平台价格复制给原厂。
- 仅有单方记录、价格冲突、特殊输出类型等情况进入核对清单。其他同名 provider 的 models.dev 差异仅提示。来源之间可能共享上游，交叉比对不能代替厂商核实。必要来源请求失败或结构异常时停止写入。
- `source` 用于链接补充条目，`catalogSources` 记录自动补充依据。Pi 后续补录同一入口时只计一次，保留既有补充信息并报告差异。自动补充的历史入口若暂时失去佐证则保留待查。已核实价格、旗舰和价格条件需要人工复核后再变更。
- 每次写入检查本地 `reference/catalog-review.json`。added 和 new_pi 是新增候选，review 是需人工检查的来源记录，conflicts 列出数值差异，retained 标识失去佐证的自动补充。差异可能来自套餐、缓存缺失或计价档位。确认新旗舰时同步发布日与 SOTA，单独核对官网公告和近期榜单。

2026-12-22 从 Pi 同步 Claude Opus 5.6 和 Sonnet 5.6 共 8 个入口，覆盖 Anthropic、OpenRouter 和 Vercel AI Gateway。按 [Anthropic 发布日志](https://platform.claude.com/docs/en/release-notes/overview)确认 6 个标准入口的模型发布日期为 12 月 21 日，两个 Vercel 批处理入口暂不填日期。[官方价格表](https://platform.claude.com/docs/en/about-claude/pricing)中的缓存写入采用 5 分钟档。[模型概览](https://platform.claude.com/docs/en/about-claude/models/overview)仍推荐 Fable 5.2 处理高难度推理和长程任务，保留其旗舰标记。

Gemini 4 Neon 尚未被本次 Pi 快照收录，已根据 [Google 2026-11-18 官方公告](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/)补充到 Google 分组（`gemini-4-neon`）：上下文 100 万 tokens，输入／输出／缓存读取分别为 $3／$15／$0.15 每百万 tokens；缓存写入价格未公布，保留 `null`。核对日期为 2026-11-19。

- 每个模型包含：显示名、model ID、上下文窗口、输入/输出/缓存读写价格（$/M tokens）
- 数据提取自原站服务端渲染的 HTML 表格（`reference/pi-models-data.json` 为原始提取，`data.json` 为紧凑版）

`provider-apis.json` 独立维护接入地址。每个提供商包含 `id`（与目录中的 provider ID 对应）、`name`、可选的 `nameZh` 和 `endpoints`。目录和 API 地址共用供应商名称及品牌图标映射。每个端点包含 `protocol`、`baseUrl`、`source` 和 `sourceType`（`official`、`pi` 或 `community`）。填入对应协议的 SDK Base URL，按来源说明核对鉴权、可用模型及区域。带 `{占位符}` 的地址需要替换为自己的配置。

API 地址于 2026-11-26 做了增量核对：补充 Baseten 的 Responses／Messages、Hugging Face Messages、Vertex Grok Responses，以及 Cloudflare 推荐的单模型 Chat 入口；更新失效或跳转的来源。Vertex 的 Responses 有模型与区域限制，Cloudflare 旧 `/compat` 仅保留兼容用途。完整依据和待核实项见 [本轮 API 地址记录](api-protocol-audit-2026-11-26.md)。

### 免费资格与计费依据

[逐项核查记录](billing-review-2026-12-13.md)覆盖原来按零价判定的全部 141 个入口。供应商、地区、套餐或模型 ID 任一不同均分开判断。[证据清单](../scripts/billing-evidence.json)按相同条款归组，每组显式列出精确 ID。只有已核实的免费入口参加免费筛选，不能从价格、模型名称或权重许可反推资格。

全量同步合并主目录和补充项后运行 [billing.py](../scripts/billing.py)，复用 OpenRouter 和 Vercel 的实时价格记录检查冲突。未登记的双零价、冲突和过期条目进入 billing.pending，缺失入口列在 billing.missing。常规 30 天复核，限时 7 天复核，已知结束日更早的以结束日为准，按北京时间计。复核期限由本站设置，不代表厂商承诺。来源或渠道变化后须人工重新核对，不得自动续期。原始价保存在来源快照中，套餐和未证实的零价不参与计价。不同计价单位保留原币种及单位，动态路由显示浮动。

### 智谱 API 与 Coding Plan

国际区使用 **Z.ai API**（`zai-api`）和 **Z.ai Coding Plan**（`zai`），中国区使用 **BigModel API**（`zai-api-cn`）和 **BigModel Coding Plan**（`zai-coding-cn`）。两个按量 API 的 Chat Completions 地址使用各区域域名下的 `/api/paas/v4`，Coding Plan 对应 `/api/coding/paas/v4`。各协议和对应来源可在「API 地址」中查看。

按量模型采用 [Z.ai 国际定价](https://docs.z.ai/guides/overview/pricing)和 [BigModel 中国定价](https://docs.bigmodel.cn/cn/guide/start/pricing)。中国区固定 token 单价以 [2026-11-13 汇率](https://api.frankfurter.dev/v1/2026-11-13?base=USD&symbols=CNY)（1 USD = 6.6719 CNY）换算，分档和媒体专用价格见模型说明。Coding Plan 按额度计费，token 价格栏留空。Z.ai 国际区按量入口当前仅收录官方明确用于标准 API Key 的 Chat Completions 地址。

### 火山引擎方舟

2026-11-15 核对了北京区三个入口。各入口的模型名称、Base URL 和专属鉴权说明见「API 地址」。

| 入口 | 目录 ID | 计费方式 |
| --- | --- | --- |
| 按量 API | `volcengine` | 使用方舟按量价格，覆盖文本、图片、视频、3D 和向量化模型。 |
| Coding Plan | `volcengine-coding-plan` | 个人版 Lite ¥40/月或 ¥120/季，Pro ¥200/月或 ¥600/季。 |
| Agent Plan | `volcengine-agent-plan` | 个人版 Small ¥40/月、Medium ¥200/月、Large ¥500/月、Max ¥1,000/月。视频模型需要 Large 或 Max。 |

模型 ID 和套餐可用范围见[按量模型目录](https://docs.volcengine.com/docs/ark/model-list?lang=zh)、[Coding Plan 配置](https://console.volcengine.com/ark/region:cn-beijing/docs/coding-plan-personal-get-started#model-configuration)和[Agent Plan 支持模型](https://console.volcengine.com/ark/region:cn-beijing/docs/agent-plan-personal-plan-overview#supported-models-harness)。套餐价格见[方舟官方价表](https://console.volcengine.com/ark/region:cn-beijing/docs/model-pricing)。套餐模型使用额度，目录的 token 单价栏留空。`ark-code-latest` 是由控制台配置的路由。

以下为部分豆包模型的[常规在线推理价格](https://console.volcengine.com/ark/region:cn-beijing/docs/model-pricing#aa1874cf)，单位为人民币／百万 tokens。

| 模型 | 非音频输入 | 输出 | 非音频缓存命中 |
| --- | ---: | ---: | ---: |
| Doubao Seed 2.1 Pro | 6.00 | 30.00 | 1.20 |
| Doubao Seed 2.1 Lite | 0.80 | 2.70 | 0.16 |
| Doubao Seed 2.1 Turbo | 3.00 | 15.00 | 0.60 |
| Doubao Seed Evolving | 6.00 | 30.00 | 1.20 |

目录采用常规在线推理定价，固定单价以 [Frankfurter 2026-11-13 汇率](https://api.frankfurter.dev/v1/2026-11-13?base=USD&symbols=CNY)（1 USD = 6.6719 CNY）换算为美元。输入长度分档、时段变化、媒体专用价格和即将下线状态见各行说明。Lite 的音频输入和音频缓存命中分别为 12.00 和 2.40 元／百万 tokens。上表四个模型的缓存存储费为 0.017 元／百万 tokens／小时，目录的缓存写入栏留空。

### DeepSeek 官方模型

[2026-12-14 更新](https://api-docs.deepseek.com/updates/)后，DeepSeek 官方直连提供 `deepseek-flash`（V4.1 Flash 1214）和 `deepseek-v4-pro`（V4 Pro 0813）。[模型接口文档](https://api-docs.deepseek.com/api/list-models/)给出的上下文为 1,048,576 tokens。旧 ID `deepseek-v4-flash` 和 `deepseek-v4-flash-vision-exp` 的请求均由 `deepseek-flash` 处理。搜索、OCR 和语音按工具 API 计费。详见[官方定价](https://api-docs.deepseek.com/quick_start/pricing/)。

### 小米与 DeepSeek 缓存价格核对（2026-10-20）

以下为官方直连按量计费价格，单位为美元 / 百万 tokens；不适用于第三方托管或小米 Token Plan 套餐。

| 提供商 | 模型 ID | 缓存读取 | 缓存写入 |
| --- | --- | --- | --- |
| 小米 | `mimo-v2.6-flash` | 0.0028 | 0（限时免费） |
| 小米 | `mimo-v2.6-pro` | 0.0036 | 0（限时免费） |
| 小米 | `mimo-v2.6-pro-ultraspeed` | 0.036 | 0（限时免费） |
| DeepSeek | `deepseek-flash` | 0.006（高峰）／0.003（空闲） | 未单独公布（`null`，页面显示“—”） |
| DeepSeek | `deepseek-v4-pro` | 0.044（高峰）／0.022（空闲） | 未单独公布（`null`，页面显示“—”） |

来源：[小米按量计费](https://mimo.mi.com/docs/zh-CN/price/pay-as-you-go)、[DeepSeek 中文定价](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)、[DeepSeek 美元定价](https://api-docs.deepseek.com/quick_start/pricing/)。小米采用海外实时推理价。DeepSeek 的 `data.json` 沿用高峰时段价格，空闲时段为半价；北京时间工作日（中国法定节假日除外）9:00–12:00、14:00–18:00 为高峰时段，其余为空闲时段。缓存未命中的输入价属于普通输入价格，不能作为单独的缓存写入价。原始 Pi 快照保留原样，以上为官方核对后的本地修正。

### Moonshot 国际 API 缓存写入（2026-12-30 核对）

| 模型 ID | 默认 5 分钟 TTL | 1 小时 TTL |
| --- | ---: | ---: |
| `kimi-k3.1-pro` | $2 | $4 |
| `kimi-k3.1-pro-highspeed` | $4 | $8 |
| `kimi-k3` | $3 | $6 |

单位为美元／百万 tokens。目录 `cw` 与 PK 按默认 5 分钟写价比较，`priceNote` 保留 1 小时费率与计费口径。写入、缓存命中、普通输入是互斥的 token 类别，普通输入／输出预估不变；不套用第三方渠道、套餐或其他型号。依据：[K3.1 Pro 官方价格](https://www.kimi.ai/resources/kimi-k3-1-pro-pricing?trk=public_post_comment-text#kimi-k3-1-pro-api-pricing)、[K3 官方缓存指南](https://www.kimi.ai/academy/best-practices-for-context-caching#pricing)。同步对三条精确入口保留人工覆盖。

### Kimi K3.2 Flash 缓存写入（2026-12-31 核对）

| 直连渠道 | 默认 5 分钟 TTL（每百万 tokens） | 1 小时 TTL（每百万 tokens） |
| --- | ---: | ---: |
| 国际 `moonshotai` | $0.30 | $0.60 |
| 中国 `moonshotai-cn` | ¥2（人民币） | ¥4（人民币） |

官方来源：[国际 API 定价](https://platform.kimi.ai/docs/pricing/chat)、[中国 API 定价](https://platform.kimi.com/docs/pricing/chat)。中国官方 5 分钟写入和普通输入同为 ¥2，因此精确该条的 `cw` 沿用 Pi 已换算为美元的普通输入单价（本次 $0.2991／百万 tokens），随同源输入汇率变化，不借用国际价。两条 `priceNote` 记录 TTL 与原币，默认 5 分钟写入参与 PK；不改普通输入、输出、缓存读取、其他 Kimi 型号或 OpenCode Go 等第三方价格。

### Google Gemini 3 Flash 跨年费率（2026-12-31 核对）

[Google Gemini API 3.6 Flash](https://aistudio.google.com/docs/pricing#gemini-3.6-flash)、[3.8 Flash](https://aistudio.google.com/docs/pricing#gemini-3.8-flash) Standard 付费档及 [Vertex AI 3.6／3.7／3.8 Flash Standard Global](https://cloud.google.com/model-garden/pricing) 官方输入／输出（含思考）／缓存读取费率，截至 2026-12-31 为 $0.75／$3.75／$0.075，2027-01-01 起为 $1.50／$7.50／$0.15（美元／百万 tokens），未明确切换时区。目录保留后者并新增双语生效日期和旧费率说明；不改变缓存存储／写入口径、不套用 Non-global 或其他服务档位。

[Google 直连 3.7](https://aistudio.google.com/docs/models/gemini-3.7-flash) 已弃用并从 AI Studio 选择器移除，API 请求自动转至 3.8；同一渠道的 3.7 显示转发目标的费率，非独立模型定价。[Vertex 3.6](https://docs.cloud.google.com/gemini/platform/models/gemini/3-6-flash) 与 [Vertex 3.7](https://docs.cloud.google.com/gemini/platform/models/gemini/3-7-flash) 于 2027-01-28 退役，Vertex 3.6 自 2026-11-19 已限制新建及非活跃项目。以上生命周期说明仅针对对应渠道，不推断 Google 直连 3.6 的退役日期。人工说明按六个精确入口持续同步，不改其他渠道价格。

### Google Gemini 4 价格说明（2026-11-19 核对）

Google 直连 Carbon、Argon 的 Standard 付费档优惠持续至 2026-11-30（含当天），输入／输出／缓存读取为 $2／$10／$0.10；2026-12-01 起为 $4／$20／$0.20，单位为美元／百万 tokens。Neon 当前为 $3／$15／$0.15，Hydrogen 为 $1.50／$7.50／$0.075。输出含思考 tokens，四款仅支持隐式缓存，缓存读取单价不等于写入或存储费。以上不套用第三方供应商或 Batch／Flex／Priority 档位。[Google 官方定价](https://aistudio.google.com/docs/pricing)。

模型目录的信息提示及 PK 的「价格说明」行读取 `priceNote`，目录同步保留该字段；优惠到期后需重新核对实际数字。

## 模型评测榜

[评测榜](../leaderboard.html)参考 [AIHOT 的来源清单](https://aihot.news/leaderboard/sources)和[领域权重](https://aihot.news/leaderboard/rules)，从各评测方直接读取单项成绩。本站独立匹配模型、选择参照组并计算相对分，名次可能与 AIHOT 不同。2026-12-22 的快照覆盖 13 个来源、42 项评测、2,120 条成绩。125 款已核对型号中，87 款参与综合排名，38 款仅展示已有成绩及符合条件的分榜名次。

| 领域 | 权重 | 项数 | 包含的任务 | 参排型号 |
| --- | ---: | ---: | --- | ---: |
| 编程 | 38% | 12 | Terminal-Bench 三项、LiveBench 编程和长程任务、ProgramBench、MirrorCode、Vibe Code、FrontierCode 两项、FrontierSWE、TapTap Maker | 82 |
| 科研推理 | 19% | 12 | FrontierMath、LiveBench 推理、致知、司南推理与抽象、CritPt、Chess Puzzles、Mystery Game Puzzles、MysteryMechanism、Terminal-Bench Science 两项、BioMysteryBench | 79 |
| 专业办公 | 19% | 10 | GDPval、Briefcase、AutomationBench、Finance Agent、Harvey LAB 两项、LiveBench 数据分析、Legal Research、Tax Agent、Excel Modeling | 50 |
| 知识问答 | 14% | 6 | Omniscience、SimpleQA Verified、司南知识、NYT Connections、BullshitBench、MLCR | 91 |
| 真人盲选 | 10% | 2 | Arena Text、Arena WebDev | 96 |

### 计分与覆盖

1. 以[跨榜版本表](../scripts/benchmark-models.json)匹配具体型号、推理档位及运行配置。不同来源的环境可能不同。候选取所有来源中的已核对版本，缺少 LiveBench 成绩的型号也能参排。预览版、量化版与日期快照按实际版本匹配，不能用相近版本或最高分替代。
2. 参照组为覆盖至少两家来源和四类任务的 112 款模型。每项用组内有实测值的模型计算均值和总体标准差。每项要求至少 20 款候选有成绩，参照样本至少 10 款且标准差大于零。
3. 逐项折算分为 `50 + 15 × (原始成绩 − 参照均值) / 参照总体标准差`，限制在 0 到 100。50 表示该项参照平均水平。百分制、等级分和允许扣分的测试分别换算，保留真实零分及负分。
4. 每项只归入一个领域。终端、FrontierCode、逻辑推理、终端科研、Harvey LAB 各自合并同类测试。先取类内已测项目的折算均值，再对领域内有成绩的任务类别等权平均。三份终端成绩合计只占一类的权重。每款模型的明细展示实测记录及其有效权重。
5. 前四个领域各需至少两个来源和两类任务，达标两个领域方可进入综合榜。真人盲选只需一项有效成绩，不计入前述两个领域门槛。缺测不补零，未达标领域保留原分供查阅。用未舍入的合格领域分加权求和，除以这些领域的权重之和。按两位小数排名，同分并列。覆盖不同时宜先比较共同领域。
6. [计分实现](../benchmarking.js)在筛选前计算。榜单、价格、预算和斩杀线共用所选领域的成绩。价格不影响评分和名次。评测榜不更新 SOTA 标记。

### 原始成绩

[采集脚本](../scripts/ranking_feeds.py)记录各版本、字段和源表。网页「评测来源与依据」按领域列出原始链接、样本数和折算参数，日期为评测版本或更新日，缺失时使用本站采集日。

- [Vals AI](https://www.vals.ai/benchmarks) 11 项取公开 overall 下的 accuracy，按各单项页面的版本核对。
- [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) 10 项取公开单项成绩，保留 GDPval-AA 和 AA-Briefcase 的等级分及 Omniscience 的负分，排除综合指数。12 月 22 日的源表已无 Opus 5.5 和 Sonnet 5.5，未沿用旧分。Kimi K3.1 Pro 按本轮 Max 档匹配。
- Epoch AI 的 [Capabilities & benchmarking](https://epoch.ai/benchmarks) 5 项遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。从[原始数据包](https://epoch.ai/data/benchmark_data.zip)的自测表取 mean_score 乘以 100，排除 external 转录和综合指数。
- [LiveBench 2.0](https://livebench.ai/#/release/2026-12-16) 4 项使用 [2026-12-16 版分项成绩](https://livebench.ai/data/20261216/table.csv)。[LiveBench 原榜](../leaderboard.html?basis=live)保留 36 款型号、7 项评测、29 类子任务和 464 项任务，按[原始权重](https://livebench.ai/data/20261216/categories.json)求加权均值。[子项成绩](https://livebench.ai/data/20261216/breakdown.json)保留性能优化子项的原值，包括 Opus 5.6 的 109.7 和 GPT-6.3 Astra 的 104.9。[原榜说明](https://livebench.ai/data/20261216/notes.json)显示，两款 Claude 5.6 均使用 Max 档，各有两项任务的部分步骤由早期版本回退处理。
- [OpenCompass](https://rank.opencompass.org.cn/leaderboard/lm) 3 项分别取 Reasoning、Abstraction、Knowledge 的 Average。
- [LMArena](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset) 2 项采用 Text 和 WebDev 各自总榜的公开等级分，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 标注，排除无投票或版本有歧义的记录。
- [Terminal-Bench](https://www.tbench.ai/?version=4.0)、[Cognition](https://cognition.com/frontiercode)、[Proximal Labs](https://www.frontierswe.com/) 和 [TapTap Maker](https://maker.taptap.cn/leaderboard/) 各 1 项，分别核对 4.0 官方榜、FrontierCode 2.0、FrontierSWE v2 的 Proximus mean@5 和游戏开发 L2 通过率。
- [llm2014](https://llm2014.github.io/llm_benchmark/)、[Lech Mazur](https://github.com/lechmazur/nyt-connections#leaderboard-extended-version) 和 [BullshitBench](https://github.com/petergpt/bullshit-benchmark/blob/main/data/v2/latest/leaderboard.csv) 各 1 项，分别取致知月榜实测中位分、完整 940 题扩展版成绩、无执行错误记录的 green_rate。

### 斩杀线与价格

[斩杀线](../leaderboard.html?view=frontier)将评测成绩与目录中的按量报价配对。每款模型指定一个供应商和完整型号，优先选择研发方 API，部分固定版本采用 OpenRouter、Hugging Face 或 Vercel AI Gateway。报价取自当前 `data.json`，同一版本只使用指定渠道。仅对当前榜单已排名且有报价的模型比价。多源综合榜 85 款有可比报价，Muse Wonder Full 和 Step 5 Preview 暂缺。LiveBench 原榜 36 款中有 35 款可比，Nemotron 3.5 Super VL (NVFP4) 缺少对应报价。榜单的国产筛选按研发方归属，开放权重筛选采用原榜或版本表中已核对的标记，未知时不纳入，两者均独立于目录的 `traits`。

参考 [AIHOT 的斩杀线视图](https://aihot.news/leaderboard)，每百万 Token 费用按缓存读取单价 × 0.7、普通输入单价 × 0.2、输出单价 × 0.1 求和。排除缺价及套餐，不计写入、阶梯价格、促销和税费。人民币使用 [Frankfurter 2026-12-21 汇率](https://api.frankfurter.dev/v1/2026-12-21?base=USD&symbols=CNY)，1 美元折合 6.7042 元。榜单汇率随每批评测快照同步更新，交易日以 Frankfurter 返回值为准，目录的汇率仍按日更新。

横轴用对数刻度。按折算价从低到高扫描，同价取最高分，只有超过此前最高分才新增拐点。同分优先保留低价型号。预算和曲线都按显示舍入前的价格比较。改变筛选范围会重新计算最优价位，模型名次仍沿用原榜。

## 发布历史

[发布历史](../index.html#releases)按供应商和完整模型 ID 展示。日期采用模型原始发布依据 `release.source` 中的 `release.date`，平台上架时间、目录首次收录时间和 Git 提交时间都不参与推算。多个平台可提供同一款模型，供应商列表数字按入口计数。只有月份的记录保留到月，缺少依据的在库型号单独列出。第三方来源保留 `sourceType: secondary` 标识。

2026-12-22 刷新洞察时，48 个供应商的 1,940 个在库入口中，1,745 个有发布日期（1,710 个精确到日、35 个精确到月），195 个待核实。

[Artificial Analysis 发布目录](https://artificialanalysis.ai/models/releases)恢复后，读取了 564 条发布日期，与 [models.dev](https://models.dev/api.json) 交叉确认 OpenRouter 的 `meta/muse-glimmer-1.5` 于 2026-12-18 发布，标注为第三方依据。11 个在库入口和 1 个归档入口的旧榜单链接已更新，原日期不变。

[逐项核对记录](release-review-2026-12-21.md)列出 212 个原有来源分歧、96 个补录入口及 196 个待核实入口。修正原分歧中的 9 个入口，同步修正 2 个同版本入口。复跑仍有 216 个已登记日期与至少一个候选值不同，保留原始差异。Gemini Helium 的 5 个固定入口采用 Google 的 2026-12-18 公告。

无数字型号自动补日期时，要求研发方发布日志明确提及完整 ID，且另一个来源给出相同日期。Google 日志同时识别发布动词开头的条目和加粗的 GA 发布标题。浮动别名不继承原型号日期，批处理等特殊路由需逐项核实。

2026-12-13 核对后，48 个供应商的 1,899 个在库入口中，1,691 个有发布日期（1,663 个精确到日、28 个精确到月），208 个待核实。另从历史目录恢复 12 个已移出且有日期依据的入口。详见[发布日期核对记录](release-review-2026-12-13.md)。

目录同步在合并模型、核对旗舰分组后执行[发布日期核对](../scripts/release_dates.py)。先按完整的供应商和 ID 复用[已核实的证据](../scripts/release-evidence.json)，再按研发方和明确的型号交叉匹配新公告与独立目录。新发现的日期需要不同来源一致。证据不足的入口会在后续同步中继续核对。具体命令见[数据维护](maintenance.md#发布日期核对)。

归档与当前目录按 `(p, id)` 去重，重新收录的入口以当前目录为准。页面只显示在库入口的当前价格，归档不计入目录、SOTA 和 PK。

## SOTA 标记

最近核对：2026-12-22

SOTA 表示各研发厂商在相应能力方向的当前旗舰。以官方说明为准，用 [AIHOT](https://aihot.news/leaderboard) 发现候选。未标记可能表示尚未核实、型号缺失或映射不明。目录同步按精确的 provider 和 ID 保留标记，不自动继承到新版本、动态别名或加速变体。

2026-12-22 目录共 1,940 个入口、48 个 provider，其中 202 个入口具有 `sota` 标记，覆盖 46 个 provider。标记包含 `categories`（general／reasoning／coding／image）、`verifiedAt` 和官方 `source`。未复核项保留原日期。详见[本轮审计](sota-review-2026-12-22.md)和[上轮审计](sota-review-2026-12-13.md)。

MiniMax M4 和 Nano Banana 3 分别接替 M3.1 Flash 和 Nano Banana Pro。GPT-6.3 Astra 已接替 6.2 Astra，Healthcare 单独收录，不继承旗舰标记。Nano Banana 3 使用 OpenRouter 的 google/gemini-nano-banana-3 入口。

SOTA 榜单按研发方和型号去重后，只展示有专属品牌图标的 19 家研发方、25 款模型。侧栏和榜单筛选按展示型号计数。目录的 SOTA 筛选、供应商旗舰计数和 PK 仍覆盖全部已标记入口。

SOTA 与 PK 共用 `release.date` 和 `release.source`。202 个旗舰入口均有发布信息，豆包 Seed 2.1 Pro 的 3 个入口仅精确到月份。Step 5 已补齐正式发布日期，GLM-5.4 已改用官方来源。

[跨平台映射](../scripts/sota-groups.json)按已核实的研发方、版本和能力分组。每次目录更新均执行 [一致性检查](../scripts/sota_audit.py)，按精确入口补齐已知漏标，同组日期或能力冲突时停止并核查来源。原厂优先，缺失时按核实顺序选取第三方。只有分组的 `brand` 指向 `assets/brands/` 下已有的专属 SVG 时，才给代表入口写入 `sota.display`。使用占位图标 `model.svg` 或缺少图标的分组保留旗舰标记，暂不上榜。不同快照可通过 listedWith 共用一个榜单位置，保留各自发布日期。未经确认的同名入口列入 review。

SOTA 页标题右侧的图标可一键切换时间线卡片与紧凑列表，默认使用时间线；视图偏好保存在浏览器本地，刷新和切换语言后保留。列表保留研发方、模型名称、发布日期、能力与官方来源。

## GPT 生图模型（2026-12-13 补充 2.6）

OpenAI 分组收录 12 个 GPT 生图型号，包含通用别名及带日期的固定快照。价格单位为美元／100 万 tokens，采用标准 API 单价，不是每张图片价格，也不是 Batch 折扣价。

| 模型 | 文本输入 | 图片输入 | 图片输出 | 缓存文本输入 | 缓存图片输入 |
| --- | ---: | ---: | ---: | ---: | ---: |
| gpt-image-1 | 5 | 10 | 40 | 1.25 | 2.5 |
| gpt-image-1-mini | 2 | 2.5 | 8 | 0.2 | 0.25 |
| gpt-image-1.5、chatgpt-image-latest | 5 | 8 | 32 | 1.25 | 2 |
| gpt-image-2、gpt-image-2-2026-04-21 | 5 | 8 | 30 | 1.25 | 2 |
| gpt-image-2.5-flare、gpt-image-2.5-flare-2026-09-08 | 5 | 8 | 30 | 1.25 | 2 |
| gpt-image-2.5-sunburst、gpt-image-2.5-sunburst-2026-09-08 | 5 | 8 | 30 | 1.25 | 2 |
| gpt-image-2.6-flare、gpt-image-2.6-sunburst | 5 | 8 | 30 | 1.25 | 2 |

- Flare 侧重速度，适合日常生图和试构图；Sunburst 侧重质量与编辑控制，适合最终成图及细修。两者 token 单价相同，但每张图的 token 消耗可能不同。
- 带日期的名称用于锁定版本，不代表比通用别名更高级。Image 1、Mini、1.5 与 chatgpt-image-latest 的官方模型页已标记弃用。
- 实际费用由提示词文本、参考图输入及图片输出共同组成；尺寸、质量档位和实际 token 消耗都会影响账单。第三方平台的收费及映射以其说明为准。
- 生图行的 `in`／`cr` 表示文本输入／缓存文本输入，`out` 表示图片输出；`imagePricing.input`／`cachedInput` 单独记录图片输入／缓存图片输入。上下文与缓存写入没有确认数据，使用 `null`，页面显示“—”，不伪填为免费或零上下文。
- 各行 `source` 链接到官方模型说明，`verifiedAt` 为核对日期。原始 `reference/` 提取快照保持不变，后续刷新目录应保留这些官方补充条目。

来源：[官方价格表](https://developers.openai.com/api/docs/pricing)、[生图指南与成本计算器](https://developers.openai.com/api/docs/guides/image-generation)、[模型选择与提示指南](https://developers.openai.com/api/docs/guides/image-prompting)。旧模型价格见对应的 [Image 1](https://developers.openai.com/api/docs/models/gpt-image-1)、[Mini](https://developers.openai.com/api/docs/models/gpt-image-1-mini)、[1.5](https://developers.openai.com/api/docs/models/gpt-image-1.5) 和 [ChatGPT Image Latest](https://developers.openai.com/api/docs/models/chatgpt-image-latest) 模型页。

## 开源与国产标识

“开源”按已公开模型权重的口径，包含带商用或使用限制的许可证，不表示符合严格开源定义，使用时需查阅原始许可证。“国产”按模型研发方判断，不按 API 提供商、部署地区或访问入口判断。第三方平台同一模型保持相同研发方归属。

`traits.openWeights`、`traits.china` 分别使用 `true`／`false`／`null` 表示是／否／未知，缺失字段也视为未知；未找到权重不能直接推断为闭源。`traits.sources` 保存官方依据，`verifiedAt` 保存核对日期。列表显示确认的开源、国产标识，筛选支持不限／是／否／未知，并与其他筛选联动。

首批依据包括 [OpenAI 开放模型](https://openai.com/open-models/)、[Llama 模型仓库](https://github.com/meta-llama/llama-models)、[Gemma 文档](https://ai.google.dev/gemma/docs)、[DeepSeek](https://huggingface.co/deepseek-ai)、[Qwen](https://huggingface.co/Qwen)、[Kimi](https://huggingface.co/moonshotai)、[MiniMax](https://huggingface.co/MiniMaxAI)、[GLM](https://huggingface.co/zai-org)、[小米 MiMo 权重发布说明](https://mimo.mi.com/docs/en-US/news/latest/v2.5-open-sourced)。尚未核实的新型号和匿名模型保留未知，不能根据同厂商其他型号自动推断。

目录同步按 `(provider, id)` 保留标识，新型号默认未知。更新时逐型号核实来源，不自动继承同厂商或同系列的开放状态，也不要刷新未经复核的日期。

2026-12-01 按实际读取的官方模型卡补了 14 条入口：[DaisyRose-27B](https://huggingface.co/RadixArk/DaisyRose-27B)（开源，国产未知）、[Step 5](https://platform.stepfun.com/docs/zh/guides/models/step-5)（国产，开源未知）、[Ling-3.2-air](https://huggingface.co/inclusionAI/Ling-3.2-air)（开源、国产）与 [Ling-3.2-flash](https://www.ant-ling.com/en/docs/models/ling/)（国产，开源未知）、[Hy4 Flash](https://huggingface.co/tencent/Hy4-flash)（开源、国产）、[MiMo-V2.6-Pro-RL](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-RL)（开源、国产）。同型号的各平台入口保持一致；其他新型号和既有未核实型号仍为未知。

## 模型任务与模态

2026-12-13 按当前 48 个渠道的 1,899 个入口重算。所有在库入口至少有一项标注，覆盖 7 组 26 个任务。下表按供应商入口计数，同一入口可执行多项任务。任务覆盖数不能用来衡量模型表现或 API 在线率。

| 任务 | 全部入口 | 排除系列推断 |
| --- | ---: | ---: |
| 对话与写作 | 1,807 | 1,807 |
| 代码生成 | 1,630 | 1,576 |
| 翻译 | 970 | 5 |
| 图像理解 | 1,385 | 1,385 |
| 文字识别 | 743 | 3 |
| 图片生成 / 编辑 | 30 / 24 | 30 / 24 |
| 视频理解 / 生成 / 编辑 | 355 / 12 / 8 | 355 / 12 / 8 |
| 音频理解 / 语音识别 | 146 / 83 | 146 / 8 |
| 语音合成 / 语音对话 / 声音克隆 | 2 / 3 / 1 | 2 / 3 / 1 |
| 3D 生成 / 音乐生成 | 3 / 2 | 3 / 2 |
| 向量化 / 重排序 / 代码检索 | 5 / 1 / 1 | 5 / 1 / 1 |
| 代码补丁合并 / 内容审核 / 专用信息抽取 | 3 / 8 / 3 | 3 / 8 / 3 |
| 专用摘要 / 工具选择 / 模型路由 | 1 / 2 / 9 | 1 / 2 / 9 |

### 任务依据

- [分类脚本](../scripts/model_tasks.py)先识别专用接口。翻译专用模型、内容审核、补丁合并、工具选择和自动路由不会仅因输出文本就进入通用对话或代码生成。图片编辑按具体型号的资料核对，不根据价格字段判断。专用接口分组只收录专门提供这些服务的入口。
- 模态取自同渠道的 [OpenRouter](https://openrouter.ai/api/v1/models)、[Vercel AI Gateway](https://ai-gateway.vercel.sh/v1/models) 或 [models.dev](https://models.dev/api.json)。按完整 ID 匹配。仅对 Pi 确实转成小写的渠道做无歧义大小写转换。订阅计划与按量 API 分开。其余已核对的输入记录见[任务依据表](../scripts/task-evidence.json)，包括 Pi AI 1.10.0 的渠道注册表。Vercel 当前清单已查不到的 10 个 GPT-5 和 o3 系列入口采用 Pi AI 1.9.0 的[历史渠道记录](https://unpkg.com/@earendil-works/pi-ai@1.9.0/dist/providers/data/vercel-ai-gateway.json)，实际可用性需向网关确认。
- 每条任务路径保存任务 ID、输入、输出、来源和依据日期。常规文本模型根据已披露的输入输出标注通用理解能力（`modality`）。同一路径可包含参考素材，不保证单一素材可独立调用。声音克隆返回音色标识。保留 `imageGeneration` 兼容字段。推理、工具调用和结构化输出单独记入 `features`，未标注表示未确认。
- 代码生成收录 174 个编程旗舰入口（`flagship`）、529 个有具体型号资料的入口（`model`）、873 个描述明确提及编程的入口（`description`）和 54 个系列推断（`family`）。同一入口只计一次。名称、文本输出和工具调用都不能单独证明编程能力。代码生成标签不会反向改变 SOTA。
- 带星号的任务来自系列资料和渠道输入输出的交叉判断。例如 [Claude 使用说明](https://platform.claude.com/docs/en/overview)列出代码生成和翻译，[Gemini 音频说明](https://ai.google.dev/gemini-api/docs/audio)列出转写。只有明确列入依据表的渠道和型号才参与推断。转写还要求音频输入，文字识别要求图片输入。翻译包含基于多语言能力推断的文本翻译。排除系列推断后仍有依据模态、型号说明分类的记录。标注未逐一调用 API 实测。
- [Seedance 2.0 系列](https://docs.volcengine.com/docs/ark/seedance-2-0?lang=zh)支持多模态参考及视频编辑。新增 OpenRouter [Lyria 3 Pro Preview](https://openrouter.ai/google/lyria-3-pro-preview) 和 [Clip Preview](https://openrouter.ai/google/lyria-3-clip-preview)，分别按首和 30 秒片段计费，token 价格留空。两项发布日期取 [Gemini API 更新日志](https://ai.google.dev/gemini-api/docs/changelog#03-25-2026) 的 2026-03-25。历史审计报告保留迁移前数字。
### 代码生成复核（2026-12-13）

本次逐条复核原来标为系列推断的 580 个渠道入口。同一型号的地区、套餐和批处理入口分别计数。526 条改为具体型号依据，54 条保留星号。开启「排除系列推断」后，代码生成从 1,050 条增至 1,576 条。未调用付费 API 逐条测试，也未对编程能力排名。

[逐项记录](../scripts/task-evidence.json)中的 `evidence` 说明判断依据，`references` 补充版本映射或交叉核对链接。例如 [Gemini 3.1 Flash-Lite 模型卡](https://deepmind.google/models/model-cards/gemini-3-1-flash-lite/)在 LiveCodeBench 表里分别给出 2.5 Flash、2.5 Flash-Lite 和 3.1 Flash-Lite 的结果。[Microsoft Foundry](https://ai.azure.com/catalog/models/gpt-4o) 的 HumanEval 表可核实 GPT-4o 的 2024-08-06 快照。[火山方舟](https://docs.volcengine.com/docs/ark/model-release-announcement?lang=zh)明确说明 DeepSeek V4.1 Flash 经济版与标准版的权重相同。

| 仍保留星号的入口 | 数量 | 缺少的依据 |
| --- | ---: | --- |
| 名称含 `latest` 的动态入口 | 20 | 实际指向的型号可变，包含 3 条 Ministral 浮动别名 |
| Ministral 3 各尺寸的其他入口 | 13 | [模型卡](https://huggingface.co/mistralai/Ministral-3-8B-Instruct-2512)把 LiveCodeBench 列在 Reasoning 表，未确认这些入口使用该版本 |
| Seed 2.0 Mini | 5 | [编程评测](https://seed.bytedance.com/en/seed2)列出 Lite 和 Pro，未单列 Mini |
| Ling 3.0 Flash VL | 4 | [VL 模型卡](https://huggingface.co/inclusionAI/Ling-3.0-flash-VL)只说明继承语言、推理和长上下文能力 |
| GPT-5.2 Chat / Pro | 4 | [原厂编程评测](https://openai.com/index/introducing-gpt-5-2/)中 Thinking 的结果不能直接用于这两个版本 |
| GLM-4.5-X、AirX 和 GLM-5.2、5.3 Highspeed | 4 | 速度或客户端配置说明不足以确认版本等同 |
| Grok 4.3 | 2 | [发布说明](https://spacexsi.com/news/grok-amazon-bedrock)提及处理代码库，未单独确认代码生成 |
| Gemini 4 Neon Fast、Qwen3.8 Max Prime | 2 | 尚缺对应渠道和已核实版本之间的映射 |
