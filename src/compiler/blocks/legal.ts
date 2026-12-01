import type { CompileContext } from '../context'
import { escapeHtml, inlineStyle, presentationTable } from '../utils/html'

export function renderLegalBlock(ctx: CompileContext): string {
  const text = ctx.state.legal.text?.trim()
  if (!text) return ''

  const { fontSizePx, showDivider } = ctx.state.legal
  const gap = ctx.state.spacing.blockGapPx

  return `${presentationTable('width="100%"')}<tr><td style="${inlineStyle({ padding: `${gap}px 0 0 0` })}">
    ${presentationTable('width="100%"')}<tr><td style="${inlineStyle({
      ...(showDivider ? { 'border-top': `1px solid ${ctx.palette.divider}`, padding: `${Math.max(gap, 4)}px 0 0 0` } : {}),
      'font-family': ctx.fontFamily,
      'font-size': `${fontSizePx}px`,
      'line-height': `${fontSizePx + 4}px`,
      color: ctx.palette.textMuted,
    })}">${escapeHtml(text).replace(/\r?\n/g, '<br />')}</td></tr></table>
  </td></tr></table>`
}
