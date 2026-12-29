# 开发与部署

## 运行

纯静态站点，无需构建。首次运行先安装开发依赖：

```bash
npm install
npm run dev
```

打开 http://localhost:3456，介绍页为 http://localhost:3456/about.html。保存 HTML、CSS、JavaScript、`data.json`、`provider-apis.json` 或 `assets/` 下的资源后，浏览器自动更新；CSS 修改直接注入，其他文件修改触发页面刷新。按 `Ctrl+C` 停止服务。

开发服务使用 BrowserSync，配置位于 `bs-config.cjs`；默认端口为 3456，占用时实际地址以终端输出为准。发布时仍直接使用静态文件，无需上传 `node_modules/` 或运行开发服务。

## 部署

Cloudflare Pages 直接连接 GitHub 仓库，推送到 `main` 后自动部署。框架预设为「无」，构建命令留空，构建输出目录为 `.`，无需安装依赖。正式域名为 `ai-models.wangruofeng007.com`。GitHub Pages 已停用。

## 目录结构

```
├── index.html      # 模型目录、#releases 发布历史、#compare 对比及 #api 地址
├── releases.js     # 供应商筛选、发布时间线、归档及 PK 入口
├── releases.css    # 发布时间线和移动端供应商选择
├── release-archive.json # 带发布日期且已移出目录的型号
├── about.html      # 项目介绍
├── leaderboard.html # 模型评测榜，使用独立的 leaderboard.js 和 leaderboard.css
├── leaderboard.json # 多源评测原始成绩、来源映射、参照组与权重
├── benchmarking.js  # 标准化、分领域加权及来源明细
├── frontier.js      # 斩杀线的价位筛选、图表和预算查询
├── frontier.css     # 价格和斩杀线的响应式布局
├── sota.html       # 旗舰模型
├── insights.html   # 数据洞察，默认隐藏入口
├── local-insights/ # 健康度评分、历史统计、静态快照及测试
├── changelog.html  # 更新日志
├── styles.css      # 设计 token + 组件样式（含暗色主题）
├── dropdown.js     # 单选、多选及组合筛选面板的行为
├── dropdown.css    # 触发器、弹层和选项的公共样式
├── assets/check.svg # 对比、多选、单选和复制成功共用的对号
├── sota.css        # 榜单内容区配色与响应式布局
├── assets/lab/ # 榜单能量核心页头和各开发方的透明装置插画
├── api-examples.js # 本地生成接入示例
├── navigation.js   # 各入口共用的导航、收藏和计数
├── router.js       # 局部导航、页面依赖及事件清理
├── catalog-data.js # 目录及关联 JSON 的请求与缓存
├── app.js          # 数据加载、筛选、渲染、主题切换
├── data.json       # 模型目录数据
├── provider-apis.json # 厂商 API 地址与来源
└── reference/      # 提取过程中间产物（快照、DOM 样式、原始数据、截图）
```

## 页面切换与数据缓存

各 HTML 入口都可以直接打开。站内切换时保留导航，只替换正文和页面专属样式。目录、发布历史、PK 与 API 地址仍由 `app.js` 按 URL 片段切换。页面模板与依赖首次加载后在当前文档中复用。桌面端指针在侧栏链接停留 100 毫秒后预加载目标模块，浏览器开启节省流量时跳过。局部导航失败时回退到普通页面跳转。

页面入口脚本只定义挂载函数，由 `router.js` 调用。绑定到窗口、文档或常驻导航的事件用挂载参数中的 `listen` 注册，异步回调写入页面前检查 `signal.aborted`，避免切换后更新错误的模块。

`loadCatalogJSON` 合并同一文件的并发请求。目录、供应商 API、发布归档和洞察快照分别缓存 10 分钟，过期后下次读取时重新请求，失败不缓存。刷新网页会清空内存缓存。洞察页的「重新读取」主动请求目录和快照。运行 `node scripts/check-navigation.cjs http://localhost:3456/` 可用 Playwright 和本机 Chrome 验证桌面与移动端的侧栏保留、历史导航、请求次数和缓存失效。

## PK 标准单价对比

目录保留限额试用的原始单价和计费依据；PK 中 `billing.kind = quota` 的入口以「—」展示标准单价与预估费用，不参与最低价与价格条的计算。已核实的免费入口仍保留真实零价，已有其他计费分类与目录筛选不变。运行 `node scripts/check-pk-pricing.cjs http://localhost:3456/` 可用 Playwright 和本机 Chrome 核对中英文、额度入口、免费和付费入口以及 Cloudflare 缓存价格；也可传入正式站点地址。

## 品牌图标

白色 M 采用圆弧连笔造型。底色采用[中国传统配色](https://colors.wangruofeng007.com/)的 567 霜蓝（`#4A6FA6`）到 533 黛蓝（`#2A3C5C`）。浅色主题用 584 月魄作选中底色，深色主题用 369 星蓝作强调文字。

导航和标签页共用 [icon.svg](../icon.svg)。修改图标或[分享卡片版式](../assets/brand/og-image.svg)后，在装有 `rsvg-convert` 和中文字体的环境运行 `node scripts/generate-brand.cjs`，重新生成 `favicon.ico` 和 `assets/brand/` 下的图片。更新图标时同步修改各页和 `navigation.js` 中的 SVG 版本参数。日常启动和部署无需执行此命令。

## 下拉组件

使用下拉的页面在 `styles.css` 后加载 `dropdown.css`，在页面业务脚本前加载 `dropdown.js`。单选保留带唯一 ID 和可访问名称的 `select` 作为数据源，组件自动生成触发器和选项列表。多选使用 `details[data-dropdown="multiple"]`，第一个子元素为 `summary`，第二个为包含复选框的面板。可通过 `element.dropdown.values` 读写多选值。包含子控件的筛选面板使用 `data-dropdown="panel"`。

动态插入控件后调用 `CatalogDropdown.mount(container)`。代码修改单选值、选项或翻译后调用 `select.dropdown.sync()`，多个控件可用 `CatalogDropdown.sync(container)` 一起同步。用户选择后，业务逻辑仍监听原控件的 `change` 事件。

## 发布日期核对

常规目录更新已自动执行此步骤。只核对日期时，在仓库根目录运行以下命令。第一条仅预览，第二条写入 `data.json` 和本地复核清单，不刷新价格或 SOTA。

```bash
python3 -B scripts/release_dates.py
python3 -B scripts/release_dates.py --write
```

离线回放可追加 `--sources-dir /tmp/snapshots`。按 [URLS](../scripts/release_sources.py) 中的键名保存对应的原始响应，包括 `dev log ant google glm ds kb alirel llma llmstats`。完整目录回放还需提供 `or`、`vercel`、`oa` 和 `--html` 指向的 Pi 快照。离线模式不回退到网络。

写入后查看 `reference/release-review.json`。先检查 `warnings` 中的失效来源，再按 `pending` 和 `conflicts` 复查型号、公告与候选日期。`conflicts` 包含已经人工裁定但与个别目录有差异的记录。每次同步只补空缺，不会覆盖已有日期。

人工核实时，在 [release-evidence.json](../scripts/release-evidence.json) 中登记型号、日期、HTTPS 来源、交叉记录和精确的 `provider ID` 列表。每个入口只属于一条记录。`checks` 使用来源和检索键标明证据，详见[核对记录](release-review-2026-12-13.md)。原厂仅给出月份时使用 `YYYY-MM`。仅有评测目录依据时须有两个不同来源同日，并写入 `sourceType: secondary`。同一目录内多家供应商重复记录只计一个来源。已有日期如需纠正，同时修改数据与证据，复核同版本其他入口和 SOTA 分组。

## 发布记录归档

目录同步的 `--write` 步骤会将移出目录且具有发布依据的入口写入 `release-archive.json`。发布历史直接读取该文件和 `data.json`，不需要在线访问 Git 或启动本地洞察服务。供应商直达链接形如 `index.html#releases/openai`。

仅在需要从完整 Git 历史重建归档时运行 `python3 -B scripts/release_archive.py`。重建前确认没有未提交的归档修订。运行 `python3 -B -m unittest discover -s scripts` 检查同步逻辑。启动本地预览后运行 `node scripts/check-releases.cjs http://localhost:3456/`，核对各供应商的型号、来源、日期精度、排列顺序与跨供应商 PK。

## 单独更新任务标签

运行 `python3 -B scripts/refresh_tasks.py` 预览，核对变更和待分类清单后加 `--write`。离线回放使用 `--sources-dir` 指向包含 `dev`、`or`、`vercel` 三份原始响应的目录。只更新现有入口的任务、能力和兼容生图标志。完整同步在 SOTA 归组后调用同一分类逻辑。

在 [task-evidence.json](../scripts/task-evidence.json) 记录来源、核对日期及精确的供应商与 ID 列表。仅在渠道模态缺失时使用已核对的 `chatInputs`。复核单个任务时，拆分同一入口的其他任务，避免把代码生成的结论套到翻译或文字识别上。

代码生成优先采用编程旗舰资料、具体型号资料、渠道描述，最后才用系列推断。渠道明确禁用代码生成时不添加该任务。升级为 `model` 时，在 `evidence` 标明支持该型号的官方说明或编程评测，涉及版本映射时用 `references` 补充出处。未固定的别名、仅有相邻版本评测的入口保留 `family`，并说明疑点。核查示例见[代码生成复核](catalog-data.md#代码生成复核2026-12-13)。

复跑预览应无变更。执行 `python3 -B -m unittest discover -s scripts`、`npm run insights:snapshot`，启动本地服务后用 Playwright 执行 `node scripts/check-tasks.cjs http://localhost:3456/`。同步复核[任务统计](catalog-data.md#模型任务与模态)。

## 模型评测榜

在 Codex 中调用 [`$update-model-leaderboard`](../.agents/skills/update-model-leaderboard/SKILL.md) 即可全量同步。Skill 会核对多方评测、版本和新增型号，按项目目录流程同步报价，更新汇率，并复算分榜和斩杀线。可指定「只预览」或「只更新评测，保留当前目录报价」。默认在本地完成，不提交或部署。

[批次工具](../.agents/skills/update-model-leaderboard/scripts/refresh.py) 在线生成带时间戳的 `reference/ranking-*` 目录。每批保留原始文件、带来源链接和校验值的 `run.json`、候选榜单 `candidate.json`、未匹配的原名 `unmatched.json` 与变更报告 `report.json`。复用同一批次的 `--replay` 不重复联网。加 `--write` 时核对输入、目录和候选内容，通过测试后原子替换，发生变化时原榜单留在批次的 `previous.json`。

### 底层导入和复现

[评测榜](../leaderboard.html)只读 `leaderboard.json`。浏览器展示无需额外依赖。更新快照时用 Python 3.10 以上及 DuckDB 读取 Arena 的 Parquet 文件。在线获取 Terminal-Bench 4.0 归档还需 curl、Chrome 以及 Node 能加载的 Playwright，见[归档读取脚本](../scripts/read-terminal-board.cjs)。可在已安装 Playwright 的环境中用 `uv run --with duckdb python -B scripts/import_livebench.py` 预检。

1. 在线预检可附加 `--save-sources reference/ranking-YYYYMMDD` 保存原始响应，使用尚不存在的目录名。全部来源校验通过才可生成新快照。默认不改写榜单。
2. 离线复核本轮可用 `uv run --with duckdb python -B scripts/import_livebench.py --sources-dir reference/ranking-20261222-110503-278409 --checked 2026-12-22`。采集日按原文件核对日期填写。确认覆盖后对同一批文件追加 `--write` 写入快照。原文件仅保留在本机。
3. 更新时检查[来源与评测版本](../scripts/ranking_feeds.py)、[LiveBench 原榜](../scripts/import_livebench.py)、[跨来源型号和档位](../scripts/benchmark-models.json)及[合并逻辑](../scripts/benchmark_sources.py)。逐项核对名称变更、样本数和参照组。同步更新中英文任务说明及[计分口径](catalog-data.md#模型评测榜)。
4. 运行 `node --test scripts/benchmarking.test.cjs` 独立复算分数并验证每个来源和每项评测都实际贡献综合分。启动本地预览后用 `node scripts/check-leaderboard.cjs http://localhost:3456/` 验证多源榜、原始榜、比价、斩杀线和详情。

[斩杀线与价格](catalog-data.md#斩杀线与价格)共用 `priceKey`。更换版本时核对跨来源型号表中的报价与筛选标记，以及导入脚本中的 `DIRECT`、`ROUTED`、`OPEN_WEIGHTS`、`CHINESE_DEVELOPERS`。核对报价时使用完整的供应商和型号组合，缺失时不自动借用其他版本的价格。导入时将 Frankfurter 美元兑人民币的交易日及汇率写入 `leaderboard.json` 的 `fx`，离线复现需要同批次的 `fx.json`。榜单检查脚本会逐个比较同一预算下的模型，校验各分榜曲线、预算、价格排序与筛选。

## 更新目录与旗舰标记

项目提供两个技能来更新模型数据。

- [update-model-catalog](../.agents/skills/update-model-catalog/SKILL.md) 合并 Pi、OpenAI 模型目录与更新日志、OpenRouter 和 models.dev，核对模型目录、上下文窗口、价格和发布日期，并更新 README 的数据同步摘要。
- [update-sota-models](../.agents/skills/update-sota-models/SKILL.md) 参考 AIHOT 榜单查找旗舰候选，依据厂商资料更新 SOTA 标记，并补充经核实的模型发布日期。

### 跨平台验收

修改旗舰时先按官网核实版本、更替关系和平台入口，再更新 `scripts/sota-groups.json` 与模型的核实字段。执行 `python3 -B scripts/sota_audit.py --write`，复查每个供应商的数量、缺失映射和同名候选。再次执行不带 --write 的命令应无变更。目录刷新已集成这一步。运行 `python3 -B -m unittest discover -s scripts` 做离线测试。安装 Playwright 并启动 Chrome 本地预览环境后，用 `node scripts/check-sota.cjs http://localhost:3456` 交叉检查收藏、徽标、筛选、PK 和两种榜单视图，端口按实际服务调整。

## 隐藏的数据洞察页

通过 `/insights.html?metrics=1` 访问。开启后当前浏览器的各页侧栏都会显示「数据洞察」。点击洞察页的「隐藏入口」或访问 `/index.html?metrics=0` 可关闭。默认隐藏，页面声明 noindex。隐藏链接不提供身份验证，仅展示可公开的目录统计。

使用 `npm run dev` 时，通过 localhost 或回环地址直连本机，中间件会根据 Git 历史和工作区目录生成统计。通过局域网地址访问或部署到静态站点时，页面读取 `local-insights/snapshot.json`，更新目录后运行 `npm run insights:snapshot` 并核对最新日期、入口数和供应商数。运行 `node --test local-insights/history.test.cjs` 检查计数、去重和发版间隔。供应商选择只影响任务与覆盖率区块。

### 数据健康度

圆环显示总分和等级，分数保留一位小数。展开检查项可查看通过数、适用记录数和待检查的供应商与模型 ID。每项右侧的负数表示该项从总分中扣除的分值。

洞察页使用[共享缓存](#页面切换与数据缓存)中的 `data.json` 按全站入口计算，不受下方的供应商和日期选择影响。历史曲线仍读快照。规则位于 `local-insights/health.js`，执行 `node --test local-insights/*.test.cjs` 可回归验证。

| 检查项 | 权重 | 通过条件 |
| --- | ---: | --- |
| 入口标识 | 20% | 供应商已登记，名称与 ID 非空，供应商与 ID 的组合唯一。重复双方均扣分 |
| 任务标注 | 25% | 至少一项任务含标识、输入、输出与来源网址 |
| 计费信息 | 20% | 有非负输入输出价、双向 Varies 或带来源的金额说明。排除 billing.kind 为 subscription 的入口及 zai、zai-coding-cn、volcengine-coding-plan 和 volcengine-agent-plan |
| 发布依据 | 15% | 有效年月或完整日期，并附来源网址 |
| 文本上下文 | 10% | 已标注文本生成或代码生成的入口具有正整数上下文 |
| 模型属性 | 10% | 国产和开放权重均为明确的布尔值 |

总分为各项通过率的加权平均乘以 100。分母只含适用记录，整项无适用记录时按剩余权重归一化。空目录不评分。按未舍入的总分划分优秀（≥90）、良好（≥80）、一般（≥70）和待改善。分数反映记录完整性和内部一致性。价格说明采用金额文本识别，链接只检查网址形式，不验证来源可达性、报价时效或事实准确性。
