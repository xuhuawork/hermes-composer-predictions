# Changelog

## 0.2.0 — 2026-12-01

- **Choose by intent, not by a truncated sentence.** Up to four short labels cover useful next steps such as clarification, refinement, action or verification. Hover for the full prompt; click to put it in the draft, never to send it.
- **Suggestions follow your latest message.** An English assistant reply or a restored session summary no longer overrides the language you used.
- **Refresh without a blank strip.** The previous choices stay visible but disabled while replacements are generated. Once ready, the old set fades out in 60 ms and the new one fades in over 80 ms. This 140 ms is the visual transition, not model latency. First-entry timing is unchanged; reduced-motion mode skips the animation.
- **Return to the right conversation.** Reopening an unchanged turn can reuse validated suggestions without another model call. Switching panes, editing history or reconnecting cannot insert a stale result into a different draft.

- **短标签选方向，完整提示词填草稿。** 每组最多四条，按当前任务给出追问、精修、执行或验证建议。悬停可读全文，点击只填入，不自动发送。
- **跟随你最近一条消息的语言。** 即使助手用英文回复，或恢复会话时带有英文摘要，也不会盖过你刚用的语言。
- **「换一组」不再先清空。** 模型生成时，旧建议保留但不可误点；新组就绪后，旧组用 60 毫秒淡出，新组用 80 毫秒淡入。140 毫秒只指视觉交接，不含模型等待。首次入场节奏不变；开启「减少动态效果」后直接切换。
- **回到原会话，不必重复等。** 同一轮历史未变时，可复用已校验的建议，不再调用模型；切换分屏、编辑历史或重连后，迟到的结果不会填错草稿。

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
