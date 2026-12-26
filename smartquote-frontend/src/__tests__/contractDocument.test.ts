import { describe, expect, it } from 'vitest'
import { buildDefaultContractDedicatedBlocks } from '@/lib/pdf/contract-dedicated-blocks'
import { buildContractDedicatedHtml } from '@/lib/pdf/contract-dedicated-html'
import { buildDefaultContractMobileBlocks } from '@/lib/pdf/contract-mobile-blocks'
import { buildContractMobileHtml } from '@/lib/pdf/contract-mobile-html'
import { buildDefaultContractServicesBlocks } from '@/lib/pdf/contract-services-blocks'
import { buildContractServicesHtml } from '@/lib/pdf/contract-services-html'
import { buildDefaultContractBlocks } from '@/lib/pdf/contract-short-blocks'
import { buildContractShortHtml } from '@/lib/pdf/contract-short-html'
import { buildDefaultContractSlaBlocks } from '@/lib/pdf/contract-sla-blocks'
import { buildContractSlaHtml } from '@/lib/pdf/contract-sla-html'
import { splitByPercent } from '@/lib/pdf/money'

const text = (html: string) => html
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|\u00a0|\u202f/g, ' ')
    .replace(/\s+/g, ' ')

const sectionNumbers = (html: string) =>
    [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)]
        .map(([, heading]) => text(heading).match(/§\s?(\d+)/)?.[1])
        .filter(Boolean)
        .map(Number)

describe('splitByPercent', () => {
    it('adds up to the full amount when the shares cover 100%', () => {
        expect(splitByPercent(12345.67, ['50', '50'])).toEqual([6172.84, 6172.83])
        expect(splitByPercent(100, ['33,33%', '33,33%', '33,34%'])).toEqual([33.33, 33.33, 33.34])
    })

    it('does not hide shares that miss 100%', () => {
        expect(splitByPercent(1000, ['30', '30'])).toEqual([300, 300])
        expect(splitByPercent(1000, ['100', ''])).toEqual([1000, null])
    })
})

describe('contract documents', () => {
    it.each([
        ['dedicated', buildDefaultContractDedicatedBlocks, buildContractDedicatedHtml],
        ['sla', buildDefaultContractSlaBlocks, buildContractSlaHtml],
        ['mobile', buildDefaultContractMobileBlocks, buildContractMobileHtml],
    ] as const)('keeps %s paragraph numbers continuous after hiding a section', (_type, defaults, render) => {
        const blocks = defaults()
        const all = sectionNumbers(render(blocks as never))
        blocks.sections.splice(3, 1)

        expect(all.length).toBeGreaterThan(3)
        expect(sectionNumbers(render(blocks as never))).toEqual(all.slice(0, -1))
    })

    it('points clauses at the current paragraph numbers', () => {
        const blocks = buildDefaultContractMobileBlocks()
        const paragraph = (html: string) => text(html).match(/wysokości wynagrodzenia z § (\d+)/)?.[1]
        const before = Number(paragraph(buildContractMobileHtml(blocks)))
        blocks.sections.splice(3, 1)

        expect(Number(paragraph(buildContractMobileHtml(blocks)))).toBe(before - 1)
    })

    it('calculates instalments from the total', () => {
        const blocks = buildDefaultContractMobileBlocks()
        blocks.payment.totalNet = '12 345,67'
        const document = text(buildContractMobileHtml(blocks))

        for (const amount of ['12 345,67 zł', '3 703,70 zł', '4 938,27 zł']) expect(document).toContain(amount)
    })

    it.each([
        ['short', buildDefaultContractBlocks, buildContractShortHtml],
        ['services', buildDefaultContractServicesBlocks, buildContractServicesHtml],
        ['dedicated', buildDefaultContractDedicatedBlocks, buildContractDedicatedHtml],
        ['sla', buildDefaultContractSlaBlocks, buildContractSlaHtml],
        ['mobile', buildDefaultContractMobileBlocks, buildContractMobileHtml],
    ] as const)('leaves blank fields instead of editor hints in the final %s contract', (_type, defaults, render) => {
        const hints = /DD\.MM\.RRRR|\bX+\s?zł|IMIĘ NAZWISKO|\[[A-ZĄĆĘŁŃÓŚŹŻ ]+\]/

        expect(text(render(defaults() as never))).not.toMatch(hints)
    })
})
