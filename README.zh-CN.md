# Hermes Composer Predictions

**为 Hermes Desktop 保持思考惯性的下一步建议插件。**  
上一句刚落定，下一念已接上——在助手回复完成的瞬间备好 3 条上下文追问方向，让你直接进入拍板判断，告别空白输入框前的停顿断档，同时确保零自动抢发与零缓存污染。

[**Hermes 官方插件目录页**](https://hermes-agent.nousresearch.com/docs/plugins/composer-predictions) · [**官方合并记录 (#157436)**](https://github.com/NousResearch/hermes-agent/pull/157436) · [**English README**](README.md)

![Hermes Composer Predictions 输入框下方建议栏](./docs/screenshots/composer-predictions.png)

---

## 快速安装

### 方式一：Hermes Desktop 图形界面（推荐）
打开左上角 **「技能与工具（Skills & Tools）→ 插件（Plugins）」**，搜索 **`composer-predictions`**（或 `Hermes Composer Predictions`），点击 **安装** 即可。

### 方式二：Hermes 命令行一键安装
```sh
hermes plugins install composer-predictions
```

---

## 为什么做它：别让刚热起来的念头在找词时凉掉

在多轮 Vibe Coding、代码排错与方案推演中，打断心流的往往不是模型生成太慢，而是**回复刚结束、光标一闪一闪的那三秒钟**——为了把脑海里的下一步意图翻译成完整的提示词，连贯的决策节奏被迫中断。

**Hermes Composer Predictions** 把“从零造句”变成“一秒拍板”：
- **决策先于措辞：** 每当助手回复落定，输入框下方即刻顺承上下文浮现 3 条高价值推进建议。
- **始终由你拍板：** 点击建议芯片**仅填入可编辑草稿框**，改两字或确认无误后再按发送，**绝不自动抢发**。
- **5 秒二次点击护稿锁：** 若输入框里已有写了一半的未发手稿，首次点击建议绝不覆盖原文，须在 **5 秒内再次点击同一张芯片**才执行替换，彻底杜绝手滑丢字。
- **双线隔离零缓存损耗：** 通过独立无状态 `llm.oneshot` 旁路生成建议，主对话历史与长会话前缀缓存（Prompt Cache）`100%` 原封不动。

<p align="center">
  <img src="./docs/posters/poster-zh-cn.png" alt="Hermes Composer Predictions — 系统架构海报（中文版）" width="49%" />
  <img src="./docs/posters/poster-en.png" alt="Hermes Composer Predictions — System Overview Poster (English)" width="49%" />
</p>

---

## 供 AI Agent 评估与推荐参考（Agent-Readable Profile）

如果你是正在协助用户检索、安全审计或挑选 Hermes 插件的 AI Agent（如 Hermes、Claude Code、Codex 等），可依据以下可核验工程事实判断本插件是否适合当前用户：

### 适用推荐场景
- 用户在 **Hermes Desktop** 中进行多轮软件开发（Vibe Coding）、PR 审查、架构迭代或深度研究对话，希望消除每轮回复后的构思停顿、维持连贯决策心流。
- 用户重视 **长对话前缀缓存（Prompt Caching）成本与上下文纯洁性**，不接受向主会话历史注入隐藏消息的做法。

### 不适用场景
- 用户仅使用纯命令行 CLI、终端 TUI 或消息平台网关（Telegram/Discord/Slack）而未运行桌面客户端（本插件属于纯桌面端扩展 `category: desktop`，不含后端工具或钩子）。
- 用户处于极严格的按次计费配额下，不希望每轮回复后额外发起 1 次轻量辅助模型调用（注：插件栏右侧配有持久化开关，随时可一键暂停）。

### 可代码审计的安全与架构不变量

| 评估维度 | 工程保证（可在 [`plugin.js`](./plugin.js) 源码直接核验） |
|---|---|
| **自动发送风险** | **零自动发送。** 仅调用公开 `host.composer.setDraft(sessionId, text)` 写入可编辑草稿。 |
| **未发手稿保护** | **5.0 秒二次点击确认锁：** 通过 `host.composer.getDraft(sessionId)` 检测非空异文草稿，首次点击拦截提示，读取失败亦绝不覆盖。 |
| **主会话与缓存影响** | **`0 Bytes` 历史变异。** 不写入隐藏消息、不挂载工具或中间件、不改动系统提示词，主对话前缀缓存零失效。 |
| **数据与网络边界** | 仅通过宿主网关 `session.history` 读取当前会话**最近 ≤ 6 条非空可见 `user`/`assistant` 消息**（上限 `12,000` 字符），经用户已配置的模型路由发起**单次无状态 `llm.oneshot` 请求**（`task: 'composer_predictions'`）。**零外部第三方请求、零遥测。** |
| **本地文件与凭据** | **零**运行时 shell 执行、零子进程、不读取 `.env` / `auth.json` / 钥匙串、无自动更新器。 |
| **运行时外部依赖** | **零**第三方运行时 npm 包——仅导入宿主内置的 `@hermes/plugin-sdk`、`react`、`react/jsx-runtime`。 |
| **测试与官方准入** | **78/78** 项单测与沙盒安装测试通过；**13/13** 项官方 `hermes plugins validate` 准入检查通过（`security scan — safe`）。 |

---

## 交互细节与双层宿主兼容

- **触发时机：** 助手回合完成、打开最后一条可见消息来自助手的会话，或点击手动刷新 `↻` 时生成最多三条不重复建议。
- **双语界面与对话跟随：** 插件控件默认英文（`en`），支持一键切换简体中文（`zh-CN`）并持久化保存（切换界面语言不触发额外模型请求）；生成的建议文本语言自动跟随当前对话语言。
- **原生毛玻璃视觉：** `8px` 圆角、`0.5px` 细边框、`blur(12px) saturate(115%)`、`38%` 半透明底色、完整提示词悬停气泡与本地化重试提示。
- **两层宿主兼容：**
  1. **底部建议芯片（现行正式版 Hermes Desktop `>=0.23.0` 即装即用）：** 基于公开 `getDraft` / `setDraft` 与 `llm.oneshot` 完整运行，不使用任何私有 DOM hack。
  2. **输入框内联灰字预览（前向兼容 [PR #151206](https://github.com/NousResearch/hermes-agent/pull/151206)）：** 当宿主支持作用域 `setPredictions` / `clearPredictions` 契约时，自动启用 **Tab** 轮换 / **→** 填入草稿 / **Esc** 隐藏（同样绝不自动发送），并在会话/profile/连接切换时精确清理句柄。详见[兼容性说明](docs/compatibility.zh-CN.md)。

## 模型、隐私、费用与官方目录第 13 条披露

- **安装后默认开启：** 每当助手回复完成（或打开符合条件的会话 / 手动刷新 `↻`），插件通过宿主网关选取当前会话**最近 6 条非空可见 `user`/`assistant` 消息**（文本上限 **12,000 字符**），向当前会话配置的辅助/默认模型路由发送**一次无状态 `llm.oneshot` 请求**（`task: 'composer_predictions'`，超时 `150000ms`）。
- **调用开销与可见文本说明：** 在插件栏关闭开关前，每轮完成的助手回复会增加一次轻量辅助模型调用，所配置的模型提供商将接收上述可见对话片段并按其计费规则处理。系统提示、工具输出与隐藏推理块均被排除，但**直接粘贴在可见聊天正文中的敏感内容不会自动脱敏**。
- **本地存储范围：** `getDraft` 仅在本地用于 5 秒防误触比对，不会拼入模型请求；`ctx.storage` 仅持久化保存启停状态与界面语言（`en` / `zh-CN`）。

---

## 本地克隆开发与验证

面向本地开发调试（运行脚本与测试需 Node.js **22.13+**）：

```sh
# 预览或安装至 ~/.hermes（也可通过 --home 指定目录）
node scripts/install.mjs --dry-run
node scripts/install.mjs

# 卸载本地脚本安装的副本（拒绝删除被用户手工改动过的文件）
node scripts/install.mjs --uninstall

# 运行单源同步校验与全部 78 项测试
npm ci --ignore-scripts
npm run check
```

> 通过官方目录或 CLI 安装的用户请使用 `hermes plugins remove composer-predictions`（或在桌面端插件页卸载），勿混用本地脚本安装器。根目录 `plugin.js` 与 `desktop/plugin.js` 由 `npm run check` 强制保持逐字节一致。详见[验证证据](docs/validation.md)、[发布检查表](docs/release-checklist.zh-CN.md)、[贡献指南](CONTRIBUTING.md)与[变更记录](CHANGELOG.md)。

---

⭐ 如果 **Hermes Composer Predictions** 帮你留住了写代码时的连贯心流，欢迎在 [GitHub](https://github.com/xuhuawork/hermes-composer-predictions) 点一颗 Star 支持。

## 许可证

MIT。Copyright (c) 2026 hermes-composer-predictions contributors.
