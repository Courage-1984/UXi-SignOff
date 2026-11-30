import { useMemo } from 'react'
import type { SignatureFormState, TemplateId } from '../../types/signature'
import { getTemplatePreviewHtml, type TemplatePreviewBrandContext } from '../../lib/templatePreview'

const PREVIEW_SCALE = 0.36
const SIGNATURE_WIDTH_PX = 600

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

  return (
    <div
      className="relative h-32 overflow-hidden border-b border-ctp-surface0 bg-[#eceff4]"
      aria-hidden
    >
      <div
        className="pointer-events-none absolute left-2 top-2 bg-white shadow-sm"
        style={{
          width: SIGNATURE_WIDTH_PX,
          transform: `scale(${PREVIEW_SCALE})`,
          transformOrigin: 'top left',
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <span className="sr-only">Layout preview for {label}</span>
    </div>
  )
}