---
name: update-sota-models
description: 当用户要求刷新本项目所有模型的 SOTA 状态、更新旗舰标记或参考 AIHOT 调整 SOTA 配置时使用。同时维护 SOTA 独立页的模型展示与发布日期。仅同步目录或价格时使用 update-model-catalog。
---

# 更新 SOTA 模型

在项目根目录操作，默认简体中文。用户已要求更新时，核实后直接写入；默认不提交、不推送、不部署。

## 口径

先读 `docs/catalog-data.md` 的「SOTA 标记」和 `data.json`。SOTA 表示**各研发厂商在相应能力方向的当前旗舰**，不等同跨厂商第一、全部榜单前 N 名或每个平台最贵型号。除非用户要求调整，否则保持此定义。

模型以 `(p, id)` 唯一标识；`p` 是 API provider，不一定是研发方。`sota` 对象包含 `categories`（非空数组，值限 general／reasoning／coding／image）、`verifiedAt`（实际核对的北京时间日期）及 `source`（官方 HTTPS URL）。未标记时删除 `sota`；未重新核实不得刷新日期。

## 更新流程

1. 检查 `git status`，复制**当前工作区**数据作为校验基线，不以 HEAD 替代工作区已有改动：
   ```bash
   sota_before=$(mktemp /tmp/ai-models-sota-before.XXXXXX)
   cp data.json "$sota_before"
   ```
2. 扫描全部模型和存量标记，按研发厂商归并候选，不只检查已有 SOTA。参考 [AIHOT 模型榜](https://aihot.news/leaderboard)，按需要读取编程／科研分榜和模型详情；关注更新时间、评测覆盖及暂不排名原因。榜单用于发现候选与交叉核对，不自动按名次打标，不复制完整评测库或分数。按当前环境可用联网工具读取真实页面，来源受阻时如实报告。
3. 读取厂商当前模型目录、发布、模型卡或 API 文档，确认旗舰定位、能力及取代关系，保存实际读取的官方来源。版本号、Flash 后缀不能单独决定旗舰。榜单与官方定位不一致时记录维护判断及理由；未知不等于非 SOTA。历史 `docs/sota-review-*.md` 仅作导航，不能当作当前证据。
4. 按精确 `(p, id)` 更新已确认同型号入口，移除被取代的旧标记。区域、固定快照和 batch 需身份映射清楚；Highspeed／UltraSpeed 需官方同能力依据；Fast／Ultrafast／Prime／Pro／free／动态 latest 不凭名称或价格继承。普通别名不自动等同最新日期快照，显示名仅辅助映射，歧义需平台证据。
5. **模型数据仅改 `sota` 和经核实的 `release`**，保留条目顺序、provider 统计、价格、上下文、traits、图片计价及其他字段。`release` 含 `date` 和 HTTPS `source`，优先使用官方来源，用于 SOTA 页与 PK 对比的发布时间；日期按官方发布的年月日原样记录，只有月份时保留 `YYYY-MM`，未知不编造，不使用核对日期、平台上架日期或模型 ID 日期替代。新旗舰未入库时先核对多源目录候选和官方发布。用户要求收录或同步目录时先运行 update-model-catalog，补齐已核实入口后再保存 SOTA 校验基线。仅做标记审计时记录缺口及可用来源，移除过时标记。
6. **主动补齐发布时间**：目录同步已自动核对所有入口的发布日期。单独刷新旗舰时也运行 `python3 -B scripts/release_dates.py`，按 update-model-catalog 的「发布日期核对」复核并加 `--write` 补齐，保留更新前的校验基线。扫描所有 SOTA 和主流研发方当前主力型号的 `release`，同时检查仅到月份的记录，覆盖 OpenAI、Anthropic、Google、SpaceX/xAI、小米 MiMo、MiniMax、Qwen 等。缺失时全网搜索，优先官网发布页、官方 changelog、模型卡和公告，区分首次发布、开放权重、平台上架与网页更新时间。无官方日期证据时可使用可信评测机构等次级来源，加 `release.sourceType: secondary` 并在审计中说明；无法确认则保留未知或月份并报告缺口。精确同型号入口同步日期，不凭相近名称继承。SOTA 页与 PK 对比共用这些字段。审计输出日期新增／校正数量、来源、未覆盖型号。
7. 更新 `docs/catalog-data.md` 的核对日期、实时标记／provider 数及维护说明；写入 `docs/sota-review-YYYY-MM-DD.md`，记录采用型号、官方依据、更替判断、缺口和未核实范围。不沿用历史数量，不将全目录扫描称为全厂商核实。

8. **逐供应商交叉核实**。运行 `python3 -B scripts/sota_audit.py`，结合全部 provider、reference/catalog-review.json 的新增、冲突及缺失项、原厂当前型号和分发平台文档，逐厂商逐能力检查零标记、同名异版、不同 ID 的同版、第三方独有型号和旧旗舰残留。包括 OpenAI、Codex、Azure、Bedrock、OpenRouter、Vercel 等。优先最新已正式发布且官方确认替代的型号。第三方仍主推旧款时不得沿用，第三方新款先查官方证据，未入库时按第 5 步处理。不同能力线可并存。不能用上架日、核对日、榜单分数或版本字符串决定新旧。按平台保留价格和上下文，不凭同名传播。
9. **同步标记与榜单**。维护 scripts/sota-groups.json，一组一个已确认型号，entries 按优先顺序填精确的“provider 空格 ID”，首选原厂，缺失时以已核实第三方入口代表。不同快照确需合并展示可用 listedWith 指向同研发方主组，单独保留日期。新组须有至少一条已核实的 sota 和 release。更替时清理旧映射及全部旧标记，不能把新型号和旧型号列为同一组。在 data.json 修改本轮核实的字段后运行 `python3 -B scripts/sota_audit.py --write`，生成唯一的 sota.display，补齐映射内漏标，能力或日期冲突须查证后再写。复查 missing、review、by_provider，记录无法确认的项。未重新核实的入口只切换展示信息时保留核对日。
10. **浏览器交叉验收**。以实际本地端口验证中英文、明暗主题、移动端。核对每个供应商的收藏下拉计数、主列表分组计数、模型徽标、仅 SOTA 筛选、PK、独立页时间线与列表。星标是用户选择，双向切换并刷新确认一致，绝不按 SOTA 自动收藏。独立页数量应等于 audit.groups，核实新版出现、旧版消失、来源、日期倒序和去重。区分本地与线上，提交部署按用户指示。

## 校验与交付

```bash
python3 .agents/skills/update-sota-models/scripts/validate_sota.py --before "$sota_before" --date YYYY-MM-DD
node --check app.js
git diff --check
```

替换为实际核对日期。校验脚本只读，检查仅 `sota`／`release` 变更、格式、日期并计算数量，不替代联网事实核实；未变动旧标记可保留原日期。运行过程中保留基线路径，跨终端调用时显式传递该路径。

检查新旧旗舰及跨平台映射后，汇报新增／移除／变更／最终标记数、重要缺口、核对记录链接及提交部署状态。若仅部分来源可核实，明确实际范围。
