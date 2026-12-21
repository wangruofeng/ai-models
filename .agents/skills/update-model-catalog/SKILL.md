---
name: update-model-catalog
description: 合并 Pi、OpenAI、OpenRouter 和 models.dev 目录更新本项目 data.json、原始数据快照和 README 统计。当用户要求刷新模型目录、同步 Pi 模型或更新模型价格数据时使用。
---

# 更新模型目录

本项目是零构建依赖的静态站点，默认同时抓取 Pi JSON API（pi.dev/api/models）、OpenAI 模型目录与发布日志、OpenRouter API 和 models.dev。每次同步自动交叉核实发布日期，包括新增入口、非旗舰和以往未补齐的入口。规则见 docs/catalog-data.md。

在项目根目录执行：

```bash
python3 .agents/skills/update-model-catalog/scripts/update_models.py
python3 .agents/skills/update-model-catalog/scripts/update_models.py --write
node --check app.js
git diff --check
```

第一条只抓取、校验并预览新增／移除／变更统计。用户已经要求更新时，校验通过后直接执行 `--write`，无需重复确认。第二条会重新获取最新数据并写入文件。离线回归同时指定 `--html /tmp/pi-models.json --sources-dir /tmp/snapshots`，`--html` 提供 pi.dev/api/models 的原始 JSON 响应，目录下 dev、or、vercel、oa、log 对应脚本 URLS 的原始响应。

完整同步在旗舰归组后按渠道刷新任务，Vercel AI Gateway 用于任务、能力和计费冲突检查。只更新任务时运行 `python3 -B scripts/refresh_tasks.py` 预览，再加 `--write`。离线时用 `--sources-dir` 提供 dev、or、vercel。具体型号和系列推断分开记录，规则及验证见 docs/maintenance.md「单独更新任务标签」。复核 docs/catalog-data.md 的统计，并运行 `npm run insights:snapshot`。

写入后检查 reference/catalog-review.json 的 added、new_pi、review、conflicts、retained，按近期发布和官方公告优先核对。Pi 无变化也必须检查其他来源，不能把待核对项当作已合并。官方确认但缺少第二来源的重点型号应主动查官网模型卡、价格表、发布公告或其他平台，核实后补入带 source 的条目并重跑。按 update-sota-models 核实旗舰、发布日期和页面，核对 docs/catalog-data.md 统计。

## 免费资格与计费复核

1. 全量同步在合并所有渠道后执行 `scripts/billing.py`。逐条检查输出和 `reference/catalog-review.json` 中的 billing.pending、missing、counts。新增零价、证据过期、价格冲突或已消失的 ID 均要核查，不能仅凭源站数字、名称含 free、开放权重或同型号其他渠道的价格判定免费。
2. 按精确 (provider, id) 查官方价表和 API 目录，核对地区、订阅门槛、配额、限时活动、缓存、图片、工具和非 Token 收费。只在官方明确无需付费订阅且模型调用免费时使用 free。普通请求限速可保留并注明。试用额度 quota、限时免费 limited、套餐 subscription、按量 paid、未确认 unknown 均不进入免费筛选。渠道有订阅前提时优先标套餐，优惠条件写入说明。路由浮动价使用 variable，非 Token 金额保留原币种和单位。
3. 在 `scripts/billing-evidence.json` 维护精确 ID 清单、kind、官方 HTTPS source、实际核对日 verifiedAt、双语说明 zh/en。活动有截止日时填 endsAt。仅本次核过的 ID 可更新日期，必要时拆组。常规复核周期 30 天，限时 7 天。到期只降级待确认，不自动延长。检查原始渠道价格后再恢复被置空的字段。
4. 只更新资格时无需刷新其他目录。保存 OpenRouter、Vercel 官方原始 JSON，运行 `python3 -B scripts/billing.py --router /tmp/or --gateway /tmp/vercel` 预览，加 `--write` 写入。复查 pending 和 diff，运行 `python3 -B -m unittest discover -s scripts`、`node --test local-insights/*.test.cjs`、`npm run insights:snapshot`，用浏览器检查免费筛选、搜索、标签来源、订阅空价。报告待确认项和核对范围，勿宣称已实测付费接口。

## 发布日期核对

1. 目录合并和 SOTA 分组完成后，`update_models.py` 自动调用 `scripts/release_dates.py`，Pi 没有变化也执行。共用 models.dev 和 OpenAI 发布日志，并读取 Anthropic、Google、智谱、DeepSeek、Kimi、阿里云及 Artificial Analysis、LLM Stats。离线时在同一快照目录提供 `ant google glm ds kb alirel llma llmstats`，对应地址见 `scripts/release_sources.py`。缺失或解析失败时查看 warnings，补抓后复查，离线模式不访问网络。
2. 只补日期时先运行 `python3 -B scripts/release_dates.py`，核实后加 `--write`。写入后逐项检查 `reference/release-review.json` 的 pending、conflicts 和 warnings。优先查新增入口和整组缺失的型号，按研发方检索官网公告、更新日志、模型卡，再与独立评测目录比对。用多个平台重复引用的 models.dev 数据只算一个来源。
3. 新型号按研发方和完整版本核对。自动发现要求不同来源明确给出同一天。官方首发公告优先，只有第三方依据时需要两个不同目录一致，并保留 `sourceType: secondary`。出现冲突，先区分首发、固定快照、API 开放和平台上架。人工核实时把决定、链接、交叉证据和精确的 `provider ID` 记录在 `scripts/release-evidence.json`，重跑脚本验证。只有月份就保留月份。不可从 ID 尾号、created、更新时间、首次收录时间推断发布日期，不把浮动别名、第三方衍生版或相似型号套用原版日期。
4. 默认保留已有日期。纠错时同步复核映射及所有受影响的同版本入口，记录取舍。运行 `python3 -B -m unittest discover -s scripts`，核对发布历史、归档和 PK，更新 docs/catalog-data.md 的覆盖统计。用户仅要求日期时，比较更新前后数据，确保不改动其他字段。

## 数据约束

- 写入时同步维护 `release-archive.json`。已移出目录且带发布依据的入口保留最后记录的型号、上下文和发布日期。重新收录同一 `(provider, id)` 时以当前目录为准。检查「发布历史」页的时间线、日期待核实列表和跨供应商 PK，避免把平台上架日期或同步日期当成发布日。

- `priceNote` 为官方核对的中英文价格条件（`zh`／`en`／`source`／`verifiedAt`），同步按精确 `(provider, id)` 保留；到期优惠须重新查官方价格，不凭说明自动覆盖数字。

- `data.json` 是页面实际消费的数据；`reference/pi-models-data.json` 是原始提取快照，`reference/` 已被 Git 忽略，不强制提交。
- 模型以 `(provider, id)` 唯一标识；保持源站 provider 和模型顺序。源站移除的普通条目随同步移除。
- 带 `source` 且无 `catalogSources` 的条目属于人工补充数据，必须完整保留，包括 `imagePricing`、`verifiedAt`、`null` 等字段。Pi 补录时同键只保留一条，保留人工字段并核查差异。带 catalogSources 的自动补充条目需持续复核来源。
- 金额单位为美元／百万 tokens。`Varies` 保持字符串，未知值转为 `null`，不能当作免费或零上下文。
- `traits` 保存开源（包含开放权重）与国产属性，值为 `true`／`false`／`null`，附官方来源与核对日期。脚本按 `(provider, id)` 保留；新型号或未核实型号视为未知，不能凭托管平台推断国产，也不能凭同厂商其他型号推断开源。更新时遵循 `docs/catalog-data.md` 的标识口径，未复核不得刷新日期。
- `sota` 是人工核实的旗舰标记，包含能力分类、官方依据和核对日期。脚本按 `(provider, id)` 保留现有标记，新型号不自动标记；更新目录时核对 `docs/catalog-data.md` 的 SOTA 维护规则与各厂商官方发布，及时移除过时标记、补充新旗舰。不得根据价格或版本号自动认定，不修改未重新核实的日期。
- `update_models.py` 顶部的 `MANUAL_OVERRIDES` 保存人工核对的字段覆盖（如 deepseek 两条缓存写入价源站误标为 0，实为未披露，置 `null`）。同步时自动应用，无需同步后再人工回填；条目下架时脚本会警告，届时应清理对应覆盖。
- 脚本核对页面总数、provider 分组数、重复 ID、数值和补充数据，再开始写入；解析失败时不修改文件。不要将当前模型数量硬编码为未来更新的验收条件。
- README 的总数和同步日期自动更新。GPT 生图说明维护在 `docs/catalog-data.md`；如果 README 结构变动导致脚本停止，先适配脚本再重跑。

完成后检查差异并报告源站数量、补充数量、总数、provider 数量和新增／移除／变更数量。默认不提交、不推送、不部署。
