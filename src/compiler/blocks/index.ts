import type { BlockId } from '../../types/signature'
import type { CompileContext } from '../context'
import { renderBannerBlock } from './banner'
import { renderCtaBlock } from './cta'
import { renderIdentityBlock } from './identity'
import { renderLegalBlock } from './legal'
import { renderSocialBlock } from './social'

const RENDERERS: Record<BlockId, (ctx: CompileContext) => string> = {
  identity: (ctx) => renderIdentityBlock(ctx),
  cta: renderCtaBlock,
  social: renderSocialBlock,
  banner: renderBannerBlock,
  legal: renderLegalBlock,
}

/** Every block after identity adds its own `blockGapPx` top padding, so no spacers go between them. */
export function renderEnabledBlocks(ctx: CompileContext): string {
  return ctx.state.blocks
    .filter((b) => b.enabled)
    .map((b) => RENDERERS[b.id](ctx))
    .join('')
}

function withBlocks(ctx: CompileContext, keep: (id: BlockId) => boolean): CompileContext {
  return { ...ctx, state: { ...ctx.state, blocks: ctx.state.blocks.filter((b) => keep(b.id)) } }
}

export const onlyBlocks = (ctx: CompileContext, ...ids: BlockId[]) => withBlocks(ctx, (id) => ids.includes(id))

export const withoutBlocks = (ctx: CompileContext, ...ids: BlockId[]) => withBlocks(ctx, (id) => !ids.includes(id))

export const hasBlock = (ctx: CompileContext, id: BlockId) => ctx.state.blocks.some((b) => b.id === id && b.enabled)
