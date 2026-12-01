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

export function wrapOuterSignature(ctx: CompileContext, inner: string): string {
  const pad = ctx.state.spacing.outerPaddingPx
  return `${presentationTable('width="600" style="max-width:600px;width:100%;"')}<tr>
    <td style="${inlineStyle({ 'font-family': ctx.fontFamily, padding: pad > 0 ? `${pad}px` : undefined })}">
      ${inner}
    </td>
  </tr></table>`
}

export function renderPrimaryLayout(
  ctx: CompileContext,
  logoSlot: string,
  bodySlot: string,
  options?: { accentSidebarBorder?: boolean },
): string {
  const body = options?.accentSidebarBorder
    ? `${presentationTable('width="100%"')}<tr><td style="${inlineStyle({
        'border-left': `4px solid ${ctx.palette.accent}`,
        'padding-left': '12px',
      })}">${bodySlot}</td></tr></table>`
    : bodySlot
  return composeRow(ctx, logoSlot, body)
}
