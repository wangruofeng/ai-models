# 2026-12-13 旗舰核对

以 cf5a9a5 的工作区为基线，扫描 1840 个入口、48 个 provider。新增 27、移除 25、更新已有标记 98，最终 178 个入口覆盖 42 个 provider。仅改模型的 sota 与 release 字段。参考 [AIHOT 综合榜](https://aihot.news/leaderboard) 12 月 13 日 08:05 更新，评测覆盖程度不同，按研发方定位判断。

## 更替与缺口

- [OpenAI](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.3-astra) 指定 GPT-6.3 Astra 为旗舰。移除 14 个 6.2 Astra 入口的标记，保留历史发布信息。新型号不在快照内，待目录同步。
- [MiniMax M4](https://www.minimax.io/blog/m4) 是厂商迄今最强模型，5 个入口接替 10 个 M3.1 Flash 入口。AIHOT 记录上线日为 12 月 3 日，采用[厂商公告列表](https://ir.minimax.io/)的 12 月 4 日。
- [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/) 将 12 月 8 日发布的 Nano Banana 3 定为最强图像模型。替换 Nano Banana Pro 及页面唯一代表入口。[Neon 和 Carbon](https://aistudio.google.com/docs/choosing-a-model) 分别保留通用与编程、推理定位。
- [GLM-5.4](https://z.ai/blog/glm-5.4?lang=en) 采用 11 月 23 日官方发布日，补齐 Bedrock 区域及其他明确入口。[Step 5](https://www.stepfun.com/news/step-5) 正式版为 12 月 1 日，补齐 Together。
- 核对 [Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2)、[Grok 4.7](https://docs.x.ai/developers/models)、[Qwen4 Max](https://docs.qwencloud.com/developer-guides/getting-started/latest-model)、[DeepSeek 1017](https://api-docs.deepseek.com/news/news261017/)、[Kimi](https://www.kimi.com/en/blog/kimi-k3-1-pro)、[Inkling](https://thinkingmachines.ai/inkling/)、[LongCat](https://huggingface.co/meituan-longcat/LongCat-2.5) 和 [MiMo](https://mimo.mi.com/models/en-US/mimo-v2.6-pro-ultraspeed)。UltraSpeed 官方明确与 Pro 性能相当。未扩展到未确认的 spot、TEE、免费或动态别名。
- Mythos 5.2 访问受限，保留 Fable 为通用旗舰。[Muse Ember 1.1](https://research.meta.ai/blog/muse-ember-1-1) 偏重子任务，未取代 Wonder。[Amazon Ergo](https://www.aboutamazon.com/amazon-ergo) 强调成本与速度，暂无足够旗舰依据。其他未复核厂商沿用原记录。

## 日期和验收

新增 39 条发布信息，另将 2 条 GLM 日期来源从次级资料换成官方公告，日期不变。包含上述旗舰及 [Ergo](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html)、Ember 1.1 和 Mythos 5.2。各入口链接见 data.json。175 条旗舰记录精确到日，3 条 Seed 2.1 Pro 保留 2026-09，[发布公告](https://console.volcengine.com/ark/region%3Acn-beijing/docs/model-release-announcement)未确认该版本的具体日期。未核实变体不补日期。

校验脚本通过。Chrome 在 1440 和 390 像素宽度分别验证英文亮色与中文暗色，均显示 27 个唯一型号，54 个 HTTPS 来源链接，日期倒序。新型号可见，三个旧旗舰均已移除，无横向溢出或控制台错误。
