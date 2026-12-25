# 模型图鉴

合并 Pi、厂商官方资料、OpenRouter 和 models.dev 的 AI 模型与价格目录，可按任务、输入输出和能力筛选模型，按供应商查看发布历史、筛选上下文、比较价格、查看 SOTA 旗舰和复制 API 接入地址。

[打开站点](https://ai-models.wangruofeng007.com/) · [模型评测榜](leaderboard.html) · [更新日志](https://ai-models.wangruofeng007.com/changelog.html)

## 本地运行

```bash
npm install
npm run dev
```

打开 <http://localhost:3456>。站点使用原生 HTML、CSS 和 JavaScript，发布无需构建。

## 数据

最近同步：2026-12-26。pi.dev/models 源站共 1766 个模型，另合并 190 个多源补充条目，合计 1956 个模型入口、48 个供应商入口。同一型号在不同供应商或套餐下分别计数。

## 文档

- [数据来源与维护口径](docs/catalog-data.md)涵盖价格、补充条目、发布日期、SOTA 和模型标识。
- [站点使用指南](docs/usage.md)涵盖筛选、模型评测榜、发布历史、PK 和 SOTA 页面。
- [开发与部署](docs/maintenance.md)涵盖本地配置、目录结构、数据更新、[数据健康度](docs/maintenance.md#数据健康度)和发布。
