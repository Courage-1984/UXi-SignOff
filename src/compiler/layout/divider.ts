import type { CompileContext } from '../context'
import { inlineStyle } from '../utils/html'
import type { DividerSettings } from '../../types/signature'

export function verticalDividerCell(ctx: CompileContext, settings: DividerSettings): string {
  if (!settings.visible || settings.thicknessPx <= 0) return ''
  return `<td width="${settings.thicknessPx}" style="${inlineStyle({
    width: `${settings.thicknessPx}px`,
    'border-left': `${settings.thicknessPx}px ${settings.style} ${ctx.palette.divider}`,
    'font-size': '0',
    'line-height': '0',
  })}">&nbsp;</td>`
}

export function horizontalDividerRow(ctx: CompileContext, settings: DividerSettings): string {
  if (!settings.visible || settings.thicknessPx <= 0) return ''
  return `<tr><td style="${inlineStyle({
    'border-top': `${settings.thicknessPx}px ${settings.style} ${ctx.palette.divider}`,
    'font-size': '0',
    'line-height': '0',
    height: '0',
  })}">&nbsp;</td></tr>`
}
