/** Non-blocking checks for things people tend to miss before copying a signature. */
import { SOCIAL_LABELS } from '../config/socialIcons'
import type { SignatureFormState } from '../types/signature'
import { isBlockEnabled } from './blocks'

const PLACEHOLDERS = ['Your name', 'Job title', '+1 555 0100', 'email@example.com', '123 Example Street', 'A short tagline.']

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isWebAddress(value: string): boolean {
  const trimmed = value.trim()
  if (/^(mailto|tel):/i.test(trimmed)) return true
  if (/\s/.test(trimmed)) return false
  try {
    return new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`).hostname.includes('.')
  } catch {
    return false
  }
}

function visibleText(html: string): string {
  return html
    .replace(/<[^>]+>/g, '\n')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
}

export function getReadinessWarnings(state: SignatureFormState, html: string): string[] {
  const warnings: string[] = []

  const text = visibleText(html)
  const leftOver = PLACEHOLDERS.filter((p) => text.includes(p))
  if (leftOver.length) warnings.push(`Placeholder text still in the signature: ${leftOver.join(', ')}`)

  const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]!)
  if (hrefs.some((h) => /^https?:\/\/([^/?#]*\.)?example\.(com|org|net)([/?#:]|$)/i.test(h)))
    warnings.push('Some links still point to example.com.')

  const { email, website } = state.identity
  if (email.trim() && !EMAIL.test(email.trim())) warnings.push('The email address looks incomplete.')
  if (website.trim() && !isWebAddress(website)) warnings.push('The website address looks invalid.')

  if (isBlockEnabled(state.blocks, 'cta')) {
    state.cta.buttons.forEach((button, i) => {
      if (!button.enabled) return
      if (!button.label.trim() || !button.url.trim())
        warnings.push(`CTA button ${i + 1} is hidden until it has a label and a URL.`)
      else if (!isWebAddress(button.url)) warnings.push(`CTA button ${i + 1} has an invalid URL.`)
    })
  }

  if (isBlockEnabled(state.blocks, 'social')) {
    for (const key of ['linkedin', 'facebook', 'instagram', 'whatsapp', 'x', 'youtube', 'tiktok'] as const) {
      const item = state.social[key]
      if (!item.enabled) continue
      if (!item.url.trim()) warnings.push(`${SOCIAL_LABELS[key]} is hidden until it has a URL.`)
      else if (!isWebAddress(item.url)) warnings.push(`${SOCIAL_LABELS[key]} has an invalid URL.`)
    }
  }

  if (/<img[^>]+src="https?:\/\/(localhost|127\.0\.0\.1)/i.test(html))
    warnings.push('Images use localhost. Copy from the deployed site before using this in real email.')

  return warnings
}
