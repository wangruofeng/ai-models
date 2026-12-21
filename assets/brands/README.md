# 品牌图标

图标主要来自 [theSVG 品牌集合](https://thesvg.org/collection/brands)、Lobe Icons 和厂商官网。Baidu、Inception 和 Thinking Machines 使用 Artificial Analysis 的品牌 SVG，Reflection 使用官网图标。逐项下载地址记录在 `sources.json`，品牌标识权利归各品牌所有。`model.svg` 为项目绘制的中性图标，也用于评测榜的「全部研发方」选项。

页面使用本地 SVG，不依赖第三方图片服务。统一采用彩色或浅底版本并放在白色小底板上，以兼容明暗主题。图标为装饰元素，名称保留完整文字。

`app.js` 中 `PROVIDER_BRANDS` 维护服务平台图标，`MODEL_BRANDS` 根据模型名称和 ID 匹配模型品牌，不使用聚合平台作为模型品牌的兜底。`leaderboard.js` 中的 `brands` 供研发方下拉菜单、榜单行和斩杀线共用。增加新品牌后，在此目录补充图标和来源，再更新对应映射。
