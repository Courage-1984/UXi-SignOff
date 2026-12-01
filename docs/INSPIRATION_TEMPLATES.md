# Inspiration layout templates

Five **layout-only** templates approximate common high-design email signatures. They do not change your brand when selected.

**Switching any template** (core or inspiration) reapplies that template’s full preset: layout, spacing, padding/density, which blocks are on or off, banner selection, headshot on/off, social presentation (icons vs text), CTA layout, and related legal/divider options. Your **identity text**, **custom fields**, social URLs, and CTA labels/URLs are kept.

## What each template shows

| Template | Optional brand artwork (`decorations`) | Notes |
|----------|----------------------------------------|-------|
| `panel-split` | `panelLeft`, `contactIcons` | Coloured identity panel beside the logo and website. Social, banner and legal sit below. |
| `headshot-affiliate` | none | Headshot, `w:` / `e:` / `m:` contacts, social, banner. |
| `logo-promo-stack` | none | Logo beside identity, banner below. Department and tagline are not shown. |
| `conference-hero` | `hero` | Without hero art, the chosen banner is used as the hero. With it, the banner shows lower down. |
| `partner-showcase` | `sideAccent`, `partnerStrip` | Optional side art and partner logo strip. |

None of the current brands supply decoration artwork, so these templates use their plain form.

## Custom brands: `decorations` in `brands.json`

```json
"decorations": {
  "panelLeft": "panel-left.png",
  "hero": "conference-hero.png",
  "sideAccent": "side-accent.png",
  "partnerStrip": "partner-strip.png",
  "contactIcons": { "role": "icon-role.png", "phone": "icon-phone.png" }
}
```

Files live under `public/assets/brands/<brand-id>/decorations/`.

## Fidelity notes

| Visual | Implementation |
|--------|----------------|
| Curved panels, trophies, gradients | Flat PNG (`background` on `<td>` or `<img>`) |
| Prefix contacts `w:` / `e:` / `m:` | HTML in `headshot-affiliate` |
| Partner logo row | `partnerStrip` PNG (v1) |
| Name color / panel text | Template-driven identity variant |