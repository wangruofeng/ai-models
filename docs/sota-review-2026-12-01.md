# SOTA 核对记录（2026-12-01）

## 两阶段更新与统计

本轮先执行 update-model-catalog，再以同步后的工作区为基线执行 update-sota-models。

- 目录：Pi 源站 1658 条、官方补充 145 条，共 1803 条、47 个 provider；相对上次提交新增 11、移除 24、变更 26 条。
- SOTA：基线 168 个标记；本阶段新增 12、移除 3、更新 0，最终 177 个入口、44 个 provider。新增标记与 13 条补齐的 release 均使用 2026-12-01，其余 165 个标记保留原日期。
- SOTA 阶段所有非 sota／release 字段与基线完全一致。目录同步导致下架的 `[opencode-go] step-5-preview` 和 `[baseten] nvidia/nvidia-nemotron-3-ultra-550b-a55b` 两个存量标记随条目移除，不计入本阶段移除数。

## 依据与维护判断

以 [AIHOT 模型榜](https://aihot.news/leaderboard)（页面显示 12/1 20:06 更新）交叉核对：前列仍为 Claude Fable 5.2、Gemini 4 Neon／Carbon、GPT-6.2 Astra，没有比现有标记更新的主流厂商旗舰；榜单未收录 Step 5、Neon Fast、Kimi Pro、DaisyRose、GLM-5.4。本轮联网搜索工具额度耗尽，只读取可直接访问的官方页面；Hugging Face 模型卡通过 raw README 读取。

| 厂商 | 本轮判断 | 官方来源 |
| --- | --- | --- |
| StepFun | 正式版 Step 5 的官方文档称其为「面向 Agentic Work 打造的最新旗舰模型」，列于模型列表首位；标记 opencode-go、OpenRouter、Vercel 三个入口 general／reasoning／coding，移除 Step 5 Preview 三个标记。官方下线文档未列 Preview，Preview 仍在售；移除依据是「当前旗舰」口径，与上轮 GPT-6.2 Astra 替代 GPT-6 Astra 的处理一致。SOTA 页代表映射改为 `stepfun/step-5` | [Step 5](https://platform.stepfun.com/docs/zh/guides/models/step-5)、[模型列表](https://platform.stepfun.com/docs/zh/guides/models)、[下线与迁移](https://platform.stepfun.com/docs/zh/guides/models/deprecations.md)、[Preview](https://platform.stepfun.com/docs/zh/guides/models/step-5-preview) |
| RadixArk（新研发方） | DaisyRose-27B 官方卡与博客称其为 "RadixArk's first model"，是基于 Qwen3.8-27B 纯 RL 训练的多模态推理模型，侧重长程 Agent／编程任务。官方未用「旗舰」一词；作为该研发方首个且唯一入库型号，按研发方当前旗舰口径标记 reasoning／coding，发布日期取博客日期 2026-11-18。SOTA 页新增精确代表映射 | [模型卡](https://huggingface.co/RadixArk/DaisyRose-27B)、[博客](https://www.radixark.com/blog/daisyrose-27b) |
| Moonshot | Kimi K3.1 Pro 仍为旗舰。AWS 模型卡确认 `in.moonshotai.kimi-k3.1` 是 `moonshotai.kimi-k3.1` 的印度区域推理配置（"routes requests only among India-geography Regions"），补标；补 NVIDIA 目录入口。`~moonshotai/kimi-pro-latest` 是动态别名（"always redirects to the latest model in the Kimi Pro family"），不标 | [AWS 模型卡](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-moonshot-ai-kimi-k3-1-highspeed.md)、[K3.1 Pro](https://www.kimi.com/en/blog/kimi-k3-1-pro)、[OpenRouter 别名](https://openrouter.ai/~moonshotai/kimi-pro-latest) |
| OpenAI | GPT-6.2 Astra 仍为旗舰；公告确认 GPT-6.2 Sol 同日（2026-11-17）上线并定位为 "efficient and versatile"，为 Sol 四个入口补 release，不标 SOTA | [公告](https://community.openai.com/t/gpt-6-2-astra-and-sol-are-now-available/1417531) |
| Thinking Machines | Inkling 2 Small 不变；补 Fireworks serverless 入口 `accounts/fireworks/models/inkling-2-small`，与既有 Fireworks 入口同一命名规则 | [Inkling](https://thinkingmachines.ai/inkling/) |
| NVIDIA | Nemotron 3 Ultra 不变；官方 NVFP4 卡确认该 checkpoint 是 Nemotron 3 Ultra 的量化版本，补 Fireworks 入口 general／reasoning；补 NVIDIA 目录中的 Mistral Large 4 入口 | [NVFP4 卡](https://huggingface.co/nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-NVFP4)、[Nemotron 3 Ultra](https://research.nvidia.com/labs/nemotron/Nemotron-3-Ultra/)、[Mistral Large 4](https://docs.mistral.ai/models/mistral-large-4-0) |
| Qwen | Qwen4 Max 不变；补个人套餐 qwen-token-plan-individual 及其 cn 入口 | [当前旗舰](https://docs.qwencloud.com/developer-guides/getting-started/latest-model) |
| inclusionAI | 维持 Ling 3.1 Flash 1019。ant-ling 官网把 Ling-3.1-flash 标为 Flagship，Ling-3.2-flash（2026-11-05 上线）定位为 Native Multimodal，未称旗舰；Ling-3.2-air 官方卡为轻量开源型号（124B／5.5B 激活），是 Ling-3.0-flash-VL 的后继。Ling 3.2 Flash 没有官方权重页 | [Ling 模型页](https://www.ant-ling.com/en/docs/models/ling/)、[Ling-3.2-air 卡](https://huggingface.co/inclusionAI/Ling-3.2-air)、[1019 卡](https://huggingface.co/inclusionAI/Ling-3.1-flash-1019) |
| Tencent | Hy4 不变。Hy4 Flash 官方卡称 "our most cost-effective Hy model to date"，OpenRouter 描述为约四分之一参数量的性价比变体，不标 | [Hy4 Flash 卡](https://huggingface.co/tencent/Hy4-flash) |
| Google | Carbon／Neon 不变。AI Studio 模型列表没有 Gemini 4 Neon Fast；`~google/gemini-{carbon,hydrogen,neon}-latest` 为动态别名，均不标 | [模型列表](https://aistudio.google.com/docs/models)、[OpenRouter 别名](https://openrouter.ai/~google/gemini-neon-latest) |
| Xiaomi | MiMo-V2.6-Pro 仍为旗舰。HF 卡称 MiMo-V2.6-Pro-RL 为 "the flagship checkpoint of the MiMo-V2.6 series"，但 Pro-MOPD 卡写明是 RL 的 "MOPD upgrade"，官方型号页未说明 API 对应哪个 checkpoint，暂不标 RL 入口 | [Pro-RL 卡](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-RL)、[Pro-MOPD 卡](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-MOPD)、[型号页](https://mimo.mi.com/models/en-US/mimo-v2.6-pro) |

上表以外的厂商本轮没有重新核实，标记与日期沿用 [2026-11-26 记录](sota-review-2026-11-26.md)。

## 未确认范围与缺口

- Step 5 发布日期：官方文档与定价页没有日期；stepfun.com/step-5 与 /news 为前端渲染页面，抓取不到正文；Hugging Face 没有 Step 5 权重仓库。OpenRouter 上架日期为 2026-11-30，但平台上架日期不能替代发布日期，三个入口保留未知并在 SOTA 页排末尾。
- 豆包 Seed 2.1 Pro：火山引擎发布通告只到年月（202609），官方博客正文无法读取；不用模型 ID 日期后缀推算，保留 `2026-09`。
- 未标记的新条目：Fireworks `kimi-k3p1-pro-ultrafast`（Ultrafast 变体）、Gemini 4 Neon Fast（radius、Vercel，Google 官方目录无此型号）、`seaglass-alpha-free`（OpenCode 文档页 404，研发方未知）、LiquidAI LFM2.5（卡内没有旗舰定位表述）、MiMo-V2.6-Pro-RL（见上表）。
- OpenRouter `stepfun/step-5-preview` 的上下文由 1,000,000 降为 262,144，与其余平台及官方文档的 1M 不一致。这是目录同步阶段的平台数据变化，SOTA 阶段不改价格与上下文，待下次目录刷新时核对。
- WebSearch 与 web_reader 额度耗尽（2026-12-16 重置），无法全网搜索补日期；NVIDIA build、Fireworks 模型页为前端渲染或 404，NVIDIA／Fireworks 入口身份按目录命名规则与官方模型卡确认。

## 开源与国产标识补充

SOTA 校验完成后，另按本轮实际读取的官方来源为 14 条入口补充 `traits`，不凭同厂商或托管平台推断：

| 型号 | 入口数 | 开源 | 国产 | 依据 |
| --- | --- | --- | --- | --- |
| DaisyRose-27B | 2 | 是（Apache-2.0，BF16／FP8／NVFP4 权重） | 未知（研发方归属未核实） | [模型卡](https://huggingface.co/RadixArk/DaisyRose-27B) |
| Step 5 | 3 | 未知（没有权重仓库，不推断闭源） | 是 | [官方文档](https://platform.stepfun.com/docs/zh/guides/models/step-5) |
| Ling-3.2-air | 1 | 是（MIT，官方称 open-weight） | 是 | [模型卡](https://huggingface.co/inclusionAI/Ling-3.2-air)、[Ling 模型页](https://www.ant-ling.com/en/docs/models/ling/) |
| Ling-3.2-flash | 2 | 未知（没有官方权重页） | 是 | [Ling 模型页](https://www.ant-ling.com/en/docs/models/ling/)、[API 文档](https://developer.ant-ling.com/en/docs/api-reference/chat/openai) |
| Hy4 Flash | 5 | 是（Tencent Hy License 权重） | 是 | [模型卡](https://huggingface.co/tencent/Hy4-flash) |
| MiMo-V2.6-Pro-RL | 1 | 是（MIT） | 是 | [模型卡](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-RL) |

这一步只新增 `traits`，与 SOTA 阶段结束时的快照逐条比较，其余字段与 1366 条既有标识完全不变。

## 验证

- validate_sota.py（基线为同步后工作区快照，校验对象为 SOTA 阶段结束时、补 traits 之前的快照）：models 1803、sota 177、providers 44、added 12、removed 3、updated 0、release_updated 13、sota_release_missing 3。
- node --check app.js、git diff --check 通过。
- 浏览器验收：http://localhost:3456/sota.html，28 张卡片、28 个不同 ID、22 个研发方，日期倒序、未知日期排末尾；Step 5 与 DaisyRose 27B 可见，Step 5 Preview 未出现；中英文、明暗主题、时间线／列表切换正常；390×844 下 scrollWidth 与 clientWidth 同为 375，无横向溢出；页面内 error、unhandledrejection、console.error 捕获为 0。未提交、未推送、未部署。
