import { useMemo } from 'react'
import type { SignatureFormState, TemplateId } from '../../types/signature'
import { useElementWidth } from '../../hooks/useElementWidth'
import { SIGNATURE_WIDTH_PX } from '../../lib/previewScale'
import { getTemplatePreviewHtml, type TemplatePreviewBrandContext } from '../../lib/templatePreview'

const INSET_PX = 8

interface TemplatePreviewFrameProps {
  templateId: TemplateId
  label: string
  brandContext: TemplatePreviewBrandContext
}

function paletteKey(ctx: SignatureFormState['paletteOverride']): string {
  return `${ctx.enabled}:${JSON.stringify(ctx.palette ?? {})}`
}

export function TemplatePreviewFrame({ templateId, label, brandContext }: TemplatePreviewFrameProps) {
  const html = useMemo(
    () => getTemplatePreviewHtml(templateId, brandContext),
    [templateId, brandContext.brandId, brandContext.logoId, paletteKey(brandContext.paletteOverride)],
  )

  // Scale the 600px signature to the card, so its right-hand side is never cut off.
  const [frameRef, frameWidth] = useElementWidth<HTMLDivElement>()
  const scale = Math.max(0, frameWidth - INSET_PX * 2) / SIGNATURE_WIDTH_PX

  return (
    <div
      ref={frameRef}
      className="relative h-32 overflow-hidden border-b border-ctp-surface0 bg-[#eceff4]"
      aria-hidden
    >
      <div
        className="pointer-events-none absolute left-2 top-2 bg-white shadow-sm"
        style={{
          width: SIGNATURE_WIDTH_PX,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <span className="sr-only">Layout preview for {label}</span>
    </div>
  )
}