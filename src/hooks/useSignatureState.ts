import { useCallback, useEffect, useReducer, useRef } from 'react'
import { DEFAULT_BRAND_ID, getBrandById } from '../config/brands'
import { createDefaultState } from '../config/defaults'
import { historyReducer, initHistory, type History, type HistoryAction } from '../lib/history'
import { loadPersistedState, savePersistedState } from '../lib/persistence'
import { applyShareableSlice, decodeShareHash } from '../lib/shareState'
import type { SignatureFormState } from '../types/signature'

export type ShareLinkResult = 'applied' | 'invalid'

type Setter = SignatureFormState | ((prev: SignatureFormState) => SignatureFormState)

/** Text fields keep the browser's own Ctrl+Z. */
function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true
  return target instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'color', 'button'].includes(target.type)
}

export function useSignatureState(onShareLink?: (result: ShareLinkResult) => void) {
  const [history, dispatch] = useReducer(
    historyReducer as (h: History<SignatureFormState>, a: HistoryAction<SignatureFormState>) => History<SignatureFormState>,
    undefined,
    () => initHistory(loadPersistedState() ?? createDefaultState(getBrandById(DEFAULT_BRAND_ID)!)),
  )
  const state = history.present

  const setState = useCallback((next: Setter) => dispatch({ type: 'set', next, at: Date.now() }), [])
  const undo = useCallback(() => dispatch({ type: 'undo' }), [])
  const redo = useCallback(() => dispatch({ type: 'redo' }), [])

  useEffect(() => {
    savePersistedState(state)
  }, [state])

  const latest = useRef({ state, onShareLink })
  useEffect(() => {
    latest.current = { state, onShareLink }
  })

  useEffect(() => {
    const applyFromUrl = () => {
      const hash = window.location.hash.replace(/^#/, '')
      if (!hash.startsWith('tpl=')) return
      // Consume the link, so that reloading does not overwrite later edits.
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      const slice = decodeShareHash(hash.slice(4))
      const next = slice ? applyShareableSlice(latest.current.state, slice) : null
      if (next) setState(next)
      latest.current.onShareLink?.(next ? 'applied' : 'invalid')
    }
    applyFromUrl()
    window.addEventListener('hashchange', applyFromUrl)
    return () => window.removeEventListener('hashchange', applyFromUrl)
  }, [setState])

  const setBrand = useCallback(
    (brandId: string) => {
      const brand = getBrandById(brandId)
      if (brand) setState(createDefaultState(brand))
    },
    [setState],
  )

  const resetToBrandDefaults = useCallback(() => {
    setState((prev) => createDefaultState(getBrandById(prev.brandId)!, prev.templateId))
  }, [setState])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || isTextEntry(e.target)) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  return {
    state,
    setState,
    setBrand,
    resetToBrandDefaults,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  }
}
