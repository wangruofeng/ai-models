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
├── index.html      # 页面结构（导航 / 卡片 / 表格 / 页脚）
├── about.html      # 项目介绍
├── sota.html       # 旗舰模型
├── changelog.html  # 更新日志
├── styles.css      # 设计 token + 组件样式（含暗色主题）
├── app.js          # 数据加载、筛选、渲染、主题切换
├── data.json       # 模型目录数据
├── provider-apis.json # 厂商 API 地址与来源
└── reference/      # 提取过程中间产物（快照、DOM 样式、原始数据、截图）
```

## 更新目录与旗舰标记

项目提供两个技能来更新模型数据。

- [update-model-catalog](../.agents/skills/update-model-catalog/SKILL.md) 合并 Pi、OpenAI 模型目录与更新日志、OpenRouter 和 models.dev，核对模型目录、上下文窗口和价格，并更新 README 的数据同步摘要。
- [update-sota-models](../.agents/skills/update-sota-models/SKILL.md) 参考 AIHOT 榜单查找旗舰候选，依据厂商资料更新 SOTA 标记，并补充经核实的模型发布日期。

### 跨平台验收

修改旗舰时先按官网核实版本、更替关系和平台入口，再更新 `scripts/sota-groups.json` 与模型的核实字段。执行 `python3 -B scripts/sota_audit.py --write`，复查每个供应商的数量、缺失映射和同名候选。再次执行不带 --write 的命令应无变更。目录刷新已集成这一步。运行 `python3 -B -m unittest discover -s scripts` 做离线测试。安装 Playwright 并启动 Chrome 本地预览环境后，用 `node scripts/check-sota.cjs http://localhost:3456` 交叉检查收藏、徽标、筛选、PK 和两种榜单视图，端口按实际服务调整。
