# Release checklist

[简体中文](release-checklist.zh-CN.md) · [README](../README.md)

**Status:** Candidate `0.5.1` verified locally (official Hermes Plugin Catalog entry `plugin-catalog/composer-predictions.yaml`, originally merged in `NousResearch/hermes-agent#157436`; update pending PR #177717). Checked items below record automated, isolated Electron E2E, and publication verification; PR #151206 host-preview items apply only to hosts containing that PR.

## v0.5.1 release gates

- [x] Version bumped to `0.5.1` in `plugin.yaml`, `package.json`, `package-lock.json`, and `plugin.js` loaded trace; `desktop/plugin.js` rebuilt byte-identically (`npm run build`, `SHA-256: 7c210d5d67310558687fe75b87b1a500c6f5bd118b222168f70b93947f1f31c5`).
- [x] `npm run check`: **236/236** passing, including isolated installation, matching user lines, whitespace and external edits, unreadable drafts, per-session writes, stalled reads, confirmation deadlines, Manual mode and preview cleanup. A fresh request (including refresh) may acquire a native preview ticket once **before** `session.history`. No late acquisition or retry: a cache miss discovered later can still show bottom rows. Overlapping requests reuse the original ticket only for the same generation. Failed refreshes cancel the pending ticket and never publish fallback rows under it. Declined or unavailable publication releases the exact unpublished ticket.
- [x] `hermes plugins validate . --json`: **13/13** checks passed (`security scan: safe`, `desktop surface: stays inside the plugin SDK surface`, `verdict: portable`), matching `docs/official-validation.json`.
- [x] Bilingual READMEs, CHANGELOG, compatibility docs, CONTRIBUTING, and validation log synced to `v0.5.1` with explicit distinction between local `session.history` reads and `llm.oneshot` model transmission.
- [x] Isolated Electron Desktop P0-1 through P0-6 passed on `7c210d5d…` (PR #151206 host, scripted provider, temporary home and user data, zero console/page errors). Covered collapse and return, partial vs empty interruptions, Multi and Confirm, native keyboard cycling and reduced motion. Multi appended then removed only its own copy of matching typed or Confirm-filled text, with no submission. The daily profile was not tested.

## v0.5.0 release gates

- [x] Version bumped to `0.5.0` in `plugin.yaml`, `package.json`, `package-lock.json`, and `plugin.js` loaded trace; `desktop/plugin.js` rebuilt byte-identically (`npm run build`).
- [x] `npm run check`: **158/158** passing (borderless 3-item 1-col default, click multi-select & re-click unpick, v2 settings migration, send-to-collapse, interrupted-with-visible-text regeneration, fluid relay stagger & 420ms 4-item unmount window, policy-aware EN/ZH copy, inner-content click pulse, request-scoped Tab handshake, resilient JSON & quota handling, isolated installer tests).
- [x] Real Chromium CSS/motion probe: verified zero narrow-pane padding indent, zero `resolve`/`swap-in` replay after click/unpick pulse cleanup, and unchanged fluid suction transition timing.
- [x] `hermes plugins validate . --json`: **13/13** checks passed (`security scan: safe`, `verdict: portable`) and saved to `docs/official-validation.json`.
- [x] Bilingual READMEs, CHANGELOG, compatibility docs, validation log, and synthetic showcase screenshots/GIFs synced to `v0.5.0` with no private paths, history, credentials, or user screenshots.
- [x] Isolated real Electron Hermes Desktop E2E (`P0-1` through `P0-6`, final `54e04681...` build, PR #151206 host + scripted provider): passed send-to-collapse (`0px` net footprint) & reply repopup, hand-typed prefix + click multi-select / re-click unpick / zero flicker / zero auto-send, partial-text vs reasoning-only Stop branches, Confirm 5-second overwrite guard & dynamic copy, native `Tab` / `Shift+Tab` / `Escape` cycling, and `prefers-reduced-motion: reduce` instant snap with zero console/page errors.
- [x] Commit, push, tag `v0.5.0`, publish GitHub Release, and submit official catalog update PR.

## Local candidate gates (v0.1.0 baseline)

- [x] Root `plugin.yaml`: version `0.1.0`, ID/name `conversation-guidance`, conservative SemVer floor `>=0.23.0`, empty backend capabilities/env; catalog draft matches.
- [x] Root `plugin.js` is sole source; `npm run build` copies to `desktop/plugin.js`; `npm run check` verifies byte identity and syntax. Drift test fails on a deliberately stale sandbox copy.
- [x] Only SDK/React runtime imports, no self-update, no core patch/DOM injection, no shipped binary or escaping symlink.
- [x] Scoped publication uses nonempty session/profile/connection and exact opaque cleanup handles; tests cover decline/null ownership, stale results, changes, regeneration, disable and unmount.
- [x] Three clickable chips work without native preview; draft insertion never sends. Approved B style props unchanged.
- [x] `getDraft` protection: empty/whitespace/equal → direct; differing text → localized info and same-chip second click within 5 seconds; other chip/expiry/edited draft/identity/disable/regenerate reset; read error/late result cannot overwrite; absent API falls back directly.
- [x] Persisted switch/English default/Chinese selection; locale change makes no request; `150000ms` request timeout and failure/manual retry covered.
- [x] `npm run check` passes. Dependencies remain dev-only and uncommitted.
- [x] Official `plugins validate ... --install-deps`: zero failing checks; desktop surface passes, security scan safe. Review the one expected warning: no `__init__.py`, Python capability probe skipped; no backend registrations to probe.
- [x] Real CLI local-snapshot install / force reinstall / remove under isolated `HERMES_HOME`; verify manifest/entry bytes and removed plugin directory.
- [x] Real direct installer dry-run/install/idempotent reinstall/uninstall, conflict/backup/ownership safeguards under isolated homes; verify plugin/receipt removal and unrelated-file preservation.
- [x] English/Chinese READMEs and compatibility docs disclose: current-session latest six visible user/assistant messages, max 12,000 text chars; one gateway `llm.oneshot` per generation (`composer_predictions`); no history writes, credential-file reads, external telemetry, runtime shell or background process; draft only, never send; local draft read protection and old-host fallback; provider costs/visible-secret risk.
- [x] Separate chip `setDraft` compatibility from native preview requiring PR #151206 (Tab / → / Esc).
- [x] Catalog YAML draft provided, with explicit non-final public repo/maintainer/40-hex SHA placeholders; no invented public URL or screenshot claim.
- [x] Candidate-source tree scanned for local absolute user paths and binary/symlink payloads; none shipped.

## Live Desktop verification — not performed by this task

- [ ] Obtain permission before installing candidate in any real user profile; never overwrite a live installation during preparation.
- [ ] Confirm loading/generation in a real window, task/model routing and all three exact click insertions without send.
- [ ] Confirm 5-second same-chip protection against a real existing draft, English/Chinese notifications, state persistence after restart.
- [ ] Inspect approved glass styling, tooltip focus/hover, long Chinese/URLs, narrow windows and theme contrast.
- [ ] On a PR #151206 host, test Tab / → accept, Tab / Shift+Tab cycling across multiple untouched choices (single-choice Tab focus traversal), Esc clear/dismiss, IME, typing, competing menus/focus, scope changes, disable and hot reload.

Mocks validate plugin contracts, not native keyboard/IME or live visual fidelity. Existing style definitions are unchanged; live screenshots are not fabricated.

## Publication milestones

- [x] Authorized and published public repository at `https://github.com/xuhuawork/hermes-composer-predictions`.
- [x] Pinned verified 40-character commit SHA in official `plugin-catalog/composer-predictions.yaml` and revalidated the published tree.
- [x] Added privacy-reviewed UI screenshot and bilingual system overview posters, with full Rule 13 disclosure in README and catalog PR.
- [x] Opened and merged official catalog PR (`NousResearch/hermes-agent#157436`, `tier: community`).

`private: true` prevents accidental npm publishing; it is not a GitHub visibility setting. Keep it until a separately authorized packaging decision.
