import { escapeHtml } from '../compiler/utils/html'

export function downloadTextFile(fileName: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  URL.revokeObjectURL(url)
}

/** The signature as a complete page. The charset keeps accents intact when the file is opened. */
export function signatureDocument(html: string, title: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
</head>
<body>
${html}
</body>
</html>
`
}

/** A name that is safe as a file name everywhere: plain letters, digits and hyphens. */
export function signatureFileName(brandId: string, fullName: string): string {
  const person = fullName
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${['signature', brandId, person].filter(Boolean).join('-')}.htm`
}
