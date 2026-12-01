import { describe, expect, it } from 'vitest'
import { MIN_HEIGHT_FIT_SCALE, fitScale, previewScale } from '../previewScale'

describe('preview scale', () => {
  it('never enlarges, and shrinks to the width', () => {
    expect(previewScale(900)).toBe(1)
    expect(previewScale(300)).toBe(0.5)
    expect(previewScale(0)).toBe(1)
  })

  it('also shrinks to the height', () => {
    expect(fitScale(800, 300, 400)).toBe(0.75)
    expect(fitScale(800, 900, 400)).toBe(1)
    expect(fitScale(450, 400, 400)).toBe(0.75)
  })

  it('stops shrinking for height while still readable', () => {
    expect(fitScale(800, 100, 900)).toBe(MIN_HEIGHT_FIT_SCALE)
    expect(fitScale(800, -50, 900)).toBe(MIN_HEIGHT_FIT_SCALE)
  })

  it('always fits the width, even below that floor', () => {
    expect(fitScale(240, 100, 900)).toBe(0.4)
  })

  it('falls back to the width before the signature has a height', () => {
    expect(fitScale(300, 500, 0)).toBe(0.5)
  })
})
