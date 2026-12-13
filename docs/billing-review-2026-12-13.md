# 2026-12-13 免费入口复核

按原「免费」筛选命中的 141 个渠道入口逐条核查。包含 18 个供应商标识、86 个不同的模型 ID。核对的是指定渠道的计费条件，未使用付费账号逐次调用。不同地区和套餐分开计算。只有免费一类进入快捷筛选，普通限速和数据政策仍然适用。

| 结论 | 入口 | 说明 |
| --- | ---: | --- |
| 免费 | 27 | Google 2、智谱 6、OpenRouter 12、Vercel 6、Radius 1 |
| 免费额度 | 13 | NVIDIA 开发者原型测试，有用途和额度限制 |
| 限时免费 | 10 | OpenCode 文档标注限时，且当前模型清单能匹配 |
| 订阅套餐 | 81 | 千问 64、小米 9、Google AI Ultra 4、OpenCode Go 4 |
| 按量付费 | 7 | 路由浮动价 4、实时语音 1、Ling 1、仅搜索额外收费 1 |
| 待确认 | 3 | Ling 3.0 Tiny 缺少当前价格，OpenCode 两个 ID 不在本次接口清单 |

## 核查范围

- [Pi 渠道说明](https://docs.pi.dev/latest/subscriptions)与各厂商套餐规则用于核实订阅前提，不能据此推定每档套餐在每个地区都开放这些型号。Go 内的模型费减免不代表可免订阅访问 Go。OpenCode 主渠道与 Go 分开。
- 逐 ID 对照 [OpenRouter](https://openrouter.ai/api/v1/models)、[Vercel](https://ai-gateway.vercel.sh/v1/models)、[NVIDIA](https://integrate.api.nvidia.com/v1/models) 和 [OpenCode](https://opencode.ai/zen/v1/models) 清单。价格与资格分开核查。平台模型名保留原文，即使名称包含 Free 也不作为免费凭证。
- Vercel 的免费层列表含 7 个零 Token 价入口。Muse Ember 1.1 的可选联网搜索收费，单独显示「搜索另计」，基础输入输出仍为零。[OpenCode 文档](https://opencode.ai/docs/console/models/#free-models)仍列 Tidepool，但查询时接口缺失，暂不认定。
- 这是当日快照。当前规则见[计费依据](../scripts/billing-evidence.json)。后续调整不回写此记录。

## 明细

| 渠道 | 模型 ID | 结论 | 核对结果 | 官方依据 |
| --- | --- | --- | --- | --- |
| `ant-ling` | `ling-3.0-tiny` | 待确认 | 当前价表未列明 Tiny，不能沿用零价。 | [来源](https://developer.ant-ling.com/en/docs/models/price/) |
| `ant-ling` | `ling-3.2-flash` | 按量付费 | 每百万 Token 输入 ¥2、输出 ¥6、缓存读取 ¥0.40。 | [来源](https://developer.ant-ling.com/en/docs/models/price/) |
| `google` | `gemma-4-26b-a4b-it` | 免费 | Gemma 4 免费层的输入、输出和缓存免费，受速率限制。 | [来源](https://ai.google.dev/gemini-api/docs/pricing#gemma-4) |
| `google` | `gemma-4-31b-it` | 免费 | Gemma 4 免费层的输入、输出和缓存免费，受速率限制。 | [来源](https://ai.google.dev/gemini-api/docs/pricing#gemma-4) |
| `google-ai-ultra` | `gemini-3.5-flash-lite` | 订阅套餐 | 此渠道使用 Google AI Ultra 会员权益，受账户额度限制。 | [来源](https://one.google.com/about/google-ai-plans/) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `google-ai-ultra` | `gemini-4-carbon` | 订阅套餐 | 此渠道使用 Google AI Ultra 会员权益，受账户额度限制。 | [来源](https://one.google.com/about/google-ai-plans/) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `google-ai-ultra` | `gemini-4-hydrogen` | 订阅套餐 | 此渠道使用 Google AI Ultra 会员权益，受账户额度限制。 | [来源](https://one.google.com/about/google-ai-plans/) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `google-ai-ultra` | `gemini-4-neon` | 订阅套餐 | 此渠道使用 Google AI Ultra 会员权益，受账户额度限制。 | [来源](https://one.google.com/about/google-ai-plans/) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `nvidia` | `z-ai/glm-5.3-flash` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `thinkingmachines/inkling-2-mini` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `thinkingmachines/inkling-2-small` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `moonshotai/kimi-k3.1-pro` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `poolside/laguna-xs-2.1` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `minimaxai/minimax-m3.1-flash` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `mistralai/mistral-large-4-1t-a52b` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `nvidia/nemotron-3-ultra-550b-a55b` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `nvidia/nemotron-3.5-bolt-e4b` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `nvidia/nemotron-3.5-lightning-30b-a3b` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `nvidia/nemotron-3.5-super-vl-120b-a12b` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `nvidia` | `stepfun-ai/step-5-preview` | 免费额度 | 开发者计划仅提供有用量限制的原型测试，不代表生产部署免费。 | [来源](https://docs.api.nvidia.com/nim/docs/product) · [交叉核对](https://integrate.api.nvidia.com/v1/models) |
| `opencode` | `big-pickle` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `deepseek-v4.1-flash-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `flint-v1.1-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `hy4-flash-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `iceman-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `mimo-v2.6-flash-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `muse-ember-1.1-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `nemotron-3.5-lightning-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `nemotron-3.5-super-vl-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `seaglass-alpha-free` | 待确认 | 当前 API 清单未列出此 ID，无法确认优惠仍有效。 | [来源](https://opencode.ai/zen/v1/models) · [交叉核对](https://opencode.ai/docs/console/models/#free-models) |
| `opencode` | `subq-savant-1.4-free` | 限时免费 | 仅 OpenCode 客户端限时开放，受地区、请求或数据使用条款限制。 | [来源](https://opencode.ai/docs/console/models/#free-models) · [交叉核对](https://opencode.ai/zen/v1/models) |
| `opencode` | `tidepool-alpha-free` | 待确认 | 当前 API 清单未列出此 ID，无法确认优惠仍有效。 | [来源](https://opencode.ai/zen/v1/models) · [交叉核对](https://opencode.ai/docs/console/models/#free-models) |
| `opencode-go` | `beam-contributor` | 订阅套餐 | Go 套餐内免额外模型费，受地区和数据贡献条款限制，未确认免订阅。 | [来源](https://opencode.ai/docs/console/go) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `opencode-go` | `iceman-contributor-free` | 订阅套餐 | Go 订阅渠道内限时免额外模型费，受数据使用或地区条款限制。 | [来源](https://opencode.ai/docs/console/go) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `opencode-go` | `muse-ember-1.1-free` | 订阅套餐 | Go 订阅渠道内限时免额外模型费，受数据使用或地区条款限制。 | [来源](https://opencode.ai/docs/console/go) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `opencode-go` | `subq-savant-1.4-free` | 订阅套餐 | Go 订阅渠道内限时免额外模型费，受数据使用或地区条款限制。 | [来源](https://opencode.ai/docs/console/go) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `openrouter` | `openrouter/auto-code` | 按量付费 | 由路由实际选中的模型决定费用，单价浮动。 | [来源](https://openrouter.ai/openrouter/auto-code) |
| `openrouter` | `openrouter/auto-beta` | 按量付费 | 由路由实际选中的模型决定费用，单价浮动。 | [来源](https://openrouter.ai/openrouter/auto-beta) |
| `openrouter` | `openrouter/free` | 免费 | 只路由到免费模型，受可用性与请求频率限制。 | [来源](https://openrouter.ai/openrouter/free) |
| `openrouter` | `google/gemma-4-26b-a4b-it:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `google/gemma-4-31b-it:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `liquid/lfm-3-1.7b:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `meta/muse-ember-1.1:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `nvidia/nemotron-3-ultra-550b-a55b:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `nvidia/nemotron-3.5-lightning:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `nvidia/nemotron-3.5-super-vl:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `openrouter/pareto-code` | 按量付费 | 由路由实际选中的模型决定费用，单价浮动。 | [来源](https://openrouter.ai/openrouter/pareto-code) |
| `openrouter` | `recursive/flint-v1.1:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `~recursive/flint-latest:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `scaledown/toolcall:free` | 免费 | 官方免费变体，无需购买点数，有每日及每分钟请求上限。 | [来源](https://openrouter.ai/collections/free-models) · [交叉核对](https://openrouter.ai/api/v1/models) |
| `openrouter` | `typesafe/jev-router` | 按量付费 | 由路由实际选中的模型决定费用，单价浮动。 | [来源](https://openrouter.ai/typesafe/jev-router) |
| `qwen-token-plan` | `deepseek-v4-flash-0731` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `deepseek-v4-pro` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `deepseek-v4-pro-0813` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `deepseek-v4.1-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `deepseek-v4.1-flash-1017` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `glm-5.1` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `glm-5.2` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `glm-5.3` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `glm-5.4` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `kimi-k2.6` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `kimi-k2.7-code` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `kimi-k3.1-pro` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `qwen3.6-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `qwen3.6-plus` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `qwen3.7-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `qwen3.7-plus` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `qwen3.8-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `qwen3.8-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan` | `qwen4-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `deepseek-v4-flash-0731` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `deepseek-v4-pro` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `deepseek-v4-pro-0813` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `deepseek-v4.1-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `deepseek-v4.1-flash-1017` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `glm-5.1` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `glm-5.2` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `glm-5.3` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `glm-5.4` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `kimi-k2.6` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `kimi-k2.7-code` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `kimi-k3.1-pro` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `qwen3.6-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `qwen3.6-plus` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `qwen3.7-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `qwen3.7-plus` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `qwen3.8-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `qwen3.8-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-cn` | `qwen4-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-team-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `deepseek-v4-flash-0731` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `deepseek-v4-pro` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `deepseek-v4-pro-0813` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `deepseek-v4.1-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `deepseek-v4.1-flash-1017` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `glm-5.2` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `glm-5.3` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `qwen3.6-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `qwen3.7-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `qwen3.7-plus` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `qwen3.8-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `qwen3.8-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual` | `qwen4-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `deepseek-v4-flash-0731` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `deepseek-v4-pro` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `deepseek-v4-pro-0813` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `deepseek-v4.1-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `deepseek-v4.1-flash-1017` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `glm-5.2` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `glm-5.3` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `qwen3.6-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `qwen3.7-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `qwen3.7-plus` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `qwen3.8-flash` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `qwen3.8-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `qwen-token-plan-individual-cn` | `qwen4-max` | 订阅套餐 | 按 Token Plan 套餐扣减额度，不能据此判断直连 API 免费。 | [来源](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) · [交叉核对](https://docs.pi.dev/latest/subscriptions) |
| `radius` | `recursive/flint` | 免费 | Pi Radius 明示免费，输入输出可用于训练。 | [来源](https://pi.dev/models/radius/recursive-flint) |
| `vercel-ai-gateway` | `reflection/beam-contributor` | 免费 | 输入输出免费，需接受贡献者的数据使用条款。 | [来源](https://vercel.com/ai-gateway/models/reflection/beam-contributor) · [交叉核对](https://vercel.com/ai-gateway/models?freeTier=true) |
| `vercel-ai-gateway` | `recursive/flint-v1.1` | 免费 | 网关免费层列出此型号，输入输出免费，受限流和数据使用条款约束。 | [来源](https://vercel.com/ai-gateway/models/recursive/flint-v1.1) · [交叉核对](https://vercel.com/ai-gateway/models?freeTier=true) |
| `vercel-ai-gateway` | `stealth/glyph-cluster` | 免费 | 网关免费层列出此型号，输入输出免费，受限流和数据使用条款约束。 | [来源](https://vercel.com/ai-gateway/models/stealth/glyph-cluster) · [交叉核对](https://vercel.com/ai-gateway/models?freeTier=true) |
| `vercel-ai-gateway` | `spacexai/grok-voice-3.0` | 按量付费 | 实时语音每条客户端消息 $0.004，另收每秒 $0.001334。 | [来源](https://vercel.com/ai-gateway/models/spacexai/grok-voice-3.0) · [交叉核对](https://ai-gateway.vercel.sh/v1/models) |
| `vercel-ai-gateway` | `meta/muse-ember-1.1` | 按量付费 | 输入输出免费，联网搜索按每千次 $2.50 计费。 | [来源](https://vercel.com/ai-gateway/models/meta/muse-ember-1.1) |
| `vercel-ai-gateway` | `nvidia/nemotron-3.5-lightning-free` | 免费 | 免费端点会记录提示词和输出，用于改进产品。 | [来源](https://vercel.com/ai-gateway/models/nvidia/nemotron-3.5-lightning-free) · [交叉核对](https://vercel.com/ai-gateway/models?freeTier=true) |
| `vercel-ai-gateway` | `subquadratic/subq-savant-1.4` | 免费 | 网关免费层列出此型号，输入输出免费，受限流和数据使用条款约束。 | [来源](https://vercel.com/ai-gateway/models/subquadratic/subq-savant-1.4) · [交叉核对](https://vercel.com/ai-gateway/models?freeTier=true) |
| `vercel-ai-gateway` | `scaledown/toolcall` | 免费 | 网关免费层列出此型号，输入输出免费，受限流和数据使用条款约束。 | [来源](https://vercel.com/ai-gateway/models/scaledown/toolcall) · [交叉核对](https://vercel.com/ai-gateway/models?freeTier=true) |
| `xiaomi-token-plan-ams` | `mimo-v2.6-flash` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `xiaomi-token-plan-ams` | `mimo-v2.6-pro` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `xiaomi-token-plan-ams` | `mimo-v2.6-pro-ultraspeed` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `xiaomi-token-plan-cn` | `mimo-v2.6-flash` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `xiaomi-token-plan-cn` | `mimo-v2.6-pro` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `xiaomi-token-plan-cn` | `mimo-v2.6-pro-ultraspeed` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `xiaomi-token-plan-sgp` | `mimo-v2.6-flash` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `xiaomi-token-plan-sgp` | `mimo-v2.6-pro` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `xiaomi-token-plan-sgp` | `mimo-v2.6-pro-ultraspeed` | 订阅套餐 | MiMo Token Plan 使用套餐额度，直连 API 另行定价。 | [来源](https://docs.pi.dev/latest/subscriptions#xiaomi-mimo-token-plan) · [交叉核对](https://platform.xiaomimimo.com/docs/en-US/news/v2.5-tts-release) |
| `zai-api` | `glm-4.7-flash` | 免费 | 国际站价表明确标注该 Flash 型号免费，不含 FlashX。 | [来源](https://docs.z.ai/guides/overview/pricing) |
| `zai-api` | `glm-4.5-flash` | 免费 | 国际站价表明确标注该 Flash 型号免费，不含 FlashX。 | [来源](https://docs.z.ai/guides/overview/pricing) |
| `zai-api` | `glm-4.6v-flash` | 免费 | 国际站价表明确标注该 Flash 型号免费，不含 FlashX。 | [来源](https://docs.z.ai/guides/overview/pricing) |
| `zai-api-cn` | `glm-4.7-flash` | 免费 | 国内站输入输出免费，缓存存储为限时优惠，其他工具另计。 | [来源](https://docs.bigmodel.cn/cn/guide/start/pricing) |
| `zai-api-cn` | `glm-4-flash-250414` | 免费 | 国内站输入输出免费，缓存存储为限时优惠，其他工具另计。 | [来源](https://docs.bigmodel.cn/cn/guide/start/pricing) |
| `zai-api-cn` | `glm-4.6v-flash` | 免费 | 国内站输入输出免费，缓存存储为限时优惠，其他工具另计。 | [来源](https://docs.bigmodel.cn/cn/guide/start/pricing) |
