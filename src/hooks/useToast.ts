import { useCallback, useEffect, useRef, useState } from 'react'

/** One timer, so an earlier message never clears a newer one early. */
export function useToast(durationMs = 4000) {
  const [toast, setToast] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const showToast = useCallback(
    (message: string) => {
      window.clearTimeout(timer.current)
      setToast(message)
      timer.current = window.setTimeout(() => setToast(null), durationMs)
    },
    [durationMs],
  )

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return { toast, showToast }
}
