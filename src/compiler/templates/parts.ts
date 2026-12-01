/** Small table building blocks shared by the layouts. Email apps need tables and inline styles. */
import type { BlockId } from '../../types/signature'
import { hasBlock, onlyBlocks, renderEnabledBlocks } from '../blocks'
import { renderIdentityBlock, type IdentityOptions } from '../blocks/identity'
import type { CompileContext } from '../context'
import { inlineStyle, presentationTable } from '../utils/html'

export const HAIRLINE = '#e2e5ea'

export const table = (rows: string, attrs = 'width="100%"') => `${presentationTable(attrs)}${rows}</table>`

type Css = Record<string, string | number | undefined>

export const cell = (content: string, css: Css = {}, attrs = 'valign="top"') =>
  `<td ${attrs} style="${inlineStyle({ 'vertical-align': 'top', ...css })}">${content}</td>`

/** A filled cell. bgcolor is what classic Outlook reads. */
export const filled = (colour: string, content: string, css: Css = {}, attrs = 'valign="top"') =>
  cell(content, { 'background-color': colour, ...css }, `${attrs} bgcolor="${colour}"`)

/** Each non-empty part on its own row. */
export const stack = (...parts: string[]) =>
  table(
    parts
      .filter(Boolean)
      .map((part) => `<tr><td>${part}</td></tr>`)
      .join(''),
  )

export const centred = (content: string) => (content ? table(`<tr><td align="center">${content}</td></tr>`) : '')

const stripCell = (colour: string, height: number, width = '') =>
  `<td${width ? ` width="${width}"` : ''} height="${height}" bgcolor="${colour}" style="${inlineStyle({
    'background-color': colour,
    height: `${height}px`,
    'font-size': '0',
    'line-height': '0',
  })}">&nbsp;</td>`

/** A solid bar across the signature. */
export const bar = (colour: string, height: number) => table(`<tr>${stripCell(colour, height)}</tr>`)

export const twoToneBar = (first: string, second: string, height: number) =>
  table(`<tr>${stripCell(first, height, '72%')}${stripCell(second, height, '28%')}</tr>`)

export const shortBar = (colour: string, width: number, height: number, align: 'left' | 'center') =>
  table(`<tr>${stripCell(colour, height, String(width))}</tr>`, `width="${width}" align="${align}"`)

export const gap = (height: number) =>
  table(
    `<tr><td height="${height}" style="${inlineStyle({ height: `${height}px`, 'font-size': '0', 'line-height': '0' })}">&nbsp;</td></tr>`,
  )

/** A horizontal line with space above it. */
export const rule = (colour: string, pad = 8) =>
  table(
    `<tr><td height="${pad}" style="${inlineStyle({
      height: `${pad}px`,
      'border-bottom': `1px solid ${colour}`,
      'font-size': '0',
      'line-height': '0',
    })}">&nbsp;</td></tr>`,
  )

export const blocks = (ctx: CompileContext, ...ids: BlockId[]) => renderEnabledBlocks(onlyBlocks(ctx, ...ids))

export const identity = (ctx: CompileContext, options?: IdentityOptions) =>
  hasBlock(ctx, 'identity') ? renderIdentityBlock(ctx, options) : ''

/** Buttons and social links. */
export const actions = (ctx: CompileContext) => blocks(ctx, 'cta', 'social')

/** The full-width blocks that close every signature. */
export const tail = (ctx: CompileContext) => blocks(ctx, 'banner', 'legal')

/** Content on the left, with a logo (or anything narrow) on the right. */
export const splitRight = (left: string, right: string, valign: 'top' | 'middle' | 'bottom' = 'top') =>
  right
    ? table(
        `<tr>${cell(left, { 'vertical-align': valign }, `valign="${valign}"`)}${cell(
          right,
          { 'vertical-align': valign, padding: '0 0 0 16px' },
          `valign="${valign}" align="right"`,
        )}</tr>`,
      )
    : left
