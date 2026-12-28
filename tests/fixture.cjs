// Each fixture executes the real plugin in a fresh VM with real React effects.
// Source is read solely for execution, never for source-pattern assertions.
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const React = require('react')
const { createRoot } = require('react-dom/client')
const { JSDOM } = require('jsdom')
const { transformSync } = require('esbuild')

const HISTORY = { messages: [{ role: 'user', text: 'Please review the implementation.' }, { role: 'assistant', text: 'The implementation is ready for review.' }] }
const TEXTS = ['Explain the changes', 'Add regression tests', 'Review the edge cases', 'Check narrow-window compatibility']
const output = (texts = TEXTS) => ({ text: JSON.stringify({ suggestions: texts.map(text => ({ text, kind: 'ask' })) }) })
function deferred() {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}
function atom(value) {
  const listeners = new Set()
  return { get: () => value, set(next) { value = next; for (const fn of listeners) fn() }, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) } }
}
const fixtureGroups = new WeakMap()
async function fixture(t, options = {}) {
  const rootMarkup = '<div id="root"></div>'
  const dom = new JSDOM(options.underside || options.actions
    ? `<div data-slot="composer-dock"><div data-slot="composer-rich-input" contenteditable="true" tabindex="0"></div><button id="composer-control">Control</button><div id="actions-root"></div>${rootMarkup}</div>`
    : rootMarkup, { url: 'http://localhost' })
  // jsdom has no layout engine. Supply layout only for our own mounted slot roots.
  const layouts = new Map(), resizeObservers = new Set()
  dom.window.ResizeObserver = class {
    constructor(update) { this.update = update }
    observe() { resizeObservers.add(this) }
    disconnect() { resizeObservers.delete(this) }
  }
  const rect = dom.window.HTMLElement.prototype.getBoundingClientRect
  dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
    if (!this.hasAttribute('data-prediction-surface')) return rect.call(this)
    const visible = layouts.get(this.parentElement?.id) !== false
    return new dom.window.DOMRect(0, 0, visible ? 640 : 0, visible ? 32 : 0)
  }
  if (options.primaryHidden) layouts.set('root', false)
  if (!fixtureGroups.has(t)) {
    const prior = { window: global.window, document: global.document, act: global.IS_REACT_ACT_ENVIRONMENT }
    const cleanups = []
    fixtureGroups.set(t, cleanups)
    t.after(async () => {
      try { for (const cleanup of cleanups.reverse()) await cleanup() }
      finally { global.window = prior.window; global.document = prior.document; global.IS_REACT_ACT_ENVIRONMENT = prior.act }
    })
  }
  global.window = dom.window
  global.document = dom.window.document
  global.IS_REACT_ACT_ENVIRONMENT = true
  const storage = options.storage || new Map()
  const calls = [], previews = [], notifications = [], drafts = new Map([['session-1', options.initialDraft ?? '']]), sends = [], insertions = [], events = new Map()
  const active = atom('session-1'), profile = atom('default'), connectionId = atom('local'), gateway = atom(options.gatewayState === undefined ? 'open' : options.gatewayState)
  const busy = options.busy !== undefined ? atom(options.busy) : null
  const awaitingResponse = options.awaitingResponse !== undefined ? atom(options.awaitingResponse) : null
  const predictionSelection = options.predictionSelection !== undefined ? atom(options.predictionSelection) : null
  const state = { activeSessionId: active }
  if (options.optionalAtoms !== false) Object.assign(state, { profile, connectionId, gateway })
  if (busy) state.busy = busy
  if (awaitingResponse) state.awaitingResponse = awaitingResponse
  if (options.focused) Object.assign(state, { focusedSessionId: atom(options.focused), focusedSessionOwner: atom({ profile: 'default', connectionId: 'local' }) })
  const composer = {
    setDraft: async (...args) => { insertions.push(args); if (options.setDraft) return options.setDraft(...args); drafts.set(args[0], args[1]); return true },
    setPredictions: (...args) => {
      if (options.beginPredictions) {
        const [handle, suggestions] = args
        const accepted = options.setPredictions ? options.setPredictions(handle, suggestions) : true
        previews.push(['set', suggestions, handle, accepted])
        return accepted
      }
      const [data] = args
      const handle = options.setPredictions ? options.setPredictions(data) : Object.freeze({ ...data, revision: previews.length + 1 })
      previews.push(['set', data, handle])
      return handle
    },
    clearPredictions: handle => { previews.push(['clear', handle]); return true },
    insert: (...args) => { throw new Error(`Legacy insertion must not be used: ${args}`) },
    send: (...args) => sends.push(args)
  }
  if (options.beginPredictions) composer.beginPredictions = options.beginPredictions
  if (predictionSelection) composer.predictionSelection = predictionSelection
  if (options.notePredictionFill) composer.notePredictionFill = options.notePredictionFill
  if (!options.noGetDraft) composer.getDraft = options.getDraft || (async id => drafts.get(id) ?? '')
  if (options.focusComposer) composer.focus = options.focusComposer
  if (options.noSetDraft) delete composer.setDraft
  if (options.noPreview) { delete composer.setPredictions; delete composer.clearPredictions }
  const host = {
    state, composer,
    notify: notice => notifications.push(notice),
    onEvent(type, callback) { if (!events.has(type)) events.set(type, new Set()); events.get(type).add(callback); return () => events.get(type).delete(callback) },
    async request(method, params, timeout) {
      calls.push({ method, params, timeout })
      if (options.request) return options.request(method, params, timeout)
      if (method === 'session.history') return options.history || HISTORY
      if (method === 'llm.oneshot') return options.output === undefined ? output() : options.output
      sends.push({ method, params }); throw new Error(`Unexpected RPC ${method}`)
    }
  }
  const atoms = [], chipStyles = []
  const sdk = {
    atom: value => { const result = atom(value); atoms.push(result); return result }, host, cn: (...values) => values.filter(Boolean).join(' '), COMPOSER_AREAS: { bottom: 'composer.bottom', ...(options.underside ? { underside: 'composer.underside' } : {}), ...(options.actions ? { actions: 'composer.actions' } : {}) }, haptic() {},
    useValue: value => React.useSyncExternalStore(value.subscribe, value.get),
    Tip: props => {
      if (props.children?.props['data-prediction-chip'] !== undefined) chipStyles.push(props.children.props.style)
      return React.createElement('span', { 'data-testid': 'tooltip-wrapper' }, props.children, React.createElement('span', { hidden: true, 'data-testid': 'tooltip-content' }, props.label))
    }
  }
  if (options.uiLocale) sdk.useI18n = () => ({ locale: options.uiLocale })
  if (options.settingsHref) sdk.pluginSettingsHref = options.settingsHref
  const source = fs.readFileSync(path.join(__dirname, '..', 'plugin.js'), 'utf8')
  const compiled = transformSync(source, { format: 'cjs', target: 'node22' }).code
  const module = { exports: {} }
  const sandbox = {
    module, exports: module.exports, window: dom.window, document: dom.window.document,
    Date: class extends Date { static now() { return options.now ? options.now() : Date.now() } },
    console: { ...console, debug() {} },
    setTimeout: options.setTimeout || setTimeout,
    clearTimeout: options.clearTimeout || clearTimeout,
    require(name) {
      if (name === '@hermes/plugin-sdk') return sdk
      if (name === 'react' || name === 'react/jsx-runtime') return require(name)
      throw new Error(`Non-SDK import: ${name}`)
    }
  }
  if (options.requestAnimationFrame) sandbox.requestAnimationFrame = options.requestAnimationFrame
  if (options.cancelAnimationFrame) sandbox.cancelAnimationFrame = options.cancelAnimationFrame
  vm.runInNewContext(compiled, sandbox, { filename: 'plugin.js' })
  const contributions = [], settingsPages = []
  const ctx = {
    storage: { get: (key, fallback) => storage.has(key) ? storage.get(key) : fallback, set: (key, value) => storage.set(key, value) },
    register: value => contributions.push(value)
  }
  if (options.nativeSettings) ctx.registerSettingsPage = page => settingsPages.push(page)
  module.exports.default.register(ctx)
  const root = createRoot(dom.window.document.getElementById('root'))
  let mounted = true
  const act = async fn => { await React.act(async () => { await fn?.(); await Promise.resolve(); await Promise.resolve() }) }
  const unmount = async () => { if (mounted) { await act(() => root.unmount()); mounted = false } }
  fixtureGroups.get(t).push(async () => {
    global.window = dom.window
    global.document = dom.window.document
    await unmount()
    dom.window.close()
  })
  let mountKey = 0
  const actionsNode = dom.window.document.getElementById('actions-root')
  const actionsRoot = actionsNode ? createRoot(actionsNode) : null
  if (actionsRoot) fixtureGroups.get(t).push(async () => { await act(() => actionsRoot.unmount()) })
  const mount = () => act(() => {
    const key = ++mountKey
    const bottom = contributions.filter(c => c.area !== 'composer.actions')
    const inline = contributions.filter(c => c.area === 'composer.actions')
    root.render(React.createElement(React.Fragment, { key }, ...bottom.map(c => c.render?.())))
    if (actionsRoot) actionsRoot.render(React.createElement(React.Fragment, { key }, ...inline.map(c => c.render?.())))
  })
  await mount()
  const mountAnother = async (id, visible = true) => {
    const el = dom.window.document.createElement('div'); el.id = id; dom.window.document.body.append(el)
    layouts.set(id, visible)
    const extra = createRoot(el)
    fixtureGroups.get(t).push(async () => { await act(() => extra.unmount()); el.remove() })
    await act(() => extra.render(React.createElement(React.Fragment, null, ...contributions.map(c => c.render?.()))))
  }
  const visible = (id, value) => act(() => { layouts.set(id, value); for (const observer of resizeObservers) observer.update() })
  const mountSettings = async () => {
    const element = dom.window.document.createElement('div')
    dom.window.document.body.append(element)
    const settingsRoot = createRoot(element)
    fixtureGroups.get(t).push(async () => { await act(() => settingsRoot.unmount()); element.remove() })
    await act(() => settingsRoot.render(settingsPages[0].render()))
    return element
  }
  const keydown = async (node, key, options = {}) => {
    const event = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
    await act(() => node.dispatchEvent(event))
    return event
  }
  return {
    guidance: atoms[0], chipStyles, mountAnother, visible, busy, awaitingResponse, predictionSelection,
    host, active, profile, connectionId, gateway, storage, calls, previews, notifications, drafts, sends, insertions, events,
    exports: module.exports, contributions, settingsPages, mountSettings, keydown, act, unmount, remount: mount, document: dom.window.document,
    text: () => dom.window.document.body.textContent,
    button: text => [...dom.window.document.querySelectorAll('button')].find(button =>
      (button.querySelector('[data-prediction-chip-text]')?.textContent ?? button.textContent) === text
    ),
    click: async button => { if (!button) throw new Error('Expected button is absent'); await act(() => button.click()) },
    toggle: async () => act(() => dom.window.document.querySelector('[role="switch"]').click()),
    start: async (overrides = {}) => act(() => { for (const callback of events.get('message.start') || []) callback({ session_id: active.get(), payload: {}, ...overrides }) }),
    delta: async (text = 'Partial', overrides = {}) => act(() => { for (const callback of events.get('message.delta') || []) callback({ session_id: active.get(), payload: { text }, ...overrides }) }),
    interim: async (text = 'Working...', overrides = {}) => act(() => { for (const callback of events.get('message.interim') || []) callback({ session_id: active.get(), payload: { text, already_streamed: false }, ...overrides }) }),
    complete: async (overrides = {}) => act(() => { for (const callback of events.get('message.complete') || []) callback({ session_id: active.get(), payload: { status: 'complete', text: 'done' }, ...overrides }) }),
    retry: async () => act(() => dom.window.document.querySelector('[aria-label="Regenerate predictions"], [aria-label="重新生成预测"]').click())
  }
}
module.exports = { fixture, deferred, HISTORY, TEXTS, output }
