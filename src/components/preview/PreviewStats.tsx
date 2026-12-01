import { useState } from 'react'
import { SHELL_QUERY, STACK_QUERY } from '../../lib/layoutQueries'

const GMAIL_SIGNATURE_LIMIT = 10_000

/** The list starts folded where it would push the signature off screen. */
function roomForWarnings() {
  const matches = (query: string) => window.matchMedia(query).matches
  return !matches(SHELL_QUERY) || (!matches(STACK_QUERY) && window.innerHeight >= 860)
}

interface Props {
  html: string
  warnings: string[]
}

export function PreviewStats({ html, warnings }: Props) {
  const [open, setOpen] = useState(roomForWarnings)
  const length = html.length
  const over = length > GMAIL_SIGNATURE_LIMIT
  const color = over ? 'text-ctp-red' : length > GMAIL_SIGNATURE_LIMIT * 0.9 ? 'text-ctp-yellow' : 'text-ctp-green'

  return (
    <div className="mb-2 shrink-0 rounded-lg border border-ctp-surface0 bg-ctp-mantle p-2 text-xs text-ctp-text short:py-1.5">
      <p>
        HTML size: <span className={`font-medium ${color}`}>{length.toLocaleString('en-US')}</span> of{' '}
        {GMAIL_SIGNATURE_LIMIT.toLocaleString('en-US')} characters (Gmail signature limit)
        {over && '. Too long for Gmail settings.'}
      </p>
      {warnings.length > 0 && (
        <details className="mt-1" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary className="cursor-pointer font-medium">Check before copying ({warnings.length})</summary>
          <ul className="list-inside list-disc text-ctp-subtext1">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
