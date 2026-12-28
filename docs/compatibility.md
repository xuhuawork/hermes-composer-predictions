# Compatibility and privacy

[简体中文](compatibility.zh-CN.md) · [README](../README.md)

## Two independent Desktop capability layers

| Surface | Contract |
| --- | --- |
| Bottom suggestion list | Any Desktop with public `host.composer.setDraft(sessionId, text)`; borderless 3-row 1-col default (configurable 2–4 items, Auto/1-col/2-col); always editable, never submitted. |
| Draft policies | Public `getDraft(sessionId)` when present: default **`Multi`** (`toggle`) combines clicked lines without overwriting hand-typed text and removes cleanly on re-click; **`Confirm`** requires a second same-item click within 5 seconds before replacing differing nonempty text; **`Replace`** overwrites the draft directly. Legacy v0.4 `confirm`/`append` migrate once to `toggle` (`v: 2`). |
| Old host without `getDraft` | Direct `setDraft` updates remain available (and `Multi` falls back to tracking clicked items in-session); preserve existing text before clicking. |
| Missing `setDraft` | Disabled suggestion controls and upgrade hint, never private DOM/events. |
| Native gray preview | Desktop containing PR #151206; supports request-scoped `beginPredictions` / `setPredictions` / `notePredictionFill` + `predictionSelection` underline sync as well as legacy `setPredictions` / `clearPredictions`. Not implied by the CLI version. |
| Generation | Existing host gateway `session.history` then one `llm.oneshot`, task `composer_predictions`, active session/profile; dynamic `max_tokens` (`1536 + count * 256`), timeout `150000ms`. |
| Persistent identity | Internal ID `conversation-guidance`; stores the enabled switch plus local UI preferences (`count`, `layout`, `lines`, `trigger`, `draftPolicy`, `language`, `showShortcutBadges`, schema `v: 2`). Chinese/English controls follow the host/user prose unless overridden. |

The manifest/catalog floor `>=0.23.0` is a conservative released CLI/catalog baseline, not a promise of native-preview availability or the earliest Desktop version. The CLI alone cannot host the UI. Working generation also requires the gateway's `llm.oneshot` route and configured model.

## Native publication ownership

The plugin publishes `{ sessionId, profile, connectionId, suggestions }` (or acquires a request-scoped handle via `beginPredictions(scope)` before awaiting `llm.oneshot` and commits via `setPredictions(handle, suggestions)`) only when all scope fields are nonempty strings. Results are discarded after superseded requests or identity changes; old results are never relabeled with a new scope. It retains the **exact** opaque `ComposerPredictionHandle` object returned by the host, never copies/serializes it and never passes a session string to `clearPredictions`. Declined (`null`/`false`) publication leaves an existing owned handle intact. Clear occurs on send/turn start, regeneration, disable, session/profile/connection changes, unmount/hot reload. Old-handle cleanup cannot target another publisher's newer preview under the SDK contract.

The host implements **Tab** wraparound / **ArrowRight** accept into an editable draft / **Escape** hide. Shift+Tab keeps focus navigation. It owns empty-draft, visible/focused/idle receiving composer, IME and slash/mention menu eligibility. No eligible preview means normal keys remain untouched. Acceptance never sends. The bottom list works independently of native preview. A background tab cannot own the visible strip. If more than one composer is visible and the bottom slot cannot identify its pane, generation and draft insertion pause rather than guessing the destination.

## Draft policies & replacement protection

If `getDraft` exists it is awaited before each write. Under default **`Multi`** (`toggle`), clicking appends a suggestion on a new line without replacing hand-typed text, and clicking an already-selected suggestion removes only that prompt (including multi-line prompts). Under **`Confirm`**, a nonempty different draft is not overwritten on the first click; a localized `info` notification asks for a second click on the same suggestion within 5 seconds. Another suggestion changes the confirmation target and prompts again. Expiry, edited draft, session/profile/connection changes, disable, regeneration, or unmount resets confirmation. An asynchronous read resolving after reset is ignored. Empty/whitespace-only or trimmed-equal drafts insert immediately. A read failure reports a generic error without writing. Without `getDraft`, `setDraft` is called directly for backward compatibility. There is no auto-send and no private DOM access. The SDK does not provide an atomic compare-and-set draft operation: this is click protection, not a transactional editor lock.

## Rule 13 disclosure / data flow

1. After a completed assistant turn, an interrupted turn that already produced visible assistant text (excluding empty/paused interrupts), an eligible session open, or manual refresh, read the current session history via the existing gateway. Sending a new turn (`busy` / `awaitingResponse` / `message.start`) collapses the tray immediately and cancels stale in-flight work.
2. Select the latest six nonempty visible user/assistant messages, capped at 12,000 message-text characters, favoring recent text. Exclude system/tool messages and hidden reasoning.
3. Make one auxiliary model request per generation: `llm.oneshot`, `task: 'composer_predictions'`, session/profile, `max_tokens: 1536 + count * 256`, timeout `150000ms`. Context plus instructions goes to the host-configured provider; normal provider costs/retention apply. Instructions/formatting are outside the text cap.
4. Keep up to the configured count (default `3`, max `4`) of useful suggestions and discard stale results. Line clamping in the UI never truncates the inserted draft.
5. Only clicking/accepting writes a draft, never history or an automatically sent turn. `getDraft` reads the current draft locally for toggle/confirmation logic, not model context.

No credential-file/store reads, direct third-party network client, external telemetry, runtime shell execution, background processes, self-updater, or extra backend tools/hooks/middleware/env. Only the enabled switch and local preferences (`v: 2`) persist; suggestions, handles, selections, and confirmations remain in memory. The manual installer writes a selected plugin file, receipt and conflict backups only; unrelated data/preferences remain. Visible secrets are **not redacted**. Disabling stops new requests but cannot cancel already-issued calls or their cost. Host diagnostics/provider retention remain outside the plugin's control.

## Troubleshooting

- No suggestions: enable, open an assistant-ended session (or a stopped turn with visible reply text), then retry `↻`.
- Failure: check gateway/provider/task routing (or monthly quota limits), then manually retry. Do not publish conversation text or credentials in bug reports.
- First click does nothing (in Confirm mode): read the notification; existing text requires a second same-item click within 5 seconds on hosts with `getDraft`.
- List works but no gray preview: host lacks PR #151206, scope is incomplete, or receiving composer is ineligible.
- Installation refusal: inspect existing files. `--force` backs up differing files on install, never deletes an edited file on uninstall.
