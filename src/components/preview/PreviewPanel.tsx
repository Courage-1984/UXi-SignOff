import type { ReactNode } from 'react'
import { useElementWidth } from '../../hooks/useElementWidth'
import { SIGNATURE_WIDTH_PX, previewScale } from '../../lib/previewScale'
import {
  PREVIEW_RENDERING_PRESETS,
  getPreviewPreset,
  type PreviewRenderingPreset,
} from '../../lib/previewRenderingPresets'
import { Tooltip } from '../ui/Tooltip'

interface PreviewPanelProps {
  html: string
  widthMode: 'desktop' | 'mobile'
  renderingPreset: PreviewRenderingPreset
  onWidthModeChange: (mode: 'desktop' | 'mobile') => void
  onRenderingPresetChange: (preset: PreviewRenderingPreset) => void
}

export function PreviewPanel({
  html,
  widthMode,
  renderingPreset,
  onWidthModeChange,
  onRenderingPresetChange,
}: PreviewPanelProps) {
  const previewWidth = widthMode === 'desktop' ? 640 : 360
  const preset = getPreviewPreset(renderingPreset)

  // Real mail apps shrink a fixed-width signature to fit the screen, so scale it to the space the
  // message body really has: the column can be narrower than the chosen preview width.
  const [slotRef, slotWidth] = useElementWidth<HTMLDivElement>(SIGNATURE_WIDTH_PX)
  const signatureScale = previewScale(slotWidth)

  return (
    <div className="flex max-w-full flex-col">
      <div className="mb-2 flex flex-wrap gap-2">
        <ToggleGroup
          label="Width"
          options={[
            { id: 'desktop', label: 'Desktop' },
            { id: 'mobile', label: 'Mobile' },
          ]}
          value={widthMode}
          onChange={(v) => onWidthModeChange(v as 'desktop' | 'mobile')}
        />
        <ToggleGroup
          label="Rendering"
          options={PREVIEW_RENDERING_PRESETS.map((p) => ({
            id: p.id,
            label: p.shortLabel,
            tooltip: p.description,
          }))}
          value={renderingPreset}
          onChange={(v) => onRenderingPresetChange(v as PreviewRenderingPreset)}
        />
      </div>
      <p className="mb-2 text-[10px] leading-snug text-ctp-subtext0">
        Approximate client dark behavior — exported HTML is unchanged. Test in real inboxes. See{' '}
        <span className="text-ctp-accent">docs/EMAIL_CLIENT_DARK_MODE.md</span>.
      </p>
      <p className="mb-2 text-[10px] text-ctp-subtext1">{preset.description}</p>

      <div className={`rounded-xl border p-4 transition-colors ${preset.surroundClass}`}>
        <div
          className={`mx-auto rounded-lg ${preset.messageShellClass}`}
          style={{ width: previewWidth, maxWidth: '100%' }}
        >
          <div className={`border-b px-4 py-3 text-xs ${preset.headerRowClass}`}>
            <p>
              <span className={`font-medium ${preset.headerLabelClass}`}>From:</span> you@company.com
            </p>
            <p>
              <span className={`font-medium ${preset.headerLabelClass}`}>Subject:</span> Quick follow-up
            </p>
          </div>
          <div className={`px-4 py-3 text-sm ${preset.bodyTextClass}`}>
            <p className="mb-4">Hi there — thanks for your time today. Looking forward to next steps.</p>
            <div ref={slotRef} className="overflow-hidden">
              <div
                data-testid="signature-preview"
                className={preset.signatureWrapperClass}
                style={{ ...preset.signatureInlineStyle, width: SIGNATURE_WIDTH_PX, zoom: signatureScale }}
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ToggleGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { id: string; label: string; tooltip?: string }[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <InlineFieldset legend={label}>
      {options.map((o) => {
        const btn = (
          <button
            type="button"
            onClick={() => onChange(o.id)}
            aria-pressed={value === o.id}
            aria-label={o.tooltip ?? o.label}
            className={`rounded-md px-2 py-1 text-[11px] font-medium ${
              value === o.id
                ? 'bg-indigo-600 text-white'
                : 'bg-ctp-base text-ctp-text ring-1 ring-ctp-surface1'
            }`}
          >
            {o.label}
          </button>
        )
        return (
          <span key={o.id} className="inline-flex">
            {o.tooltip ? <Tooltip content={o.tooltip}>{btn}</Tooltip> : btn}
          </span>
        )
      })}
    </InlineFieldset>
  )
}

function InlineFieldset({
  legend,
  children,
}: {
  legend: string
  children: ReactNode
}) {
  return (
    <fieldset className="flex items-center gap-2">
      <span className="text-[11px] text-ctp-subtext0">{legend}</span>
      <div className="flex flex-wrap gap-1">{children}</div>
    </fieldset>
  )
}