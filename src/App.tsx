import { useCallback, useMemo, useState } from 'react'
import { BookOpen, Copy, Download, FileCode2, Moon, Redo2, RotateCcw, Share2, Sun, Undo2 } from 'lucide-react'
import { getBrandById } from './config/brands'
import { compileSignatureHtml, getDefaultAssetBaseUrl } from './compiler/compileSignature'
import { isStacking } from './config/templateCapabilities'
import { useBuilderTheme } from './hooks/useBuilderTheme'
import { useSignatureState, type ShareLinkResult } from './hooks/useSignatureState'
import { useToast } from './hooks/useToast'
import { copyRawHtml, copyRichHtml } from './lib/clipboard'
import { downloadTextFile, signatureDocument, signatureFileName } from './lib/download'
import { getReadinessWarnings } from './lib/readiness'
import { encodeShareHash, toShareableSlice } from './lib/shareState'
import { AdminOverride } from './components/builder/AdminOverride'
import { BrandSelector } from './components/builder/BrandSelector'
import { ContentEditor } from './components/builder/ContentEditor'
import { CustomFieldsEditor } from './components/builder/CustomFieldsEditor'
import { LayoutSpacingPanel } from './components/builder/LayoutSpacingPanel'
import { LegalEditor } from './components/builder/LegalEditor'
import { LogoControls } from './components/builder/LogoControls'
import { PasteGuideModal } from './components/builder/PasteGuideModal'
import { ProfilesBar } from './components/builder/ProfilesBar'
import { SocialEditor } from './components/builder/SocialEditor'
import { TemplatePicker } from './components/builder/TemplatePicker'
import { PreviewPanel } from './components/preview/PreviewPanel'
import { PreviewStats } from './components/preview/PreviewStats'
import { Toast } from './components/ui/Toast'
import { Tooltip, TooltipButton } from './components/ui/Tooltip'
import { BuilderPanelToolbar } from './components/builder/BuilderPanelToolbar'
import { BuilderSectionsProvider } from './context/BuilderSectionsContext'
import type { PreviewRenderingPreset } from './lib/previewRenderingPresets'

function App() {
  const { toast, showToast } = useToast()
  const onShareLink = useCallback(
    (result: ShareLinkResult) =>
      showToast(
        result === 'applied'
          ? 'Shared layout applied. Undo to go back.'
          : 'That share link is damaged or uses a brand this builder no longer has.',
      ),
    [showToast],
  )
  const { state, setState, setBrand, resetToBrandDefaults, undo, redo, canUndo, canRedo } =
    useSignatureState(onShareLink)
  const brand = getBrandById(state.brandId)!
  const { theme, toggle: toggleTheme } = useBuilderTheme()
  const [guideOpen, setGuideOpen] = useState(false)
  const [widthMode, setWidthMode] = useState<'desktop' | 'mobile'>('desktop')
  const [renderingPreset, setRenderingPreset] = useState<PreviewRenderingPreset>('unchangedLight')

  const compiled = useMemo(() => {
    return compileSignatureHtml(state, brand, { assetBaseUrl: getDefaultAssetBaseUrl() })
  }, [state, brand])

  const warnings = useMemo(() => getReadinessWarnings(state, compiled.html), [state, compiled.html])
  const warningNote = warnings.length
    ? ` Check the ${warnings.length === 1 ? 'warning' : `${warnings.length} warnings`} above the preview.`
    : ''

  const onBrandChange = (id: string) => {
    if (id === state.brandId) return
    if (window.confirm('Switching brand resets fields to that brand’s defaults. Continue?')) setBrand(id)
  }

  const copyShareLink = async () => {
    const hash = encodeShareHash(toShareableSlice(state))
    const url = `${window.location.origin}${window.location.pathname}#tpl=${hash}`
    showToast(
      (await copyRawHtml(url))
        ? 'Shareable template link copied (personal fields excluded).'
        : 'Could not copy the share link.',
    )
  }

  return (
    <div className="min-h-screen bg-ctp-base text-ctp-text shell:flex shell:h-dvh shell:min-h-0 shell:flex-col shell:overflow-hidden">
      <header className="flex flex-wrap items-center gap-1 border-b border-ctp-surface0 bg-ctp-mantle px-3 py-2 short:py-1.5 min-[600px]:flex-nowrap shell:shrink-0">
        <div className="flex min-w-0 flex-1 shrink items-center gap-2">
          <img
            src={`${import.meta.env.BASE_URL}assets/uxi-creative-marketing/logo.png`}
            alt="UXi Creative Marketing"
            className="h-9 w-9 shrink-0 rounded-full"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight">UXi SignOff</h1>
            <p className="hidden text-xs text-ctp-subtext0 md:block">Multi-brand email signature builder</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Tooltip content="Undo last change">
            <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo last change" className="rounded-md border border-ctp-surface1 p-1.5 disabled:opacity-40">
              <Undo2 size={14} />
            </button>
          </Tooltip>
          <Tooltip content="Redo">
            <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" className="rounded-md border border-ctp-surface1 p-1.5 disabled:opacity-40">
              <Redo2 size={14} />
            </button>
          </Tooltip>
          <Tooltip content={theme === 'latte' ? 'Switch to dark theme' : 'Switch to light theme'}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-md border border-ctp-surface1 p-1.5"
            >
              {theme === 'latte' ? <Moon size={14} /> : <Sun size={14} />}
            </button>
          </Tooltip>
        </div>
        <div className="flex w-full shrink-0 flex-wrap items-center justify-end gap-0.5 min-[600px]:ml-1 min-[600px]:w-auto min-[600px]:flex-nowrap xl:border-l xl:border-ctp-surface0 xl:pl-2">
          <TooltipButton
            content="Copy rich HTML signature for pasting into email clients"
            primary
            onClick={async () => {
              const result = await copyRichHtml(compiled.html, compiled.plainText)
              if (result === 'rich') showToast(`Rich signature copied. Paste it into your email client.${warningNote}`)
              else if (result === 'plain') showToast('Copied plain text only. Try Chrome, or use the HTML button.')
              else showToast('Copy failed.')
            }}
          >
            <Copy size={14} />
            <span className="hidden xl:inline">Copy</span>
          </TooltipButton>
          <TooltipButton
            content="Copy table HTML source for developers"
            onClick={async () => {
              showToast((await copyRawHtml(compiled.html)) ? `HTML source copied.${warningNote}` : 'Copy failed.')
            }}
          >
            <FileCode2 size={14} />
            <span className="hidden xl:inline">HTML</span>
          </TooltipButton>
          <TooltipButton
            content="Download the signature as an .htm file"
            onClick={() => {
              downloadTextFile(
                signatureFileName(state.brandId, state.identity.fullName),
                signatureDocument(compiled.html, `${brand.name} email signature`),
                'text/html;charset=utf-8',
              )
              showToast(`Signature file downloaded.${warningNote}`)
            }}
          >
            <Download size={14} />
            <span className="hidden xl:inline">File</span>
          </TooltipButton>
          <TooltipButton content="Copy shareable link (layout only, no personal data)" onClick={copyShareLink}>
            <Share2 size={14} />
            <span className="hidden xl:inline">Share</span>
          </TooltipButton>
          <TooltipButton
            content="Reset all fields to current brand defaults"
            onClick={() => {
              if (window.confirm('Reset all fields to this brand’s defaults?')) resetToBrandDefaults()
            }}
          >
            <RotateCcw size={14} />
            <span className="hidden xl:inline">Reset</span>
          </TooltipButton>
          <TooltipButton content="How to paste signatures in Outlook, Gmail, and more" onClick={() => setGuideOpen(true)}>
            <BookOpen size={14} />
            <span className="hidden xl:inline">Guide</span>
          </TooltipButton>
        </div>
      </header>

      <main className="grid grid-cols-1 gap-3 p-3 xl:gap-4 xl:p-4 short:p-2 shell:min-h-0 shell:flex-1 shell:overflow-hidden split:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] split:2xl:grid-cols-2 stack:grid-rows-[minmax(0,11fr)_minmax(0,9fr)]">
        <section className="@container space-y-2 rounded-xl border border-ctp-surface0 bg-ctp-mantle p-2 shadow-sm shell:relative shell:min-h-0 shell:overflow-y-auto xl:p-3">
          <BuilderSectionsProvider>
          <BuilderPanelToolbar />
          <BrandSelector brandId={state.brandId} onChange={onBrandChange} />
          <TemplatePicker state={state} onChange={setState} />
          <LogoControls brand={brand} state={state} onChange={setState} />
          <ContentEditor brand={brand} state={state} onChange={setState} />
          <SocialEditor state={state} onChange={setState} />
          <CustomFieldsEditor state={state} onChange={setState} />
          <LegalEditor brand={brand} state={state} onChange={setState} />
          <LayoutSpacingPanel state={state} onChange={setState} />
          <AdminOverride value={state.paletteOverride} defaults={brand.palette} onChange={(paletteOverride) => setState({ ...state, paletteOverride })} />
          <ProfilesBar state={state} onLoad={setState} showToast={showToast} />
          </BuilderSectionsProvider>
        </section>

        <section className="shell:relative shell:flex shell:min-h-0 shell:flex-col shell:overflow-y-auto shell:pr-1 stack:order-first">
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-ctp-subtext0 short:sr-only">Live preview</h2>
          <PreviewStats html={compiled.html} warnings={warnings} />
          <PreviewPanel
            html={compiled.html}
            stacks={isStacking(state)}
            widthMode={widthMode}
            renderingPreset={renderingPreset}
            onWidthModeChange={setWidthMode}
            onRenderingPresetChange={setRenderingPreset}
          />
        </section>
      </main>

      <PasteGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <Toast message={toast} />
    </div>
  )
}

export default App
