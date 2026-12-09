// E2E testlerinin ortak yardımcıları: giriş, sahte öğrenci, kayıt açma, küçük PDF/DOCX üretimi.
// Parola dosyaya yazılmaz; E2E_PASSWORD ortam değişkeninden okunur.
import { expect, type Page } from '@playwright/test'

export const password = process.env.E2E_PASSWORD

export async function login(page: Page) {
  await page.goto('/')
  await page.getByLabel('Kullanıcı').click()
  await page.getByRole('option', { name: 'Sekreter / Admin' }).click()
  await page.getByLabel('Parola').fill(password ?? '')
  await page.getByRole('button', { name: 'Giriş yap' }).click()
  await expect(page.getByRole('heading', { name: 'İNTİBAK KAYITLARI' })).toBeVisible()
}

// Geçerli (sağlaması tutan) rastgele TC kimlik no; her test kendi öğrencisini açar.
export function fakeTc(): string {
  const d = [1 + Math.floor(Math.random() * 9), ...Array.from({ length: 8 }, () => Math.floor(Math.random() * 10))]
  const odd = d[0] + d[2] + d[4] + d[6] + d[8]
  const even = d[1] + d[3] + d[5] + d[7]
  d.push((((odd * 7 - even) % 10) + 10) % 10)
  d.push(d.reduce((a, b) => a + b, 0) % 10)
  return d.join('')
}

export const uniqueName = (prefix: string) => `${prefix} ${Date.now()}`

// Yeni kayıt formunu açar ve öğrenci bilgilerini doldurur.
export async function startRecord(page: Page, fullName: string) {
  await page.getByRole('button', { name: '+ Yeni kayıt' }).click()
  await expect(page.getByRole('heading', { name: 'YENİ İNTİBAK FORMU', exact: true })).toBeVisible()
  await page.getByLabel('TC Kimlik No').fill(fakeTc())
  await page.getByLabel('Ad-Soyad').fill(fullName)
  await page.getByRole('combobox', { name: 'Geldiği üniversite' }).fill('Deneme Üniversitesi')
  await page.keyboard.press('Escape')
  await page.getByRole('combobox', { name: 'Fakülte / Bölüm' }).fill('Mühendislik Fakültesi')
  await page.keyboard.press('Escape')
  await page.getByLabel('Kayıt tarihi').fill('2026-09-15')
  await page.getByLabel('Geçiş türü').click()
  await page.getByRole('option').first().click()
}

// Öğrenci dersi ekler (100'lük not) ve ilk uygun Yalova dersini seçip "Eşleşme"yi tikler.
export async function addMatchedCourse(page: Page, opts: { code: string; name: string; grade: string }) {
  await page.getByRole('button', { name: '+ Ders ekle' }).click()
  await page.getByRole('textbox', { name: 'Kod', exact: true }).last().fill(opts.code)
  await page.getByRole('textbox', { name: 'Ders adı' }).last().fill(opts.name)
  await page.getByRole('textbox', { name: 'Yarıyıl', exact: true }).last().fill('3')
  await page.getByRole('textbox', { name: 'Kredi', exact: true }).last().fill('4')
  await page.getByRole('textbox', { name: 'AKTS', exact: true }).last().fill('6')
  await page.getByRole('textbox', { name: 'Not', exact: true }).last().fill(opts.grade)
  await page.getByRole('button', { name: 'Yalova dersi seç' }).last().click()
  await page.getByPlaceholder('Kod ya da ad yazın').fill('B')
  await page.getByRole('option').first().click()
  await page.getByRole('checkbox', { name: 'Eşleşme' }).check()
}

// Formun üstündeki durum rozetinin yazısı ("Değiştiriliyor" gibi).
export const statusChip = (page: Page) =>
  page.getByRole('heading', { name: 'İNTİBAK FORMU', exact: true }).locator('..').locator('.MuiChip-label')

// Metni olduğu gibi tek sayfalık, yazısı okunabilir PDF'e çevirir (standart yazı tipi: sadece ASCII).
export function makePdf(lines: string[]): Buffer {
  const esc = (s: string) => s.replace(/[\\()]/g, '\\$&')
  const stream = `BT /F1 12 Tf 14 TL 50 780 Td ${lines.map((l) => `(${esc(l)}) Tj T*`).join(' ')} ET`
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  objs.forEach((o, i) => {
    offsets.push(out.length)
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
  out += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

// CRC-32 (zip için).
function crc32(buf: Buffer): number {
  let c = ~0
  for (const b of buf) {
    c ^= b
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

// Sıkıştırmasız (stored) zip: küçük DOCX'i kütüphanesiz üretmek için yeter.
function zip(files: Record<string, string>): Buffer {
  const parts: Buffer[] = []
  const central: Buffer[] = []
  let offset = 0
  for (const [name, text] of Object.entries(files)) {
    const nameBuf = Buffer.from(name)
    const data = Buffer.from(text, 'utf8')
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    parts.push(local, nameBuf, data)
    const cen = Buffer.alloc(46)
    cen.writeUInt32LE(0x02014b50, 0)
    cen.writeUInt16LE(20, 4)
    cen.writeUInt16LE(20, 6)
    cen.writeUInt32LE(crc, 16)
    cen.writeUInt32LE(data.length, 20)
    cen.writeUInt32LE(data.length, 24)
    cen.writeUInt16LE(nameBuf.length, 28)
    cen.writeUInt32LE(offset, 42)
    central.push(cen, nameBuf)
    offset += 30 + nameBuf.length + data.length
  }
  const cd = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(Object.keys(files).length, 8)
  end.writeUInt16LE(Object.keys(files).length, 10)
  end.writeUInt32LE(cd.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, cd, end])
}

// Her satırı ayrı paragraf olan küçük DOCX.
export function makeDocx(lines: string[]): Buffer {
  const x = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const body = lines.map((l) => `<w:p><w:r><w:t>${x(l)}</w:t></w:r></w:p>`).join('')
  return zip({
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
      + `<w:body>${body}</w:body></w:document>`,
  })
}
