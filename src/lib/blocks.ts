import type { BlockConfig, BlockId } from '../types/signature'

export function isBlockEnabled(blocks: BlockConfig[], id: BlockId): boolean {
  return blocks.find((b) => b.id === id)?.enabled ?? true
}

export function withBlockEnabled(blocks: BlockConfig[], id: BlockId, enabled: boolean): BlockConfig[] {
  return blocks.map((b) => (b.id === id ? { ...b, enabled } : b))
}
