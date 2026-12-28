// A4 travel guides. Let the browser shape each script with our bundled fonts.
// A text layer supplies selection/search and link annotations work in PDF readers.
// All offsets refer to the original bytes, including compressed JPEG streams.
export const W = 595.28,
  H = 841.89
const encoder = new TextEncoder()
const bytes = (s) => encoder.encode(s)
const hex = (s) => Array.from(bytes(s), (v) => v.toString(16).padStart(2, '0')).join('')
const unicode = (s) =>
  'feff' +
  s
    .split('')
    .map((c) => c.charCodeAt(0).toString(16).padStart(4, '0'))
    .join('')
function selectable({ value, x, y, width, size }) {
  const latin = value
    .replaceAll('→', '>')
    .replaceAll('·', '-')
    .replace(/[^ -~]/g, '?')
  const sx = width / Math.max(1, latin.length * 0.6 * size)
  return (
    '/Span << /ActualText <' +
    unicode(value) +
    '> >> BDC\nBT /T ' +
    size +
    ' Tf 3 Tr ' +
    sx.toFixed(5) +
    ' 0 0 1 ' +
    x.toFixed(2) +
    ' ' +
    (H - y).toFixed(2) +
    ' Tm <' +
    hex(latin) +
    '> Tj ET\nEMC\n'
  )
}
// Page indices are zero-based here. PDF coordinates start at the lower left.
function dest(target) {
  return '[' + (5 + target.page * 3) + ' 0 R /XYZ 0 ' + (H - target.top).toFixed(2) + ' 0]'
}
function annotation({ url, target, x, y, w, h }) {
  const r = [x, H - y - h, x + w, H - y].map((n) => n.toFixed(2)).join(' ')
  return (
    '<< /Type /Annot /Subtype /Link /Rect [' +
    r +
    '] /Border [0 0 0] ' +
    (target ? '/Dest ' + dest(target) : '/A << /S /URI /URI <' + hex(url) + '> >>') +
    ' >>'
  )
}
export function pdfFile(pages, title, outline = []) {
  const root = 5 + 3 * pages.length
  for (const p of outline) {
    if (!Number.isInteger(p.page) || !pages[p.page] || !Number.isFinite(p.top))
      throw Error('Missing guide destination')
  }
  const pieces = [],
    offsets = [0]
  let size = 0
  function push(v) {
    const data = typeof v === 'string' ? bytes(v) : v
    pieces.push(data)
    size += data.byteLength
  }
  function object(n, ...parts) {
    offsets[n] = size
    push(n + ' 0 obj\n')
    parts.forEach(push)
    push('\nendobj\n')
  }
  push('%PDF-1.7\n%âãÏÓ\n')
  object(
    1,
    '<< /Type /Catalog /Pages 2 0 R /Lang (en) ' +
      (outline.length ? '/Outlines ' + root + ' 0 R ' : '') +
      '>>',
  )
  object(
    2,
    '<< /Type /Pages /Count ' +
      pages.length +
      ' /Kids [' +
      pages.map((_, i) => 5 + 3 * i + ' 0 R').join(' ') +
      '] >>',
  )
  object(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>')
  object(4, '<< /Title <' + unicode(title) + '> /Creator (Pocket Ceylon) >>')
  pages.forEach(({ image, w, h, lines, links }, i) => {
    const n = 5 + 3 * i
    const data = bytes('q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im Do Q\n' + lines.map(selectable).join(''))
    object(
      n,
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        W +
        ' ' +
        H +
        '] /Resources << /XObject << /Im ' +
        (n + 1) +
        ' 0 R >> /Font << /T 3 0 R >> >> /Contents ' +
        (n + 2) +
        ' 0 R /Annots [' +
        links.map(annotation).join(' ') +
        '] >>',
    )
    object(
      n + 1,
      '<< /Type /XObject /Subtype /Image /Width ' +
        w +
        ' /Height ' +
        h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
        image.length +
        ' >>\nstream\n',
      image,
      '\nendstream',
    )
    object(n + 2, '<< /Length ' + data.length + ' >>\nstream\n', data, '\nendstream')
  })
  if (outline.length) {
    object(
      root,
      '<< /Type /Outlines /First ' +
        (root + 1) +
        ' 0 R /Last ' +
        (root + outline.length) +
        ' 0 R /Count ' +
        outline.length +
        ' >>',
    )
    outline.forEach((entry, i) => {
      const n = root + i + 1
      const prev = i ? '/Prev ' + (n - 1) + ' 0 R ' : ''
      const next = i < outline.length - 1 ? '/Next ' + (n + 1) + ' 0 R ' : ''
      object(
        n,
        '<< /Title <' +
          unicode(entry.title) +
          '> /Parent ' +
          root +
          ' 0 R ' +
          prev +
          next +
          '/Dest ' +
          dest(entry) +
          ' >>',
      )
    })
  }
  const pos = size
  push('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n')
  for (const offset of offsets.slice(1)) push(String(offset).padStart(10, '0') + ' 00000 n \n')
  push('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R /Info 4 0 R >>\nstartxref\n' + pos + '\n%%EOF\n')
  return new Blob(pieces, { type: 'application/pdf' })
}
