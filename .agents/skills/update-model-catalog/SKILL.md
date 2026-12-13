---
name: update-model-catalog
description: 合并 Pi、OpenAI、OpenRouter 和 models.dev 目录更新本项目 data.json、原始数据快照和 README 统计。当用户要求刷新模型目录、同步 Pi 模型或更新模型价格数据时使用。
---

# 更新模型目录

本项目是零构建依赖的静态站点，默认同时抓取 Pi HTML、OpenAI 模型目录与发布日志、OpenRouter API 和 models.dev。合并规则见 docs/catalog-data.md，脚本依赖 scripts/catalog_sources.py。

在项目根目录执行：

```bash
python3 .agents/skills/update-model-catalog/scripts/update_models.py
python3 .agents/skills/update-model-catalog/scripts/update_models.py --write
node --check app.js
git diff --check
```

第一条只抓取、校验并预览新增／移除／变更统计。用户已经要求更新时，校验通过后直接执行 `--write`，无需重复确认。第二条会重新获取最新数据并写入文件。离线回归同时指定 `--html /tmp/pi-models.html --sources-dir /tmp/snapshots`，目录下 dev、or、oa、log 对应脚本 URLS 的原始响应。

写入后检查 reference/catalog-review.json 的 added、new_pi、review、conflicts、retained，按近期发布和官方公告优先核对。Pi 无变化也必须检查其他来源，不能把待核对项当作已合并。官方确认但缺少第二来源的重点型号应主动查官网模型卡、价格表、发布公告或其他平台，核实后补入带 source 的条目并重跑。按 update-sota-models 核实旗舰、发布日期和页面，核对 docs/catalog-data.md 统计。

## 数据约束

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
