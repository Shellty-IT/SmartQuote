import { describe, expect, it, vi } from 'vitest'
import { createSectionActions } from '@/lib/section-actions'

function setup(pageBreakAfter?: string[]) {
    const blocks = {
        sections: ['summary', 'scope', 'pricing'],
        pageBreakAfter,
        pricing: { enabled: false, title: 'Custom', price: 123 },
    }
    const onChange = vi.fn()
    return { blocks, onChange, actions: createSectionActions(blocks, onChange) }
}

describe('section editor actions', () => {
    it.each([[0, -1], [2, 1]] as const)('ignores movement beyond the document boundary (%i, %i)', (index, direction) => {
        const { actions, onChange } = setup()
        actions.move(index, direction)
        expect(onChange).not.toHaveBeenCalled()
    })

    it.each([[0, 1], [1, -1]] as const)('moves a section one position without changing its contents (%i, %i)', (index, direction) => {
        const { actions, blocks, onChange } = setup(['scope'])
        actions.move(index, direction)
        expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...blocks, sections: ['scope', 'summary', 'pricing'] })
        expect(blocks.sections).toEqual(['summary', 'scope', 'pricing'])
        expect(onChange.mock.calls[0][0].pricing).toBe(blocks.pricing)
    })

    it('removes a section and all of its page breaks, retaining the content for restoration', () => {
        const { actions, blocks, onChange } = setup(['cover', 'scope', 'scope', 'pricing'])
        actions.remove('scope')
        expect(onChange).toHaveBeenCalledExactlyOnceWith({
            ...blocks, sections: ['summary', 'pricing'], pageBreakAfter: ['cover', 'pricing'],
        })
        expect(blocks.pageBreakAfter).toEqual(['cover', 'scope', 'scope', 'pricing'])
    })

    it('restores removed sections at the end without enabling them or adding page breaks', () => {
        const { blocks, onChange } = setup(['cover'])
        const removed = { ...blocks, sections: ['summary', 'scope'] }
        createSectionActions(removed, onChange).restore('pricing')
        expect(onChange).toHaveBeenCalledExactlyOnceWith(blocks)
        expect(onChange.mock.calls[0][0].pricing.enabled).toBe(false)
    })

    it('adds a page break when legacy data omits the list', () => {
        const { actions, blocks, onChange } = setup()
        actions.togglePageBreakAfter('cover')
        expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...blocks, pageBreakAfter: ['cover'] })
    })

    it('removes every duplicate when toggling an existing page break', () => {
        const { actions, blocks, onChange } = setup(['cover', 'scope', 'scope'])
        actions.togglePageBreakAfter('scope')
        expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...blocks, pageBreakAfter: ['cover'] })
    })

    it('supports a sequence of edits using the latest state at each render', () => {
        const { blocks } = setup()
        let draft = blocks
        const update = (next: typeof draft) => { draft = next }
        createSectionActions(draft, update).remove('scope')
        createSectionActions(draft, update).restore('scope')
        createSectionActions(draft, update).move(2, -1)
        expect(draft.sections).toEqual(blocks.sections)
    })
})
