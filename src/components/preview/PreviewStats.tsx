const GMAIL_SIGNATURE_LIMIT = 10_000

interface Props {
  html: string
  warnings: string[]
}

export function PreviewStats({ html, warnings }: Props) {
  const length = html.length
  const over = length > GMAIL_SIGNATURE_LIMIT
  const color = over ? 'text-ctp-red' : length > GMAIL_SIGNATURE_LIMIT * 0.9 ? 'text-ctp-yellow' : 'text-ctp-green'

  return (
    <div className="mb-2 rounded-lg border border-ctp-surface0 bg-ctp-mantle p-2 text-xs text-ctp-text">
      <p>
        HTML size: <span className={`font-medium ${color}`}>{length.toLocaleString('en-US')}</span> of{' '}
        {GMAIL_SIGNATURE_LIMIT.toLocaleString('en-US')} characters (Gmail signature limit)
        {over && '. Too long for Gmail settings.'}
      </p>
      {warnings.length > 0 && (
        <div className="mt-1">
          <p className="font-medium">Check before copying:</p>
          <ul className="list-inside list-disc text-ctp-subtext1">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
