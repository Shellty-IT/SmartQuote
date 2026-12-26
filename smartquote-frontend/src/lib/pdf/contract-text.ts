import { escapeHtml as esc } from './html-shell'
import { amountText, parseAmount, splitByPercent } from './money'

export function blank(value: string | undefined | null, label: string): string {
    const text = (value ?? '').trim()
    return text
        ? `<span>${esc(text)}</span>`
        : `<span class="blank${label.length <= 2 ? ' blank-short' : ''}" data-label="${esc(label)}"></span>`
}

export function blankFieldCss(editorMode: boolean): string {
    return `.blank{display:inline-block;min-width:120px;margin:0 2px;border-bottom:1px dotted currentColor;}
.blank-short{min-width:32px;}
.nowrap{white-space:nowrap;}
${editorMode ? '.blank::before{content:attr(data-label);opacity:.6;}' : ''}`
}

export function amountField(value: string): string {
    return `<span class="nowrap">${esc(amountText(value, 'PLN', '')) || `${blank('', 'KWOTA')} zł`}</span>`
}

export function instalmentFields(payments: { amount: string; percent: string }[], totalNet: string): string[] {
    const total = parseAmount(totalNet)
    const shares = total === null ? [] : splitByPercent(total, payments.map(payment => payment.percent))
    return payments.map(({ amount }, i) => amountField(amount.trim() || String(shares[i] ?? '')))
}

export function totalWordsClause(totalNet: string, totalWords: string, editorMode: boolean): string {
    const isOmitted = !totalWords.trim() && totalNet.trim() !== '' && !editorMode
    return isOmitted ? '' : ` (słownie: ${blank(totalWords, 'SŁOWNIE')})`
}

export function vatClause(vatRate: string): string {
    const rate = vatRate.trim()
    if (/^zw/i.test(rate)) return '(zwolnione z VAT)'
    return `+ VAT ${blank(/\d$/.test(rate) ? `${rate}%` : rate, '23% / zwolniony')}`
}

export function clauseRef<K extends string>(sections: readonly K[], key: K, whenHidden: string, suffix = ''): string {
    const index = sections.indexOf(key)
    return index === -1 ? whenHidden : `§ ${index + 1}${suffix}`
}

const pluralRules = new Intl.PluralRules('pl')

export function countForm(count: string, forms: { one: string; few: string; many: string }): string {
    const category = pluralRules.select(Number(count.replace(',', '.')))
    return category === 'one' || category === 'few' ? forms[category] : forms.many
}

export const HOURS = { one: 'godzina', few: 'godziny', many: 'godzin' }
export const YEARS = { one: 'rok', few: 'lata', many: 'lat' }
export const REVISION_ROUNDS = { one: 'runda', few: 'rundy', many: 'rund' }
