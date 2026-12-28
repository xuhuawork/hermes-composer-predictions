# 发布检查表

[English](release-checklist.md) · [README](../README.zh-CN.md)

**状态：** `0.5.1` 已完成本地校验（官方插件目录 `plugin-catalog/composer-predictions.yaml`，首次合并于 `NousResearch/hermes-agent#157436`；目录更新在 PR #177717 待审）。下方分别记录自动化验收、隔离 Electron 实测与发布节点；涉及 PR #151206 的框内预览项仅适用于包含该 PR 的宿主版本。

## v0.5.1 发布门槛

- [x] 版本号同步升级至 `0.5.1`（`plugin.yaml`、`package.json`、`package-lock.json` 与 `plugin.js` 启动日志），并通过 `npm run build` 生成逐字节一致的 `desktop/plugin.js`（`SHA-256: 7c210d5d67310558687fe75b87b1a500c6f5bd118b222168f70b93947f1f31c5`）。
- [x] `npm run check`：**236/236** 全部通过，覆盖隔离安装、手打同名行、空白与外部编辑、草稿不可读、会话内串行写入、读取挂起、确认时限、手动模式和预览清理。新请求（含刷新）可在读取 `session.history` **之前**申请一次原生预览票据，之后不补领、不重试。稍后发现缓存失效时仍可显示底部建议。重叠请求仅在复用同一次生成时沿用原票据。刷新失败会撤销挂起票据，不用它发布回退建议。宿主拒绝或无法发布时，按原对象清理未发布票据。
- [x] `hermes plugins validate . --json`：**13/13** 全部通过（`security scan: safe`，`desktop surface: stays inside the plugin SDK surface`，`verdict: portable`），与 `docs/official-validation.json` 一致。
- [x] 双语 README、CHANGELOG、兼容性说明、CONTRIBUTING 与验证记录已同步至 `v0.5.1`，明确区分本地 `session.history` 读取与 `llm.oneshot` 模型发送范围。
- [x] 隔离 Electron Desktop 窗口 P0-1 至 P0-6 通过（构建 `7c210d5d…`，含 #151206 的宿主、脚本化模型、临时主目录和用户数据，控制台及页面零报错）。覆盖收起与复弹、有无正文中断、多选与确认、原生快捷键及减弱动效。对手打或确认填入的同名文字，多选追加后只撤回自己的副本，不发送。未测试日用配置。

## v0.5.0 发布门槛

- [x] 版本号同步升级至 `0.5.0`（`plugin.yaml`、`package.json`、`package-lock.json` 与 `plugin.js` 启动日志），并通过 `npm run build` 生成逐字节一致的 `desktop/plugin.js`。
- [x] `npm run check`：**158/158** 全部通过（极简无框 3 条单列默认、连点多选/再点取消、v2 设置迁移、发送即收起、中途停止有正文续弹、水银吸合与逐行/多列错峰、`420ms` 4 条卸载窗口、三模式中英文联动文案、内层点击脉冲防闪跳、两阶段原生 Tab 握手、JSON 容错与配额本地化、隔离安装器单测）。
- [x] 真实 Chromium 样式与动效校验：确认窄窗无左缩进、点击/取消脉冲清理后零 `resolve`/`swap-in` 重播、水银吸合曲线保持一致。
- [x] `hermes plugins validate . --json`：**13/13** 全部通过（`security scan: safe`，`verdict: portable`），结果已刷新至 `docs/official-validation.json`。
- [x] 双语 README、CHANGELOG、兼容性说明、验证记录及合成数据展示截图/动图已同步至 `v0.5.0`，不含私人路径、历史、凭据或真实用户截图。
- [x] 隔离真实 Electron Hermes Desktop 窗口验收（`P0-1` 至 `P0-6`，终版 `54e04681...` 构建，含 PR #151206 宿主 + 脚本化 provider，零控制台/页面报错）：验证发送即平滑收起（净占位 `0px`）与回复复弹、手打前缀 + 连点多选/复点取消/零闪跳/零自动发送、有正文停止续弹 vs 仅思考无正文停止保持收起、「确认」模式 5 秒防误覆盖与文案联动、原生 `Tab` / `Shift+Tab` / `Esc` 循环，以及 `prefers-reduced-motion: reduce` 零延迟直切。
- [x] 提交、推送、打 `v0.5.0` 标签、发布 GitHub Release 并提交官方插件目录更新 PR。

## 本地候选门槛（v0.1.0 基线）

- [x] 根目录 `plugin.yaml`：版本 `0.1.0`、ID/name `conversation-guidance`、保守 SemVer 基线 `>=0.23.0`、空后端 capabilities/env；目录草案一致。
- [x] 根目录 `plugin.js` 唯一源码，`npm run build` 复制到 `desktop/plugin.js`；`npm run check` 验证字节一致和语法。沙盒故意制造漂移时检查失败。
- [x] 运行时仅 SDK/React 导入，无自更新、核心覆盖/DOM 注入、随包二进制或越界符号链接。
- [x] 完整非空 session/profile/connection 发布与原对象句柄清理；覆盖拒绝/null 所有权、旧结果、切换、重新生成、禁用、卸载。
- [x] 无原生预览时三条芯片仍可点击，填草稿绝不发送；B 方案样式属性保持不变。
- [x] `getDraft` 保护：空/空白/相同直接填；其他文本须本地化 info 提示后 5 秒内再点同一条；换条、超时、草稿编辑、身份切换、禁用、重生重置；读取失败/过期异步结果不覆盖；无接口直接降级填入。
- [x] 持久化开关、默认英文/可选中文；换语言不发请求；`150000ms` 请求超时与失败手动重试覆盖。
- [x] `npm run check` 通过；依赖仅开发使用且不提交。
- [x] 官方 `plugins validate ... --install-deps` 无失败；desktop surface 通过，security scan 为 safe。逐条审查唯一预期 warning：无 `__init__.py`，跳过 Python capability probe；插件无后端注册可探测。
- [x] CLI 在独立 `HERMES_HOME` 对本地快照真实安装、force 重装、remove，读回 manifest/入口字节并确认插件目录删除。
- [x] 直接安装器在隔离 home 验证 dry-run、安装、幂等重装、卸载及冲突/备份/所有权保护；确认插件及收据清除、无关文件保留。
- [x] 中英 README/兼容性披露：当前会话最近六条可见 user/assistant、最多 12,000 文本字符；每次生成一次网关 `llm.oneshot`（`composer_predictions`）；不写历史、不读凭据文件、无外部遥测/运行时 shell/后台进程、仅草稿不发送；本地草稿保护及旧宿主回退；费用和可见秘密风险。
- [x] 区分芯片 `setDraft` 兼容与需要 PR #151206 的原生灰字（Tab / → / Esc）。
- [x] 目录 YAML 草案提供明确的未定公开仓库/维护者/40 位 SHA 占位说明，不虚构公开地址或截图。
- [x] 候选源码树扫描无本机绝对用户路径及二进制/符号链接载荷。

## 真实 Desktop 验证——本任务未执行

- [ ] 安装至真实用户档案前另行获得许可；准备阶段不覆盖现有运行环境。
- [ ] 真实窗口确认加载、生成及任务/模型路由，逐条精确填草稿且不发送。
- [ ] 真实已有草稿的 5 秒二次点击保护、中英通知及重启后偏好持久化。
- [ ] 检查已定稿玻璃样式、悬停/聚焦提示、长中文/URL、窄窗口及主题对比。
- [ ] 含 PR #151206 的宿主验证 Tab / → 接受、多候选未编辑状态下 Tab / Shift+Tab 正反向循环（单候选 Tab 焦点导航）、Esc 清除/隐藏、输入法、输入、竞争菜单/焦点、作用域切换、禁用及热重载。

模拟测试证明插件契约，不等于原生键盘/输入法或真实视觉验收。原样式定义不变，不伪造现场截图。

## 公开发布节点

- [x] 获授权发布公开仓库 `https://github.com/xuhuawork/hermes-composer-predictions`。
- [x] 在官方 `plugin-catalog/composer-predictions.yaml` 锁定经核验的完整 40 位公开 SHA 并复验公开树。
- [x] 随库提供经隐私核查的界面截图与中英双语系统架构海报，并在 README 与目录条目中完整包含第 13 条披露。
- [x] 提交并合并官方插件目录 PR（`NousResearch/hermes-agent#157436`，`tier: community`）。

`private: true` 防止意外 npm 发布，不代表 GitHub 私有设置；后续单独批准打包决策前保留。
