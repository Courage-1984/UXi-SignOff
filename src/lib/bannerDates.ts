import type { BrandBanner } from '../types/brand'

/** The date where the person is, as YYYY-MM-DD, so that it compares with `endsOn` as text. */
function localDate(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

/** A banner still counts on its last day. */
export const isBannerEnded = (banner: BrandBanner, today: Date) =>
  banner.endsOn !== undefined && localDate(today) > banner.endsOn

/** "2026-09-25" as "25 September 2026". */
export function formatEndDate(endsOn: string): string {
  return new Date(`${endsOn}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
