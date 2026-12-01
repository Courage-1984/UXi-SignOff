export const SIGNATURE_WIDTH_PX = 600

export function previewScale(availableWidth: number): number {
  return availableWidth > 0 ? Math.min(1, availableWidth / SIGNATURE_WIDTH_PX) : 1
}
