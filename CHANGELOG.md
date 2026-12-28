# Changelog

## 0.5.1 — 2026-12-28

**Span-Tracked Multi Toggle, Unreadable-Draft Guard & History-Read vs Transmission Clarification — 多选区间精准追踪、不可读草稿保护与历史读取/发送边界澄清。**

- **Track only unchanged Multi-inserted spans (never remove user-typed matching lines):** Replaces whole-draft line matching with exact fail-closed span tracking (`reconcileMultiSpans` + `applyMultiToggle`). If you type `"Run the tests"` and click that unselected suggestion in **Multi**, the plugin appends a new line instead of deleting your line; re-clicking removes only the span inserted by Multi. Unrelated leading/trailing spaces, `\r\n` / `\r` endings, blank lines, and manual edits are preserved verbatim; because the host SDK exposes draft snapshots rather than editor change transactions, any external edit between clicks (`prevDraft !== currentDraft`) fails closed and yields prior span/separator ownership so subsequent clicks append safely without modifying user text or user-owned newlines; and reconciled drops as well as unreadable-draft failures clear `Multi` span ownership immediately (even if a delayed read settles after `count` hides the clicked suggestion) so failed reads or failed `setDraft` calls never resurrect stale ownership.
- **Decline Multi and Confirm when the draft cannot be read:** Both **Multi** and **Confirm** strictly require `host.composer.getDraft(sessionId)` to exist and return a string. If `getDraft` is unavailable (older Desktop), returns a non-string (`null`, `undefined`, etc.), or rejects, the click is declined without calling `setDraft`, clears any stale `Multi` span ownership/selection, and surfaces a localized error notice for visible clicks (and tooltip hint when `getDraft` is absent). Explicit **Replace** mode continues to write directly via `setDraft`.
- **Draft checks:** Writes are serialized per session identity. Draft reads keep the host receiver, time out after two seconds per read and are abandoned when a row is hidden. Multi rechecks delayed or contended reads before writing; Confirm rechecks delayed reads before writing and checks its five-second deadline again. A delayed verification cancels the write even if both snapshots match. The SDK cannot distinguish identical retyped text or lock edits between the final snapshot and `setDraft`.
- **Native previews:** A fresh request (including refresh) may acquire a native preview ticket once **before** `session.history`. No late acquisition or retry: a cache miss discovered later can still show bottom rows. Overlapping requests reuse the original ticket only for the same generation. Failed refreshes cancel the pending ticket and never publish fallback rows under it. Declined or unavailable publication releases the exact unpublished ticket.
- **Clarified local history reads vs model transmission:** Explicitly separates local `session.history` reads (in Manual mode auto-open/completion, language sync only before returning with zero `llm.oneshot` traffic; in Auto or explicit refresh, local `readTurn` turn-readiness check, rolling cache fingerprint over visible messages, and 6-message context slice before cache lookup) from `llm.oneshot` model transmission (only on cache miss or explicit refresh, sending at most the latest 6 nonempty visible `user`/`assistant` messages up to `12,000` characters plus up to 4 prior suggestions on refresh through the host gateway to the configured model provider).
- **Verification:** Expanded automated suite to **236/236** passing tests (`npm run check`) and revalidated **13/13** `hermes plugins validate` checks (`safe`, `portable`).

- **多选精准追踪自身插入区间（绝不误删用户手打同名行）：** 用严格 fail-closed 精确区间追踪（`reconcileMultiSpans` + `applyMultiToggle`）替代全草稿文本匹配。用户手打与某条未选建议相同的文字后再点「多选」，插件另起一行追加，再点仅移除多选自身插入的那一段；原有前后空格、`\r\n` / `\r` 换行、空行与用户手动编辑均原样保留；由于宿主 SDK 仅提供草稿快照、无编辑器变更事务，两次点击之间发生任何外部编辑（`prevDraft !== currentDraft`）均立即放弃旧区间与分隔符所有权，后续点击安全追加，绝不改动用户正文或换行符；读稿后已确认失效的区间及读稿失败场景（含调低条数隐藏该项后的延迟读稿返回）均立即清空多选所有权，避免 `getDraft` 或 `setDraft` 失败后复活旧所有权。
- **草稿不可读时拒绝「多选」与「确认」写入：** 「多选」与「确认」模式严格要求 `host.composer.getDraft(sessionId)` 存在且返回字符串；缺失、返回非字符串或报错时直接拒绝点击、绝不调用 `setDraft`、清空当前多选区间所有权与选中态，并对可见点击展示中英文错误提示（旧宿主缺少 `getDraft` 时可显式切至「替换」模式直接写入）。
- **草稿检查：** 同一会话身份的写入按顺序执行。草稿读取保留宿主方法的调用上下文，每次读取最多等待 2 秒，建议隐藏时放弃挂起的读取。多选在慢读或重叠点击后、确认在慢读后，写入前会再读一次；确认还会复核 5 秒时限。复读仍有延迟时，即使两次内容相同也不写入。宿主无法区分内容相同的重新输入，也无法锁定最后一次快照与 `setDraft` 之间的编辑。
- **原生预览：** 新请求（含刷新）可在读取 `session.history` **之前**申请一次原生预览票据，之后不补领、不重试。稍后发现缓存失效时仍可显示底部建议。重叠请求仅在复用同一次生成时沿用原票据。刷新失败会撤销挂起票据，不用它发布回退建议。宿主拒绝或无法发布时，按原对象清理未发布票据。
- **明确区分本地历史读取与模型发送范围：** 在双语 README 与兼容性文档中清晰区分：本地 `session.history` 读取（手动模式自动打开/回合结束时仅扫描用户语言即返回，零 `llm.oneshot` 请求；自动模式或手动点击生成时在查缓存前本地完成回合就绪判断、可见消息滚动缓存指纹计算与 6 条上下文切片）与 `llm.oneshot` 模型发送（仅在缓存未命中或手动换一组时，经宿主网关发往已配置的模型提供商，上限最近 6 条非空可见问答 / `12,000` 字符，换一组附带最多 4 条旧建议去重）。
- **验证：** 自动化测试扩展至 **236/236** 全部通过（`npm run check`），官方 `hermes plugins validate` **13/13** 全部通过（`safe`、`portable`）。

## 0.5.0 — 2026-12-28

**Borderless Minimal Redesign, Click Multi-Select, Send-to-Collapse & Fluid Relay Motion — 极简无框视觉重构、默认连点多选、发送即收起与水银接力动效。**

- **Borderless minimal 3-item 1-col default:** Retires boxed cards, numeric prefixes, and `⌥1`–`⌥4` badges in favor of a clean borderless single-column list (`count: 3, layout: 'single'` default for new installs; existing user preferences preserved). Active selections and keyboard/Tab focus render a crisp gradient bottom underline (`1.5px` glider) with subtle `✓ Selected` / `Tab · N/M` / `+ Add` state hints; removes stale narrow-pane (`<385px`) horizontal indent.
- **Click multi-select (`Multi`) by default + policy-aware copy:** Clicking suggestions combines them cleanly line-by-line into the editable draft without overwriting hand-typed text, and clicking a selected item again removes it cleanly (including multi-line prompts). Retires standalone `Append` (`Multi / Confirm / Replace` remain), migrates legacy v0.4 `confirm`/`append` once to `toggle` (`SETTINGS_SCHEMA_VERSION = 2`) while preserving explicit v2 `confirm`/`replace` and all other preferences, and syncs bottom hints, hover tooltips, and badges per active draft policy. Never auto-sends.
- **Send-to-collapse & interrupted-reply regeneration:** Immediately collapses the tray when sending a message (`busy`, `awaitingResponse`, or `message.start`) and pops fresh suggestions back up after the reply finishes. When a turn is stopped/interrupted mid-flight and already has visible assistant reply text (tracked across `message.delta`, `message.interim`, and non-hidden history), fresh suggestions generate once idle; empty or paused interrupts stay cleanly collapsed.
- **Fluid suction + staggered relay motion (zero overshoot):** Opening uses a `420ms` critical-damped zero-overshoot fluid spring (`linear()` with cubic-bezier fallback) with bottom-up `68ms` row relay; closing hands off on the **same DOM node** with top-down `52ms` row relay, `320ms` feathered suction into the composer lip, and a `420ms` unmount window covering 4-item lists. Multi-column layouts relay row-first and left-to-right; click/unpick pulses run on inner `[data-prediction-chip-content]` so entrance/swap animations never replay. Full `prefers-reduced-motion: reduce` instant snap preserved.
- **Request-scoped Tab preview & resilient generation:** Adopts two-phase `beginPredictions` → `setPredictions` → `notePredictionFill` and `predictionSelection` underline sync on supporting hosts while keeping legacy preview compatibility. Scales token budget (`1536 + count × 256`), recovers truncated/malformed JSON frames, and localizes explicit monthly quota exhaustion errors.
- **Verification:** Expanded automated test suite to **158/158** passing tests (`npm run check`), real-Chromium animation/CSS checks, and **13/13** official `hermes plugins validate` checks (`security scan: safe`, `verdict: portable`).

- **极简无框视觉与默认 `3 条 + 单列`：** 去掉厚重方框、数字编号与 `⌥1`–`⌥4` 快捷键角标，升级为贴合输入框的无框单列清单（新装默认 `3 条 + 单列`，老用户自定义偏好自动保留）。选中与键盘/Tab 当前项仅以底部渐变细线（`1.5px` 滑块）搭配克制的 `✓ 已选` / `Tab · N/M` / `+ 加入` 状态提示呈现，同时移除窄窗（`<385px`）残留的左缩进。
- **默认连点多选 + 随策略联动文案：** 默认草稿模式升级为「多选」，连点多条按行拼入可编辑草稿并保留用户手打文本，再点同一条即可精准取消（支持多行提示词）。移除独立「追加」选项，保留 `多选 / 确认 / 替换`；通过 `SETTINGS_SCHEMA_VERSION = 2` 将旧版 v0.4 的 `confirm`/`append` 一次性迁移至 `toggle`，迁移后手动选择的「确认」或「替换」及其他偏好完整保留。底栏提示、悬停气泡与状态角标全部随当前模式动态联动，且始终绝不自动发送。
- **发送即收起 + 中途停止有正文续弹：** 发出消息瞬间（`busy` / `awaitingResponse` / `message.start`）自动收起建议栏，回复结束后弹出新建议；若回复中途被停止且已产出可见正文（兼容 `message.delta` / `message.interim` 与可见历史），宿主空闲后同样会基于已有正文生成新建议，无正文或 `paused` 中断则保持收起。
- **水银零回弹吸合 × 逐行接力动效：** 展开采用 `420ms` 临界阻尼零回弹曲线（支持 `linear()`，旧环境回退贝塞尔）配合自下而上 `68ms` 逐行接力；收起在**同一 DOM 节点**无缝接管，以自上而下 `52ms` 逐行接力与 `320ms` 羽化吸合滑回输入框边缘（`420ms` 卸载窗口覆盖 4 条清单）。多列布局按行接力、行内自左向右微错峰；点击/取消反馈拆到内层 `[data-prediction-chip-content]`，彻底杜绝清理后闪跳重播；系统开启「减弱动态效果」时保持零延迟直切。
- **请求级原生 Tab 协议与鲁棒解析：** 支持新宿主 `beginPredictions` → `setPredictions` → `notePredictionFill` 握手及 `predictionSelection` 下划线联动，同时兼容旧宿主预览接口；升级按条数动态 token 预算（`1536 + count × 256`）、JSON 容错修复与月度配额耗尽本地化提示。
- **自动化验证：** 单测与安装校验扩展至 **158/158** 全部通过（`npm run check`），完成真实 Chromium 动效与样式校验，官方 `hermes plugins validate` **13/13** 全绿（`security scan: safe`，`verdict: portable`）。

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
