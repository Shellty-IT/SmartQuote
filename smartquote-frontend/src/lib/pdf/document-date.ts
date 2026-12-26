const TIME_ZONE = 'Europe/Warsaw'

const DATE_STYLES = {
    short: { day: 'numeric', month: '2-digit', year: 'numeric' },
    numeric: { day: '2-digit', month: '2-digit', year: 'numeric' },
    long: { day: 'numeric', month: 'long', year: 'numeric' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>

export function formatDate(value: string | Date, style: keyof typeof DATE_STYLES = 'numeric'): string {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleDateString('pl-PL', { ...DATE_STYLES[style], timeZone: TIME_ZONE })
}

export function resolveValidUntil(
    offer: { createdAt: string | Date; validUntil?: string | null },
    validityDays: number,
): Date {
    if (offer.validUntil) return new Date(offer.validUntil)
    const date = new Date(offer.createdAt)
    date.setDate(date.getDate() + validityDays)
    return date
}
