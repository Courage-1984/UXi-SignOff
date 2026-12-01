/** Undo/redo as a pure reducer. Rapid edits to one text or slider value collapse into one step. */
export const HISTORY_LIMIT = 100
export const COALESCE_MS = 800

export interface History<T> {
  past: T[]
  present: T
  future: T[]
  lastKey: string | null
  lastAt: number
}

export type HistoryAction<T> =
  | { type: 'set'; next: T | ((prev: T) => T); at: number }
  | { type: 'undo' }
  | { type: 'redo' }

export function initHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], lastKey: null, lastAt: 0 }
}

/** Paths of the values that differ between two plain JSON-like objects. */
function changedPaths(a: unknown, b: unknown, path = ''): Array<{ path: string; value: unknown }> {
  if (a === b) return []
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return [{ path, value: b }]
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].flatMap((key) =>
    changedPaths((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], `${path}.${key}`),
  )
}

export function historyReducer<T>(history: History<T>, action: HistoryAction<T>): History<T> {
  if (action.type === 'undo') {
    if (!history.past.length) return history
    return {
      past: history.past.slice(0, -1),
      present: history.past[history.past.length - 1]!,
      future: [history.present, ...history.future],
      lastKey: null,
      lastAt: 0,
    }
  }
  if (action.type === 'redo') {
    if (!history.future.length) return history
    return {
      past: [...history.past, history.present],
      present: history.future[0]!,
      future: history.future.slice(1),
      lastKey: null,
      lastAt: 0,
    }
  }

  const next =
    typeof action.next === 'function' ? (action.next as (prev: T) => T)(history.present) : action.next
  const changes = changedPaths(history.present, next)
  if (!changes.length) return history

  const [only] = changes
  // only typing and slider drags merge: not switches, nor adding or removing a whole item
  const key =
    changes.length === 1 && (typeof only!.value === 'string' || typeof only!.value === 'number') ? only!.path : null
  const merge = key !== null && key === history.lastKey && action.at - history.lastAt < COALESCE_MS

  return {
    past: merge ? history.past : [...history.past, history.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
    lastKey: key,
    lastAt: action.at,
  }
}
