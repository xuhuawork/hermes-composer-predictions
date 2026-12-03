# Hermes Composer Predictions（独立中文说明）

> 主文档 [`README.md`](README.md) 现已采用**同页中英双语**排版（便于在 [Hermes 官方插件目录页](https://hermes-agent.nousresearch.com/marketplace/composer-predictions) 直接同屏阅读中英文）。本文件同步保留完整中文内容以兼容既有链接。

[![GitHub Stars](https://img.shields.io/github/stars/xuhuawork/hermes-composer-predictions?style=social)](https://github.com/xuhuawork/hermes-composer-predictions) [![Hermes 官方插件目录](https://img.shields.io/badge/Hermes%20Marketplace-官方插件目录-16a34a)](https://hermes-agent.nousresearch.com/marketplace/composer-predictions) [![Awesome Hermes 英文清单已收录](https://img.shields.io/badge/Awesome%20Hermes%20EN-Listed-5476b2)](https://github.com/0xNyk/awesome-hermes-agent/blob/bff61e27034dd01c4c6153799b09d693541a5f0a/README.md#L356) [![Awesome Hermes 中文清单](https://img.shields.io/badge/Awesome%20Hermes-中文社区收录-f59e0b)](https://github.com/jefferyjob/awesome-hermes-agent-zh/blob/c56bf3353c46c71b4651df701dc64fab98684f1d/README.md#L357) [![DeepSeek 姐妹插件](https://img.shields.io/badge/DeepSeek%20Harness-原生姐妹插件-4d6bfe)](https://github.com/xuhuawork/dsh-composer-predictions) [![反馈与建议](https://img.shields.io/badge/反馈与建议-GitHub%20Issues-2563eb)](https://github.com/xuhuawork/hermes-composer-predictions/issues)

![Hermes Composer Predictions 实机功能动态演示（流光加载 → 悬停全文 → 点击填草稿 → 5 秒防误覆盖 → 换一组）](./docs/demo/composer-predictions.gif)

```sh
# 通过 Hermes 官方插件目录一键安装（或在桌面端「技能与工具 → 插件」搜索 composer-predictions）
hermes plugins install composer-predictions
```

> **4 枚意图短标签 · 仅填可编辑草稿（绝不自动发送）· 5 秒防误覆盖锁 · 0B 主会话缓存污染 · 零外部依赖 · 104/104 测试通过**

![Hermes Composer Predictions 输入框下方建议栏](./docs/screenshots/composer-predictions.png)

<p align="center">
  <img src="./docs/posters/poster-zh-cn.png" alt="Hermes Composer Predictions — 从短标签到可编辑草稿（中文版）" width="49%" />
  <img src="./docs/posters/poster-en.png" alt="Hermes Composer Predictions — Short labels and editable draft (English)" width="49%" />
</p>

## v0.3.0 更新亮点

- **纯键盘快捷键（`Option/Alt + 1~4` & `Option/Alt + R`）：** 双手不离键盘即可填入对应预测草稿（完整受 5 秒防误覆盖锁保护、绝不自动发送），按 `Option/Alt + R` 一键换一组；悬停气泡同步显示快捷键提示。
- **60fps 丝滑微动效：** 升级 `220ms` 逐枚错落入场、悬停微上浮、刷新期柔和呼吸过渡与平滑旋转（尊重系统「减少动态效果」）。

## v0.2.0 更新了什么

**v0.2.0 聚焦一件事：帮你一眼做下一步判断。**

- **短标签选方向，完整词填草稿：** 每轮回复后提供最多 4 枚无截断短标签，按当前任务覆盖追问、精修、执行与验证方向。悬停可对比两行完整提示词；点击仅填入可编辑草稿、绝不自动发送（已有不同草稿时 5 秒二次确认）。
- **界面更克制，语言自动跟随：** 移除手动语言下拉框，左侧精简为 `I✦` 图标开关；建议语言自动跟随最近一条用户消息，不被英文回复或恢复摘要覆盖。
- **「换一组」零闪烁交接：** 生成期间保留旧建议并防误点，新组就绪后以 `60ms` 淡出、`80ms` 淡入平滑替换（仅指视觉切换；遵循减少动态效果）。
- **回到原会话免重复等，绝不串稿：** 重开未变动的同一轮会话直接复用已校验建议，省去重复调用；切换分屏、编辑历史或重连后，迟到结果绝不写入错误草稿。

## 快速安装

目录安装的是上游当前收录的版本。如需指定安装 **v0.2.0**，请在 [GitHub Release](https://github.com/xuhuawork/hermes-composer-predictions/releases/tag/v0.2.0) 下载 ZIP，解压后进入目录运行 `node scripts/install.mjs`。如需备份并替换已有副本，追加 `--force`。

- **Hermes Desktop 图形界面（推荐）：** 打开左上角 **「技能与工具（Skills & Tools）→ 插件（Plugins）」**，搜索 **`composer-predictions`**（或 `Hermes Composer Predictions`），点击 **安装**。
- **Hermes 命令行一键安装：**
  ```sh
  hermes plugins install composer-predictions
  ```

## 核心价值：为什么它能让 Vibe Coding 判断更快、提示更准？

1. **减少重新措辞：** 回复结束后，输入框下先显示「正在生成预测…」，再显示最多四条有依据的建议；点击短标签即可编辑完整草稿。
2. **比一句「继续」更具体。** 插件参考最近最多 6 条可见消息，按任务需要给出追问、精修、执行或验证建议，不强求每类各一条。
3. **80% 精准底稿 + 20% 人工点睛（顺手但绝不越界）：** 点击芯片**只填入可编辑输入框，绝不自动抢发**；当输入框已有未发手稿时，**5 秒二次点击防误触锁**会在首次点击时自动拦截保护，须在 5 秒内再点同一张芯片才执行替换。

**操作：** 左边的光标星标切换预测，右边「换一组」刷新。语言跟随用户，无独立语言框。含汉字的标签最多取 18 个码点，其他标签最多取 48 个，超出加省略号；悬停查看、点击填入的都是完整提示词。窄宽度时按钮换行，系统开启「减少动态效果」时不播放转圈和入场位移。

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

安装后默认开启。助手回复结束、打开符合条件的会话或点「换一组」时，新生成最多取最近六条非空可见问答（共 12,000 字符），通过宿主配置的网关调用 `llm.oneshot`（`composer_predictions`，超时 150000ms）；经校验的缓存无需再推理。系统、工具与隐藏推理内容不发送；可见正文中的敏感信息不自动脱敏。草稿不作为模型输入，只持久保存开关。详见[兼容性说明](docs/compatibility.zh-CN.md)与[验证证据](docs/validation.md)。

---

> **同时提供 DeepSeek Harness 原生版：** [**dsh-composer-predictions**](https://github.com/xuhuawork/dsh-composer-predictions) — 基于本插件架构二次开发，沿用同一套 `I✦` 图标与 `0B` 主会话缓存零损耗设计。

⭐ 如果 **Hermes Composer Predictions** 帮你留住了 Vibe Coding 的连贯心流，欢迎在 [GitHub](https://github.com/xuhuawork/hermes-composer-predictions) 点一颗 Star 支持！

## 许可证

MIT。Copyright (c) 2026 hermes-composer-predictions contributors.
