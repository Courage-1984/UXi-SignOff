import type { ReactNode } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { usePreviewScale } from '../../hooks/usePreviewScale'
import { SHELL_QUERY } from '../../lib/layoutQueries'
import { SIGNATURE_WIDTH_PX } from '../../lib/previewScale'
import {
  PREVIEW_RENDERING_PRESETS,
  getPreviewPreset,
  type PreviewRenderingPreset,
} from '../../lib/previewRenderingPresets'
import { Tooltip } from '../ui/Tooltip'

interface PreviewPanelProps {
  html: string
  /** the signature stacks its columns when narrow, so the mobile preview must not just shrink it */
  stacks: boolean
  widthMode: 'desktop' | 'mobile'
  renderingPreset: PreviewRenderingPreset
  onWidthModeChange: (mode: 'desktop' | 'mobile') => void
  onRenderingPresetChange: (preset: PreviewRenderingPreset) => void
}

export function PreviewPanel({
  html,
  stacks,
  widthMode,
  renderingPreset,
  onWidthModeChange,
  onRenderingPresetChange,
}: PreviewPanelProps) {
  const previewWidth = widthMode === 'desktop' ? 640 : 360
  const preset = getPreviewPreset(renderingPreset)

  // Real mail apps shrink a fixed-width signature to fit the screen, so scale it to the space the
  // message body really has. On full-screen layouts, also shrink it so all of it is on screen.
  const fitHeight = useMediaQuery(SHELL_QUERY)
  const fluid = stacks && widthMode === 'mobile'
  const { frameRef, messageRef, slotRef, signatureRef, scale } = usePreviewScale(fitHeight, fluid)

  return (
    <div className="flex max-w-full flex-col shell:min-h-0 shell:flex-1">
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
        {preset.description} Approximate only, so test in real inboxes.
      </p>

      <div
        ref={frameRef}
        className={`rounded-xl border p-4 transition-colors short:p-2 shell:min-h-40 shell:flex-1 shell:overflow-y-auto shell:[scrollbar-gutter:stable] ${preset.surroundClass}`}
      >
        <div
          ref={messageRef}
          className={`mx-auto rounded-lg ${preset.messageShellClass}`}
          style={{ width: previewWidth, maxWidth: '100%' }}
        >
          <div className={`flex flex-wrap items-end gap-x-4 border-b px-4 py-3 text-xs short:py-1.5 ${preset.headerRowClass}`}>
            <div className="short:flex short:flex-wrap short:gap-x-4">
              <p>
                <span className={`font-medium ${preset.headerLabelClass}`}>From:</span> you@company.com
              </p>
              <p>
                <span className={`font-medium ${preset.headerLabelClass}`}>Subject:</span> Quick follow-up
              </p>
            </div>
            {scale < 0.995 && (
              <p className="ml-auto text-[10px]" data-testid="preview-zoom">
                Shown at {Math.round(scale * 100)}%
              </p>
            )}
          </div>
          <div className={`px-4 py-3 text-sm short:py-2 ${preset.bodyTextClass}`}>
            <p className="mb-4 short:hidden">Hi there — thanks for your time today. Looking forward to next steps.</p>
            <div ref={slotRef} className="overflow-hidden">
              <div
                ref={signatureRef}
                data-testid="signature-preview"
                className={preset.signatureWrapperClass}
                style={{ ...preset.signatureInlineStyle, width: fluid ? '100%' : SIGNATURE_WIDTH_PX, zoom: scale }}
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