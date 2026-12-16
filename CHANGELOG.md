# Changelog

## 0.4.0 — 2026-12-09 (updated 2026-12-17)

**Built for Hermes 1.0 (Portal Composer): Scoped 2D Glider, Tactile Sheen & Staggered Reveal, Inline Settings & Smooth FLIP Motion — 专为 Hermes 1.0 新版前端打造：纯 Slot 域内二维滑块、点击弹压扫光与错峰上浮展开、内嵌设置与 FLIP 丝滑切列。**

- **SDK-only isolation (review compliance):** Removed all internal Desktop composer DOM queries (`composer-rich-input`, `composer-dock`, `composer-surface`, etc.) and `window`-level `keydown` listeners. Draft checks use `host.composer.getDraft(sessionId)`, focus returns strictly via `host.composer.focus`, and keyboard navigation (`Tab` into cards → `←/→/↑/↓/Home/End/Enter/Esc`) stays 100% scoped inside the plugin's own card grid.
- **Refined micro-motion polish:** Added staggered blur-to-crisp upward card reveal (`48ms` stagger), subtle hover lift (`-0.5px`) with accent border glow, spring-like 2D glider overshoot (`165ms cubic-bezier(.22, 1.08, .36, 1)`) with `1px` glass highlight edge, and tactile press-bounce + diagonal glass sheen sweep on click/fill (`data-prediction-filled`). Full `prefers-reduced-motion: reduce` fallback preserved.

- **纯公开 SDK 隔离（官方评审合规）：** 移除全部桌面端内部 DOM 查找与 `window` 级全局按键监听；草稿检测统一使用 `host.composer.getDraft(sessionId)`，焦点返回严格通过 `host.composer.focus`，键盘操作（`Tab` 进入卡片 → 方向键/`Home`/`End`/`Enter`/`Esc`）100% 限制在插件自身卡片网格内。
- **精致微动效打磨：** 升级卡片生成后的错峰上浮清晰展开（`48ms` 错峰 + 柔焦到清晰）、悬停微浮提亮、带微弹性过冲与 `1px` 玻璃高光边的 2D 滑块（`165ms`），以及点击填入时的轻快弹压回弹 + 斜向玻璃扫光确认动效；完整保留「减少动态效果」无障碍降级。

> **Version note / 版本说明：** `v0.4.0` is designed for **Hermes 1.0** (redesigned Portal Desktop frontend). Users on earlier **pre-1.0** Hermes Desktop releases should continue using **`v0.3.1`**. / `v0.4.0` 面向 **Hermes 1.0** 新版桌面端适配；1.0 之前的旧版桌面端用户请继续使用 **`v0.3.1`**。

- **Portal Composer zero-idle integration:** Moves the `I✦` switch inline into `composer.actions` beside the send button while rendering full-width symmetric prediction cards inside `composer.bottom` (eliminating duplicate top borders). Collapses cleanly to `0px` extra vertical space when idle, loading, or disabled, then reveals smoothly (`180ms`) once predictions land.
- **2D keyboard navigation & unified glider:** Press `→` / `←` directly from an empty composer (or double-`Tab`) to enter candidates, use `↑` / `↓` to jump rows in 2×2 / multi-row grids (single-row layouts and the editor never intercept `↑` / `↓`), `Enter` to populate editable draft only, and `Esc` to return to typing. A shared `135ms` soft breathing highlight glider smoothly tracks both keyboard focus and mouse hover using Portal's dual-mode brand accent (`#8585ff` dark / `#0000f2` light).
- **Inline precision settings & native settings page:** Adds live controls for Count (`2/3/4`), Layout (`Auto/1-col/2-col`), Lines (`1/2/Full`), Trigger (`Auto/Manual`), Draft Policy (`Confirm/Replace/Append`), Language (`Auto/EN/ZH`), and Shortcut Badges.
- **Smooth FLIP layout morphing & 3→4 retain-in-hold:** Switching `1-col ↔ 2-col` animates container height and card positions via `180ms` GPU FLIP (`translate3d`, zero text scaling). Raising count (`3 → 4`) or switching language keeps existing cards visible in calm `hold` state while regenerating—never retracting the tray or closing settings.
- **Accessibility & verification:** Full `prefers-reduced-motion: reduce` degradation (zero running CSS/WAAPI animations, static `1px` focus ring preserved). Expanded unit test suite to **130/130** passing tests.

- **新版 Portal 输入框零空闲占位适配：** 开关内嵌至 `composer.actions`（发送键旁），预测栏留在框内 `composer.bottom` 整宽对称排布并去掉上方重复横线；未出预测或关闭时底部完全收起不占空间，就绪后以 `180ms` 轻量过渡展开。
- **二维方向键直选与键盘/悬停联动柔光高亮框：** 空输入框直接按 `→` / `←`（及双 `Tab`）进入候选，`2×2` 及多行支持 `↑` / `↓` 按列切行（单行与输入框内不拦截），`Enter` 只填草稿不发送、`Esc` 回输入框；`135ms` 柔光呼吸高亮框同步跟随键盘与悬停滑动，深浅色自动匹配 Portal 品牌强调色（深色 `#8585ff` / 浅色 `#0000f2`）。
- **内嵌精准设置与原生设置页：** 支持实时调节数量（`2/3/4`）、布局（`自动/单列/双列`）、行数（`1/2/全文`）、触发方式（`自动/手动`）、已有草稿策略（`确认/替换/追加`）、语言（`自动/中文/英文`）与快捷键角标。
- **FLIP 丝滑切列与 3→4 保留原卡不撤回：** 单列/双列切换采用 `180ms` 纯 GPU FLIP 高度与位移动效消除硬跳卡顿；数量从 3 调到 4 或切语言时保留旧卡片进入 `hold` 态，绝不撤回整栏或关闭设置弹窗。
- **无障碍降级与测试覆盖：** 系统开启「减少动态效果」时自动关闭所有呼吸、滑动、展开与 FLIP 动画并保留静息 `1px` 高亮框；单测扩展至 **130/130** 全部通过。

## 0.3.1 — 2026-12-03

- Direct 2-line full-prompt cards in a responsive 2-column grid (1-column on narrow panes), replacing short labels; aligned prompt schema and `jsxs` rendering stability with sister plugins.
- 直出两行完整提示词响应式双列/单列卡片，对齐三端姐妹插件输出协议并修复 `jsxs` 渲染稳定性。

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
