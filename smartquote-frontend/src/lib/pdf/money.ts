// src/lib/pdf/money.ts
// Shared money helpers for PDF templates. Centralises currency formatting and the
// "which figure do we show?" decision so every template resolves the headline
// price the same way: a manual override wins, otherwise the offer's computed
// total for the chosen net/gross type is used.

export type PriceType = 'net' | 'gross'

export interface OfferTotals {
    totalNet?: number | null
    totalGross?: number | null
}

export const DEFAULT_VAT_RATE = 23
export const PRICE_ON_REQUEST = 'do wyceny'

export interface PriceBreakdown {
    net: number
    gross: number
    vat: number
    vatRate: number | null
    type: PriceType
}

export function round2(value: number): number {
    return Math.round(value * 100) / 100
}

function currencySymbol(currency: string): string {
    return currency === 'PLN' ? 'zł' : currency
}

/** Polish-locale currency formatting, e.g. 12 300 zł. */
export function formatMoney(amount: number, currency = 'PLN'): string {
    const n = Number.isFinite(amount) ? round2(amount) : 0
    const decimals = Number.isInteger(n) ? 0 : 2
    const formatted = n.toLocaleString('pl-PL', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: 'always',
    })
    return `${formatted} ${currencySymbol(currency)}`
}

export function priceTypeLabel(type: PriceType): string {
    return type === 'gross' ? 'brutto' : 'netto'
}

/**
 * Resolve the headline price for a single-total template.
 *
 * - `priceOverride` (when > 0) is the manual amount the user typed in the editor;
 *   it is interpreted as already being in the chosen `priceType`.
 * - Otherwise the offer's computed total for that type is used (so the price the
 *   user built from line items actually appears on the document).
 * - `amount` is null only when there is neither an override nor a usable offer
 *   total — callers fall back to any legacy free-text price field they hold.
 */
export function resolveHeadlinePrice(
    opts: { priceOverride?: number | null; priceType?: PriceType } & OfferTotals,
): { amount: number | null; type: PriceType; label: string } {
    const type: PriceType = opts.priceType === 'gross' ? 'gross' : 'net'
    const label = priceTypeLabel(type)

    if (opts.priceOverride != null && opts.priceOverride > 0) {
        return { amount: opts.priceOverride, type, label }
    }
    const fromOffer = type === 'gross' ? opts.totalGross : opts.totalNet
    return {
        amount: fromOffer != null && fromOffer > 0 ? fromOffer : null,
        type,
        label,
    }
}

export function splitPrice(amount: number, type: PriceType, vatRate = DEFAULT_VAT_RATE): PriceBreakdown & { vatRate: number } {
    const multiplier = 1 + vatRate / 100
    const net = type === 'net' ? amount : round2(amount / multiplier)
    const gross = type === 'gross' ? amount : round2(amount * multiplier)
    return { net, gross, vat: round2(gross - net), vatRate, type }
}

export function resolvePriceBreakdown(
    opts: { priceOverride?: number | null; priceType: PriceType; vatRate?: number } & OfferTotals,
): PriceBreakdown | null {
    const { priceOverride, priceType: type, vatRate, totalNet, totalGross } = opts
    if (priceOverride != null && priceOverride > 0) return splitPrice(priceOverride, type, vatRate)
    if (!totalGross || totalGross <= 0) return null
    if (!totalNet || totalNet <= 0) return { ...splitPrice(totalGross, 'gross', vatRate), type }

    const vat = round2(totalGross - totalNet)
    const rate = (vat / totalNet) * 100
    const isSingleRate = Math.abs(rate - Math.round(rate)) < 0.05
    return { net: totalNet, gross: totalGross, vat, vatRate: isSingleRate ? Math.round(rate) : null, type }
}

export function vatLabel(vatRate: number | null): string {
    return vatRate === null ? 'VAT' : `VAT ${vatRate}%`
}

export function parseAmount(text: string | null | undefined): number | null {
    const normalized = (text ?? '').replace(/\s|zł|PLN/gi, '').replace(',', '.')
    return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : null
}

const UNSET_AMOUNT = /^[X\s0]*$/i

export function amountText(text: string | null | undefined, currency = 'PLN', unset = PRICE_ON_REQUEST): string {
    const value = (text ?? '').trim()
    if (UNSET_AMOUNT.test(value)) return unset
    const amount = parseAmount(value)
    if (amount !== null) return formatMoney(amount, currency)
    return /\d$/.test(value) ? `${value} ${currencySymbol(currency)}` : value
}

export function splitByPercent(amount: number, percentTexts: string[]): Array<number | null> {
    const percents = percentTexts.map(text => parseAmount(text.replace('%', '')) ?? 0)
    const shares = percents.map(percent => round2(amount * percent / 100))
    const lastIndex = percents.findLastIndex(percent => percent > 0)
    if (sum(percents) === 100) {
        shares[lastIndex] = round2(shares[lastIndex] + amount - sum(shares))
    }
    return shares.map(share => share || null)
}

function sum(values: number[]): number {
    return round2(values.reduce((total, value) => total + value, 0))
}
