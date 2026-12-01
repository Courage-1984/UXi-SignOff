import { useLayoutEffect, useRef, useState } from 'react'

/** Live width of an element. Returns 0 while it is hidden. */
export function useElementWidth<T extends HTMLElement>(initial = 0) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(initial)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => setWidth(element.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, width] as const
}
