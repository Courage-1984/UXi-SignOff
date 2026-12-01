import { useEffect, useState } from 'react'

export type BuilderTheme = 'latte' | 'mocha'

const KEY = 'uxi-signoff-builder-theme'

function systemDefault(): BuilderTheme {
  if (typeof window === 'undefined') return 'latte'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'mocha' : 'latte'
}

export function useBuilderTheme() {
  const [theme, setTheme] = useState<BuilderTheme>(() => {
    try {
      const saved = localStorage.getItem(KEY)
      if (saved === 'mocha' || saved === 'latte') return saved
    } catch {
      // storage blocked
    }
    return systemDefault()
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-builder-theme', theme)
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      // storage blocked
    }
  }, [theme])

  const toggle = () => setTheme((t) => (t === 'latte' ? 'mocha' : 'latte'))

  return { theme, setTheme, toggle }
}