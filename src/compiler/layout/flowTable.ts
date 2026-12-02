import { STACKED_COLUMN_PX } from '../../config/constants'
import type { CompileContext } from '../context'
import { inlineStyle, presentationTable } from '../utils/html'
import { horizontalDividerRow, verticalDividerCell } from './divider'
import { spacerCell } from './spacer'

function composeRow(ctx: CompileContext, primary: string, secondary: string): string {
  const { spacing, layout } = ctx.state
  const flow = layout.primaryFlow
  const v = layout.blockAlign

  if (flow === 'column' || flow === 'column-reverse') {
    const top = flow === 'column' ? primary : secondary
    const bottom = flow === 'column' ? secondary : primary
    const rule = horizontalDividerRow(ctx, spacing.divider)
    const gap = spacing.blockGapPx
    return `${presentationTable('width="100%"')}
      <tr><td style="${inlineStyle({ padding: `0 0 ${gap}px 0` })}">${top}</td></tr>
      ${rule}
      <tr><td style="${inlineStyle({ padding: rule ? `${gap}px 0 0 0` : '0' })}">${bottom}</td></tr>
    </table>`
  }

  const left = flow === 'row' ? primary : secondary
  const right = flow === 'row' ? secondary : primary
  const gap = spacerCell(spacing.columnGapPx)
  const rule = verticalDividerCell(ctx, spacing.divider)
  return `${presentationTable('width="100%"')}<tr>
    <td valign="${v}" style="${inlineStyle({ 'vertical-align': v })}">${left}</td>
    ${gap}
    ${rule}${rule ? gap : ''}
    <td valign="${v}" style="${inlineStyle({ 'vertical-align': v })}">${right}</td>
  </tr></table>`
}

interface ColumnLook {
  /** CSS border on the second column's left edge */
  rule?: string
  sideGap: number
  bodyGap: number
  /** narrower than usual for layouts with padding of their own */
  bodyWidth?: number
}

/**
 * Columns that sit side by side when there is room and stack when there is not. Left-aligned tables
 * wrap like floated images, which needs neither flexbox nor a style block (pasted signatures tend to
 * lose those). The vertical divider is the edge of a column, so it still reads well once stacked.
 */
export function renderStackingColumns(ctx: CompileContext, side: string, body: string, look: ColumnLook): string {
  const { rule, sideGap, bodyGap, bodyWidth = STACKED_COLUMN_PX } = look

  const column = (content: string, css: Record<string, string | undefined>, width?: number) =>
    content
      ? `<table cellpadding="0" cellspacing="0" border="0" role="presentation" align="left"${
          width ? ` width="${width}" style="width:${width}px;max-width:100%;"` : ''
        }><tr><td valign="top" style="${inlineStyle({ 'vertical-align': 'top', ...css })}">${content}</td></tr></table>`
      : ''

  // The first column carries the space below it, which only shows once the second has moved under it.
  const first = column(side, { padding: `0 ${sideGap}px ${ctx.state.spacing.blockGapPx}px 0` })
  const second = column(
    body,
    { 'border-left': rule, padding: bodyGap ? `0 0 0 ${bodyGap}px` : '0' },
    bodyWidth,
  )

  return `${presentationTable('width="100%"')}<tr><td>${first}${second}</td></tr></table>`
}

/** The columns of a flow layout, following the person's gap and divider settings. */
export function renderStackingLayout(ctx: CompileContext, logoSlot: string, bodySlot: string): string {
  const { divider, columnGapPx: gap } = ctx.state.spacing
  const rule =
    divider.visible && divider.thicknessPx > 0
      ? `${divider.thicknessPx}px ${divider.style} ${ctx.palette.divider}`
      : undefined
  return renderStackingColumns(ctx, logoSlot, bodySlot, { rule, sideGap: gap, bodyGap: rule ? gap : 0 })
}

export function wrapOuterSignature(ctx: CompileContext, inner: string): string {
  const pad = ctx.state.spacing.outerPaddingPx
  return `${presentationTable('width="600" style="max-width:600px;width:100%;"')}<tr>
    <td style="${inlineStyle({ 'font-family': ctx.fontFamily, padding: pad > 0 ? `${pad}px` : undefined })}">
      ${inner}
    </td>
  </tr></table>`
}

export function renderPrimaryLayout(ctx: CompileContext, logoSlot: string, bodySlot: string): string {
  return composeRow(ctx, logoSlot, bodySlot)
}
