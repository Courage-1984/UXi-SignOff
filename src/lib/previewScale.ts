export const SIGNATURE_WIDTH_PX = 600

/** Shrinking a tall signature further than this makes it unreadable, so the preview scrolls instead. */
export const MIN_HEIGHT_FIT_SCALE = 0.55

export function previewScale(availableWidth: number): number {
  return availableWidth > 0 ? Math.min(1, availableWidth / SIGNATURE_WIDTH_PX) : 1
}

/** Scale that fits the width and, where possible, the height too. */
export function fitScale(availableWidth: number, availableHeight: number, naturalHeight: number): number {
  const widthScale = previewScale(availableWidth)
  if (naturalHeight <= 0) return widthScale
  const heightScale = Math.max(MIN_HEIGHT_FIT_SCALE, availableHeight / naturalHeight)
  // rounded down so that sub-pixel differences between measurements cannot make the scale flicker
  return Math.floor(Math.min(widthScale, heightScale) * 1000) / 1000
}
