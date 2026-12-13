# 2026-12-13 模型发布日期核对

本次核查的是原先没有日期的 1,453 个在库入口。同一型号在不同供应商处分别计数。补齐 1,245 个，覆盖原缺口的 85.7%。另外 208 个保留在「日期待核实」中。原有 444 条发布日期、模型顺序、价格、上下文、旗舰标记和 12 条归档均未修改。

| 在库范围 | 核对前待核实 | 新增日期 | 仍待核实 |
| --- | ---: | ---: | ---: |
| OpenRouter | 383 | 304 | 79 |
| Vercel AI Gateway | 253 | 228 | 25 |
| Amazon Bedrock | 158 | 154 | 4 |
| OpenAI | 45 | 41 | 4 |
| Google | 20 | 17 | 3 |
| Anthropic | 12 | 12 | 0 |
| 其他供应商 | 582 | 489 | 93 |
| **全部** | **1,453** | **1,245** | **208** |

## 证据与精度

48 家供应商共 1,897 个在库入口，已有 1,689 个带日期，覆盖率 89.0%。本次新增的 1,245 个入口中有 1,220 个精确到日，25 个只精确到月。原厂发布页、开发者日志或模型卡支持其中 1,226 个入口，另有 19 个在页面上标注第三方来源。

[证据表](../scripts/release-evidence.json)按已核实的版本和精确入口保存取舍。对照字段 `checks` 记录第三方报告的日期，同一平台给出相同日期时保留代表记录，出现差异时保留不同候选值。对照结果按入口统计如下。

| 交叉核对结果 | 入口 |
| --- | ---: |
| 至少一条对照记录与采用日期相同 | 1,108 |
| 月份一致，日期精度不同 | 11 |
| 对照记录存在差异，采用原厂明确的发布记录 | 77 |
| 找到原厂依据，缺少可对应的第三方日期 | 49 |

第三方目录包括 [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) 的 `aa`、[LLM Stats](https://llm-stats.com/models) 的 `stats`、[models.dev](https://models.dev/api.json) 的 `dev`、[LLM Database](https://llmdb.com/models/gpt-audio) 的 `llmdb`、[实测 AI](https://shice.ai/models/glm-5.3-flashx) 的 `shice` 和 [Epoch AI](https://epoch.ai/models/glm-5) 的 `epoch`。前三个由同步脚本读取，其余按具体型号人工核实。缺少原厂精确日时，至少两家目录给出同一天才采用。以下六个型号共 19 个入口使用这一规则。

| 型号 | 采用日期 | 入口数 | 同日来源 |
| --- | --- | ---: | --- |
| GLM-4.7-Flash | 2026-01-19 | 8 | Artificial Analysis、models.dev |
| GLM-5-Turbo | 2026-03-15 | 4 | Artificial Analysis、models.dev |
| GLM-5.3-FlashX | 2026-09-18 | 4 | 实测 AI、models.dev |
| GPT Audio | 2025-08-28 | 1 | LLM Database、models.dev |
| Sonar、Sonar Pro | 2025-01-21 | 2 | Artificial Analysis、LLM Database，另有 [Perplexity 的一月公告](https://docs.perplexity.ai/docs/resources/changelog) |

## 关键取舍

- [Anthropic 发布日志](https://platform.claude.com/docs/en/release-notes/overview)公布 Claude Haiku 4.5 的日期为 2025-10-15。固定 ID 中的 20251001 不作为发布日。[OpenAI 发布日志](https://developers.openai.com/api/docs/changelog)将 GPT-4.1 系列的发布日期列为 2025-04-14。
- [GPT-5.2 Codex 的介绍页](https://openai.com/index/introducing-gpt-5-2-codex/)明确记录 2025-12-18。第三方目录中普通 GPT-5.2 的首发日和后续 API 开放日都不适用于这个版本。
- [GLM-5 原厂发布日志](https://docs.z.ai/release-notes/new-released)和[研究公告](https://z.ai/blog/glm-5)均标为 2026-02-12，部分评测站标为前一天。采用原厂发布日，保留第三方记录供复核。
- [DeepSeek 更新记录](https://api-docs.deepseek.com/updates/)区分 V4.1 Flash 首发和 1017 更新。根据 [AWS 型号表](https://docs.aws.amazon.com/en_en/bedrock/latest/userguide/model-lifecycle-legacy.html)，Bedrock 的 `deepseek.v3-v1:0` 对应 V3.1。[AWS 的 NVIDIA 型号表](https://docs.aws.amazon.com/en_en/bedrock/latest/userguide/model-card-nvidia-nvidia-nemotron-nano-12b-v2-vl-bf16.html)也明确标识了省略 VL 后缀的入口。
- [OpenRouter 的 GPT-6 Astra Pro 说明](https://openrouter.ai/openai/gpt-6-astra-pro)标明它是同一模型的推理配置。平台的批量、地区、速度和推理配置按明确的版本映射登记，未新增通用去后缀规则。
- [火山方舟发布公告](https://console.volcengine.com/ark/region%3Acn-beijing/docs/model-release-announcement)部分记录只有月份。保留公告精度，单独处理 [Seed 2.0 原版](https://seed.bytedance.com/en/blog/seed2-0-%E6%AD%A3%E5%BC%8F%E5%8F%91%E5%B8%83)和具体快照。

## 仍需核实

208 个入口分布在 23 家供应商。其中 55 个带有 `latest`，包括 OpenAI 剩余的四个动态入口。其他缺口包括聚合路由、缺少明确公告的版本、只有单一来源或来源有分歧的型号。例如 Grok 4.3 的第三方日期分别指向 4 月 17 日、4 月 30 日和 5 月 6 日，尚不足以给六个不同入口统一指定首发日。Pixtral Large 25.02 也缺少足以区分版本首发与云平台上架的证据。

后续每次目录同步都会重新检查缺口。写入后查看本地 `reference/release-review.json`，其中 `pending` 是仍缺日期的入口，`conflicts` 是已采用日期与其他候选的差异，两者分开统计。具体流程见[维护说明](maintenance.md#发布日期核对)。
