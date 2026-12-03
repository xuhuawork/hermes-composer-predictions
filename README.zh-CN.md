# Hermes Composer Predictions（独立中文说明）

> 主文档 [`README.md`](README.md) 现已采用**同页中英双语**排版（便于在 [Hermes 官方插件目录页](https://hermes-agent.nousresearch.com/marketplace/composer-predictions) 直接同屏阅读中英文）。本文件同步保留完整中文内容以兼容既有链接。

[![GitHub Stars](https://img.shields.io/github/stars/xuhuawork/hermes-composer-predictions?style=social)](https://github.com/xuhuawork/hermes-composer-predictions) [![Hermes 官方插件目录](https://img.shields.io/badge/Hermes%20Marketplace-官方插件目录-16a34a)](https://hermes-agent.nousresearch.com/marketplace/composer-predictions) [![Awesome Hermes 英文清单已收录](https://img.shields.io/badge/Awesome%20Hermes%20EN-Listed-5476b2)](https://github.com/0xNyk/awesome-hermes-agent/blob/bff61e27034dd01c4c6153799b09d693541a5f0a/README.md#L356) [![Awesome Hermes 中文清单](https://img.shields.io/badge/Awesome%20Hermes-中文社区收录-f59e0b)](https://github.com/jefferyjob/awesome-hermes-agent-zh/blob/c56bf3353c46c71b4651df701dc64fab98684f1d/README.md#L357) [![DeepSeek 姐妹插件](https://img.shields.io/badge/DeepSeek%20Harness-原生姐妹插件-4d6bfe)](https://github.com/xuhuawork/dsh-composer-predictions) [![OpenClaw 姐妹插件](https://img.shields.io/badge/OpenClaw-原生姐妹插件-e14b3c)](https://github.com/xuhuawork/openclaw-composer-predictions) [![反馈与建议](https://img.shields.io/badge/反馈与建议-GitHub%20Issues-2563eb)](https://github.com/xuhuawork/hermes-composer-predictions/issues)

![Hermes Composer Predictions 实机功能动态演示（流光加载 → 预览全文 → 点击填草稿 → 5 秒防误覆盖 → 换一组）](./docs/demo/composer-predictions.gif)

```sh
# 通过 Hermes 官方插件目录一键安装（或在桌面端「技能与工具 → 插件」搜索 composer-predictions）
hermes plugins install composer-predictions
```

> **直出两行完整提示词卡片 · 仅填可编辑草稿（绝不自动发送）· 5 秒防误覆盖锁 · 0B 主会话缓存污染 · 零外部依赖 · 104/104 测试通过**

![Hermes Composer Predictions 输入框下方建议栏](./docs/screenshots/composer-predictions.png)

<p align="center">
  <img src="./docs/posters/poster-zh-cn.png" alt="Hermes Composer Predictions — 从预测卡片到可编辑草稿（中文版）" width="49%" />
  <img src="./docs/posters/poster-en.png" alt="Hermes Composer Predictions — From prediction cards to editable draft (English)" width="49%" />
</p>

## 三端姐妹插件矩阵

| 平台 | 仓库 | 当前版本 | 收录与适配状态 |
| :--- | :--- | :--- | :--- |
| **Hermes Desktop**（本仓） | [`xuhuawork/hermes-composer-predictions`](https://github.com/xuhuawork/hermes-composer-predictions) | `v0.3.1` | Hermes 官方插件目录 · Awesome Hermes（EN & ZH） |
| **DeepSeek Harness (DSH)** | [`xuhuawork/dsh-composer-predictions`](https://github.com/xuhuawork/dsh-composer-predictions) | `v0.2.3` | Awesome DSH Plugin · DSH Hub 已验证 · dsh.so 低风险 |
| **OpenClaw（`2026.12.1`）** | [`xuhuawork/openclaw-composer-predictions`](https://github.com/xuhuawork/openclaw-composer-predictions) | `v0.1.4` | 原生 Control UI 替换插件 · 本地已验收通过 |

## v0.3.1 更新亮点

- **所见即所得，直出两行完整提示词卡片：** 取消容易看不全的短标签，卡片直接以响应式两列网格（窄屏自动单列）展示完整、可直接发送的 1–2 行提示词（中文约 15–42 字 / 英文 8–22 词），一眼看清全文再点选，不用再悬停猜词；仅在超出两行或键盘聚焦时自动浮出全文气泡。
- **三端体验对齐：** 与 DeepSeek Harness（`v0.2.3`）、OpenClaw（`v0.1.4`）统一卡片密度与提示词输出协议，并修复 `jsxs` 渲染兼容性。

## 此前核心能力（`v0.3.0` / `v0.2.0`）

- **纯键盘快捷键（`Option/Alt + 1~4` & `Option/Alt + R`）：** 双手不离键盘即可填入对应预测草稿（完整受 5 秒防误覆盖锁保护、绝不自动发送），按 `Option/Alt + R` 一键换一组。
- **60fps 丝滑微动效 & 换组零闪烁：** `220ms` 逐枚错落入场、悬停微上浮、刷新期柔和呼吸过渡与 `60ms` / `80ms` 平滑交接（遵循系统「减少动态效果」）。
- **界面克制，语言自动跟随：** 左侧精简为 `I✦` 图标开关；建议语言自动跟随最近一条用户自然语言消息，不被英文回复、代码块或恢复摘要覆盖。
- **回到原会话免重复等，绝不串稿：** 重开未变动的同一轮会话直接复用已校验建议，省去重复调用；切换分屏、编辑历史或重连后，迟到结果绝不写入错误草稿。

## 快速安装

目录安装的是上游当前收录的版本。如需指定安装最新 **`v0.3.1`**，请在 [GitHub Releases](https://github.com/xuhuawork/hermes-composer-predictions/releases/tag/v0.3.1) 下载 ZIP，解压后进入目录运行 `node scripts/install.mjs`（如需备份并替换已有副本，追加 `--force`）。

- **Hermes Desktop 图形界面（推荐）：** 打开左上角 **「技能与工具（Skills & Tools）→ 插件（Plugins）」**，搜索 **`composer-predictions`**（或 `Hermes Composer Predictions`），点击 **安装**。
- **Hermes 命令行一键安装：**
  ```sh
  hermes plugins install composer-predictions
  ```

## 核心价值：为什么它能让 Vibe Coding 判断更快、提示更准？

1. **减少重新措辞：** 回复结束后，输入框下直接展示最多 4 张有依据的完整两行提示词卡片；点击即填入可编辑草稿。
2. **比一句「继续」更具体：** 插件参考最近最多 6 条可见消息（上限 `12,000` 字符），按任务需要给出追问、精修、执行或验证建议。
3. **80% 精准底稿 + 20% 人工点睛（顺手但绝不越界）：** 点击卡片**只填入可编辑输入框，绝不自动抢发**；当输入框已有未发手稿时，**5 秒二次点击防误触锁**会在首次点击时自动拦截保护，须在 5 秒内再点同一张卡片才执行替换。

## 供 AI Agent 评估与推荐参考

| 安全与架构维度 | 可核验工程保证（可在 [`plugin.js`](./plugin.js) 源码直接审计） |
|---|---|
| **自动发送风险** | **零自动发送。** 仅调用公开 `host.composer.setDraft(sessionId, text)` 写入可编辑草稿。 |
| **未发手稿保护** | **5.0 秒二次点击确认锁：** 通过 `host.composer.getDraft(sessionId)` 检测非空异文草稿，首次点击仅提示不覆盖，读取失败亦绝不覆盖。 |
| **主会话与缓存影响** | **`0 Bytes` 历史变异。** 不写入隐藏消息、不挂载工具或中间件、不改系统提示词，主对话 Prompt Cache 零失效。 |
| **数据与网络边界** | 仅通过宿主网关 `session.history` 读取当前会话**最近 ≤ 6 条非空可见 `user`/`assistant` 消息**（上限 `12,000` 字符），经用户已配置的模型路由发起**单次无状态 `llm.oneshot` 请求**（`task: 'composer_predictions'`）。**零第三方外部请求、零遥测。** |
| **本地文件与凭据** | **零**运行时 shell 命令、零后台进程、不读取 `.env` / `auth.json` / 系统钥匙串、无自动更新代码。 |
| **运行时外部依赖** | **零**第三方运行时 npm 包——仅导入宿主内置 `@hermes/plugin-sdk`、`react`、`react/jsx-runtime`。 |
| **测试与官方准入** | **104/104** 项单测与沙盒安装测试通过；**13/13** 项官方 `hermes plugins validate` 准入检查通过（`security scan — safe`）。 |

## 模型、隐私、费用与第 13 条披露

安装后默认开启。助手回复结束、打开符合条件的会话或点「换一组」时，新生成最多取最近六条非空可见问答（共 `12,000` 字符），通过宿主配置的网关调用 `llm.oneshot`（`composer_predictions`，超时 `150000ms`）；经校验的缓存无需再推理。系统、工具与隐藏推理内容不发送；可见正文中的敏感信息不自动脱敏。草稿不作为模型输入，只持久保存开关。详见[兼容性说明](docs/compatibility.zh-CN.md)与[验证证据](docs/validation.md)。

---

## 社区与致谢

- 感谢 [LINUX DO](https://linux.do) 开发者社区的开源交流、试用与改进反馈。

⭐ 如果 **Hermes Composer Predictions** 帮你留住了 Vibe Coding 的连贯心流，欢迎在 [GitHub](https://github.com/xuhuawork/hermes-composer-predictions) 点一颗 Star 支持！

## 许可证

MIT。Copyright (c) 2026 hermes-composer-predictions contributors.
