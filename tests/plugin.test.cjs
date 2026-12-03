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

test('the control bar (switch and refresh) precedes the suggestion grid in tab order', async t => {
  const f = await fixture(t)
  assert.equal(f.document.querySelector('select, [role="combobox"]'), null)
  assert.deepEqual([...f.document.querySelectorAll('button,select')].map(node => node.getAttribute('aria-label') || node.textContent),
    ['Composer predictions', 'Regenerate predictions', ...TEXTS])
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
