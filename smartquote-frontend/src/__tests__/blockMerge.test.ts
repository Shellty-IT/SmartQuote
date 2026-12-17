import { describe, expect, it } from 'vitest'
import { filterValidKeys, mergeBlock } from '@/lib/pdf/block-merge'

describe('saved block compatibility', () => {
    it('preserves explicitly empty lists and falsy scalar values', () => {
        const defaults = { title: 'Default', enabled: true, price: 10, items: ['default'] }
        expect(mergeBlock(defaults, { title: '', enabled: false, price: 0, items: [] }, ['items']))
            .toEqual({ title: '', enabled: false, price: 0, items: [] })
    })

    it('only restores nullish values for fields that opt into fallback', () => {
        const defaults = { title: 'Default', items: ['default'] }
        const saved = { title: undefined, items: undefined }
        expect(mergeBlock(defaults, saved, ['items'])).toEqual({ title: undefined, items: ['default'] })
        expect(saved).toEqual({ title: undefined, items: undefined })
        expect(defaults).toEqual({ title: 'Default', items: ['default'] })
    })

    it('keeps the original nullish policy for malformed, non-null saved values', () => {
        const defaults = { items: ['default'] }
        expect(mergeBlock(defaults, { items: 'legacy' } as unknown as typeof defaults, ['items']))
            .toEqual({ items: 'legacy' })
        expect(mergeBlock(defaults, { items: null } as unknown as typeof defaults, ['items']))
            .toEqual(defaults)
    })

    it('preserves references to saved lists and does not mutate source objects', () => {
        const items = ['custom']
        const defaults = Object.freeze({ items: ['default'], title: 'Default' })
        const saved = Object.freeze({ items, title: 'Custom' })
        const result = mergeBlock(defaults, saved, ['items'])
        expect(result.items).toBe(items)
        expect(result).not.toBe(defaults)
        expect(result).not.toBe(saved)
    })

    it('filters unknown keys without reordering, deduplicating or mutating the input', () => {
        const saved = Object.freeze(['pricing', 'legacy', 'summary', 'pricing'])
        expect(filterValidKeys(saved, ['summary'], new Set(['summary', 'pricing'])))
            .toEqual(['pricing', 'summary', 'pricing'])
    })

    it.each([undefined, null, false, 0, 'summary', {}])('uses the fallback for non-array sections: %j', saved => {
        const defaults = ['summary']
        expect(filterValidKeys(saved, defaults, new Set(defaults))).toBe(defaults)
    })
})

interface TemplateModule {
    [name: string]: unknown
}
interface Layout {
    sections: string[]
    pageBreakAfter: string[]
    version: number
}

// Exercise every single-list template through its public merge function.
const templates = Object.entries(import.meta.glob<TemplateModule>('../lib/pdf/*-blocks.ts', { eager: true }))
    .filter(([path]) => !path.endsWith('/proposal-blocks.ts'))
    .map(([path, module]) => ({
        path,
        build: Object.entries(module).find(([name]) => name.startsWith('buildDefault'))![1] as () => Layout,
        merge: Object.entries(module).find(([name]) => name.startsWith('merge'))![1] as (saved: unknown) => Layout,
    }))

describe.each(templates)('$path', ({ build, merge }) => {
    it('keeps customized section order, duplicates and valid page breaks', () => {
        const defaults = build()
        const first = defaults.sections[0]
        const last = defaults.sections.at(-1)!
        const header = 'header' in defaults ? 'header' : 'cover'
        const result = merge({
            sections: [last, 'legacy', first, last],
            pageBreakAfter: [header, last, 'legacy', first, last],
            version: 999,
        })
        expect(result.sections).toEqual([last, first, last])
        expect(result.pageBreakAfter).toEqual([header, last, first, last])
        expect(result.version).toBe(1)
    })

    it('preserves intentional removal of all sections and page breaks', () => {
        const result = merge({ sections: [], pageBreakAfter: [] })
        expect(result.sections).toEqual([])
        expect(result.pageBreakAfter).toEqual([])
    })

    it('recovers default layout for malformed saved section lists', () => {
        const defaults = build()
        const result = merge({ sections: 'invalid', pageBreakAfter: {} })
        expect(result.sections).toEqual(defaults.sections)
        expect(result.pageBreakAfter).toEqual(defaults.pageBreakAfter)
    })
})
