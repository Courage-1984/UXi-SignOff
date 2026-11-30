import { describe, expect, it } from 'vitest'
import { resolveImageSrc } from '../../compiler/utils/urls'

describe('resolveImageSrc', () => {
  const base = 'https://example.github.io/UXi-SignOff'

  it('passes through absolute https URLs', () => {
    expect(resolveImageSrc(base, 'https://cdn.example.com/photo.png')).toBe('https://cdn.example.com/photo.png')
  })

  it('resolves site-relative paths against asset base', () => {
    expect(resolveImageSrc(base, '/assets/qa/headshot-square.png')).toBe(
      'https://example.github.io/UXi-SignOff/assets/qa/headshot-square.png',
    )
  })

  it('resolves gif paths', () => {
    expect(resolveImageSrc(base, 'https://cdn.example.com/anim.gif')).toBe('https://cdn.example.com/anim.gif')
    expect(resolveImageSrc(base, '/assets/qa/anim.gif')).toContain('.gif')
  })

  it('passes through data URIs untouched', () => {
    const dataUri = 'data:image/svg+xml,%3Csvg%3E%3C%2Fsvg%3E'
    expect(resolveImageSrc(base, dataUri)).toBe(dataUri)
  })
})