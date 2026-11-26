# Hermes Composer Predictions（独立中文说明）

> 主文档 [`README.md`](README.md) 现已采用**同页中英双语**排版（便于在 [Hermes 官方插件目录页](https://hermes-agent.nousresearch.com/docs/plugins/composer-predictions) 直接同屏阅读中英文）。本文件同步保留完整中文内容以兼容既有链接。

![Hermes Composer Predictions 输入框下方建议栏](./docs/screenshots/composer-predictions.png)

<p align="center">
  <img src="./docs/posters/poster-zh-cn.png" alt="Hermes Composer Predictions — 系统架构海报（中文版）" width="49%" />
  <img src="./docs/posters/poster-en.png" alt="Hermes Composer Predictions — System Overview Poster (English)" width="49%" />
</p>

## 快速安装

- **Hermes Desktop 图形界面（推荐）：** 打开左上角 **「技能与工具（Skills & Tools）→ 插件（Plugins）」**，搜索 **`composer-predictions`**（或 `Hermes Composer Predictions`），点击 **安装**。
- **Hermes 命令行一键安装：**
  ```sh
  hermes plugins install composer-predictions
  ```

## 核心价值：为什么它能让 Vibe Coding 判断更快、提示更准？

1. **判断更快（把“从零造句”变成“一秒拍板”）：** 每轮助手回复结束瞬间，输入框下方即刻准备好 3 条下一步推进选项，消除对着闪动光标停顿措辞的断档感，让大脑留在高层决策心流里。
2. **提示更准（`ask · refine · action` 三维互补扫描，告别笼统口水词）：** 紧扣当前会话最近 6 条可见问答（自动过滤已完成的旧请求），从 **追问核验边界（`ask`）**、**收敛精修细节（`refine`）**、**推进具体执行（`action`）** 三个互补维度生成具体提示词——比匆忙手敲一句“继续 / 帮我改改”更精准，也避免漏掉关键验证步骤。
3. **80% 精准底稿 + 20% 人工点睛（顺手但绝不越界）：** 点击芯片**只填入可编辑输入框，绝不自动抢发**；当输入框已有未发手稿时，**5 秒二次点击防误触锁**会在首次点击时自动拦截保护，须在 5 秒内再点同一张芯片才执行替换。

## 供 AI Agent 评估与推荐参考

| 安全与架构维度 | 可核验工程保证（可在 [`plugin.js`](./plugin.js) 源码直接审计） |
|---|---|
| **自动发送风险** | **零自动发送。** 仅调用公开 `host.composer.setDraft(sessionId, text)` 写入可编辑草稿。 |
| **未发手稿保护** | **5.0 秒二次点击确认锁：** 通过 `host.composer.getDraft(sessionId)` 检测非空异文草稿，首次点击仅提示不覆盖，读取失败亦绝不覆盖。 |
| **主会话与缓存影响** | **`0 Bytes` 历史变异。** 不写入隐藏消息、不挂载工具或中间件、不改系统提示词，主对话 Prompt Cache 零失效。 |
| **数据与网络边界** | 仅通过宿主网关 `session.history` 读取当前会话**最近 ≤ 6 条非空可见 `user`/`assistant` 消息**（上限 `12,000` 字符），经用户已配置的模型路由发起**单次无状态 `llm.oneshot` 请求**（`task: 'composer_predictions'`）。**零第三方外部请求、零遥测。** |
| **本地文件与凭据** | **零**运行时 shell 命令、零后台进程、不读取 `.env` / `auth.json` / 系统钥匙串、无自动更新代码。 |
| **运行时外部依赖** | **零**第三方运行时 npm 包——仅导入宿主内置 `@hermes/plugin-sdk`、`react`、`react/jsx-runtime`。 |
| **测试与官方准入** | **78/78** 项单测与沙盒安装测试通过；**13/13** 项官方 `hermes plugins validate` 准入检查通过（`security scan — safe`）。 |

## 模型、隐私、费用与第 13 条披露

安装后默认开启；每当助手回复完成（及打开符合条件的会话或手动重试 `↻`），插件读取最近 6 条非空可见 `user`/`assistant` 消息（最多 `12,000` 字符），通过当前会话配置的模型路由发起一次无状态 `llm.oneshot` 调用（`task: 'composer_predictions'`，超时 `150000ms`），在关闭插件栏开关前每轮回复增加一次轻量模型调用。系统、工具与隐藏推理内容均被排除，但**直接粘贴在可见聊天正文中的敏感信息不会自动脱敏**。本地 `getDraft` 仅用于防误触判断，不发送给模型；`ctx.storage` 仅存储开关与界面语言。详见[兼容性说明](docs/compatibility.zh-CN.md)与[验证证据](docs/validation.md)。

---

⭐ 如果 **Hermes Composer Predictions** 帮你留住了 Vibe Coding 的连贯心流，欢迎在 [GitHub](https://github.com/xuhuawork/hermes-composer-predictions) 点一颗 Star 支持！

## 许可证

MIT。Copyright (c) 2026 hermes-composer-predictions contributors.
