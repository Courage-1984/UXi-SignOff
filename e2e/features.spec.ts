/** Drives every builder control and checks the signature actually changes. */
import { expect, test as base, type Page } from '@playwright/test'

const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
      page.on('pageerror', (e) => problems.push(e.message))
      page.on('response', (r) => {
        // some tests deliberately point at an image that does not exist
        if (r.status() >= 400 && !r.url().includes('/assets/qa/')) problems.push(`${r.status()} ${r.url()}`)
      })
      await use(problems)
      expect(problems, problems.join('\n')).toEqual([])
    },
    { auto: true },
  ],
})

const signature = (page: Page) => page.getByTestId('signature-preview')
const html = (page: Page) => signature(page).innerHTML()
const toast = (page: Page) => page.getByRole('status')
const section = (page: Page, title: string) =>
  page.locator('details', { has: page.locator('summary', { hasText: new RegExp(`^${title}$`) }) })
const pickTemplate = (page: Page, id: string) => page.locator(`label:has(input[value="${id}"])`).click()
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText())
const headerButton = (page: Page, name: RegExp) => page.locator('header').getByRole('button', { name })

/** Runs an action and asserts the compiled signature is different afterwards. */
async function changes(page: Page, what: string, action: () => Promise<unknown>) {
  const before = await html(page)
  await action()
  await expect.poll(() => html(page), { message: `${what} should change the signature` }).not.toBe(before)
}

test.beforeEach(async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  page.on('dialog', (d) => d.accept())
  await page.goto('/')
  await page.getByRole('button', { name: 'Expand all' }).click()
})

test('every identity field reaches the signature', async ({ page }) => {
  for (const label of ['Full name', 'Job title', 'Department', 'Mobile', 'Email', 'Website', 'Address', 'Tagline']) {
    const value = label === 'Email' ? 'zed@zed.test' : label === 'Website' ? 'zed-site.test' : `Zed ${label}`
    await section(page, 'Identity & contact').getByLabel(label, { exact: true }).fill(value)
    await expect(signature(page)).toContainText(value)
  }
})

test('brand switching swaps logo, legal text and links', async ({ page }) => {
  await page.getByLabel('Active brand').selectOption('amc')
  await expect(signature(page).locator('img[src*="/brands/amc/"]').first()).toBeVisible()
  await expect(signature(page)).not.toContainText('Design that delivers')
  await page.getByLabel('Active brand').selectOption('partner-alpha')
  await expect(signature(page)).toContainText('Partner Alpha (Pty) Ltd')
})

test('logo controls', async ({ page }) => {
  await page.getByLabel('Active brand').selectOption('amc')
  await page.getByRole('button', { name: 'Expand all' }).click()
  const logo = section(page, 'Logo & headshot')
  await changes(page, 'logo asset', () => logo.getByLabel('Logo asset').selectOption('vertical'))
  // a tall logo gets the height it needs
  await expect(signature(page).locator('img[src*="vertical-dark"]')).toHaveAttribute('height', '120')
  await changes(page, 'max width', () => logo.getByLabel(/Max width/).fill('60'))
  await changes(page, 'max height', () => logo.getByLabel(/Max height/).fill('50'))
  // this logo has its own background, so there is no backing to choose
  await expect(logo.getByLabel('Dark mode backing')).toHaveCount(0)
  await expect(logo.getByText('This logo includes its own background')).toBeVisible()
  await changes(page, 'alt text', () => logo.getByLabel('Logo alt text').fill('Zed logo alt'))
  await changes(page, 'custom URL', () => logo.getByLabel(/Custom logo URL/).fill('/assets/qa/headshot-square.png'))
  await changes(page, 'backing', () => logo.getByLabel('Dark mode backing').selectOption('white-card'))
  await expect(signature(page).locator('img[alt="Zed logo alt"]')).not.toHaveAttribute('height', /./)
})

test('CTA controls, including alignment', async ({ page }) => {
  const cta = section(page, 'CTA buttons')
  const left = async () => (await signature(page).getByRole('link', { name: 'Book a Meeting' }).boundingBox())!.x
  const start = await left()
  await cta.getByLabel('Align').selectOption('right')
  expect(await left()).toBeGreaterThan(start + 50)
  await cta.getByLabel('Align').selectOption('center')
  expect(await left()).toBeGreaterThan(start + 20)
  await changes(page, 'direction', () => cta.getByLabel('Direction').selectOption('column'))
  await changes(page, 'label', () => cta.getByLabel('Label').first().fill('Zed CTA'))
  await changes(page, 'second button', () => cta.getByLabel('Enable button 2').uncheck())
  await changes(page, 'hide block', () => cta.getByLabel('Show in signature').uncheck())
  await expect(signature(page)).not.toContainText('Zed CTA')
})

test('CTA, social, banner and legal toggles work in every template', async ({ page }) => {
  test.setTimeout(120_000)
  const ids = await page.locator('input[name="template"]').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))
  expect(ids).toHaveLength(23)
  for (const id of ids) {
    await pickTemplate(page, id)
    for (const title of ['CTA buttons', 'Social links', 'Legal disclaimer']) {
      const box = section(page, title).getByLabel('Show in signature')
      await changes(page, `${id}: ${title}`, () => box.click())
      await changes(page, `${id}: ${title} back`, () => box.click())
    }
    const banner = section(page, 'Campaign banner').getByRole('combobox')
    await banner.selectOption('none')
    await changes(page, `${id}: banner`, () => banner.selectOption('campaign-a'))
  }
})

test('social controls, including alignment', async ({ page }) => {
  const social = section(page, 'Social links')
  const left = async () => (await signature(page).locator('img[src*="linkedin"]').boundingBox())!.x
  const start = await left()
  await social.getByLabel('Align').selectOption('right')
  expect(await left()).toBeGreaterThan(start + 50)
  await changes(page, 'icon style', () => social.getByLabel('Icon style').selectOption('monochrome'))
  await changes(page, 'direction', () => social.getByLabel('Direction').selectOption('column'))
  await changes(page, 'display mode', () => social.getByLabel('Display mode').selectOption('text'))
  await changes(page, 'separator', () => social.getByLabel('Separator').selectOption('bullet'))
  await social.getByLabel('YouTube', { exact: true }).check()
  await changes(page, 'network URL', () => social.getByLabel('YouTube URL').fill('https://youtube.com/@zed'))
  await expect(signature(page)).toContainText('YouTube')
})

test('custom fields: add, edit, reorder, hide and remove', async ({ page }) => {
  const custom = section(page, 'Custom fields')
  await custom.getByRole('button', { name: '+ Pronouns' }).click()
  await custom.getByRole('button', { name: '+ Landline' }).click()
  await custom.getByLabel('Field value').nth(0).fill('they/them')
  await custom.getByLabel('Field value').nth(1).fill('011 000 0000')
  const order = async () => (await signature(page).innerText()).indexOf('Pronouns') - (await signature(page).innerText()).indexOf('Landline')
  expect(await order()).toBeLessThan(0)
  await expect(custom.getByRole('button', { name: 'Move field up' }).first()).toBeDisabled()
  await custom.getByRole('button', { name: 'Move field down' }).first().click()
  expect(await order()).toBeGreaterThan(0)
  await custom.getByLabel('Show').first().uncheck()
  await expect(signature(page)).not.toContainText('011 000 0000')
  await custom.getByRole('button', { name: 'Remove' }).last().click()
  await expect(signature(page)).not.toContainText('they/them')
})

test('legal controls', async ({ page }) => {
  const legal = section(page, 'Legal disclaimer')
  await expect(legal.getByLabel('Disclaimer text')).toBeDisabled()
  await legal.getByLabel('Unlock to edit').check()
  await changes(page, 'text', () => legal.getByLabel('Disclaimer text').fill('Zed legal'))
  await changes(page, 'font size', () => legal.getByLabel('Font size').selectOption('12'))
  await changes(page, 'divider', () => legal.getByLabel('Top divider line').check())
  await expect(signature(page).getByText('Zed legal')).toHaveCSS('border-top-style', 'solid')
  await changes(page, 'reset text', () => legal.getByRole('button', { name: /Reset disclaimer/ }).click())
})

test('layout and spacing controls', async ({ page }) => {
  const layout = section(page, 'Layout & spacing')
  await changes(page, 'vertical align', () => layout.getByLabel('Vertical align').selectOption('middle'))
  await changes(page, 'column gap', () => layout.getByLabel(/Column gap/).fill('30'))
  await changes(page, 'block gap', () => layout.getByLabel(/Block gap/).fill('20'))
  await changes(page, 'divider thickness', () => layout.getByLabel(/Divider thickness/).fill('1'))
  await changes(page, 'divider style', () => layout.getByLabel('Divider style').selectOption('dashed'))
  await changes(page, 'divider off', () => layout.getByLabel(/Show divider/).uncheck())
  await changes(page, 'density', () => layout.getByRole('button', { name: 'airy' }).click())
  for (const flow of ['row-reverse', 'column', 'column-reverse']) {
    await changes(page, flow, () => layout.getByLabel('Flow direction').selectOption(flow))
  }
  await expect(layout.getByLabel(/Column gap/)).toHaveCount(0)

  // outer padding really pads, and the font survives
  const cell = signature(page).locator('td').first()
  await layout.getByLabel(/Outer padding/).fill('20')
  await expect(cell).toHaveCSS('padding-left', '20px')
  await expect(cell).toHaveCSS('font-family', /Segoe UI/)

  await pickTemplate(page, 'panel-split')
  await expect(layout.getByLabel('Flow direction')).toHaveCount(0)
  await expect(layout.getByText(/fixed arrangement/)).toBeVisible()
})

test('custom banner and UTM parameters', async ({ page }) => {
  const banner = section(page, 'Campaign banner')
  await banner.getByRole('combobox').selectOption('campaign-b')
  await expect(signature(page).locator('a[href*="utm_campaign=uxi-creative"]')).toHaveCount(1)
  await banner.getByLabel('Append UTM parameters').uncheck()
  await expect(signature(page).locator('a[href*="utm_"]')).toHaveCount(0)
  await banner.getByLabel('Destination URL').fill('https://zed.test/landing')
  await expect(signature(page).locator('a[href="https://zed.test/landing"]')).toHaveCount(1)
})

test('alt text for logo, banner and headshot can be typed in every template', async ({ page }) => {
  const logoSection = section(page, 'Logo & headshot')
  const bannerSection = section(page, 'Campaign banner')
  const ids = await page.locator('input[name="template"]').evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value))
  for (const id of ids) {
    await pickTemplate(page, id)
    await bannerSection.getByRole('combobox').selectOption('campaign-a')
    await bannerSection.getByLabel('Banner alt text').fill(`Banner words ${id}`)
    await expect(signature(page).locator(`img[alt="Banner words ${id}"]`), `${id}: banner`).toHaveCount(1)

    if (id === 'headshot-affiliate' || id === 'conference-hero') {
      await expect(logoSection.getByText('This template does not show a logo')).toBeVisible()
      await expect(logoSection.getByLabel('Logo alt text')).toHaveCount(0)
    } else {
      await logoSection.getByLabel('Logo alt text').fill(`Logo words ${id}`)
      await expect(signature(page).locator(`img[alt="Logo words ${id}"]`), `${id}: logo`).toHaveCount(1)
    }

    if (id === 'headshot-affiliate' || id === 'dual-visual') {
      await logoSection.getByLabel('Headshot image URL').fill('/assets/qa/headshot-square.png')
      await logoSection.getByLabel('Headshot alt text').fill(`Face words ${id}`)
      await expect(signature(page).locator(`img[alt="Face words ${id}"]`), `${id}: headshot`).toHaveCount(1)
    }
  }
})

test('empty alt text falls back to the greyed-out default, and typed text stays with its image', async ({ page }) => {
  const banner = section(page, 'Campaign banner')
  const alt = banner.getByLabel('Banner alt text')
  await banner.getByRole('combobox').selectOption('campaign-a')
  await expect(alt).toHaveValue('')
  await expect(alt).toHaveAttribute('placeholder', 'UXi Creative — Spring Campaign')
  await expect(signature(page).locator('img[alt="UXi Creative — Spring Campaign"]')).toHaveCount(1)
  await alt.fill('Spring words')
  await banner.getByRole('combobox').selectOption('campaign-b')
  await expect(alt).toHaveValue('')
  await expect(signature(page).locator('img[alt="UXi Creative — Our Services"]')).toHaveCount(1)

  const logo = section(page, 'Logo & headshot').getByLabel('Logo alt text')
  await logo.fill('Our wordmark')
  await page.reload()
  await expect(signature(page).locator('img[alt="Our wordmark"]')).toHaveCount(1)
})

test('headshot controls', async ({ page }) => {
  await pickTemplate(page, 'dual-visual')
  const logo = section(page, 'Logo & headshot')
  await logo.getByLabel('Headshot image URL').fill('/assets/qa/headshot-square.png')
  await logo.getByLabel('Headshot alt text').fill('Zed face')
  await expect(signature(page).locator('img[alt="Zed face"]')).toBeVisible()
  await logo.getByLabel('Show headshot').uncheck()
  await expect(signature(page).locator('img[alt="Zed face"]')).toHaveCount(0)
})

test('copy buttons put the signature on the clipboard', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reading the clipboard needs Chromium')
  await headerButton(page, /Copy table HTML source/).click()
  expect(await clipboard(page)).toContain('role="presentation"')
  await headerButton(page, /Copy rich HTML signature/).click()
  await expect(toast(page)).toContainText('Rich signature copied')
  await expect(toast(page)).toContainText('warning')
  const types = await page.evaluate(async () => (await navigator.clipboard.read())[0]!.types)
  expect(types).toEqual(expect.arrayContaining(['text/html', 'text/plain']))
})

test('warnings clear once the details are real', async ({ page }) => {
  // the list starts folded on short screens, to leave room for the signature
  await expect(page.getByText('Placeholder text still in the signature')).toBeHidden()
  await page.getByText('Check before copying').click()
  await expect(page.getByText('Placeholder text still in the signature')).toBeVisible()
  const identity = section(page, 'Identity & contact')
  await identity.getByLabel('Full name').fill('Zed Person')
  await identity.getByLabel('Job title').fill('Designer')
  await identity.getByLabel('Mobile').fill('+27 11 000 0000')
  await identity.getByLabel('Email').fill('not-an-email')
  await expect(page.getByText('The email address looks incomplete.')).toBeVisible()
  await identity.getByLabel('Email').fill('zed@zed.test')
  await expect(page.getByText('Placeholder text still in the signature')).toHaveCount(0)
  await expect(page.getByText('The email address looks incomplete.')).toHaveCount(0)
})

test('undo and redo step by edit, not by keystroke', async ({ page }) => {
  const undo = page.getByRole('button', { name: 'Undo last change' })
  const redo = page.getByRole('button', { name: 'Redo' })
  await expect(undo).toBeDisabled()
  const name = section(page, 'Identity & contact').getByLabel('Full name')
  await name.fill('')
  await name.pressSequentially('Zed Person', { delay: 20 })
  await section(page, 'CTA buttons').getByLabel('Show in signature').uncheck()
  await undo.click()
  await expect(signature(page)).toContainText('Book a Meeting')
  await undo.click()
  await expect(name).not.toHaveValue('Zed Person')
  await redo.click()
  await expect(name).toHaveValue('Zed Person')
  // keyboard shortcut outside a text field
  await page.locator('header h1').click()
  await page.keyboard.press('Control+z')
  await expect(name).not.toHaveValue('Zed Person')
})

test('reset restores brand defaults', async ({ page }) => {
  const name = section(page, 'Identity & contact').getByLabel('Full name')
  await name.fill('Zed Person')
  await headerButton(page, /Reset all fields/).click()
  await expect(name).toHaveValue('Your name')
})

test('edits survive a reload', async ({ page }) => {
  await section(page, 'Identity & contact').getByLabel('Full name').fill('Zed Persisted')
  await pickTemplate(page, 'executive-card')
  await page.reload()
  await expect(signature(page)).toContainText('Zed Persisted')
  await expect(page.locator('input[value="executive-card"]')).toBeChecked()
})

test('share link carries layout but not personal details, and is used once', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reading the clipboard needs Chromium')
  await pickTemplate(page, 'panel-split')
  await headerButton(page, /shareable link/).click()
  const link = await clipboard(page)
  expect(link).toContain('#tpl=')

  await pickTemplate(page, 'classic-split')
  await section(page, 'Identity & contact').getByLabel('Full name').fill('Recipient Name')
  await page.goto(link)
  await expect(page.locator('input[value="panel-split"]')).toBeChecked()
  await expect(signature(page)).toContainText('Recipient Name')
  await expect(page).not.toHaveURL(/#tpl=/)

  await page.getByRole('button', { name: 'Expand all' }).click()
  await pickTemplate(page, 'header-strip')
  await page.reload()
  await expect(page.locator('input[value="header-strip"]')).toBeChecked()
})

const hashFor = (value: unknown) => `/#tpl=${Buffer.from(JSON.stringify(value)).toString('base64url')}`

test('a malicious share link cannot run script', async ({ page }) => {
  const attack = '1"><img src=x onerror="window.__pwned=true">'
  await page.goto('about:blank')
  await page.goto(
    hashFor({
      brandId: 'uxi-creative',
      templateId: 'classic-split',
      layout: { primaryFlow: 'row', blockAlign: attack },
      spacing: { columnGapPx: attack, blockGapPx: attack, outerPaddingPx: attack, divider: { visible: true, thicknessPx: attack, style: attack } },
      logoRender: { maxWidthPx: attack, backingMode: attack },
      blocks: attack,
      banner: { bannerId: 'custom', customImageUrl: attack, customWidthPx: attack },
      social: { layout: { align: attack } },
    }),
  )
  await expect(signature(page)).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { __pwned?: boolean }).__pwned)).toBeUndefined()
  await expect(signature(page).locator('img[onerror]')).toHaveCount(0)
})

for (const [name, url] of [
  ['a removed brand', hashFor({ brandId: 'ref-affiliate' })],
  ['garbage', '/#tpl=%%%not-base64'],
] as const) {
  test(`a share link with ${name} leaves the builder working`, async ({ page }) => {
    await page.goto('about:blank')
    await page.goto(url)
    await expect(toast(page)).toContainText('share link is damaged')
    await expect(signature(page)).toContainText('Your name')
  })
}

test('corrupt saved data does not blank the app', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('uxi-signoff-v2', JSON.stringify({ brandId: 'uxi-creative', identity: null, cta: 5, spacing: 'x', blocks: {} }))
    localStorage.setItem('uxi-signoff-profiles', JSON.stringify([null, 5, { id: 'old', name: 'Removed brand', state: { brandId: 'gone' } }]))
  })
  await page.reload()
  await expect(signature(page)).toContainText('Your name')
})

test('profiles: save, load, export, delete and import', async ({ page }) => {
  await page.getByRole('button', { name: 'Expand all' }).click()
  const profiles = section(page, 'Saved profiles')
  const name = section(page, 'Identity & contact').getByLabel('Full name')
  await name.fill('Profile Person')
  await profiles.getByLabel('Profile name').fill('Mine')
  await profiles.getByLabel('Profile name').press('Enter')
  await expect(profiles.getByRole('button', { name: 'Mine', exact: true })).toBeVisible()

  await name.fill('Someone Else')
  await profiles.getByRole('button', { name: 'Mine', exact: true }).click()
  await expect(name).toHaveValue('Profile Person')

  const download = page.waitForEvent('download')
  await profiles.getByRole('button', { name: 'Export JSON' }).click()
  const file = await (await download).path()

  await profiles.getByRole('button', { name: 'Delete profile Mine' }).click()
  await expect(profiles.getByRole('button', { name: 'Mine', exact: true })).toHaveCount(0)

  await profiles.locator('input[type=file]').setInputFiles(file)
  await expect(toast(page)).toContainText('Imported 1')
  await profiles.locator('input[type=file]').setInputFiles(file)
  await expect(toast(page)).toContainText('1 already saved')
  await expect(profiles.getByRole('button', { name: 'Mine', exact: true })).toHaveCount(1)

  await profiles.locator('input[type=file]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{nope') })
  await expect(toast(page)).toContainText('Import failed')
})

test('guide opens, switches tabs and closes with Escape', async ({ page }) => {
  await headerButton(page, /How to paste/).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Apple Mail' }).click()
  await expect(dialog).toContainText('Preferences')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await headerButton(page, /How to paste/).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('theme and preview modes', async ({ page }) => {
  const themeBefore = await page.locator('html').getAttribute('data-builder-theme')
  await page.getByRole('button', { name: 'Toggle theme' }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-builder-theme', themeBefore!)

  await expect(signature(page)).toHaveCSS('filter', 'none')
  await page.getByRole('button', { name: /Backgrounds & text flip/ }).click()
  await expect(signature(page)).toHaveCSS('filter', /invert/)
  await page.getByRole('button', { name: /Everything inverts/ }).click()
  await expect(signature(page)).toHaveClass(/preview-full-invert/)
})

for (const width of [360, 390, 768, 1024, 1280, 1366, 1920]) {
  test(`preview fits and the page has no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const mode of ['Desktop', 'Mobile']) {
      await page.getByRole('button', { name: mode, exact: true }).click()
      await expect
        .poll(() =>
          signature(page).evaluate((el) => {
            const slot = el.parentElement!.getBoundingClientRect()
            const box = el.getBoundingClientRect()
            const fits = box.width <= slot.width + 1 && box.right <= window.innerWidth
            return fits && document.documentElement.scrollWidth <= window.innerWidth
          }),
        )
        .toBe(true)
    }
  })
}

// laptop and tablet sizes, as browser viewports (screen minus browser toolbars)
const FIT_SIZES = [
  [1920, 960], [1536, 730], [1366, 650], [1280, 600], [1024, 650], [1180, 820], [962, 601],
  [1024, 1366], [834, 1194], [768, 1024], [600, 960],
] as const

/** The whole signature is on screen, inside its preview box, with neither the page nor a pane scrolling sideways. */
const signatureOnScreen = (page: Page) =>
  signature(page).evaluate((el) => {
    const box = el.getBoundingClientRect()
    const pane = el.closest('main > section')!.getBoundingClientRect()
    const panes = [...document.querySelectorAll('header, main > section')]
    return (
      box.top >= pane.top &&
      box.bottom <= Math.min(pane.bottom, window.innerHeight) + 1 &&
      box.right <= pane.right + 1 &&
      panes.every((p) => p.scrollWidth <= p.clientWidth + 1) &&
      document.documentElement.scrollHeight <= window.innerHeight &&
      document.documentElement.scrollWidth <= window.innerWidth
    )
  })

for (const [width, height] of FIT_SIZES) {
  test(`whole signature is visible without scrolling at ${width}x${height}`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height })
    for (const card of await page.locator('label:has(input[name=template])').all()) {
      await card.click()
      await expect.poll(() => signatureOnScreen(page)).toBe(true)
    }
  })
}

test('preview refits when a tablet is rotated', async ({ page }) => {
  for (const [width, height] of [[1180, 820], [820, 1180], [1180, 820]] as const) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => signatureOnScreen(page)).toBe(true)
  }
})

test('extra CTA buttons can be added, survive a reload and a template change, and be removed', async ({ page }) => {
  const cta = section(page, 'CTA buttons')
  const add = cta.getByRole('button', { name: '+ Add button' })
  await add.click()
  await cta.getByLabel('Label').nth(2).fill('Zed third')
  await expect(signature(page).getByRole('link', { name: 'Zed third' })).toBeVisible()
  await page.reload()
  await pickTemplate(page, 'executive-card')
  await page.getByRole('button', { name: 'Expand all' }).click()
  await expect(signature(page).getByRole('link', { name: 'Zed third' })).toBeVisible()
  const again = section(page, 'CTA buttons')
  for (let i = 3; i < 6; i++) await again.getByRole('button', { name: '+ Add button' }).click()
  await expect(again.getByRole('button', { name: '+ Add button' })).toBeDisabled()
  await again.getByRole('button', { name: 'Remove button 3' }).click()
  await expect(signature(page)).not.toContainText('Zed third')
})

test('headshot can be set up in a template that has none by default', async ({ page }) => {
  const logo = section(page, 'Logo & headshot')
  await logo.getByLabel('Headshot image URL').fill('/assets/qa/headshot-square.png')
  await expect(logo.getByLabel('Show headshot')).toBeChecked()
  const photo = signature(page).locator('img[src*="headshot-square"]')
  await expect(photo).toHaveAttribute('width', '72')
  await logo.getByLabel(/Headshot size/).fill('110')
  await expect(photo).toHaveAttribute('width', '110')
  await expect(photo).toHaveAttribute('style', /border-radius/)
  await logo.getByLabel('Headshot shape').selectOption('square')
  await expect(photo).not.toHaveAttribute('style', /border-radius/)
})

test('brand palette icon styles load that brand’s icons', async ({ page }) => {
  const style = section(page, 'Social links').getByLabel('Icon style')
  for (const key of ['primary', 'accent']) {
    await style.selectOption(`palette-${key}`)
    const icon = signature(page).locator(`img[src*="/icons/palette/uxi-creative/${key}/linkedin.png"]`)
    await expect.poll(() => icon.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
})

test('blank and link custom fields', async ({ page }) => {
  const custom = section(page, 'Custom fields')
  await custom.getByRole('button', { name: '+ Blank field' }).click()
  await custom.getByLabel('Field label').fill('Zed label')
  await custom.getByLabel('Field value').fill('Zed value')
  await expect(signature(page)).toContainText('Zed label: Zed value')
  await custom.getByRole('button', { name: '+ Book' }).click()
  const text = signature(page).getByText('Book a 15-min call')
  await expect(text).toBeVisible()
  await expect(signature(page).getByRole('link', { name: 'Book a 15-min call' })).toHaveCount(0)
  await custom.getByLabel('Field link URL').fill('https://cal.test/zed')
  await expect(signature(page).getByRole('link', { name: 'Book a 15-min call' })).toHaveAttribute('href', 'https://cal.test/zed')
})

test('a banner never makes the signature wider than 600px', async ({ page }) => {
  test.setTimeout(90_000)
  await section(page, 'Campaign banner').getByRole('combobox').selectOption('campaign-a')
  for (const card of await page.locator('label:has(input[name=template])').all()) {
    await card.click()
    await section(page, 'Campaign banner').getByRole('combobox').selectOption('campaign-a')
    await expect
      .poll(() => signature(page).evaluate((el) => (el.firstElementChild as HTMLElement).offsetWidth))
      .toBeLessThanOrEqual(600)
  }
})

test('the template picker is grouped, and every layout looks different', async ({ page }) => {
  const picker = section(page, 'Templates')
  for (const group of ['Classic & clean', 'Cards & colour', 'Character', 'With a photo', 'Campaigns & events']) {
    await expect(picker.getByRole('group', { name: group })).toBeVisible()
  }
  const outputs: string[] = []
  for (const card of await picker.locator('label:has(input[name=template])').all()) {
    await card.click()
    outputs.push(await html(page))
  }
  expect(new Set(outputs).size).toBe(23)
})

test('photo layouts show a placeholder until a real photo is added', async ({ page }) => {
  await pickTemplate(page, 'profile-card')
  const placeholder = signature(page).locator('img[src*="placeholder-headshot"]')
  await expect.poll(() => placeholder.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await page.getByText('Check before copying').click()
  await expect(page.getByText('The headshot is still the placeholder picture.')).toBeVisible()
  await section(page, 'Logo & headshot').getByLabel('Headshot image URL').fill('/assets/qa/headshot-square.png')
  await expect(page.getByText('The headshot is still the placeholder picture.')).toHaveCount(0)
})

test('stack on narrow screens: side by side on desktop, stacked in the mobile preview', async ({ page }) => {
  const toggle = page.getByLabel('Stack on narrow screens (trial)')
  await expect(toggle).not.toBeChecked()
  await changes(page, 'turning stacking on', () => toggle.check())

  const columnsLevel = () =>
    signature(page).evaluate((node) => {
      const details = node.querySelector('table[align="left"][width="300"]')!
      return Math.abs(details.getBoundingClientRect().top - details.previousElementSibling!.getBoundingClientRect().top) < 2
    })
  const preview = page.getByRole('button', { name: 'Desktop', exact: true })
  await preview.click()
  await expect.poll(columnsLevel).toBe(true)
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await expect.poll(columnsLevel).toBe(false)
  // laid out at the width available, not shrunk from 600px, and nothing cut off
  await expect.poll(() => signature(page).evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)
  await expect(page.getByTestId('preview-zoom')).toHaveCount(0)

  await section(page, 'Layout & spacing').getByLabel('Flow direction').selectOption('row-reverse')
  await expect(toggle).toHaveCount(0)
  await pickTemplate(page, 'compact-stacked')
  await expect(toggle).toHaveCount(0)
  await pickTemplate(page, 'classic-split')
  await expect(toggle).not.toBeChecked()
})

for (const id of ['logo-promo-stack', 'headshot-affiliate']) {
  test(`stack on narrow screens in ${id}: the mobile preview stacks and nothing is cut off`, async ({ page }) => {
    await page.getByLabel('Active brand').selectOption('amc')
    await pickTemplate(page, id)
    const toggle = page.getByLabel('Stack on narrow screens (trial)')
    await expect(toggle).not.toBeChecked()
    await section(page, 'Campaign banner').locator('select').first().selectOption('awards-2026')
    await changes(page, 'turning stacking on', () => toggle.check())

    // the second column is the one given a fixed width
    const columnsLevel = () =>
      signature(page).evaluate((node) => {
        const second = node.querySelector('table[align="left"][style*="max-width:100%"]')!
        return Math.abs(second.getBoundingClientRect().top - second.previousElementSibling!.getBoundingClientRect().top) < 2
      })
    await page.getByRole('button', { name: 'Desktop', exact: true }).click()
    await expect.poll(columnsLevel).toBe(true)
    await page.getByRole('button', { name: 'Mobile', exact: true }).click()
    await expect.poll(columnsLevel).toBe(false)
    await expect.poll(() => signature(page).evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)
    await expect(signature(page).locator('img[src*="amc-awards"]')).toBeVisible()
  })
}

test('the File button downloads the signature shown in the preview', async ({ page }) => {
  await section(page, 'Identity & contact').getByLabel('Full name', { exact: true }).fill('Zoë Tester')
  const shown = await signature(page).innerText()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    headerButton(page, /Download the signature/).click(),
  ])
  expect(download.suggestedFilename()).toBe('signature-uxi-creative-zoe-tester.htm')
  const file = await (await import('node:fs/promises')).readFile(await download.path(), 'utf8')
  expect(file).toContain('<meta charset="utf-8">')
  expect(file).toContain('Zoë Tester')

  const opened = await page.context().newPage()
  await opened.setContent(file)
  const words = (text: string) => text.split(/\s+/).filter(Boolean)
  expect(words(await opened.locator('body').innerText())).toEqual(words(shown))
  await opened.close()
})
