/** A file path as it goes in an address: spaces and other unusual characters made safe. */
export const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/')

export function resolveAssetUrl(
  assetBaseUrl: string,
  brandId: string,
  file: string,
): string {
  const base = assetBaseUrl.replace(/\/$/, '')
  return `${base}/assets/brands/${brandId}/${encodePath(file)}`
}

export function resolveDecorationUrl(assetBaseUrl: string, brandId: string, file: string): string {
  const base = assetBaseUrl.replace(/\/$/, '')
  return `${base}/assets/brands/${brandId}/decorations/${file}`
}

export function resolveIconAssetUrl(
  assetBaseUrl: string,
  variant: string,
  fileName: string,
): string {
  const base = assetBaseUrl.replace(/\/$/, '')
  return `${base}/assets/icons/${variant}/${fileName}`
}

export function normalizeTelHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '')
  return digits ? `tel:${digits}` : ''
}

export function normalizeDisplayUrl(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

/** Absolute src for signature images (headshots, etc.) — not for page links. */
export function resolveImageSrc(assetBaseUrl: string, url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ''
  // Already-absolute URLs (http(s):, data:, blob:, …) pass through untouched.
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed
  const base = assetBaseUrl.replace(/\/$/, '')
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return `${base}${path}`
}

export function appendUtm(url: string, campaign: string): string {
  if (!url || !campaign) return url
  try {
    const parsed = new URL(url)
    parsed.searchParams.set('utm_source', 'email_signature')
    parsed.searchParams.set('utm_medium', 'email')
    parsed.searchParams.set('utm_campaign', campaign)
    return parsed.toString()
  } catch {
    const sep = url.includes('?') ? '&' : '?'
    return `${url}${sep}utm_source=email_signature&utm_medium=email&utm_campaign=${encodeURIComponent(campaign)}`
  }
}

export function isWebAddress(value: string): boolean {
  const trimmed = value.trim()
  if (/^(mailto|tel):/i.test(trimmed)) return true
  if (/\s/.test(trimmed)) return false
  try {
    return new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`).hostname.includes('.')
  } catch {
    return false
  }
}

/** Where a link-type custom field points, or '' when there is nothing sensible to link to. */
export function customFieldLink(field: { value: string; href?: string }): string {
  if (field.href?.trim()) return normalizeHref(field.href)
  return isWebAddress(field.value) ? normalizeHref(field.value) : ''
}

export function normalizeHref(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('mailto:') || trimmed.startsWith('tel:')) return trimmed
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}