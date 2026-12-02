export interface BrandPalette {
  primary: string
  accent: string
  divider: string
  textPrimary: string
  textMuted: string
  buttonBg: string
  buttonText: string
}

export interface BrandLogo {
  id: string
  label: string
  file: string
  width: number
  height: number
  naturalWidth: number
  naturalHeight: number
  alt: string
  /** The image includes its own background, so no backing cell goes behind it. */
  hasBackground?: boolean
}

export interface BrandPhoto {
  id: string
  label: string
  file: string
  alt: string
}

/** Details a file name cannot carry, for a file found in the brand's folder. */
export interface AssetOverride {
  ignore?: boolean
  label?: string
  alt?: string
  defaultUrl?: string
  endsOn?: string
  hasBackground?: boolean
}

export interface BrandBanner {
  id: string
  label: string
  file: string
  width: number
  height?: number
  defaultUrl: string
  alt: string
  /** Last day of the campaign, YYYY-MM-DD. After it, templates no longer pick the banner. */
  endsOn?: string
}

export interface BrandDefaults {
  website: string
  address: string
  tagline: string
  social: {
    linkedin?: string
    facebook?: string
    instagram?: string
    whatsapp?: string
    x?: string
    youtube?: string
  }
  ctas: Array<{ label: string; url: string }>
  headshot?: { url: string; alt: string }
}

export interface BrandLegalDisclaimer {
  text: string
  locked: boolean
}

export interface BrandLogoBacking {
  enabled: boolean
  color: string
  padding?: string
}

export interface BrandDecorations {
  panelLeft?: string
  hero?: string
  sideAccent?: string
  partnerStrip?: string
  contactIcons?: { role?: string; phone?: string }
}

export interface BrandConfig {
  id: string
  name: string
  palette: BrandPalette
  fontFamily: string
  logos: BrandLogo[]
  banners: BrandBanner[]
  defaults: BrandDefaults
  legalDisclaimer: BrandLegalDisclaimer
  logoBacking?: BrandLogoBacking
  decorations?: BrandDecorations
  /** Photos found in the brand's people folder, offered for the headshot. */
  photos?: BrandPhoto[]
  /** Settings for files found in the folders, keyed by path inside the brand folder. */
  assetOverrides?: Record<string, AssetOverride>
}