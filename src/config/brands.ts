import brandsJson from './brands.json'
import discovered from './brandAssets.generated.json'
import type { BrandBanner, BrandConfig, BrandLogo, BrandPhoto } from '../types/brand'

interface Found {
  logos?: BrandLogo[]
  banners?: BrandBanner[]
  photos?: BrandPhoto[]
}

/**
 * What is written in brands.json, followed by whatever scripts/sync-brand-assets.mjs found in the
 * brand's folders. Written entries come first, so they stay the defaults.
 */
function withFoundAssets(brand: BrandConfig): BrandConfig {
  const found = (discovered as Record<string, Found>)[brand.id]
  if (!found) return brand
  return {
    ...brand,
    logos: [...brand.logos, ...(found.logos ?? [])],
    banners: [...brand.banners, ...(found.banners ?? [])],
    photos: found.photos ?? [],
  }
}

export const brands = (brandsJson as BrandConfig[]).map(withFoundAssets)

export function getBrandById(id: string): BrandConfig | undefined {
  return brands.find((b) => b.id === id)
}

export const DEFAULT_BRAND_ID = 'uxi-creative'
