# Changelog

## 0.2.0 — 2026-12-01

**Decide your next step in one glance — 帮你一眼做下一步判断。**

- **Choose by intent, not truncated text:** After each reply, up to four untruncated short labels map out useful next moves—ask, refine, action, or verify. Hover to compare the full prompt; click inserts an editable draft and never auto-sends (5s two-click guard when a different draft exists).
- **Cleaner strip, automatic language matching:** Removes the manual language dropdown and trims the left toggle to a compact `I✦` icon switch. Suggestions follow your latest message automatically, never overridden by English replies or restored session summaries.
- **Zero-flicker refresh:** Clicking **New suggestions** keeps previous chips visible while generating, then swaps with a `60ms` fade-out and `80ms` fade-in (visual transition only; skipped under reduced motion).
- **Instant reuse, strict draft isolation:** Reopening an unchanged turn reuses validated suggestions without another model call. Switching panes, editing history, or reconnecting guarantees late results never land in the wrong draft.

- **短标签选方向，完整词填草稿：** 每轮回复后提供最多 4 枚无截断短标签，按当前任务覆盖追问、精修、执行与验证方向。悬停可对比两行完整提示词；点击仅填入可编辑草稿、绝不自动发送（已有不同草稿时 5 秒二次确认）。
- **界面更克制，语言自动跟随：** 移除手动语言下拉框，左侧精简为 `I✦` 图标开关；建议语言自动跟随最近一条用户消息，不被英文回复或恢复摘要覆盖。
- **「换一组」零闪烁交接：** 生成期间保留旧建议并防误点，新组就绪后以 `60ms` 淡出、`80ms` 淡入平滑替换（仅指视觉切换；遵循减少动态效果）。
- **回到原会话免重复等，绝不串稿：** 重开未变动的同一轮会话直接复用已校验建议，省去重复调用；切换分屏、编辑历史或重连后，迟到结果绝不写入错误草稿。

## 0.1.0 — Initial catalog release

Published in the Hermes community catalog (NousResearch/hermes-agent#157436). The notes below record the original candidate scope.

### Candidate scope

- Standalone, single-file Hermes Desktop plugin retaining runtime ID `conversation-guidance`.
- Three requested next-step prompts after assistant completion, eligible session opening, or manual refresh; click replaces the editable draft without sending.
- Persisted enable switch and English/Simplified Chinese interface, independent of conversation language; approved glass-style suggestion chips retained.
- Standard SDK `setDraft` integration; optional `getDraft` protects nonempty drafts with a localized same-chip second click within 5 seconds, including asynchronous read/expiry guards. Old hosts without `getDraft` retain direct replacement.
- PR #151206 native preview uses complete session/profile/connection scope and exact opaque cleanup handles; declined publication preserves ownership, missing preview APIs preserve chips.
- Catalog `plugin.yaml`, byte-identical `desktop/plugin.js` build/check, empty backend capabilities, official validation evidence and catalog-entry draft (public identity/SHA pending approval).
- Dedicated `composer_predictions` auxiliary task with `session_id` and backend-controlled model routing.
- Bounded visible-conversation context, stale-result protection, and explicit privacy/cost documentation.
- Local installer with dry run, guarded overwrite, and ownership-aware uninstall; bilingual documentation and release checks.

### Verification boundary

The standalone candidate is not yet live-window verified. Mocked tests are not evidence of native keyboard, IME, or preview behavior. Those require host API support and manual validation before release claims.

## 0.1.0 — 首次目录发行

已收录至 Hermes 社区插件目录（NousResearch/hermes-agent#157436）。以下保留当时的候选版本记录。

### 候选范围

- 独立单文件 Hermes Desktop 插件，保留运行时 ID `conversation-guidance`。
- 助手回复完成、打开符合条件的会话或手动刷新时请求三条下一步提示；点击替换可编辑草稿，不发送。
- 持久化功能开关及英/简中界面，独立于对话语言；保留已批准的玻璃质感建议按钮。
- 使用标准 SDK `setDraft`；可选 `getDraft` 保护非空草稿，须本地化提示后 5 秒内再点同一条，含异步读取和过期保护；无 `getDraft` 的旧宿主保留直接替换。
- PR #151206 原生预览使用完整 session/profile/connection 和不透明原对象句柄，拒绝发布不丢失所有权，无预览接口不影响芯片。
- 增加目录 `plugin.yaml`、逐字节一致的 `desktop/plugin.js` 构建/检查、空后端能力、官方验证证据和目录条目草案（公开身份/SHA 待批准）。
- 专用辅助任务 `composer_predictions`，携带 `session_id`，由后端控制模型路由。
- 限制可见对话上下文，防止过期结果，并明确隐私/费用说明。
- 提供本地安装脚本、预演、受保护的覆盖、基于所有权的卸载，以及双语文档和发布检查。

### 验证边界

独立候选版本尚未通过真实窗口验证。模拟测试不证明原生键盘、输入法或预览行为；发布前仍需宿主接口支持及手动验证。
