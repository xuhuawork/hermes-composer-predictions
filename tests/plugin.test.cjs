const test = require('node:test')
const assert = require('node:assert/strict')
const { fixture, deferred, HISTORY, TEXTS, output } = require('./fixture.cjs')
const llms = f => f.calls.filter(call => call.method === 'llm.oneshot')
const published = f => f.previews.filter(([type]) => type === 'set')
const status = f => f.document.querySelector('[role="status"]')
const switchName = f => f.document.querySelector('[role="switch"]').getAttribute('aria-label')
const historyFor = locale => ({ messages: [
  { role: 'user', text: locale === 'zh-CN' ? '请帮我检查这次改动。' : 'Please review the changes.' },
  { role: 'assistant', text: locale === 'zh-CN' ? 'The changes are ready.' : '改动已完成。' }
] })

for (const locale of ['en', 'zh-CN']) {
  test(`nonempty draft requires a second same-chip click with ${locale} guidance`, async t => {
    const reads = []
    const f = await fixture(t, { history: historyFor(locale), getDraft: async id => { reads.push(id); return 'My unsent work' } })
    await f.click(f.button(TEXTS[0]))
    assert.deepEqual(f.insertions, [])
    assert.equal(f.notifications[0].kind, 'info')
    assert.equal(f.notifications[0].message, locale === 'en' ? 'Draft is not empty. Click the same suggestion again within 5 seconds to replace it.' : '草稿已有内容。请在 5 秒内再次点击同一建议以替换当前草稿。')
    await f.click(f.button(TEXTS[0]))
    assert.deepEqual(f.insertions, [['session-1', TEXTS[0]]])
    assert.deepEqual(reads, ['session-1', 'session-1'])
    assert.deepEqual(f.sends, [])
  })
}

for (const draft of ['', '   \n ', `  ${TEXTS[0]}  `, null]) {
  test(`empty or matching draft (${JSON.stringify(draft)}) inserts once directly`, async t => {
    const f = await fixture(t, { getDraft: async () => draft })
    await f.click(f.button(TEXTS[0]))
    assert.deepEqual(f.insertions, [['session-1', TEXTS[0]]])
    assert.deepEqual(f.notifications, [])
  })
}

test('another chip resets confirmation; expiry requires two new clicks', async t => {
  let now = 100
  const f = await fixture(t, { getDraft: async () => 'existing text', now: () => now })
  await f.click(f.button(TEXTS[0]))
  await f.click(f.button(TEXTS[1]))
  assert.deepEqual(f.insertions, [])
  assert.equal(f.notifications.length, 2)
  now += 5001
  await f.click(f.button(TEXTS[1]))
  assert.deepEqual(f.insertions, [])
  assert.equal(f.notifications.length, 3)
  await f.click(f.button(TEXTS[1]))
  assert.deepEqual(f.insertions, [['session-1', TEXTS[1]]])
})

for (const reset of ['session', 'profile', 'connection', 'disable', 'regenerate']) {
  test(`${reset} resets pending draft replacement confirmation`, async t => {
    const f = await fixture(t, { getDraft: async () => 'unsent text' })
    await f.click(f.button(TEXTS[0]))
    if (reset === 'session') await f.act(() => f.active.set('session-2'))
    else if (reset === 'profile') await f.act(() => f.profile.set('other'))
    else if (reset === 'connection') await f.act(() => f.connectionId.set('other'))
    else if (reset === 'disable') { await f.toggle(); await f.toggle() }
    else await f.retry()
    await f.click(f.button(TEXTS[0]))
    assert.deepEqual(f.insertions, [])
    await f.click(f.button(TEXTS[0]))
    assert.equal(f.insertions.length, 1)
    assert.deepEqual(f.sends, [])
  })
}

test('another chip invalidates confirmation before its asynchronous read returns', async t => {
  const pending = deferred()
  let reads = 0
  const f = await fixture(t, { getDraft: () => ++reads === 2 ? pending.promise : 'unsent text' })
  await f.click(f.button(TEXTS[0]))
  await f.click(f.button(TEXTS[1]))
  await f.click(f.button(TEXTS[0]))
  assert.deepEqual(f.insertions, [])
  await f.act(() => pending.resolve('unsent text'))
  // The late B read cannot replace A's latest pending target.
  await f.click(f.button(TEXTS[0]))
  assert.deepEqual(f.insertions, [['session-1', TEXTS[0]]])
})

test('confirmation expires from click time even when getDraft is slow', async t => {
  let now = 0, reads = 0
  const pending = deferred()
  const f = await fixture(t, { now: () => now, getDraft: () => ++reads === 1 ? pending.promise : 'unsent text' })
  await f.click(f.button(TEXTS[0]))
  now = 6000
  await f.act(() => pending.resolve('unsent text'))
  await f.click(f.button(TEXTS[0]))
  assert.deepEqual(f.insertions, [])
  await f.click(f.button(TEXTS[0]))
  assert.equal(f.insertions.length, 1)
})

test('draft edited between clicks requires fresh confirmation', async t => {
  let draft = 'initial work'
  const f = await fixture(t, { getDraft: async () => draft })
  await f.click(f.button(TEXTS[0]))
  draft = 'new unsent work'
  await f.click(f.button(TEXTS[0]))
  assert.deepEqual(f.insertions, [])
  await f.click(f.button(TEXTS[0]))
  assert.equal(f.insertions.length, 1)
})

test('getDraft failure never overwrites and shows a generic error', async t => {
  const f = await fixture(t, { getDraft: async () => { throw new Error('private') } })
  await f.click(f.button(TEXTS[0]))
  assert.deepEqual(f.insertions, [])
  assert.equal(f.notifications[0].kind, 'error')
  assert.ok(!f.notifications[0].message.includes('private'))
})

test('pending draft read cannot insert after disable or navigation', async t => {
  const pending = deferred()
  const f = await fixture(t, { getDraft: () => pending.promise })
  await f.click(f.button(TEXTS[0]))
  await f.toggle()
  await f.act(() => pending.resolve(''))
  assert.deepEqual(f.insertions, [])
  assert.deepEqual(f.sends, [])
})

test('only default export, English default, and missing optional host atoms work', async t => {
  const f = await fixture(t, { optionalAtoms: false })
  assert.deepEqual(Object.keys(f.exports), ['default'])
  assert.equal(f.exports.default.id, 'conversation-guidance')
  assert.equal(f.document.querySelector('select'), null)
  assert.equal(f.document.querySelector('[role="switch"]').getAttribute('aria-label'), 'Composer predictions')
  assert.ok(f.button(TEXTS[0]))
})

test('the newest user language wins over earlier turns, the assistant and a legacy setting', async t => {
  const history = historyFor('en')
  const storage = new Map([['locale', 'zh-CN']])
  const f = await fixture(t, { history, storage })
  assert.equal(switchName(f), 'Composer predictions')
  const first = llms(f)[0].params
  history.messages.push(...historyFor('zh-CN').messages)
  await f.complete({ payload: { status: 'complete', text: 'An English reply.' } })
  assert.equal(switchName(f), '输入预测')
  const second = llms(f)[1].params
  assert.notEqual(second.instructions, first.instructions)
  assert.match(second.instructions, /Simplified Chinese/i)
  history.messages.push(...historyFor('en').messages)
  await f.complete()
  assert.equal(switchName(f), 'Composer predictions')
  assert.equal(llms(f)[2].params.instructions, first.instructions)
  await f.remount()
  assert.equal(llms(f).length, 3)
  assert.deepEqual([...storage], [['locale', 'zh-CN']])
})

test('recovery summaries and English carrier headers never enter a prediction or override the real user language', async t => {
  const marker = '--- END OF CONTEXT SUMMARY — respond to the message below, not the summary above ---'
  const carrier = '[CONTEXT COMPACTION — REFERENCE ONLY] Historical recovery notes not for display.'
  const recovery = '[STILL IN PROGRESS — this is the active request, restated after the compaction boundary because it was not finished yet. Continue it; do not start over.]'
  for (const lastUser of [`${carrier}\nprivate_work_log\n${marker}\n\n${recovery}\n查下适配`, `${recovery}\n查下适配`]) {
    const f = await fixture(t, { history: { messages: [{ role:'user', text:carrier + '\nprivate_work_log' }, { role:'user', text:lastUser }, { role:'assistant', text:'已核对。' }] } })
    assert.equal(switchName(f), '输入预测')
    const { input } = llms(f)[0].params
    assert.ok(input.includes('USER: 查下适配'))
    assert.doesNotMatch(input, /CONTEXT COMPACTION|private_work_log|STILL IN PROGRESS/)
  }
})

test('an assistant-only history does not set the user language', async t => {
  const f = await fixture(t, { history: { messages: [{ role: 'assistant', text: '这是助手的第一句话。' }] } })
  assert.equal(switchName(f), 'Composer predictions')
  assert.match(llms(f)[0].params.instructions, /English/)
  assert.deepEqual([...f.storage], [])
})

for (const [locale, name, on, off] of [
  ['en', 'Composer predictions', 'Composer predictions: on', 'Composer predictions: off'],
  ['zh-CN', '输入预测', '输入预测：已开启', '输入预测：已关闭']
]) {
  test(`icon-only prediction switch exposes its ${locale} state without touching the draft`, async t => {
    const f = await fixture(t, { history: historyFor(locale) })
    const toggle = f.document.querySelector('[role="switch"]')
    assert.equal(toggle.type, 'button')
    assert.equal(toggle.tabIndex, 0)
    assert.ok(toggle.querySelector('svg[aria-hidden="true"]'))
    assert.equal(toggle.textContent, '')
    assert.equal(toggle.getAttribute('aria-label'), name)
    const tip = () => toggle.closest('[data-testid="tooltip-wrapper"]').querySelector('[data-testid="tooltip-content"]').textContent
    assert.equal(toggle.getAttribute('aria-checked'), 'true')
    assert.equal(tip(), on)
    await f.toggle()
    assert.equal(toggle.getAttribute('aria-label'), name)
    assert.equal(toggle.getAttribute('aria-checked'), 'false')
    assert.equal(tip(), off)
    assert.deepEqual(f.insertions, [])
    assert.deepEqual(f.sends, [])
  })
}

test('the control bar (switch, refresh and settings) precedes the suggestion grid in tab order', async t => {
  const f = await fixture(t)
  assert.equal(f.document.querySelector('select, [role="combobox"]'), null)
  assert.deepEqual([...f.document.querySelectorAll('button,select')].map(node => node.getAttribute('aria-label') || node.textContent),
    ['Composer predictions', 'Regenerate predictions', 'Prediction settings', ...TEXTS])
  assert.equal(f.calls.filter(call => call.method === 'llm.oneshot').length, 1)
})

test('hidden primary and visible chat tile: only the focused tile generates, receives completion and fills', async t => {
  let history = { messages: [{ role: 'user', text: '请检查界面。' }] }
  const f = await fixture(t, { primaryHidden: true, focused: 'visible-tile', request: method => method === 'session.history' ? history : output(['检查窄窗换行']) })
  await f.mountAnother('tile')
  assert.deepEqual(f.calls.map(c => [c.method, c.params.session_id]), [['session.history', 'visible-tile']])
  await f.complete({ session_id: 'session-1' })
  assert.equal(f.calls.length, 1)
  history = { messages: [...history.messages, { role: 'assistant', text: '已调整按钮。' }] }
  await f.complete({ session_id: 'visible-tile' })
  await f.mountAnother('background', false)
  const chip = f.button('检查窄窗换行')
  assert.ok(f.document.getElementById('tile').contains(chip))
  assert.equal(f.document.getElementById('root').querySelector('[data-prediction-chip]'), null)
  assert.equal(llms(f).length, 1)
  await f.click(chip)
  assert.deepEqual(f.insertions, [['visible-tile', '检查窄窗换行']])
  assert.deepEqual(f.sends, [])
})

test('ambiguous panes and a focused tile owned by a different server cannot publish or write a draft', async t => {
  const pending = deferred()
  const f = await fixture(t, { focused: 'tile', getDraft: () => pending.promise })
  await f.click(f.button(TEXTS[0]))
  await f.mountAnother('split')
  assert.equal(f.button(TEXTS[0]), undefined)
  await f.act(() => pending.resolve(''))
  assert.deepEqual(f.insertions, [])
  const calls = f.calls.length
  await f.act(() => f.host.state.focusedSessionOwner.set({ profile: 'default', connectionId: 'another-server' }))
  await f.visible('split', false)
  await f.complete({ session_id: 'tile' })
  assert.equal(f.calls.length, calls)
  assert.equal(f.button(TEXTS[0]), undefined)
  await f.act(() => f.host.state.focusedSessionOwner.set({ profile: 'default', connectionId: 'local' }))
  assert.ok(f.button(TEXTS[0]))
  assert.equal(f.calls.at(-1).params.session_id, 'tile')
})

test('refresh keeps keyboard focus through loading, prevents duplicate requests and restores usable suggestions', async t => {
  const next = deferred()
  let rounds = 0
  const f = await fixture(t, { request: method => method === 'session.history' ? historyFor('zh-CN') : ++rounds === 1 ? output() : next.promise })
  const action = f.document.querySelector('[aria-label="重新生成预测"]')
  assert.equal(action.textContent, '换一组')
  action.focus()
  await f.click(action)
  assert.equal(f.document.activeElement, action)
  assert.equal(action.getAttribute('aria-disabled'), 'true')
  assert.equal(status(f)?.textContent, '正在生成预测…')
  assert.equal(f.button(TEXTS[0]).disabled, true)
  assert.equal(f.document.querySelector('[data-composer-predictions]').dataset.swap, 'hold')
  await f.click(action)
  assert.equal(rounds, 2)
  await f.act(() => next.resolve(output(['检查窄窗换行'])))
  assert.equal(status(f), null)
  assert.equal(f.document.activeElement, action)
  assert.notEqual(action.getAttribute('aria-disabled'), 'true')
  await f.click(f.button('检查窄窗换行'))
  assert.deepEqual(f.insertions, [['session-1', '检查窄窗换行']])
  assert.deepEqual(f.sends, [])
})

test('off persists, clears previews but not drafts, and completion/remount cause no RPC', async t => {
  const storage = new Map()
  const f = await fixture(t, { storage })
  await f.toggle()
  assert.equal(storage.get('enabled'), false)
  assert.equal(f.button(TEXTS[0]), undefined)
  assert.equal(f.drafts.get('session-1'), 'existing draft')
  assert.equal(f.previews.at(-1)[0], 'clear')
  const count = f.calls.length
  await f.complete()
  assert.equal(f.calls.length, count)
  await f.unmount()
  const next = await fixture(t, { storage })
  assert.equal(next.calls.length, 0)
  assert.equal(next.document.querySelector('[role="switch"]').getAttribute('aria-checked'), 'false')
  await next.toggle()
  assert.equal(storage.get('enabled'), true)
  assert.ok(next.button(TEXTS[0]))
})

for (const phase of ['session.history', 'llm.oneshot']) {
  test(`disable during ${phase} suppresses pending work and late previews`, async t => {
    const pending = deferred()
    const f = await fixture(t, { request: method => method === phase ? pending.promise : method === 'session.history' ? HISTORY : output() })
    assert.ok(f.calls.some(call => call.method === phase))
    await f.toggle()
    const count = llms(f).length, publishCount = published(f).length
    await f.act(() => pending.resolve(phase === 'session.history' ? HISTORY : output()))
    assert.equal(llms(f).length, count)
    assert.equal(published(f).length, publishCount)
    assert.equal(f.button(TEXTS[0]), undefined)
    assert.equal(status(f), null)
  })
  test(`session switch during ${phase} cannot publish an old result`, async t => {
    const pending = deferred()
    const f = await fixture(t, { request: (method, params) => params.session_id === 'session-1' && method === phase ? pending.promise : method === 'session.history' ? HISTORY : output(['Current session suggestion']) })
    await f.act(() => f.active.set('session-2'))
    assert.ok(f.button('Current session suggestion'))
    const before = published(f).length, oldLLMs = llms(f).filter(call => call.params.session_id === 'session-1').length
    await f.act(() => pending.resolve(phase === 'session.history' ? HISTORY : output(['Stale suggestion'])))
    assert.equal(published(f).length, before)
    assert.equal(llms(f).filter(call => call.params.session_id === 'session-1').length, oldLLMs)
    assert.equal(f.button('Stale suggestion'), undefined)
    assert.equal(f.previews.filter(([type]) => type === 'clear').length, 0)
  })
  test(`unmount during ${phase} invalidates pending results and removes subscriptions`, async t => {
    const pending = deferred()
    const f = await fixture(t, { request: method => method === phase ? pending.promise : HISTORY })
    await f.unmount()
    const count = f.calls.length, publishCount = published(f).length
    await f.act(() => pending.resolve(phase === 'session.history' ? HISTORY : output()))
    assert.equal(f.calls.length, count)
    assert.equal(published(f).length, publishCount)
    assert.equal(f.events.get('message.complete')?.size || 0, 0)
    assert.equal(f.previews.filter(([type]) => type === 'clear').length, 0)
  })
}

for (const bad of ['throw', '', 'not JSON', '{"suggestions":[]}', '{"suggestions":"not an array"}']) {
  test(`generation failure (${bad || 'empty'}) is generic and retryable`, async t => {
    let failed = true
    const f = await fixture(t, { request: method => {
      if (method === 'session.history') return HISTORY
      if (!failed) return output()
      if (bad === 'throw') throw new Error('private provider secret')
      return { text: bad }
    } })
    assert.equal(status(f)?.textContent, 'Prediction generation failed. Please retry.')
    assert.ok(!f.text().includes('private provider secret'))
    failed = false
    await f.retry()
    assert.equal(status(f), null)
    assert.ok(f.button(TEXTS[0]))
  })
}

test('successful click calls session-scoped setDraft, replaces existing text and never sends', async t => {
  const f = await fixture(t)
  await f.click(f.button(TEXTS[0]))
  assert.deepEqual(f.insertions, [['session-1', TEXTS[0]]])
  assert.equal(f.drafts.get('session-1'), TEXTS[0])
  assert.deepEqual(f.sends, [])
  assert.ok(f.calls.every(call => ['session.history', 'llm.oneshot'].includes(call.method)))
})

for (const locale of ['en', 'zh-CN']) for (const failure of ['false', 'reject']) {
  test(`setDraft ${failure} shows generic ${locale} notification without submission`, async t => {
    const f = await fixture(t, { history: historyFor(locale), setDraft: () => {
      if (failure === 'reject') throw new Error('secret insertion failure')
      return false
    } })
    await f.click(f.button(TEXTS[0]))
    assert.equal(f.notifications.length, 1)
    const message = f.notifications[0].message
    assert.equal(typeof message, 'string')
    assert.ok(!message.includes('secret'))
    if (locale === 'en') assert.equal(message, 'Could not fill this composer. Please try again.')
    else assert.equal(message, '无法填入当前输入框，请重试。')
    assert.equal(f.drafts.get('session-1'), 'existing draft')
    assert.deepEqual(f.sends, [])
  })
}

test('missing setDraft disables candidate buttons with upgrade guidance', async t => {
  const f = await fixture(t, { noSetDraft: true })
  assert.equal(f.button(TEXTS[0]).disabled, true)
  assert.ok(f.text().includes('Update Hermes Desktop to enable click-to-fill.'))
  await f.click(f.button(TEXTS[0]))
  assert.deepEqual(f.insertions, [])
  assert.deepEqual(f.sends, [])
})

test('missing native preview API retains clickable suggestions', async t => {
  const f = await fixture(t, { noPreview: true })
  for (const text of TEXTS) {
    assert.equal(f.button(text).disabled, false)
    await f.click(f.button(text))
    assert.equal(f.drafts.get('session-1'), text)
  }
  assert.deepEqual(f.insertions, TEXTS.map(text => ['session-1', text]))
  assert.deepEqual(f.sends, [])
})

test('native preview publishes exact candidates and cleans up on unmount', async t => {
  const f = await fixture(t)
  const preview = published(f).at(-1)[1]
  assert.equal(preview.sessionId, 'session-1')
  assert.equal(preview.profile, 'default')
  assert.equal(preview.connectionId, 'local')
  assert.deepEqual(Array.from(preview.suggestions), TEXTS)
  const handle = published(f).at(-1)[2]
  await f.unmount()
  assert.strictEqual(f.previews.at(-1)[1], handle)
})

test('generation uses dedicated task, token budget and explicit timeout', async t => {
  const f = await fixture(t)
  const call = llms(f)[0]
  assert.equal(call.params.task, 'composer_predictions')
  assert.equal(call.params.max_tokens, 1024)
  assert.equal(call.timeout, 150000)
  assert.equal(call.params.session_id, 'session-1')
})

test('context includes only six latest visible messages, excluding system/tool/reasoning', async t => {
  const messages = [
    { role: 'system', text: 'SYSTEM_SECRET' },
    ...Array.from({ length: 8 }, (_, index) => ({ role: index % 2 ? 'assistant' : 'user', text: `VISIBLE_${index}`, reasoning: 'REASONING_SECRET', reasoning_content: 'HIDDEN_REASONING' })),
    { role: 'tool', text: 'TOOL_SECRET' }
  ]
  const f = await fixture(t, { history: { messages } })
  const input = llms(f)[0].params.input
  for (const excluded of ['VISIBLE_0', 'VISIBLE_1', 'SYSTEM_SECRET', 'TOOL_SECRET', 'REASONING_SECRET', 'HIDDEN_REASONING']) assert.ok(!input.includes(excluded), excluded)
  for (let index = 2; index < 8; index++) assert.ok(input.includes(`VISIBLE_${index}`))
})

test('context text budget is 12000 characters and retains newest text', async t => {
  const f = await fixture(t, { history: { messages: [{ role: 'user', text: 'x'.repeat(10000) }, { role: 'assistant', text: 'y'.repeat(10000) }] } })
  const input = llms(f)[0].params.input
  assert.equal([...input].filter(char => char === 'x').length, 2000)
  assert.equal([...input].filter(char => char === 'y').length, 10000)
})

test('structured content parts preserve visible text but exclude reasoning/tool parts', async t => {
  const f = await fixture(t, { history: { messages: [
    { role: 'user', content: [{ type: 'text', text: 'Visible user content' }, { type: 'image', image: 'IMAGE_SECRET' }] },
    { role: 'assistant', content: [{ type: 'thinking', thinking: 'THINKING_SECRET' }, { type: 'reasoning', text: 'REASONING_SECRET' }, { type: 'tool_result', text: 'TOOL_PART_SECRET' }, { type: 'text', text: 'Visible assistant content' }] }
  ] } })
  const input = llms(f)[0].params.input
  assert.ok(input.includes('Visible user content'))
  assert.ok(input.includes('Visible assistant content'))
  for (const hidden of ['IMAGE_SECRET', 'THINKING_SECRET', 'REASONING_SECRET', 'TOOL_PART_SECRET', '[object Object]']) assert.ok(!input.includes(hidden))
})

for (const candidates of [['First candidate', 'Second candidate'], [{ text: 'First candidate', kind: 'ask' }, { text: 'Second candidate', kind: 'action' }]]) {
  test(`JSON top-level ${typeof candidates[0]} arrays yield usable candidates`, async t => {
    const f = await fixture(t, { output: { text: JSON.stringify(candidates) } })
    assert.ok(f.button('First candidate'))
    assert.ok(f.button('Second candidate'))
    assert.equal(status(f), null)
  })
}

test('four distinct valid choices survive filtering and the fourth inserts without sending', async t => {
  const expected = ['First candidate', 'Second candidate', 'Third candidate', 'Fourth candidate']
  const f = await fixture(t, { output: output(['  First   candidate ', 'first candidate', 'z'.repeat(241), '', ...expected.slice(1), 'Fifth candidate']) })
  assert.deepEqual(Array.from(published(f).at(-1)[1].suggestions), expected)
  assert.deepEqual([...f.document.querySelectorAll('[data-prediction-chip]')].map(b => b.textContent), expected)
  await f.click(f.button(expected[3]))
  assert.deepEqual(f.insertions, [['session-1', expected[3]]])
  assert.deepEqual(f.sends, [])
})

test('a contextual compatibility check shows the complete draft in the card and inserts it', async t => {
  const label = '检查窄窗口下的文字换行'
  const prompt = '请检查窄窗口和大字号下，四条建议能否完整换行。'
  const f = await fixture(t, { output: { text: JSON.stringify([{ label, prompt, kind: 'verify' }]) } })
  assert.equal(f.guidance.get().suggestions[0].kind, 'verify')
  assert.equal(f.document.querySelectorAll('[data-prediction-chip]').length, 1)
  assert.equal(f.document.querySelector('[data-prediction-grid]').getAttribute('data-count'), '1')
  assert.equal(f.button(prompt).getAttribute('aria-description'), prompt)
  await f.click(f.button(prompt))
  assert.deepEqual(f.insertions, [['session-1', prompt]])
  assert.deepEqual(f.sends, [])
})

test('optional profile/gateway atoms work; mismatching-profile completion is ignored', async t => {
  const f = await fixture(t, { optionalAtoms: true })
  assert.ok(f.button(TEXTS[0]))
  const before = f.calls.length
  await f.complete({ profile: 'other-profile' })
  assert.equal(f.calls.length, before)
  await f.complete({ profile: 'default' })
  assert.ok(f.calls.length > before)
})

test('Chinese generation errors remain localized and retryable', async t => {
  const f = await fixture(t, { history: historyFor('zh-CN'), output: { text: '{}' } })
  assert.equal(status(f)?.textContent, '预测生成失败，请重试。')
  assert.ok(f.document.querySelector('[aria-label="重新生成预测"]'))
})

for (const scope of ['profile', 'connectionId', 'gateway']) {
  test(`${scope} changes invalidate pending work even if the session ID is reused`, async t => {
    const pending = deferred()
    let generation = 0
    const f = await fixture(t, { optionalAtoms: true, request: method => {
      if (method === 'session.history') return HISTORY
      generation += 1
      return generation === 1 ? pending.promise : output(['Fresh scope suggestion'])
    } })
    await f.act(() => f[scope].set(scope === 'gateway' ? { status: 'connected', epoch: 2 } : 'new-scope'))
    assert.ok(f.button('Fresh scope suggestion'))
    const before = published(f).length
    await f.act(() => pending.resolve(output(['Old scope suggestion'])))
    assert.equal(published(f).length, before)
    assert.equal(f.button('Old scope suggestion'), undefined)
    if (scope === 'profile') assert.equal(llms(f).at(-1).params.profile, 'new-scope')
  })
}

test('wrong connection, wrong session and incomplete completion events are ignored', async t => {
  const f = await fixture(t, { optionalAtoms: true })
  const before = f.calls.length
  await f.complete({ connectionId: 'remote' })
  await f.complete({ session_id: 'other-session' })
  await f.complete({ payload: { status: 'streaming', text: 'unfinished' } })
  await f.complete({ payload: { status: 'complete', text: '' } })
  assert.equal(f.calls.length, before)
})

test('late rejection after disable cannot show an error or republish', async t => {
  const pending = deferred()
  const f = await fixture(t, { request: method => method === 'session.history' ? HISTORY : pending.promise })
  await f.toggle()
  await f.act(() => pending.reject(new Error('late private failure')))
  assert.equal(status(f), null)
  assert.equal(published(f).length, 0)
  assert.equal(f.notifications.length, 0)
})

test('non-string candidate text is rejected rather than coerced', async t => {
  const f = await fixture(t, { output: { text: JSON.stringify({ suggestions: [{ text: { secret: true } }, { text: 42 }, { text: 'Valid suggestion' }] }) } })
  assert.deepEqual(Array.from(published(f).at(-1)[1].suggestions), ['Valid suggestion'])
})

for (const messages of [[], [{ role: 'user', text: 'Not answered yet' }]]) {
  test(`history without an eligible assistant reply makes no generation call (${messages.length} messages)`, async t => {
    const f = await fixture(t, { history: { messages } })
    assert.equal(llms(f).length, 0)
    assert.equal(status(f), null)
  })
}

for (const scope of ['active', 'profile', 'connectionId']) {
  test(`${scope} switch clears only the exact owned handle, never the newer preview`, async t => {
    const f = await fixture(t)
    const old = published(f).at(-1)[2]
    await f.act(() => f[scope].set('new-scope'))
    const newer = published(f).at(-1)[2]
    assert.notStrictEqual(newer, old)
    assert.deepEqual(f.previews.filter(([type]) => type === 'clear').map(([, handle]) => handle), [old])
    await f.unmount()
    assert.deepEqual(f.previews.filter(([type]) => type === 'clear').map(([, handle]) => handle), [old, newer])
  })
}

for (const value of [null, '', '   ', 42]) {
  test(`incomplete scope (${JSON.stringify(value)}) suppresses only native publication`, async t => {
    const f = await fixture(t)
    await f.act(() => f.profile.set(value))
    const count = published(f).length
    assert.ok(f.button(TEXTS[0]))
    await f.retry()
    assert.equal(published(f).length, count)
    await f.click(f.button(TEXTS[0]))
    assert.deepEqual(f.insertions, [['session-1', TEXTS[0]]])
    assert.deepEqual(f.sends, [])
  })
}

test('null publication retains chips, exact insertion and never clears an unowned preview', async t => {
  const f = await fixture(t, { setPredictions: () => null })
  assert.equal(published(f).at(-1)[2], null)
  assert.equal(TEXTS.filter(text => f.button(text)).length, TEXTS.length)
  await f.click(f.button(TEXTS[1]))
  assert.deepEqual(f.insertions, [['session-1', TEXTS[1]]])
  assert.deepEqual(f.sends, [])
  await f.toggle()
  await f.unmount()
  assert.equal(f.previews.filter(([type]) => type === 'clear').length, 0)
})

test('declined republication retains the previous exact handle for unmount cleanup', async t => {
  let decline = false
  const owned = Object.freeze({ publication: Symbol('owned') })
  const f = await fixture(t, { setPredictions: () => decline ? null : owned })
  decline = true
  // Re-publish a new result snapshot without starting a new generation.
  await f.act(() => f.guidance.set({ ...f.guidance.get() }))
  assert.equal(published(f).at(-1)[2], null)
  assert.equal(f.previews.filter(([type]) => type === 'clear').length, 0)
  await f.unmount()
  assert.strictEqual(f.previews.at(-1)[1], owned)
})

test('regeneration clears the previous handle before a declined replacement', async t => {
  let decline = false
  const owned = Object.freeze({ publication: Symbol('owned') })
  const f = await fixture(t, { setPredictions: () => decline ? null : owned })
  decline = true
  await f.retry()
  assert.strictEqual(f.previews.find(([type]) => type === 'clear')[1], owned)
  assert.equal(published(f).at(-1)[2], null)
  await f.unmount()
  assert.equal(f.previews.filter(([type]) => type === 'clear').length, 1)
})

test('timeout rejection shows failure and manual retry restores every available chip', async t => {
  let timeout = true
  const f = await fixture(t, { request: (method, params, duration) => {
    if (method === 'session.history') return HISTORY
    assert.equal(duration, 150000)
    if (timeout) throw Object.assign(new Error('request timed out'), { code: 'TIMEOUT' })
    return output()
  } })
  assert.ok(status(f))
  timeout = false
  await f.retry()
  assert.equal(TEXTS.filter(text => f.button(text)).length, TEXTS.length)
  assert.equal(status(f), null)
})

test('approved glass styling remains unchanged on every candidate', async t => {
  const f = await fixture(t, { noPreview: true })
  assert.equal(TEXTS.filter(text => f.button(text)).length, TEXTS.length)
  // Inspect actual React element style props: jsdom cannot parse color-mix borders.
  assert.equal(f.chipStyles.length, TEXTS.length)
  for (const style of f.chipStyles) {
    assert.equal(style.borderRadius, '8px')
    assert.equal(style.border, '0.5px solid color-mix(in srgb, var(--ui-text-secondary) 18%, transparent)')
    assert.equal(style.backdropFilter, 'blur(12px) saturate(115%)')
    assert.ok(style.backgroundColor.includes('38%'))
  }
  assert.deepEqual(f.sends, [])
})

test('empty session keeps settings available and issues no new RPC', async t => {
  const f = await fixture(t)
  const before = f.calls.length
  await f.act(() => f.active.set(null))
  assert.equal(f.calls.length, before)
  assert.ok(f.document.querySelector('[role="switch"]'))
  assert.equal(f.button(TEXTS[0]), undefined)
  assert.equal(f.document.querySelector('select'), null)
  assert.deepEqual([...f.storage], [])
})

test('chips show complete prompts while the wrapped SDK Tip, draft guard and native preview use full prompts', async t => {
  const label = '补充测试'
  const prompts = ['请为登录失败的情况补充回归测试。', '请为超时重试的情况补充回归测试。']
  const kinds = ['refine', 'action']
  const f = await fixture(t, {
    history: historyFor('zh-CN'),
    output: { text: JSON.stringify(prompts.map((prompt, i) => ({ label, prompt, kind: kinds[i] }))) },
    getDraft: () => 'unsent work'
  })
  const buttons = [...f.document.querySelectorAll('[data-prediction-chip]')]
  assert.equal(buttons.length, 2)
  assert.equal(f.document.querySelector('[data-prediction-grid]').getAttribute('data-count'), '2')
  for (const [index, button] of buttons.entries()) {
    assert.equal(button.textContent, prompts[index])
    assert.equal(button.tabIndex, 0)
    const tip = button.closest('[data-testid="tooltip-wrapper"]').querySelector('[data-testid="tooltip-content"]')
    assert.equal(tip.firstChild.firstChild.textContent, prompts[index])
    assert.equal(tip.firstChild.style.whiteSpace, 'normal')
    assert.equal(tip.firstChild.style.overflowWrap, 'anywhere')
    assert.ok(tip.textContent.includes('点击填入输入框'))
  }
  const { instructions } = llms(f)[0].params
  assert.match(instructions, /compatibility/i)
  assert.match(instructions, /Simplified Chinese/i)
  assert.deepEqual(Array.from(f.guidance.get().suggestions, s => s.kind), kinds)
  assert.deepEqual(Array.from(published(f).at(-1)[1].suggestions), prompts)
  await f.click(buttons[0])
  await f.click(buttons[1])
  assert.deepEqual(f.insertions, [])
  await f.click(buttons[1])
  assert.deepEqual(f.insertions, [['session-1', prompts[1]]])
  assert.deepEqual(f.sends, [])
  assert.equal(llms(f).length, 1)
  assert.deepEqual([...f.storage], [])
})

test('legacy and invalid labels fall back deterministically without shortening the draft', async t => {
  const prompts = ['Review the edge cases', '请重新检查所有输入异常时的反馈信息。', 'Please review the existing implementation and explain the tradeoffs.']
  const f = await fixture(t, { output: { text: JSON.stringify([
    prompts[0], { text: prompts[1], kind: 'action' }, { label: {}, prompt: prompts[2] }
  ]) } })
  for (const prompt of prompts) {
    await f.click(f.button(prompt))
    assert.equal(f.insertions.at(-1)[1], prompt)
  }
  await f.retry()
  for (const prompt of prompts) assert.ok(f.button(prompt))
})

test('deduplication uses normalized prompts and preserves the selected full prompt formatting', async t => {
  const prompt = 'Compare both options.\nThen explain the tradeoffs.'
  const display = 'Compare both options. Then explain the tradeoffs.'
  const f = await fixture(t, { output: { text: JSON.stringify([
    { label: 'Compare options', prompt }, { label: 'Duplicate', text: display }
  ]) } })
  assert.equal(f.button('Duplicate'), undefined)
  assert.deepEqual(Array.from(published(f).at(-1)[1].suggestions), [prompt])
  await f.click(f.button(display))
  assert.deepEqual(f.insertions, [['session-1', prompt]])
})

test('restores and remounts validate history before showing or publishing cached suggestions', async t => {
  let history = HISTORY
  const f = await fixture(t, { request: method => method === 'session.history' ? history : output() })
  for (const restore of ['navigate', 'remount']) {
    if (restore === 'navigate') await f.act(() => f.active.set(null))
    const pending = deferred()
    history = pending.promise
    const previews = published(f).length, renders = f.chipStyles.length, calls = f.calls.length
    if (restore === 'navigate') await f.act(() => f.active.set('session-1'))
    else await f.remount()
    assert.equal(f.button(TEXTS[0]), undefined)
    assert.equal(f.chipStyles.length, renders)
    assert.equal(published(f).length, previews)
    assert.equal(f.calls.length, calls + 1)
    assert.equal(f.calls.at(-1).method, 'session.history')
    await f.act(() => pending.resolve(HISTORY))
    assert.ok(f.button(TEXTS[0]))
    assert.equal(published(f).length, previews + 1)
    assert.equal(llms(f).length, 1)
  }
  assert.deepEqual([...f.storage], [])
})

test('history edits, replacement IDs and identical idless turns get their own predictions', async t => {
  const prefix = Array.from({ length: 7 }, (_, i) => ({ role: 'user', text: String(i) }))
  const last = { role: 'assistant', id: 'a', text: 'Done' }
  const history = { messages: [...prefix, last] }
  let prediction = 0
  const f = await fixture(t, { request: method => method === 'session.history' ? history : output(['Prediction ' + ++prediction]) })
  const changes = [
    () => { last.text = 'Edited' },
    () => { last.id = 'b' },
    () => { delete last.id },
    () => { prefix[0].text = 'Earlier branch' },
    () => { history.messages.push({ role: 'user', text: 'Again' }, { ...last }) }
  ]
  for (const [index, change] of changes.entries()) {
    change()
    await f.complete()
    await f.complete()
    assert.equal(llms(f).length, index + 2)
    assert.ok(f.button('Prediction ' + (index + 2)))
  }
  history.messages.push({ role: 'user', text: 'Unanswered' })
  await f.complete()
  assert.equal(f.button('Prediction ' + prediction), undefined)
  assert.equal(f.previews.at(-1)[0], 'clear')
  assert.equal(llms(f).length, 6)
})

test('duplicate completion joins pending inference and a newer turn owns the result and cache', async t => {
  const old = deferred(), next = deferred()
  let history = HISTORY, response = old
  const f = await fixture(t, { request: method => method === 'session.history' ? history : response.promise })
  await f.complete()
  assert.equal(llms(f).length, 1)
  history = { messages: [...HISTORY.messages, { role: 'assistant', text: 'Latest' }] }
  response = next
  await f.complete()
  await f.complete()
  assert.equal(llms(f).length, 2)
  await f.act(() => next.resolve(output(['Fresh turn'])))
  await f.act(() => old.resolve(output(['Old turn'])))
  assert.ok(f.button('Fresh turn'))
  assert.equal(published(f).length, 1)
  await f.remount()
  assert.equal(llms(f).length, 2)
  assert.deepEqual(Array.from(published(f).at(-1)[1].suggestions), ['Fresh turn'])
})

test('force refresh survives an overlapping completion and delayed history, then replaces the cached result', async t => {
  let history = HISTORY, response = output(['Cached'])
  const f = await fixture(t, { request: method => method === 'session.history' ? history : response })
  const validation = deferred(), inference = deferred()
  history = validation.promise
  await f.retry()
  assert.equal(f.button('Cached')?.disabled, true)
  history = HISTORY
  response = inference.promise
  await f.complete()
  assert.equal(llms(f).length, 2)
  await f.complete()
  await f.act(() => validation.resolve({ messages: [{ role: 'assistant', text: 'Superseded snapshot' }] }))
  assert.equal(llms(f).length, 2)
  assert.equal(published(f).length, 1)
  await f.act(() => inference.resolve(output(['Refreshed'])))
  await f.remount()
  assert.ok(f.button('Refreshed'))
  assert.equal(llms(f).length, 2)
})

test('failed forced generation cannot resurrect the prior cached suggestions', async t => {
  let response = output(['Cached'])
  const f = await fixture(t, { request: method => method === 'session.history' ? HISTORY : response })
  response = { text: '{}' }
  await f.retry()
  assert.ok(status(f))
  response = output(['Recovered'])
  await f.complete()
  assert.equal(llms(f).length, 3)
  assert.ok(f.button('Recovered'))
})

for (const phase of ['session.history', 'llm.oneshot']) {
  test(`disconnect during refreshed ${phase} suppresses offline results and reconnect revalidates`, async t => {
    let history = HISTORY, response = output(['Cached'])
    const f = await fixture(t, { request: method => method === 'session.history' ? history : response })
    const pending = deferred()
    if (phase === 'session.history') history = pending.promise
    else response = pending.promise
    await f.retry()
    await f.act(() => f.gateway.set({ status: 'disconnected' }))
    const before = f.calls.length
    await f.complete()
    await f.act(() => pending.resolve(phase === 'session.history' ? HISTORY : output(['Offline'])))
    assert.equal(f.calls.length, before)
    assert.equal(published(f).length, 1)
    assert.equal(status(f), null)
    history = HISTORY
    response = output(['Online'])
    await f.act(() => f.gateway.set({ status: 'connected' }))
    assert.deepEqual(f.calls.slice(before).map(c => c.method), ['session.history', 'llm.oneshot'])
    assert.ok(f.button('Online'))
  })
}

test('public gateway states generate only while open and revalidate after reconnect', async t => {
  const f = await fixture(t, { gatewayState: 'idle' })
  await f.complete()
  await f.act(() => f.gateway.set('connecting'))
  await f.complete()
  assert.deepEqual(f.calls, [])
  await f.act(() => f.gateway.set('open'))
  const pair = ['session.history', 'llm.oneshot']
  assert.deepEqual(f.calls.map(c => c.method), pair)
  assert.ok(f.button(TEXTS[0]))
  await f.act(() => f.gateway.set('closed'))
  await f.complete()
  assert.equal(f.button(TEXTS[0]), undefined)
  assert.deepEqual(f.calls.map(c => c.method), pair)
  await f.act(() => f.gateway.set('open'))
  assert.deepEqual(f.calls.map(c => c.method), [...pair, ...pair])
  assert.equal(published(f).length, 2)
  assert.deepEqual(f.sends, [])
})

test('cached entries cannot cross gateway lifetimes even with identical scope and history', async t => {
  const f = await fixture(t)
  await f.act(() => f.gateway.set({ status: 'connected', epoch: 2 }))
  assert.equal(llms(f).length, 2)
  assert.equal(published(f).length, 2)
})

test('incomplete identity continues generation on unchanged validated history without reuse', async t => {
  const f = await fixture(t, { optionalAtoms: false })
  await f.complete()
  await f.remount()
  assert.equal(llms(f).length, 3)
  assert.ok(f.button(TEXTS[0]))
  assert.equal(published(f).length, 0)
})

test('bounded session cache evicts the least recently validated entry', async t => {
  const f = await fixture(t)
  for (let i = 2; i <= 32; i++) await f.act(() => f.active.set('session-' + i))
  await f.act(() => f.active.set('session-1'))
  assert.equal(llms(f).length, 32)
  await f.act(() => f.active.set('session-33'))
  await f.act(() => f.active.set('session-2'))
  assert.equal(llms(f).length, 34)
  assert.deepEqual([...f.storage], [])
})

test('failed or user-ended restore cannot expose earlier chips or publish a cached prompt', async t => {
  let history = () => HISTORY
  const f = await fixture(t, { request: method => method === 'session.history' ? history() : output() })
  history = () => { throw new Error('history unavailable') }
  await f.remount()
  assert.ok(status(f))
  assert.equal(f.button(TEXTS[0]), undefined)
  history = () => ({ messages: [...HISTORY.messages, { role: 'user', text: 'New question' }] })
  await f.remount()
  assert.equal(status(f), null)
  assert.equal(f.button(TEXTS[0]), undefined)
  assert.equal(published(f).length, 1)
  assert.equal(llms(f).length, 1)
})

test('a forced result arriving after switching away and back cannot populate the new view or its cache', async t => {
  let response = output(['Initial'])
  const f = await fixture(t, { request: method => method === 'session.history' ? HISTORY : response })
  const pending = deferred()
  response = pending.promise
  await f.retry()
  response = output(['Other session'])
  await f.act(() => f.active.set('other-session'))
  response = output(['Restored session'])
  await f.act(() => f.active.set('session-1'))
  const count = published(f).length
  await f.act(() => pending.resolve(output(['Stale force'])))
  assert.equal(published(f).length, count)
  await f.complete()
  assert.equal(llms(f).length, 4)
  assert.deepEqual(Array.from(published(f).at(-1)[1].suggestions), ['Restored session'])
})

test('a draft read started on an earlier turn cannot insert or display a late error', async t => {
  let history = HISTORY
  const read = deferred()
  const f = await fixture(t, { getDraft: () => read.promise, request: method => method === 'session.history' ? history : output() })
  await f.click(f.button(TEXTS[0]))
  history = { messages: [...HISTORY.messages, { role: 'assistant', text: 'A new reply' }] }
  await f.complete()
  await f.act(() => read.reject(new Error('late draft failure')))
  assert.deepEqual(f.notifications, [])
  assert.deepEqual(f.insertions, [])
  assert.deepEqual(f.sends, [])
})

test('loss of connection identity invalidates reuse even if the host reuses the same connection ID', async t => {
  let prompt = 'Original connection'
  const f = await fixture(t, { request: method => method === 'session.history' ? HISTORY : output([prompt]) })
  await f.act(() => f.connectionId.set(null))
  prompt = 'Reconnected'
  await f.act(() => f.connectionId.set('local'))
  assert.equal(llms(f).length, 3)
  assert.ok(f.button(prompt))
})

const SETTINGS_KEY = 'prediction-settings'
const settingsTrigger = f => f.document.querySelector('[data-prediction-settings]')
const settingsPanel = f => f.document.querySelector('[data-prediction-settings-panel]')
const grid = f => f.document.querySelector('[data-prediction-grid]')
const cards = f => [...f.document.querySelectorAll('[data-prediction-chip]')]
const choose = (f, key, label, root = settingsPanel(f)) =>
  f.click([...root.querySelectorAll(`[data-prediction-setting-row="${key}"] button`)].find(button => button.textContent === label))

test('settings defaults render without writing to storage and the legacy switch keeps its own key', async t => {
  const active = await fixture(t)
  await active.click(settingsTrigger(active))
  assert.deepEqual([...settingsPanel(active).querySelectorAll('[aria-pressed="true"]')].map(el => el.textContent),
    ['4', 'Auto', '2', 'Auto', 'Confirm', 'Auto'])
  assert.equal(settingsPanel(active).querySelector('[role="switch"]').checked, true)
  assert.deepEqual([...active.storage], [])
  assert.equal(active.document.querySelectorAll('[data-prediction-badge]').length, 4)

  const storage = new Map([['enabled', false]])
  const f = await fixture(t, { storage })
  assert.equal(llms(f).length, 0)
  await f.click(settingsTrigger(f))
  await choose(f, 'layout', '1-col')
  assert.equal(storage.get('enabled'), false)
  assert.equal(storage.get(SETTINGS_KEY).layout, 'single')
  assert.equal(llms(f).length, 0)
})

test('partial and invalid stored settings sanitize and valid edits survive a new registration', async t => {
  const storage = new Map([[SETTINGS_KEY, {
    count: '2', layout: 'two', lines: 5, trigger: 'later', draftPolicy: 'trash',
    showShortcutBadges: 'false', language: 'ja', extra: true
  }]])
  const f = await fixture(t, { storage })
  assert.equal(grid(f).dataset.count, '4')
  assert.equal(grid(f).dataset.layout, 'two')
  assert.equal(grid(f).dataset.lines, '2')
  await f.click(settingsTrigger(f))
  await choose(f, 'lines', 'Full')
  await f.click(settingsPanel(f).querySelector('input'))
  assert.deepEqual({ ...storage.get(SETTINGS_KEY) }, {
    count: 4, layout: 'two', lines: 0, trigger: 'auto',
    draftPolicy: 'confirm', showShortcutBadges: false, language: 'auto'
  })

  const reloaded = await fixture(t, { storage })
  assert.equal(grid(reloaded).dataset.layout, 'two')
  assert.equal(grid(reloaded).dataset.lines, '0')
  assert.equal(reloaded.document.querySelectorAll('[data-prediction-badge]').length, 0)
})

for (const count of [2, 3]) {
  test(`request and output respect a stored count of ${count}`, async t => {
    const f = await fixture(t, { storage: new Map([[SETTINGS_KEY, { count }]]) })
    assert.match(llms(f)[0].params.instructions, new RegExp(`offer ${count} distinct messages`))
    assert.equal(llms(f)[0].params.max_tokens, count * 256)
    assert.equal(cards(f).length, count)
    assert.equal(f.guidance.get().suggestions.length, count)
    assert.deepEqual(Array.from(published(f).at(-1)[1].suggestions), TEXTS.slice(0, count))
  })
}

test('layout, line clamp, count and shortcut hints update live, and raising count refreshes the turn', async t => {
  const f = await fixture(t)
  await f.click(settingsTrigger(f))
  await choose(f, 'layout', '1-col')
  assert.equal(grid(f).dataset.layout, 'single')
  await choose(f, 'lines', '1')
  assert.equal(grid(f).dataset.lines, '1')
  await choose(f, 'layout', '2-col')
  await choose(f, 'lines', 'Full')
  assert.equal(grid(f).dataset.layout, 'two')
  assert.equal(grid(f).dataset.lines, '0')
  await f.click(settingsPanel(f).querySelector('input'))
  assert.equal(f.document.querySelectorAll('[data-prediction-badge]').length, 0)
  await choose(f, 'count', '2')
  assert.equal(cards(f).length, 2)
  assert.deepEqual(Array.from(published(f).at(-1)[1].suggestions), TEXTS.slice(0, 2))
  assert.equal(llms(f).length, 1)
  await choose(f, 'count', '3')
  assert.equal(llms(f).length, 2)
  assert.match(llms(f).at(-1).params.instructions, /offer 3 distinct/)
  assert.equal(cards(f).length, 3)
})

test('stored manual mode skips automatic inference and supports both Refresh and Alt+R', async t => {
  const f = await fixture(t, { storage: new Map([[SETTINGS_KEY, { trigger: 'manual' }]]) })
  assert.equal(llms(f).length, 0)
  await f.complete()
  assert.equal(llms(f).length, 0)
  await f.retry()
  assert.equal(llms(f).length, 1)
  assert.equal(cards(f).length, 4)
  await f.complete()
  assert.equal(llms(f).length, 1)
  assert.equal(cards(f).length, 0)
  assert.equal((await f.keydown(f.document.body, 'r', { altKey: true, code: 'KeyR' })).defaultPrevented, true)
  assert.equal(llms(f).length, 2)
})

test('switching to manual during history validation suppresses pending automatic inference', async t => {
  const history = deferred()
  const f = await fixture(t, {
    request: (method) => method === 'session.history' ? history.promise : output()
  })
  await f.click(settingsTrigger(f))
  await choose(f, 'trigger', 'Manual')
  await f.act(() => history.resolve(HISTORY))
  await f.complete()
  assert.equal(llms(f).length, 0)
  await f.retry()
  assert.equal(llms(f).length, 1)
})

test('live draft policies confirm, replace without a read and append with a newline', async t => {
  let reads = 0
  let draft = 'My unsent work'
  const f = await fixture(t, {
    getDraft: () => { reads++; return draft },
    setDraft: (_, value) => { draft = value; return true }
  })
  await f.click(cards(f)[0])
  assert.deepEqual(f.insertions, [])
  await f.click(cards(f)[0])
  assert.equal(draft, TEXTS[0])
  assert.equal(reads, 2)

  await f.click(settingsTrigger(f))
  await choose(f, 'draftPolicy', 'Replace')
  await f.click(cards(f)[1])
  assert.equal(draft, TEXTS[1])
  assert.equal(reads, 2)

  await f.click(settingsTrigger(f))
  await choose(f, 'draftPolicy', 'Append')
  await f.click(cards(f)[2])
  assert.equal(draft, `${TEXTS[1]}\n${TEXTS[2]}`)
  assert.equal(reads, 3)
  assert.deepEqual(f.sends, [])
})

test('append fails closed on an older host without draft reads', async t => {
  const f = await fixture(t, { storage: new Map([[SETTINGS_KEY, { draftPolicy: 'append' }]]) })
  assert.ok(cards(f).every(card => card.disabled))
  await f.keydown(f.document.body, '1', { altKey: true, code: 'Digit1' })
  assert.deepEqual(f.insertions, [])
})

test('language override invalidates cached suggestions and follows the current generation setting', async t => {
  const f = await fixture(t, { history: historyFor('zh-CN'), uiLocale: 'en' })
  assert.match(llms(f)[0].params.instructions, /Simplified Chinese/)
  await f.click(settingsTrigger(f))
  await choose(f, 'language', 'EN')
  assert.match(llms(f).at(-1).params.instructions, /point of view in English\./)
  await choose(f, 'language', '中文')
  assert.match(llms(f).at(-1).params.instructions, /Simplified Chinese/)
  assert.equal(llms(f).length, 3)
  await f.remount()
  assert.equal(llms(f).length, 3)
  assert.equal(settingsTrigger(f).getAttribute('aria-label'), 'Prediction settings')
})

test('a language change drops a pending result and manual settings wait for the next refresh', async t => {
  const old = deferred()
  let inference = 0
  const f = await fixture(t, {
    request: method => {
      if (method === 'session.history') return HISTORY
      return ++inference === 1 ? old.promise : output(['New language suggestion'])
    }
  })
  await f.click(settingsTrigger(f))
  await choose(f, 'trigger', 'Manual')
  await choose(f, 'language', '中文')
  await f.act(() => old.resolve(output(['Old language suggestion'])))
  assert.equal(llms(f).length, 1)
  assert.equal(cards(f).length, 0)
  await f.retry()
  assert.equal(llms(f).length, 2)
  assert.match(llms(f).at(-1).params.instructions, /Simplified Chinese/)
  assert.deepEqual(cards(f).map(el => el.textContent), ['New language suggestion'])
})

test('precision sliders open the focusable dialog, which closes by re-click, outside click and Escape', async t => {
  const f = await fixture(t, { uiLocale: 'zh' })
  const button = settingsTrigger(f)
  button.getBoundingClientRect = () => ({ top: 520, right: 999 })
  const svg = button.querySelector('svg')
  assert.equal(svg.getAttribute('viewBox'), '0 0 20 20')
  assert.equal(svg.getAttribute('stroke-width'), '1.5')
  assert.deepEqual([...svg.querySelectorAll('svg > circle')].map(el => ['cx', 'cy', 'r'].map(prop => el.getAttribute(prop))),
    [['12.5', '6.75', '1.85'], ['7.5', '13.25', '1.85']])
  assert.equal(button.getAttribute('aria-haspopup'), 'dialog')
  assert.equal(button.getAttribute('aria-expanded'), 'false')
  await f.click(button)
  const panel = settingsPanel(f)
  assert.equal(panel.id, button.getAttribute('aria-controls'))
  assert.equal(panel.getAttribute('aria-label'), '预测设置')
  assert.equal(f.document.activeElement, panel)
  assert.equal(panel.style.width, '280px')
  assert.equal(panel.style.bottom, `${f.document.defaultView.innerHeight - 520 + 8}px`)
  assert.equal(settingsPanel(f).querySelector('a'), null)

  await f.click(button)
  assert.equal(settingsPanel(f), null)
  await f.click(button)
  await f.click(f.document.body)
  assert.equal(settingsPanel(f), null)
  await f.click(button)
  const escaped = await f.keydown(settingsPanel(f).querySelector('button'), 'Escape')
  assert.equal(escaped.defaultPrevented, true)
  assert.equal(settingsPanel(f), null)
  assert.equal(f.document.activeElement, button)
})

test('native settings and quick settings share preferences and use the SDK deep link', async t => {
  const routes = []
  const f = await fixture(t, {
    nativeSettings: true,
    settingsHref: id => { routes.push(id); return '/settings?plugin=' + encodeURIComponent(id) }
  })
  assert.equal(f.settingsPages.length, 1)
  assert.deepEqual(routes, ['conversation-guidance:predictions'])
  const native = await f.mountSettings()
  await choose(f, 'layout', '1-col', native)
  assert.equal(grid(f).dataset.layout, 'single')
  await f.click(settingsTrigger(f))
  assert.equal(settingsPanel(f).querySelector('a').getAttribute('href'), '#/settings?plugin=conversation-guidance%3Apredictions')
  assert.equal(settingsPanel(f).querySelector('[data-prediction-setting-row="layout"] [aria-pressed="true"]').textContent, '1-col')
  await choose(f, 'lines', 'Full')
  assert.equal(native.querySelector('[data-prediction-setting-row="lines"] [aria-pressed="true"]').textContent, 'Full')
})

test('card keyboard navigation wraps, jumps to endpoints and gives Escape to settings first', async t => {
  const focusCalls = []
  const f = await fixture(t, { focusComposer: id => focusCalls.push(id) })
  const list = cards(f)
  list[0].focus()
  assert.equal((await f.keydown(list[0], 'ArrowLeft')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list.at(-1))
  await f.keydown(list.at(-1), 'ArrowRight')
  assert.equal(f.document.activeElement, list[0])
  await f.keydown(list[0], 'End')
  assert.equal(f.document.activeElement, list.at(-1))
  await f.keydown(list.at(-1), 'Home')
  assert.equal(f.document.activeElement, list[0])
  assert.equal((await f.keydown(list[0], 'Enter')).defaultPrevented, false)
  assert.equal((await f.keydown(list[0], ' ')).defaultPrevented, false)
  await f.click(f.document.activeElement)
  assert.deepEqual(f.insertions, [['session-1', TEXTS[0]]])

  await f.click(settingsTrigger(f))
  list[0].focus()
  await f.keydown(list[0], 'Escape')
  assert.equal(settingsPanel(f), null)
  assert.equal(f.document.activeElement, settingsTrigger(f))
  assert.deepEqual(focusCalls, [])
  list[0].focus()
  assert.equal((await f.keydown(list[0], 'Escape')).defaultPrevented, true)
  assert.deepEqual(focusCalls, ['session-1'])
  assert.deepEqual(f.sends, [])
})

test('new Desktop uses the in-composer slot and double Tab enters the candidates without sending', async t => {
  const f = await fixture(t, { underside: true })
  const editor = f.document.querySelector('[data-slot="composer-rich-input"]')
  const control = f.document.getElementById('composer-control')
  assert.equal(f.contributions[0].area, 'composer.bottom')
  editor.focus()
  assert.equal((await f.keydown(editor, 'Tab')).defaultPrevented, false)
  control.focus() // jsdom does not perform the browser's default Tab navigation.
  assert.equal((await f.keydown(control, 'Tab')).defaultPrevented, true)
  const list = cards(f)
  assert.equal(f.document.activeElement, list[0])
  await f.keydown(list[0], 'ArrowRight')
  assert.equal(f.document.activeElement, list[1])
  await f.keydown(list[1], 'ArrowLeft')
  assert.equal(f.document.activeElement, list[0])
  assert.deepEqual(f.insertions, [])
  await f.click(list[0])
  assert.deepEqual(f.insertions, [['session-1', TEXTS[0]]])
  assert.deepEqual(f.sends, [])
})

test('double Tab leaves drafts, IME, Shift+Tab, other panes and completion alone', async t => {
  const f = await fixture(t, { underside: true })
  const editor = f.document.querySelector('[data-slot="composer-rich-input"]')
  const control = f.document.getElementById('composer-control')
  for (const [first, second, options] of [
    [editor, control, { shiftKey: true }],
    [editor, control, { isComposing: true }],
    [editor, control, { repeat: true }],
    [editor, f.document.body, {}]
  ]) {
    assert.equal((await f.keydown(first, 'Tab')).defaultPrevented, false)
    assert.equal((await f.keydown(second, 'Tab', options)).defaultPrevented, false)
  }
  editor.textContent = 'keep this draft'
  await f.keydown(editor, 'Tab')
  assert.equal((await f.keydown(control, 'Tab')).defaultPrevented, false)
  editor.textContent = ''
  const drawer = f.document.createElement('div')
  drawer.dataset.slot = 'composer-completion-drawer'
  editor.parentElement.append(drawer)
  await f.keydown(editor, 'Tab')
  assert.equal((await f.keydown(control, 'Tab')).defaultPrevented, false)
  assert.deepEqual(f.insertions, [])
})

test('with composer.actions, the bottom tray stays collapsed before predictions appear and spans full width once ready', async t => {
  const pending = deferred()
  const f = await fixture(t, { actions: true, request: method => method === 'session.history' ? HISTORY : pending.promise })
  const surface = f.document.querySelector('[data-prediction-surface]')
  const inlineToggle = f.document.querySelector('#actions-root [data-prediction-action-toggle]')
  assert.equal(surface.style.gridColumn, '1 / -1')
  assert.ok(inlineToggle)
  assert.equal(inlineToggle.getAttribute('data-loading'), 'on')
  assert.equal(f.document.querySelector('[data-composer-predictions]'), null)
  await f.act(() => pending.resolve(output()))
  const tray = f.document.querySelector('[data-composer-predictions]')
  assert.ok(tray)
  assert.equal(tray.hasAttribute('data-inline-toggle'), true)
  assert.equal(inlineToggle.getAttribute('data-loading'), 'off')
  assert.equal(f.document.querySelectorAll('#root [role="switch"]').length, 0)
  assert.equal(cards(f).length, TEXTS.length)
  await f.click(inlineToggle)
  assert.equal(inlineToggle.getAttribute('aria-checked'), 'false')
  assert.equal(f.document.querySelector('[data-composer-predictions]'), null)
  assert.deepEqual(f.sends, [])
})

test('with composer.actions, failure and manual mode still surface the compact bottom bar', async t => {
  const failed = await fixture(t, { actions: true, output: { text: '{}' } })
  assert.ok(failed.document.querySelector('[data-composer-predictions][data-inline-toggle]'))
  assert.ok(status(failed))
  const manual = await fixture(t, { actions: true, storage: new Map([[SETTINGS_KEY, { trigger: 'manual' }]]) })
  assert.ok(manual.document.querySelector('[data-composer-predictions][data-inline-toggle]'))
  assert.ok(manual.document.querySelector('[data-prediction-refresh]'))
})

test('ArrowRight and ArrowLeft from an empty editor or idle window enter and cycle candidates directly', async t => {
  const f = await fixture(t, { actions: true })
  const editor = f.document.querySelector('[data-slot="composer-rich-input"]')
  const list = cards(f)
  editor.focus()
  assert.equal((await f.keydown(editor, 'ArrowRight')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list[0])
  await f.keydown(list[0], 'ArrowRight')
  assert.equal(f.document.activeElement, list[1])
  await f.keydown(list[1], 'Escape')
  assert.equal(f.document.activeElement, editor)
  assert.equal((await f.keydown(editor, 'ArrowLeft')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list.at(-1))
  editor.textContent = 'draft text'
  editor.focus()
  assert.equal((await f.keydown(editor, 'ArrowRight')).defaultPrevented, false)
  editor.textContent = '\u200B'
  assert.equal((await f.keydown(f.document.body, 'ArrowRight')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list[0])
  assert.deepEqual(f.sends, [])
})

test('2x2 and multi-row layouts switch rows with ArrowUp/ArrowDown, while single-row cards and the editor never intercept them', async t => {
  const f = await fixture(t, { actions: true })
  const editor = f.document.querySelector('[data-slot="composer-rich-input"]')
  const list = cards(f)
  assert.equal(list.length, 4)
  assert.equal(f.document.querySelector('[data-prediction-nav-hint]')?.textContent, 'Arrow keys to select')

  // Editor must never intercept ArrowUp/ArrowDown (empty or with text).
  editor.focus()
  assert.equal((await f.keydown(editor, 'ArrowUp')).defaultPrevented, false)
  assert.equal((await f.keydown(editor, 'ArrowDown')).defaultPrevented, false)
  assert.equal(f.document.activeElement, editor)
  editor.textContent = 'line 1\nline 2'
  assert.equal((await f.keydown(editor, 'ArrowUp')).defaultPrevented, false)
  assert.equal((await f.keydown(editor, 'ArrowDown')).defaultPrevented, false)
  editor.textContent = ''

  // 2x2 grid (640px surface, 4 items -> [0,1] / [2,3]): vertical switching keeps column and wraps.
  list[0].focus()
  assert.equal((await f.keydown(list[0], 'ArrowDown')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list[2])
  assert.equal((await f.keydown(list[2], 'ArrowDown')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list[0])
  assert.equal((await f.keydown(list[0], 'ArrowUp')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list[2])
  list[1].focus()
  assert.equal((await f.keydown(list[1], 'ArrowDown')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list[3])
  assert.equal((await f.keydown(list[3], 'ArrowUp')).defaultPrevented, true)
  assert.equal(f.document.activeElement, list[1])

  // Single-row layout (2 cards side by side): ArrowUp/ArrowDown must not be intercepted.
  const singleRow = await fixture(t, {
    actions: true,
    history: historyFor('zh-CN'),
    storage: new Map([[SETTINGS_KEY, { count: 2, layout: 'auto' }]])
  })
  assert.equal(singleRow.document.querySelector('[data-prediction-nav-hint]')?.textContent, '直接按方向键选择')
  const pair = cards(singleRow)
  assert.equal(pair.length, 2)
  for (const [i, btn] of pair.entries()) {
    btn.getBoundingClientRect = () => ({ top: 400, bottom: 436, left: i * 300, right: i * 300 + 290, width: 290, height: 36 })
  }
  pair[0].focus()
  assert.equal((await singleRow.keydown(pair[0], 'ArrowDown')).defaultPrevented, false)
  assert.equal((await singleRow.keydown(pair[0], 'ArrowUp')).defaultPrevented, false)
  assert.equal(singleRow.document.activeElement, pair[0])

  // 2+1 layout (two-col with 3 cards): col 1 moves down to the full-width 3rd card, then up to col 0.
  const twoPlusOne = await fixture(t, {
    actions: true,
    storage: new Map([[SETTINGS_KEY, { count: 3, layout: 'two' }]])
  })
  const trio = cards(twoPlusOne)
  assert.equal(trio.length, 3)
  trio[0].getBoundingClientRect = () => ({ top: 400, bottom: 436, left: 0, right: 300, width: 300, height: 36 })
  trio[1].getBoundingClientRect = () => ({ top: 400, bottom: 436, left: 306, right: 606, width: 300, height: 36 })
  trio[2].getBoundingClientRect = () => ({ top: 442, bottom: 478, left: 0, right: 606, width: 606, height: 36 })
  trio[1].focus()
  assert.equal((await twoPlusOne.keydown(trio[1], 'ArrowDown')).defaultPrevented, true)
  assert.equal(twoPlusOne.document.activeElement, trio[2])
  assert.equal((await twoPlusOne.keydown(trio[2], 'ArrowUp')).defaultPrevented, true)
  assert.equal(twoPlusOne.document.activeElement, trio[0])
})

test('focus glider appears in place on first card, glides left-to-right across cards and clears on blur', async t => {
  const f = await fixture(t, { actions: true })
  const wrap = f.document.querySelector('[data-prediction-grid-wrap]')
  const list = cards(f)
  wrap.getBoundingClientRect = () => ({ top: 400, bottom: 480, left: 20, right: 640, width: 620, height: 80 })
  list[0].getBoundingClientRect = () => ({ top: 400, bottom: 436, left: 20, right: 326, width: 306, height: 36 })
  list[1].getBoundingClientRect = () => ({ top: 400, bottom: 436, left: 332, right: 638, width: 306, height: 36 })
  list[2].getBoundingClientRect = () => ({ top: 442, bottom: 478, left: 20, right: 326, width: 306, height: 36 })
  list[3].getBoundingClientRect = () => ({ top: 442, bottom: 478, left: 332, right: 638, width: 306, height: 36 })

  const glider = () => f.document.querySelector('[data-prediction-glider]')
  assert.equal(glider().getAttribute('data-active'), 'false')
  await f.act(() => list[0].focus())
  assert.equal(glider().getAttribute('data-active'), 'true')
  assert.equal(glider().getAttribute('data-glide'), 'off')
  assert.equal(glider().style.transform, 'translate3d(0px, 0px, 0)')
  assert.equal(glider().style.width, '306px')

  await f.keydown(list[0], 'ArrowRight')
  assert.equal(f.document.activeElement, list[1])
  assert.equal(glider().getAttribute('data-active'), 'true')
  assert.equal(glider().getAttribute('data-glide'), 'on')
  assert.equal(glider().style.transform, 'translate3d(312px, 0px, 0)')

  await f.keydown(list[1], 'ArrowDown')
  assert.equal(f.document.activeElement, list[3])
  assert.equal(glider().style.transform, 'translate3d(312px, 42px, 0)')

  await f.keydown(list[3], 'Escape')
  assert.equal(glider().getAttribute('data-active'), 'false')

  // Mouse hover glides across cards and yields back to keyboard focus or fades out on leave.
  const view = f.document.defaultView
  const hover = node => f.act(() => node.dispatchEvent(new view.MouseEvent('mouseover', { bubbles: true })))
  const leaveGrid = () => f.act(() => {
    const g = f.document.querySelector('[data-prediction-grid]')
    g.dispatchEvent(new view.MouseEvent('mouseout', { bubbles: true, relatedTarget: f.document.body }))
  })
  await hover(list[0])
  assert.equal(glider().getAttribute('data-active'), 'true')
  assert.equal(glider().getAttribute('data-glide'), 'off')
  assert.equal(glider().style.transform, 'translate3d(0px, 0px, 0)')

  await hover(list[1])
  assert.equal(glider().getAttribute('data-active'), 'true')
  assert.equal(glider().getAttribute('data-glide'), 'on')
  assert.equal(glider().style.transform, 'translate3d(312px, 0px, 0)')

  // Keyboard focus while hovering moves glider to keyboard card; mouseleave returns to keyboard card.
  await f.act(() => list[2].focus())
  assert.equal(glider().style.transform, 'translate3d(0px, 42px, 0)')
  await hover(list[3])
  assert.equal(glider().style.transform, 'translate3d(312px, 42px, 0)')
  await leaveGrid()
  assert.equal(glider().getAttribute('data-active'), 'true')
  assert.equal(glider().style.transform, 'translate3d(0px, 42px, 0)')

  // Leaving both focus and hover hides the glider cleanly.
  await f.keydown(list[2], 'Escape')
  assert.equal(glider().getAttribute('data-active'), 'false')
})

test('raising count from 3 to 4 retains existing cards in hold state without retracting the tray or closing settings', async t => {
  const pending4 = deferred()
  let round = 0
  const f = await fixture(t, {
    actions: true,
    storage: new Map([[SETTINGS_KEY, { count: 3 }]]),
    request: method => {
      if (method === 'session.history') return HISTORY
      return ++round === 1 ? output(TEXTS.slice(0, 3)) : pending4.promise
    }
  })
  assert.equal(cards(f).length, 3)
  await f.click(settingsTrigger(f))
  assert.ok(settingsPanel(f))
  await choose(f, 'count', '4')
  // Tray and settings dialog must remain open while generating the 4th card.
  assert.equal(f.document.querySelector('[data-prediction-reveal]')?.getAttribute('data-open'), 'true')
  assert.ok(settingsPanel(f))
  assert.equal(f.document.querySelector('[data-composer-predictions]')?.dataset.swap, 'hold')
  assert.equal(cards(f).length, 3)
  assert.ok(cards(f).every(card => card.disabled))
  await f.act(() => pending4.resolve(output(TEXTS)))
  assert.equal(f.document.querySelector('[data-prediction-reveal]')?.getAttribute('data-open'), 'true')
  assert.ok(settingsPanel(f))
  assert.equal(cards(f).length, 4)
  assert.ok(cards(f).every(card => !card.disabled))
})

test('switching 1-col and 2-col runs FLIP height/transform animations only when motion is allowed', async t => {
  const f = await fixture(t, { actions: true })
  const view = f.document.defaultView
  view.matchMedia = query => ({ matches: query.includes('no-preference') })
  const wrap = f.document.querySelector('[data-prediction-grid-wrap]')
  const animateCalls = []
  let mode = 'two'
  const bindRects = () => {
    wrap.getBoundingClientRect = () => ({ top: 400, bottom: mode === 'single' ? 560 : 480, left: 0, right: 620, width: 620, height: mode === 'single' ? 160 : 80 })
    wrap.animate = (keyframes, opts) => {
      animateCalls.push({ target: 'wrap', keyframes, opts })
      return { finished: Promise.resolve(), cancel() {} }
    }
    for (const [i, chip] of cards(f).entries()) {
      const col = mode === 'single' ? 0 : i % 2
      const row = mode === 'single' ? i : Math.floor(i / 2)
      chip.getBoundingClientRect = () => ({
        top: 400 + row * 40, bottom: 434 + row * 40,
        left: col * 310, right: col * 310 + (mode === 'single' ? 620 : 304),
        width: mode === 'single' ? 620 : 304, height: 34
      })
      const item = chip.closest('[data-prediction-grid] > *') || chip
      item.animate = (keyframes, opts) => {
        animateCalls.push({ target: `chip-${i}`, keyframes, opts })
        return { finished: Promise.resolve(), cancel() {} }
      }
    }
  }
  bindRects()
  await f.visible('root', true)
  await f.click(settingsTrigger(f))
  mode = 'single'
  bindRects()
  await choose(f, 'layout', '1-col')
  assert.ok(animateCalls.some(c => c.target === 'wrap' && c.keyframes[0].height === '80px' && c.keyframes[1].height === '160px'))
  assert.ok(animateCalls.some(c => c.target === 'chip-1' && c.keyframes[0].transform.includes('translate3d')))

  animateCalls.length = 0
  view.matchMedia = query => ({ matches: query.includes(': reduce') })
  mode = 'two'
  bindRects()
  await choose(f, 'layout', '2-col')
  assert.equal(animateCalls.length, 0)
})

test('collapse uses a short reveal transition when motion is allowed and snaps under reduced motion', async t => {
  const f = await fixture(t, { actions: true })
  const view = f.document.defaultView
  view.matchMedia = query => ({ matches: query.includes('no-preference') })
  const inlineToggle = f.document.querySelector('#actions-root [data-prediction-action-toggle]')
  assert.equal(f.document.querySelector('[data-prediction-reveal]')?.getAttribute('data-open'), 'true')
  await f.click(inlineToggle)
  const closing = f.document.querySelector('[data-prediction-reveal]')
  assert.equal(closing?.getAttribute('data-open'), 'false')
  assert.equal(closing?.getAttribute('aria-hidden'), 'true')
  await f.act(() => new Promise(resolve => setTimeout(resolve, 220)))
  assert.equal(Boolean(f.document.querySelector('[data-prediction-reveal]')), false)

  view.matchMedia = query => ({ matches: query.includes(': reduce') })
  await f.click(inlineToggle)
  assert.equal(f.document.querySelector('[data-prediction-reveal]')?.getAttribute('data-open'), 'true')
  await f.click(inlineToggle)
  assert.equal(Boolean(f.document.querySelector('[data-prediction-reveal]')), false)
})

test('older Desktop retains the bottom slot', async t => {
  const f = await fixture(t)
  assert.equal(f.contributions[0].area, 'composer.bottom')
})

test('Alt+number respects the current count independently of visible badges', async t => {
  const f = await fixture(t, { storage: new Map([[SETTINGS_KEY, { count: 2, showShortcutBadges: false }]]) })
  assert.equal((await f.keydown(f.document.body, '3', { altKey: true, code: 'Digit3' })).defaultPrevented, false)
  assert.equal((await f.keydown(f.document.body, '2', { altKey: true, code: 'Digit2' })).defaultPrevented, true)
  assert.deepEqual(f.insertions, [['session-1', TEXTS[1]]])
  assert.equal(f.document.querySelectorAll('[data-prediction-badge]').length, 0)
})
