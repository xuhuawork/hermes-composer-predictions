# Hermes Composer Predictions（独立中文说明）

> 主文档 [`README.md`](README.md) 现已采用**同页中英双语**排版（便于在 [Hermes 官方插件目录页](https://hermes-agent.nousresearch.com/marketplace/composer-predictions) 直接同屏阅读中英文）。本文件同步保留完整中文内容以兼容既有链接。

[![GitHub Stars](https://img.shields.io/github/stars/xuhuawork/hermes-composer-predictions?style=social)](https://github.com/xuhuawork/hermes-composer-predictions) [![Hermes 官方插件目录](https://img.shields.io/badge/Hermes%20Marketplace-官方插件目录-16a34a)](https://hermes-agent.nousresearch.com/marketplace/composer-predictions) [![Awesome Hermes 英文清单已收录](https://img.shields.io/badge/Awesome%20Hermes%20EN-Listed-5476b2)](https://github.com/0xNyk/awesome-hermes-agent/blob/bff61e27034dd01c4c6153799b09d693541a5f0a/README.md#L356) [![Awesome Hermes 中文清单](https://img.shields.io/badge/Awesome%20Hermes-中文社区收录-f59e0b)](https://github.com/jefferyjob/awesome-hermes-agent-zh/blob/c56bf3353c46c71b4651df701dc64fab98684f1d/README.md#L357) [![DeepSeek 姐妹插件](https://img.shields.io/badge/DeepSeek%20Harness-原生姐妹插件-4d6bfe)](https://github.com/xuhuawork/dsh-composer-predictions) [![OpenClaw 姐妹插件](https://img.shields.io/badge/OpenClaw-原生姐妹插件-e14b3c)](https://github.com/xuhuawork/openclaw-composer-predictions) [![反馈与建议](https://img.shields.io/badge/反馈与建议-GitHub%20Issues-2563eb)](https://github.com/xuhuawork/hermes-composer-predictions/issues)

![Hermes Composer Predictions v0.4.0 实机功能动态演示（未出预测 0 占位 → 平滑展开 → 二维方向键滑动高亮 → 点击/回车仅填草稿）](./docs/demo/composer-predictions.gif)

```sh
# 通过 Hermes 官方插件目录一键安装（或在桌面端「技能与工具 → 插件」搜索 composer-predictions）
hermes plugins install composer-predictions
```

> **专为 Hermes 1.0（新版 Portal 输入框）打造 · 未出预测 0 占位 · 方向键/悬停柔光滑动高亮 · 内嵌设置与 FLIP 丝滑切列 · 仅填可编辑草稿（绝不自动发送）· 130/130 测试通过**
>
> **版本提示：** **`v0.4.0`** 面向 **Hermes 1.0** 新版桌面端前端专门适配；如果你仍在使用 **Hermes 1.0 之前的旧版桌面端**，请安装上一版本 **[`v0.3.1`](https://github.com/xuhuawork/hermes-composer-predictions/releases/tag/v0.3.1)**。

## 实机视觉与交互动图

![内嵌设置弹窗、单列/双列 FLIP 平滑切列与 3→4 保留原卡不撤回演示](./docs/demo/layout-flip-and-settings.gif)

<p align="center">
  <img src="./docs/screenshots/composer-predictions.png" alt="Hermes Composer Predictions v0.4.0 — 深色 Portal 输入框（2x2 对称卡片 + 柔光高亮框）" width="49%" />
  <img src="./docs/screenshots/composer-predictions-light.png" alt="Hermes Composer Predictions v0.4.0 — 浅色 Portal 输入框（#0000f2 高亮框）" width="49%" />
</p>

![Hermes Composer Predictions v0.4.0 — 内嵌精准设置弹窗](./docs/screenshots/composer-predictions-settings.png)

<p align="center">
  <img src="./docs/posters/poster-zh-cn.png" alt="Hermes Composer Predictions — 从预测卡片到可编辑草稿（中文版）" width="49%" />
  <img src="./docs/posters/poster-en.png" alt="Hermes Composer Predictions — From prediction cards to editable draft (English)" width="49%" />
</p>

## 三端姐妹插件矩阵

| 平台 | 仓库 | 当前版本 | 收录与适配状态 |
| :--- | :--- | :--- | :--- |
| **Hermes Desktop**（本仓） | [`xuhuawork/hermes-composer-predictions`](https://github.com/xuhuawork/hermes-composer-predictions) | `v0.4.0` | Hermes 官方插件目录 · Awesome Hermes（EN & ZH） |
| **DeepSeek Harness (DSH)** | [`xuhuawork/dsh-composer-predictions`](https://github.com/xuhuawork/dsh-composer-predictions) | `v0.2.3` | Awesome DSH Plugin · DSH Hub 已验证 · dsh.so 低风险 |
| **OpenClaw（`2026.12.1`）** | [`xuhuawork/openclaw-composer-predictions`](https://github.com/xuhuawork/openclaw-composer-predictions) | `v0.1.4` | 原生 Control UI 替换插件 · 本地已验收通过 |

## v0.4.0 更新亮点

- **新版 Portal 输入框原生适配（未出预测 0 占位）：** `I✦` 开关内嵌至 `composer.actions`（发送键旁），预测卡片留在框内 `composer.bottom` 整宽对称排布（去掉卡片上方重复横线）。未出预测、生成中或关闭时底部完全收起，输入框保持原版高度不占空间；就绪后以轻盈 `180ms` 动效展开。
- **纯卡片网格内二维方向键 + 键盘/悬停联动玻璃滑块：** `Tab` 聚焦卡片后即可用 `←` / `→` / `↑` / `↓` / `Home` / `End` 在网格内移动（单行布局和输入框内绝不拦截任何按键），`Enter` 或点击只填可编辑草稿不发送并触发轻快弹压与斜向玻璃扫光，`Esc` 通过官方接口回到打字区。`165ms` 微弹性呼吸玻璃滑块同时跟随键盘与鼠标悬停平滑滑动，深浅色主题自动匹配 Portal 品牌强调色（深色 `#8585ff` / 浅色 `#0000f2`）。
- **内嵌精准设置 + 丝滑 FLIP 布局过渡 & 3→4 防撤回：** 支持在悬浮设置窗（或原生设置页）实时调节**数量（`2/3/4`）、布局（`自动/单列/双列`）、行数（`1/2/全文`）、触发方式（`自动/手动`）、已有草稿策略（`确认/替换/追加`）、语言（`自动/中文/英文`）与键盘操作提示**。单列/双列切换走 `180ms` 纯 GPU FLIP 过渡告别卡顿；从 3 调到 4 或切语言时保留旧卡片进入 `hold` 态，绝不撤回面板或关闭设置弹窗。
- **完整无障碍动效降级：** 系统开启「减少动态效果」（`prefers-reduced-motion: reduce`）后，自动关闭呼吸、入场、滑动、展开收起与 FLIP 动画，仅保留清晰的 `1px` 静息高亮框。

## 此前核心能力（`v0.3.1` / `v0.3.0` / `v0.2.0`）

- **所见即所得，直出两行完整提示词卡片：** 响应式两列网格（窄屏自动单列）直接展示 1–2 行完整可执行提示词，仅在溢出或键盘聚焦时自动浮出全文气泡。
- **纯卡片网格内键盘导航与精致微动效：** `Tab` 聚焦卡片后，用方向键（`←`/`→`/`↑`/`↓`）/`Home`/`End` 选卡，`Enter` 或点击仅填入可编辑草稿并触发**轻快弹压 + 细腻玻璃扫光**确认动效，`Esc` 通过官方接口退回输入框。卡片出现时带 `48ms` **错峰上浮柔焦展开**，悬停微浮提亮，2D 滑块以 `165ms` 微弹性曲线与 `1px` 玻璃高光边同步跟随键盘与鼠标。
- **回到原会话免重复等，绝不串稿：** 重开未变动的同一轮会话直接复用已校验建议，省去重复调用；切换分屏、编辑历史或重连后，迟到结果绝不写入错误草稿。

## 快速安装

> **Hermes 1.0 适配说明：** **`v0.4.0`** 专为 **Hermes 1.0** 新版桌面端前端适配；如果你当前仍在使用 **1.0 之前的旧版 Hermes Desktop**，请前往下载并安装 **[`v0.3.1`](https://github.com/xuhuawork/hermes-composer-predictions/releases/tag/v0.3.1)**。

目录安装的是上游当前收录的版本。如需指定安装最新 **`v0.4.0`**，请在 [GitHub Releases](https://github.com/xuhuawork/hermes-composer-predictions/releases/tag/v0.4.0) 下载 ZIP，解压后进入目录运行 `node scripts/install.mjs`（如需备份并替换已有副本，追加 `--force`）。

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
| **测试与官方准入** | **130/130** 项单测与沙盒安装测试通过；**13/13** 项官方 `hermes plugins validate` 准入检查通过（`security scan — safe`）。 |

## 模型、隐私、费用与第 13 条披露

安装后默认开启。助手回复结束、打开符合条件的会话或点「换一组」时，新生成最多取最近六条非空可见问答（共 `12,000` 字符），通过宿主配置的网关调用 `llm.oneshot`（`composer_predictions`，超时 `150000ms`）；经校验的缓存无需再推理。系统、工具与隐藏推理内容不发送；可见正文中的敏感信息不自动脱敏。草稿不作为模型输入，本地仅通过插件存储保存开关状态与显示/交互偏好（数量、布局、行数、触发方式、草稿策略、语言、键盘操作提示）。详见[兼容性说明](docs/compatibility.zh-CN.md)与[验证证据](docs/validation.md)。

---

## 社区与致谢

- 感谢 [LINUX DO](https://linux.do) 开发者社区的开源交流、试用与改进反馈。

⭐ 如果 **Hermes Composer Predictions** 帮你留住了 Vibe Coding 的连贯心流，欢迎在 [GitHub](https://github.com/xuhuawork/hermes-composer-predictions) 点一颗 Star 支持！

## 许可证

MIT。Copyright (c) 2026 hermes-composer-predictions contributors.
