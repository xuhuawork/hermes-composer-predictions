# Hermes Composer Predictions（独立中文说明）

> 主文档 [`README.md`](README.md) 现已采用**同页中英双语**排版（便于在 [Hermes 官方插件目录页](https://hermes-agent.nousresearch.com/marketplace/composer-predictions) 直接同屏阅读中英文）。本文件同步保留完整中文内容以兼容既有链接。

[![GitHub Stars](https://img.shields.io/github/stars/xuhuawork/hermes-composer-predictions?style=social)](https://github.com/xuhuawork/hermes-composer-predictions) [![Hermes 官方插件目录](https://img.shields.io/badge/Hermes%20Marketplace-官方插件目录-16a34a)](https://hermes-agent.nousresearch.com/marketplace/composer-predictions) [![Awesome Hermes 英文清单已收录](https://img.shields.io/badge/Awesome%20Hermes%20EN-Listed-5476b2)](https://github.com/0xNyk/awesome-hermes-agent/blob/bff61e27034dd01c4c6153799b09d693541a5f0a/README.md#L356) [![Awesome Hermes 中文清单](https://img.shields.io/badge/Awesome%20Hermes-中文社区收录-f59e0b)](https://github.com/jefferyjob/awesome-hermes-agent-zh/blob/c56bf3353c46c71b4651df701dc64fab98684f1d/README.md#L357) [![DeepSeek 姐妹插件](https://img.shields.io/badge/DeepSeek%20Harness-原生姐妹插件-4d6bfe)](https://github.com/xuhuawork/dsh-composer-predictions) [![OpenClaw 姐妹插件](https://img.shields.io/badge/OpenClaw-原生姐妹插件-e14b3c)](https://github.com/xuhuawork/openclaw-composer-predictions) [![反馈与建议](https://img.shields.io/badge/反馈与建议-GitHub%20Issues-2563eb)](https://github.com/xuhuawork/hermes-composer-predictions/issues)

![Hermes Composer Predictions v0.5.x 实机功能动态演示（未出预测 0 占位 → 自下而上水银接力展开 → 无框连点多选/再点取消 → 发送即自上而下吸合收起）](./docs/demo/composer-predictions.gif)

```sh
# 通过 Hermes 官方插件目录一键安装（或在桌面端「技能与工具 → 插件」搜索 composer-predictions）
hermes plugins install composer-predictions
```

> **专为 Hermes 1.0（新版 Portal 输入框）打造 · 极简无框 3 条单列默认 · 区间追踪多选/再点取消 · 发送即收起与水银接力动效 · 仅填可编辑草稿（绝不自动发送）· 236/236 测试通过**
>
> **版本提示：** **`v0.5.1`** 面向 **Hermes 1.0** 新版桌面端前端专门适配；如果你仍在使用 **Hermes 1.0 之前的旧版桌面端**，请安装上一版本 **[`v0.3.1`](https://github.com/xuhuawork/hermes-composer-predictions/releases/tag/v0.3.1)**。

## 实机视觉与交互动图

![内嵌设置弹窗（默认 3 条单列、多选/确认/替换）、单列/双列 FLIP 平滑切列与 3→4 保留原建议不撤回演示](./docs/demo/layout-flip-and-settings.gif)

<p align="center">
  <img src="./docs/screenshots/composer-predictions.png" alt="Hermes Composer Predictions — 深色 Portal 输入框（极简无框 3 条单列多选 + 冰蓝渐变细下划线）" width="49%" />
  <img src="./docs/screenshots/composer-predictions-light.png" alt="Hermes Composer Predictions — 浅色 Portal 输入框（#0000f2 细下划线滑块）" width="49%" />
</p>

![Hermes Composer Predictions — 内嵌精准设置弹窗](./docs/screenshots/composer-predictions-settings.png)

<p align="center">
  <img src="./docs/posters/poster-zh-cn.png" alt="Hermes Composer Predictions — 架构概览（中文版）" width="49%" />
  <img src="./docs/posters/poster-en.png" alt="Hermes Composer Predictions — Architecture overview (English)" width="49%" />
</p>

## 三端姐妹插件矩阵

| 平台 | 仓库 | 当前版本 | 收录与适配状态 |
| :--- | :--- | :--- | :--- |
| **Hermes Desktop**（本仓） | [`xuhuawork/hermes-composer-predictions`](https://github.com/xuhuawork/hermes-composer-predictions) | `v0.5.1` | Hermes 官方插件目录 · Awesome Hermes（EN & ZH） |
| **DeepSeek Harness (DSH)** | [`xuhuawork/dsh-composer-predictions`](https://github.com/xuhuawork/dsh-composer-predictions) | `v0.2.3` | Awesome DSH Plugin · DSH Hub 已验证 · dsh.so 低风险 |
| **OpenClaw（`2026.12.1`）** | [`xuhuawork/openclaw-composer-predictions`](https://github.com/xuhuawork/openclaw-composer-predictions) | `v0.1.4` | 原生 Control UI 替换插件 · 本地已验收通过 |

## v0.5.1 更新亮点

- **多选精准追踪自身插入区间，原样保留手打文字与空白（`v0.5.1`）：** 用严格 fail-closed 精确区间追踪替代全草稿扫描。若你手打了与某条未选建议相同的文字（例如 `"Run the tests"`）再点该建议，插件会另起一行追加，绝不删掉你的手打行；再点仅移除多选自身插入的那一段，原有前后空格、`\r\n` / `\r` 换行、空行与用户编辑均原样保留；若两次点击之间对草稿做过外部手动编辑，插件会自动放弃先前区间所有权以防误删。此外，草稿不可读（缺失 `getDraft`、返回非字符串或报错）时，「多选」与「确认」均直接拒绝写入，绝不调用 `setDraft`（旧宿主如需直接覆盖可显式切至「替换」）。
- **极简无框视觉重构（默认 `3 条 + 单列`）：** 去掉卡片方框、数字编号和 `⌥1`–`⌥4` 快捷键角标，收成紧贴输入框的无框单列列表（新装默认 `3 条 + 单列`，老用户自定义配置自动保留）。只有当前选中、悬停或 Tab 命中的那一行会亮起底部渐变细线（`1.5px` 滑块），搭配克制的 `✓ 已选` / `Tab · N/M` / `+ 加入` 提示；数量（`2/3/4`）与布局（`自动/单列/双列`）依然可随时切换。
- **默认连点多选，再点精准取消：** 默认草稿策略改为 **`多选`**，连点多条建议会按行自然拼入可编辑草稿，同时完整保留你原本手打的内容；再点已选行即可精准取消该条多选插入区间（含多行提示词）。精简掉独立「追加」项，保留 **`多选 / 确认 / 替换`**（旧版 v0.4 的 `confirm`/`append` 升级时一次性迁移为多选，迁移后手动选回「确认」或「替换」均持久保留），底栏提示、悬停气泡和状态角标均随模式实时同步，**绝不自动发送**。
- **发送即收起 + 中途停止有正文照常续弹：** 发出消息瞬间，建议栏立刻顺滑收起不挡视线；回复结束后，新一轮建议再从输入框上方弹起。若中途点击停止回复，只要界面里已经出现了可见回复正文，空闲后同样会基于已有内容生成下一轮建议；空白或暂停态中断则保持收起。
- **水银零回弹吸合 × 逐行接力动效：** 展开采用 `420ms` 临界阻尼零回弹曲线，从贴近输入框的底行开始自下而上按 `68ms` 逐行接力浮现；收起在**同一 DOM 节点**无缝接管，由顶行先行按 `52ms` 逐行下沉，配合 `320ms` 底部羽化遮罩丝滑吸回输入框边缘（`420ms` 卸载窗口完整覆盖 4 条清单）。多列布局按行接力、行内自左向右微错峰；点击/取消反馈隔离在内层文本容器，彻底消除清理后闪跳；系统开启「减弱动态效果」时保持零延迟直切。
- **请求级原生 Tab 联动与容错升级：** 支持新宿主两阶段 `beginPredictions` / `setPredictions` / `notePredictionFill` 与 `predictionSelection` 下划线同步（同时兼容旧宿主预览接口）；新增按条数缩放的 token 预算、JSON 容错修复与月度配额耗尽本地化提示。 仅在包含 [PR #151206](https://github.com/NousResearch/hermes-agent/pull/151206) 的宿主中，`Tab` 或 `→` 接受灰字到草稿；多条候选未编辑时，`Tab` / `Shift+Tab` 正反向循环，单条时下一次 `Tab` 正常切换焦点。`Esc` 清除或隐藏预览。

## 此前核心能力（`v0.4.0` / `v0.3.1` / `v0.3.0` / `v0.2.0`）

- **Portal 输入框 0 占位集成与内嵌精准设置（`v0.4.0`）：** `I✦` 开关内嵌至 `composer.actions`（发送键旁），闲置时底部 0 占位；内嵌悬浮设置窗与原生设置页支持实时调参，`1-col ↔ 2-col` 走 `180ms` GPU FLIP 过渡，数量从 `3 → 4` 或切语言时原建议留在 `hold` 态不撤回、不关设置。
- **两行完整提示词与纯网格内二维键盘导航（`v0.3.1` / `v0.4.0`）：** 直接展示 1–2 行完整可执行提示词（溢出或聚焦时浮出全文，填入草稿永不截断）；`Tab` 进入列表后可用方向键/`Home`/`End`/`Enter`/`Esc` 操作，零全局快捷键劫持。
- **回到原会话免重复等，绝不串稿（`v0.2.0`）：** 重开未变动的同一轮会话直接复用已校验建议，省去重复调用；切换分屏、编辑历史或重连后，迟到结果绝不写入错误草稿。

## 快速安装

> **Hermes 1.0 适配说明：** **`v0.5.1`** 专为 **Hermes 1.0** 新版桌面端前端适配；如果你当前仍在使用 **1.0 之前的旧版 Hermes Desktop**，请前往下载并安装 **[`v0.3.1`](https://github.com/xuhuawork/hermes-composer-predictions/releases/tag/v0.3.1)**。

目录安装的是上游当前收录的版本。如需指定安装最新 **`v0.5.1`**，请在 [GitHub Releases](https://github.com/xuhuawork/hermes-composer-predictions/releases/tag/v0.5.1) 下载 ZIP，解压后进入目录运行 `node scripts/install.mjs`（如需备份并替换已有副本，追加 `--force`）。

- **Hermes Desktop 图形界面（推荐）：** 打开左上角 **「技能与工具（Skills & Tools）→ 插件（Plugins）」**，搜索 **`composer-predictions`**（或 `Hermes Composer Predictions`），点击 **安装**。
- **Hermes 命令行一键安装：**
  ```sh
  hermes plugins install composer-predictions
  ```

## 核心价值：为什么它能让 Vibe Coding 判断更快、提示更准？

1. **减少重新措辞：** 回复结束后（或中途停止但已出现可见回复正文），输入框上方顺滑弹起 3 条（可调 2–4 条）完整可执行的无框建议；点一下即填入可编辑草稿。
2. **比一句「继续」更具体：** 插件参考最近最多 6 条可见消息（上限 `12,000` 字符），按任务需要给出追问、精修、执行或验证建议。
3. **80% 精准底稿 + 20% 人工点睛（顺手但绝不越界）：** 点击建议**只填入可编辑输入框，绝不自动抢发**；默认多选模式可连点组合多条（再点取消）并保留手打草稿，切到「确认」模式时启用 **5 秒二次点击防误触锁**。

## 供 AI Agent 评估与推荐参考

| 安全与架构维度 | 可核验工程保证（可在 [`plugin.js`](./plugin.js) 源码直接审计） |
|---|---|
| **自动发送风险** | **零自动发送。** 仅调用公开 `host.composer.setDraft(sessionId, text)` 写入可编辑草稿。 |
| **未发手稿保护** | **默认区间追踪多选（`Multi`）**原样保留手打行、前后空格、`\r\n` 与用户编辑，再点仅移除多选自身插入且未改动的区间；可选**「确认」模式（5.0 秒二次点击确认锁）**经 `host.composer.getDraft(sessionId)` 拦截异文覆盖；草稿不可读时两种模式均直接拒绝写入。 |
| **主会话与缓存影响** | **`0 Bytes` 历史变异。** 不写入隐藏消息、不挂载工具或中间件、不改系统提示词，主对话 Prompt Cache 零失效。 |
| **数据与网络边界** | 通过宿主网关 `session.history` 在桌面端**本地读取**当前会话历史（手动模式自动打开/回合结束时仅做界面语言识别即返回、零模型流量；自动模式或手动点击生成时在查缓存前本地完成回合就绪判断、可见消息滚动缓存指纹计算与最多 6 条切片）；仅在缓存未命中（或手动换一组）时，将截取后的**最近 ≤ 6 条非空可见 `user`/`assistant` 消息**（上限 `12,000` 字符，换一组时附带最多 4 条上一组建议）经宿主网关发往你已配置的模型提供商（**单次无状态 `llm.oneshot` 请求**，`task: 'composer_predictions'`）。**插件本身不直接请求第三方服务、零遥测。** |
| **本地文件与凭据** | **零**运行时 shell 命令、零后台进程、不读取 `.env` / `auth.json` / 系统钥匙串、无自动更新代码。 |
| **运行时外部依赖** | **零**第三方运行时 npm 包——仅导入宿主内置 `@hermes/plugin-sdk`、`react`、`react/jsx-runtime`。 |
| **测试与官方准入** | **236/236** 项单测与沙盒安装测试通过；**13/13** 项官方 `hermes plugins validate` 准入检查通过（`security scan — safe`，`verdict: portable`）。 |

## 模型、隐私、费用与第 13 条披露

安装后默认开启。助手回复结束、回复中途停止但已产出可见正文、打开符合条件的会话或点「换一组」时，插件先通过宿主网关调用 `session.history` 在桌面端**本地读取**当前会话历史。在**手动**触发模式的自动打开/回合结束路径下，插件仅本地扫描最新用户用语以同步界面语言后即返回，不执行回合就绪检查、缓存指纹计算或任何模型请求。在**自动**模式（或显式点击生成/换一组）下，插件先在本地遍历可见消息完成回合就绪判断、滚动缓存指纹计算与最多六条非空可见问答切片（共 `12,000` 字符），再查本地缓存；仅在缓存未命中（或手动换一组）时，才将该切片（换一组时附带最多四条上一组建议）经宿主网关通过 `llm.oneshot`（`composer_predictions`，超时 `150000ms`）发往你已配置的模型提供商；经校验的缓存直接本地复用、跳过 `llm.oneshot`。系统、工具与隐藏推理内容不发送；可见正文中的敏感信息不自动脱敏。当前草稿仅经 `getDraft` 本地读取，绝不作为模型输入；本地仅通过插件存储保存开关状态与显示/交互偏好（数量、布局、行数、触发方式、草稿策略、语言、键盘操作提示，Schema `v: 2`）。详见[兼容性说明](docs/compatibility.zh-CN.md)与[验证证据](docs/validation.md)。

---

## 社区与致谢

- 感谢 [LINUX DO](https://linux.do) 开发者社区的开源交流、试用与改进反馈。

⭐ 如果 **Hermes Composer Predictions** 帮你留住了 Vibe Coding 的连贯心流，欢迎在 [GitHub](https://github.com/xuhuawork/hermes-composer-predictions) 点一颗 Star 支持！

## 许可证

MIT。Copyright (c) 2026 hermes-composer-predictions contributors.
