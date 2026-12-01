import { describe, expect, it } from 'vitest'
import { HISTORY_LIMIT, historyReducer, initHistory, type History } from '../history'

type S = { name: string; on: boolean; gap: number }
const start = (): History<S> => initHistory({ name: '', on: false, gap: 0 })
const set = (h: History<S>, patch: Partial<S>, at: number) =>
  historyReducer(h, { type: 'set', next: (prev) => ({ ...prev, ...patch }), at })

describe('historyReducer', () => {
  it('merges quick typing into one step', () => {
    let h = set(start(), { name: 'Z' }, 1000)
    h = set(h, { name: 'Ze' }, 1100)
    h = set(h, { name: 'Zed' }, 1200)
    expect(h.past).toHaveLength(1)
    expect(historyReducer(h, { type: 'undo' }).present.name).toBe('')
  })

  it('starts a new step after a pause or on another field', () => {
    let h = set(start(), { name: 'Z' }, 1000)
    h = set(h, { name: 'Ze' }, 5000)
    h = set(h, { gap: 2 }, 5100)
    expect(h.past).toHaveLength(3)
  })

  it('never merges toggles', () => {
    let h = set(start(), { on: true }, 1000)
    h = set(h, { on: false }, 1010)
    expect(h.past).toHaveLength(2)
  })

  it('redoes, and a new edit clears redo', () => {
    let h = set(start(), { on: true }, 1000)
    h = historyReducer(h, { type: 'undo' })
    expect(historyReducer(h, { type: 'redo' }).present.on).toBe(true)
    expect(set(h, { gap: 1 }, 2000).future).toHaveLength(0)
  })

  it('ignores edits that change nothing and caps its size', () => {
    let h = start()
    expect(set(h, { gap: 0 }, 1)).toBe(h)
    for (let i = 1; i <= HISTORY_LIMIT + 20; i++) h = set(h, { on: i % 2 === 1 }, i)
    expect(h.past).toHaveLength(HISTORY_LIMIT)
  })
})
