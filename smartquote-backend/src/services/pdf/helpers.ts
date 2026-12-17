// src/services/pdf/helpers.ts
import { Decimal } from '@prisma/client/runtime/library'

export interface TableItem {
    name: string
    quantity: Decimal | number
    unit: string
    unitPrice: Decimal | number
    vatRate: Decimal | number
    discount: Decimal | number
    totalNet: Decimal | number
    totalVat: Decimal | number
    totalGross: Decimal | number
    variantName?: string | null
}

export const txt = (text: string | null | undefined): string => text ?? ''

export const safePdfFilename = (value: string): string => {
    const cleaned = value
        .replace(/[\u0000-\u001F\u007F"\\/:*?<>|]+/g, '-')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180)
    return cleaned || 'document.pdf'
}

export const pdfContentDisposition = (value: string): string => {
    const safeName = safePdfFilename(value)
    const asciiName = safeName.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\x20-\x7E]/g, '_')
    const encodedName = encodeURIComponent(safeName)
        .replace(/['()*]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
    return `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`
}

/** Strip HTML tags and decode common entities — used when rendering rich text as plain text */
export const stripHtml = (html: string | null | undefined): string => {
    if (!html) return ''
    return html
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<\/li>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&nbsp;/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
}

export const money = (amount: Decimal | number, cur = 'PLN'): string => {
    const n = typeof amount === 'number' ? amount : Number(amount)
    if (!Number.isFinite(n)) return '-'
    return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (cur ? ' ' + cur : '')
}

export const date = (d: Date | string | null): string => {
    if (!d) return '-'
    const dt = new Date(d)
    if (Number.isNaN(dt.getTime())) return '-'
    const day = String(dt.getDate()).padStart(2, '0')
    const month = String(dt.getMonth() + 1).padStart(2, '0')
    const year = dt.getFullYear()
    return `${day}.${month}.${year}`
}

export const dateTime = (d: Date | string | null): string => {
    if (!d) return '-'
    const dt = new Date(d)
    if (Number.isNaN(dt.getTime())) return '-'
    const day = String(dt.getDate()).padStart(2, '0')
    const month = String(dt.getMonth() + 1).padStart(2, '0')
    const year = dt.getFullYear()
    const h = String(dt.getHours()).padStart(2, '0')
    const m = String(dt.getMinutes()).padStart(2, '0')
    const s = String(dt.getSeconds()).padStart(2, '0')
    return `${day}.${month}.${year} ${h}:${m}:${s}`
}

export const statusMap: Record<string, string> = {
    DRAFT: 'Szkic',
    SENT: 'Wysłana',
    VIEWED: 'Wyświetlona',
    NEGOTIATION: 'Negocjacje',
    ACCEPTED: 'Zaakceptowana',
    REJECTED: 'Odrzucona',
    EXPIRED: 'Wygasła',
}

export const contractStatusMap: Record<string, string> = {
    DRAFT: 'Szkic',
    PENDING_SIGNATURE: 'Do podpisu',
    ACTIVE: 'Aktywna',
    COMPLETED: 'Zakończona',
    TERMINATED: 'Rozwiązana',
    EXPIRED: 'Wygasła',
}

const MAX_PDF_IMAGE_BYTES = 5 * 1024 * 1024

/**
 * Validates persisted base64 artwork before passing it to react-pdf. Invalid
 * or oversized images are omitted instead of aborting the complete document.
 */
export function pdfImageDataUri(value: string | null | undefined): string | null {
    if (!value) return null
    const trimmed = value.trim()
    const dataMatch = trimmed.match(/^data:image\/(png|jpe?g);base64,([\s\S]+)$/i)
    const encoded = (dataMatch?.[2] ?? trimmed).replace(/\s/g, '')

    if (!encoded || encoded.length > Math.ceil(MAX_PDF_IMAGE_BYTES * 4 / 3) + 4) return null
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 === 1) return null

    let bytes: Buffer
    try {
        bytes = Buffer.from(encoded, 'base64')
    } catch {
        return null
    }
    if (!bytes.length || bytes.length > MAX_PDF_IMAGE_BYTES) return null

    const isPng = bytes.length >= 8
        && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    const isJpeg = bytes.length >= 4
        && bytes[0] === 0xff && bytes[1] === 0xd8
        && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9

    if (!isPng && !isJpeg) return null
    return `data:image/${isPng ? 'png' : 'jpeg'};base64,${encoded}`
}

export function groupItemsByVariant(items: TableItem[]): Array<{
    name: string | null
    items: TableItem[]
    totalNet: Decimal
    totalVat: Decimal
    totalGross: Decimal
}> {
    const hasVariants = items.some(item => item.variantName)
    if (!hasVariants) {
        return [
            {
                name: null,
                items,
                totalNet: items.reduce((s, i) => s.plus(i.totalNet), new Decimal(0)),
                totalVat: items.reduce((s, i) => s.plus(i.totalVat), new Decimal(0)),
                totalGross: items.reduce((s, i) => s.plus(i.totalGross), new Decimal(0)),
            },
        ]
    }

    const groups: ReturnType<typeof groupItemsByVariant> = []

    const baseItems = items.filter(i => !i.variantName)
    if (baseItems.length > 0) {
        groups.push({
            name: null,
            items: baseItems,
            totalNet: baseItems.reduce((s, i) => s.plus(i.totalNet), new Decimal(0)),
            totalVat: baseItems.reduce((s, i) => s.plus(i.totalVat), new Decimal(0)),
            totalGross: baseItems.reduce((s, i) => s.plus(i.totalGross), new Decimal(0)),
        })
    }

    const variantNames = [
        ...new Set(items.filter(i => i.variantName).map(i => i.variantName!)),
    ]
    for (const vName of variantNames) {
        const vItems = items.filter(i => i.variantName === vName)
        groups.push({
            name: vName,
            items: vItems,
            totalNet: vItems.reduce((s, i) => s.plus(i.totalNet), new Decimal(0)),
            totalVat: vItems.reduce((s, i) => s.plus(i.totalVat), new Decimal(0)),
            totalGross: vItems.reduce((s, i) => s.plus(i.totalGross), new Decimal(0)),
        })
    }

    return groups
}
