# Local validation / 本地验证

This records actual local candidate-preparation commands, not a public release or live-window acceptance. 本页为真实本地命令证据，不代表公开发布或真实窗口验收。

## v0.5.1

- `npm run build`: synced root `plugin.js` → `desktop/plugin.js` (`SHA-256: 7c210d5d67310558687fe75b87b1a500c6f5bd118b222168f70b93947f1f31c5`).
- `npm run check`: artifact byte-identity check, `node --check` syntax checks, real React/jsdom behavior tests and isolated installer CLI tests. **236 tests, 236 pass, 0 fail, 0 skipped**.
- Draft coverage: matching hand-typed lines, whitespace, CRLF and lone CR, changed snapshots, failed writes, unreadable drafts, overlapping clicks, per-session ordering, timeouts, hidden rows and click-time confirmation. Draft reads keep the host receiver, time out after two seconds per read and are abandoned when a row is hidden. Multi rechecks delayed or contended reads before writing; Confirm rechecks delayed reads before writing and checks its five-second deadline again. A delayed verification cancels the write even if both snapshots match. The SDK cannot distinguish identical retyped text or lock edits between the final snapshot and `setDraft`.
- Also tested: Manual language sync without automatic model calls, scoped preview lifecycle, legacy boolean handles, guarded `notePredictionFill` and animation cleanup. A fresh request (including refresh) may acquire a native preview ticket once **before** `session.history`. No late acquisition or retry: a cache miss discovered later can still show bottom rows. Overlapping requests reuse the original ticket only for the same generation. Failed refreshes cancel the pending ticket and never publish fallback rows under it. Declined or unavailable publication releases the exact unpublished ticket.
- `hermes plugins validate . --json`: **Exit 0; 13/13 checks passed, 0 failures, 1 expected manifest-only warning** (`security scan: safe`, `desktop surface: stays inside the plugin SDK surface`, `verdict: portable`). Output saved in [official-validation.json](official-validation.json).
- Isolated Electron Desktop P0-1 through P0-6 passed on `7c210d5d…` (PR #151206 host, scripted provider, temporary home and user data, zero console/page errors). Covered collapse and return, partial vs empty interruptions, Multi and Confirm, native keyboard cycling and reduced motion. Multi appended then removed only its own copy of matching typed or Confirm-filled text, with no submission. The daily profile was not tested.

## v0.5.0

- `npm run build`: synced root `plugin.js` → `desktop/plugin.js` (`SHA-256: 54e04681d2a77dca6ece870fd0fb2ea38db82b767444476eabfdf2f7bc4d724a`).
- `npm run check`: artifact byte-identity check, `node --check` syntax checks, real React/jsdom behavior tests and isolated installer CLI tests. **158 tests, 158 pass, 0 fail, 0 skipped**.
- Additional v0.5.0 behavior coverage: borderless `3-item 1-col` defaults, click multi-select & re-click removal (including multi-line prompts and hand-typed draft preservation), v0.4 → v2 settings migration, send-to-collapse (`busy`/`awaitingResponse`/`message.start`), interrupted replies with visible assistant text vs empty/paused interrupts, single/multi-column row-first stagger delays, 4-item `420ms` collapse window, policy-aware bilingual hints/tooltips/badges, inner chip-content click/unpick pulse stability, request-scoped `beginPredictions`/`setPredictions`/`notePredictionFill` + `predictionSelection` underline sync, dynamic token budgets, JSON syntax recovery, and localized quota errors.
- Real Chromium CSS/motion probe (Playwright): verified `320px` narrow-pane `paddingLeft: 0px`, click/unpick cleanup after `480ms` with zero `resolve`/`swap-in` animation replay, and fluid suction transition (`grid-template-rows 0.32s cubic-bezier(0.55, 0, 0.15, 1) 0.03s`).
- Isolated real Electron Hermes Desktop E2E (`P0-1` through `P0-6`, final `54e04681...` artifact, PR #151206 host + scripted provider, zero console/page errors, strict temp `HERMES_HOME` / `userData` isolation): verified borderless 3-item 1-col popup (`136/68/0ms` enter, `0/52/104ms` exit), rAF-sampled smooth send-to-collapse to `0px` net footprint (`height: 1px; margin-top: -1px`) and reply repopup; hand-typed prefix + click multi-select + re-click unpick with `0` entrance replays, `minChipOpacity: 1`, and `0` auto-sends; mid-stream Stop with visible partial text triggering fresh suggestions vs reasoning-only Stop staying collapsed (`0` `llm.oneshot` calls); Confirm mode 5-second overwrite guard + second-click replacement + policy-synced hints/badges; native `Tab` / `Shift+Tab` / `Escape` cycling (`Tab · 1/3` → `Tab · 2/3`); and `prefers-reduced-motion: reduce` instant `0s` / `none` transitions.
- `hermes plugins validate . --json`: **Exit 0; 13/13 checks passed, 0 failures, 1 expected manifest-only warning** (`security scan: safe`, `desktop surface: stays inside the plugin SDK surface`, `verdict: portable`). Output saved in [official-validation.json](official-validation.json).
- Verification scope: automated unit/installer tests, Playwright Chromium probes, official validator, and isolated Electron Desktop E2E all passed on the final `54e04681...` artifact; synthetic data was used for all public showcase assets.

## v0.2.0

`npm run check`: 104 passed, 0 failed, 0 skipped. `hermes plugins validate . --json`: passed. These are automated checks, not live Desktop visual acceptance.

## v0.1.0 archived checks / 旧版自动检查

- Node.js `v22.22.3`; specified official CLI interpreter reports Python `3.11.3`. The validator prepares its own isolated managed runtime inside the sandbox home.
- `npm run build`: generated plain-text `desktop/plugin.js` from root `plugin.js`.
- `npm run check`: artifact byte-identity check, syntax checks, real React/jsdom behavior tests and actual installer CLI tests. **78 tests, 78 pass, 0 fail, 0 skipped**.
- Tests cover complete scoped publication, exact opaque handle identity, null preserving prior ownership, stale work/old-handle cleanup, session/profile/connection changes, disable/regeneration/unmount; three chips and exact `setDraft` insertion with no native preview and no sending; persisted switch/locale with no locale-triggered request; `150000ms` forwarding and timeout-error retry.
- Additional draft-protection tests cover empty/whitespace/trimmed-equal/null reads, differing-text first-click preservation, bilingual informational prompt, 5-second second same-chip acceptance, other-chip/reset/expiry/edited-draft paths, read failure, missing-API fallback, late async reads, and slow/overlapping reads. Two async edge cases were reproduced as failing regressions, then fixed: a pending read for another chip must reset confirmation immediately, and the 5-second window starts at click time rather than read completion.
- Glass styling assertions inspect real React element style props (jsdom cannot parse the `color-mix` border): `8px`, `0.5px`, `blur(12px) saturate(115%)`, `38%` remain unchanged. These are not live visual screenshots.
- `npm pack --dry-run --json`: package includes manifest/root source/catalog artifact/build and install scripts/docs/license; no development dependencies. No archive was published.
- Candidate git-index source-tree scan: **24 files**, no local absolute user paths, symlinks or native executable/WebAssembly/bytecode payloads. Local `.git` metadata and ignored `node_modules` test tooling are not release source or package content.
- Plugin source/catalog artifact SHA-256: `0cbe3af48b21f0fae3b3cd2b730243c615c753ca2bb6ab06709163d533eae2af`.

## Official admission / 官方准入

Read the supplied SDK checkout's `website/docs/developer-guide/plugins/catalog-submission.md`, `plugin-catalog/README.md`, `hermes_cli/plugin_validate.py`, and prediction SDK contract. Used the requested interpreter and `PYTHONPATH` pointing to that SDK checkout. All install/validation homes were isolated; no production Desktop plugin/application/core source was overwritten.

Executed command (machine-specific paths represented by environment variables):

```sh
HERMES_HOME="$SANDBOX/validate-home" \
PYTHONDONTWRITEBYTECODE=1 \
PYTHONPATH="$HERMES_SDK_CHECKOUT" \
"$HERMES_VALIDATOR_PYTHON" -m hermes_cli.main plugins validate "$PLUGIN_CHECKOUT" --install-deps --json
```

**Exit 0; 13 checks passed, 0 failures, 1 warning.** Exact machine-readable output: [official-validation.json](official-validation.json).

| Check / 检查 | Actual result / 真实结果 |
| --- | --- |
| manifest / fields | parses; name, version, description present |
| requires_hermes | `>=0.23.0` parses |
| config / env / oauth | no config or oauth; no required env |
| loadable | `desktop/plugin.js` |
| Python dependencies | none declared |
| capability probe | skipped: no `__init__.py` |
| built-in tool collisions | no tools to check |
| security scan | **safe**, no caution warning |
| no core override | passes, no runtime core rebinds |
| desktop surface | **stays inside plugin SDK**, no warning |
| isolation (informational) | portable, host_ready=true |

The sole warning is `no __init__.py — capability probe skipped (manifest-only plugin)`. Reviewed: this is a desktop-only plugin with no Python entrypoint/backend tools/hooks/middleware/env to probe; its manifest explicitly declares empty capabilities. No dummy Python module was added just to hide the warning. Desktop behavior is separately exercised in React tests. 没有 Python 注册并非隐藏能力；唯一 warning 已审查，不伪装成零警告。

Initial dependency preparation encountered a certificate-verification error. Re-ran with `SSL_CERT_FILE` set to the existing interpreter's certifi CA bundle; TLS verification remained enabled and isolated dependency preparation completed. No runtime installation repair or production configuration change was made. An initial overly conservative `>=0.23.2` floor correctly refused the available `0.23.0` CLI; final manifest/catalog floor is the released **0.23.0 baseline actually exercised**, not a native-preview claim.

## Sandboxed installation / 沙盒安装

Created a source-only local Git snapshot in the scratch sandbox; did **not** create a public remote. With independent `HERMES_HOME` values, executed the real CLI:

```sh
"$HERMES_VALIDATOR_PYTHON" -m hermes_cli.main plugins install "file://$SANDBOX/candidate" --no-enable --yes-deps
"$HERMES_VALIDATOR_PYTHON" -m hermes_cli.main plugins install "file://$SANDBOX/candidate" --force --no-enable --yes-deps
"$HERMES_VALIDATOR_PYTHON" -m hermes_cli.main plugins remove conversation-guidance
```

Read back `plugins/conversation-guidance/plugin.yaml` and `desktop/plugin.js`, verified byte equality to the candidate, verified force reinstall, then verified the plugin directory absent after remove. CLI also reported the plugin `0.1.0`, source `git`, not enabled. Custom-source/local-file URL warnings are expected for this sandbox drill and are **not** catalog admission warnings. No source trust/security check was disabled.

In a separate direct-installer home:

```sh
node scripts/install.mjs
node scripts/install.mjs
node scripts/install.mjs --uninstall
```

Verified installed bytes match both root source and catalog entry; unchanged reinstall creates no backup; uninstall leaves neither plugin nor receipt. Automated installer tests also exercise dry run, conflict refusal, byte-exact backup, edited/unowned-file refusal, symlink refusal, and preservation of unrelated files. No live profile was used. Final candidate source (including async guards) was reinstalled/rechecked through both routes after the fixes.

## Remaining gates / 剩余门槛

- No live Desktop window was changed. Real host rendering, keys/IME, focus, theme/layout and actual running gateway/provider integration were not retested here. No new backend request against private history was made; previous probe claims are not carried forward as evidence for this candidate.
- Local tests ran on macOS (`v22.22.3`); cross-platform verification runs in official catalog CI upon submission.
- Published at `https://github.com/xuhuawork/hermes-composer-predictions` and indexed in the official Hermes Plugin Catalog (`plugin-catalog/composer-predictions.yaml`, merged in `NousResearch/hermes-agent#157436`).

See [release checklist](release-checklist.md) / [发布检查表](release-checklist.zh-CN.md).
