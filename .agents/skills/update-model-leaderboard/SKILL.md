---
name: update-model-leaderboard
description: 在 ai-models 项目更新模型评测榜、综合榜、分榜、LiveBench 原榜和斩杀线。适用于用户要求同步多家评测数据、补充缺失型号、核对评测版本或一键更新榜单全部数据时。单独更新目录价格或旗舰标记使用各自的项目 Skill。
---

# 更新模型评测榜

在项目根目录工作。调用本 Skill 默认完成全量更新与验证，包括评测、型号、目录报价、汇率和斩杀线。只预览时不改站点文件，只更新评测时复用当前目录报价。遵循用户指定范围，提交、推送、部署和定时运行按当次请求执行。

## 确定本轮范围

- 查看工作区已有改动，保留无关内容。读 [计分和来源](../../../docs/catalog-data.md#模型评测榜) 与 [维护说明](../../../docs/maintenance.md#模型评测榜)。对照 [AIHOT 本轮计分清单](https://aihot.news/leaderboard/sources) 识别来源、测试版本和上下线变化。成绩直接取各机构的独立结果。聚合站名次、厂家自报、仅供参考和暂停的项目不作为新增成绩。保留本项目的计分方案，若清单变动，核实原始数据和重复测试后再调整适配、分组、双语说明及测试。
- 全量更新时按 [update-model-catalog](../update-model-catalog/SKILL.md) 刷新共享目录和报价。若当次工作已完成目录同步，可直接复用并核对价格。目录更新后运行 `npm run insights:snapshot`，对照入口数和供应商数。单独核对榜单型号时只读目录。报告目录同步和榜单写入各自状态，避免将未刷新的价格称为最新。
- 使用 Python 3.10+、DuckDB、Node、curl、本机 Chrome 和 Node 版 Playwright。有可用环境时直接复用。若 `node -p "require.resolve('playwright')"` 不可用，可将现有模块目录加入 `NODE_PATH`，或用 `npm install --prefix reference/leaderboard-tools --no-save --package-lock=false playwright` 补齐并为后续命令设置 `NODE_PATH="$PWD/reference/leaderboard-tools/node_modules"`。无需修改站点依赖。Python 已安装 DuckDB 时可用 `python3 -B` 代替下方 uv 命令。

## 采集、复核、写入

1. 执行下方命令。脚本自动核对 LiveBench、TapTap 和致知的最新期次，抓取原始数据和 Frankfurter 美元兑人民币报价，校验来源、映射、覆盖和计分。在忽略目录 `reference/` 下生成独立批次，记下打印的完整目录为 `RUN`。

```bash
uv run --with duckdb python -B .agents/skills/update-model-leaderboard/scripts/refresh.py
```

2. 主动处理变化。检查批次中的 `report.json`，对照前后排名、分榜数量、计分项覆盖下降、退出综合榜及缺价名单。检查 `unmatched.json` 中的未匹配原名和测试，优先核对新发布、多家覆盖、用户点名及已有型号缺测的记录。可与前一批次对比发现新增。不同档位或历史型号可能同时存在，不能将所有未匹配项当成新模型。
3. 在 [跨榜型号表](../../../scripts/benchmark-models.json) 登记核实的精确版本。新增非 LiveBench 型号填入名称、研发方、国产和开放权重标记、目录 ID、精确渠道与价格键、来源原名。Arena 的 text 和 webdev 分开匹配。每个来源固定一个配置，不按最高分挑档位。区分 Flash、Pro、日期版本、预览版和量化版。无可靠报价时保留成绩并置空价格键，不借相邻版本补价。缺测不补零，不以 LiveBench 是否收录决定参榜资格。
4. 换期时按官网版本和字段核对 [LiveBench 导入器](../../../scripts/import_livebench.py) 的 RELEASE、型号、档位、权重及 [来源适配](../../../scripts/ranking_feeds.py) 的 EDITION、MONTH、单项版本、单位和其他数据接口。核查官方归档版本与 [浏览器读取器](../../../scripts/read-terminal-board.cjs) 一致。遇到更名、来源不可用或解析变更，先查上游并修正后重跑。更换期次、地址或原文件不全时重新在线采集。仅修改映射或目录报价时，以原批次运行下方第一条命令重新预览。保留真实负分、零分和各自量纲，不降低校验门槛来掩盖数据缺失。
5. 复核完成后，使用同一批次执行第二条命令。将 `RUN` 设为实际目录。只预览的请求到复核结束即止。不能解决的来源缺失或数据冲突须保留上一份可用榜单并报告具体原因。

```bash
uv run --with duckdb python -B .agents/skills/update-model-leaderboard/scripts/refresh.py --replay "$RUN"
uv run --with duckdb python -B .agents/skills/update-model-leaderboard/scripts/refresh.py --replay "$RUN" --write
```

## 验收和交付

- 脚本复核原始文件、候选结果、当前榜单和目录的一致性，重跑独立计分测试，校验通过后原子替换 `leaderboard.json`。有改动时批次内保存 `previous.json`。综合分、分榜名次和斩杀线在浏览器实时计算，不另存手工名次。
- 复用已有预览服务或用 `npm run dev` 启动。按实际端口执行 `node scripts/check-leaderboard.cjs http://localhost:3456/`，检查中英文、分榜、来源明细、价位、预算和移动布局。遇到异常先定位并修复，在本次任务内复测。同步 `docs/catalog-data.md` 及有关文档的实际成绩条数、型号数、来源、版本、报价覆盖和汇率。运行 `git diff --check`。
- 回复采集日期、实际计分来源与项目数、候选和参排数、可比价数量、增减及明显变动、仍待核对的型号或缺失来源、验证结果和发布状态。明确离线复用的数据日期。
