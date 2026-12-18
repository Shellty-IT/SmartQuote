interface SectionLayout {
    sections: string[]
    pageBreakAfter?: string[]
}

/** Works with both a local draft setter and an immediate save callback. */
export function createSectionActions<T extends SectionLayout>(blocks: T, onChange: (blocks: T) => void) {
    const { sections } = blocks
    const pageBreakAfter = blocks.pageBreakAfter ?? []

    return {
        move(index: number, direction: -1 | 1) {
            const target = index + direction
            if (target < 0 || target >= sections.length) return
            const next = [...sections]
            ;[next[index], next[target]] = [next[target], next[index]]
            onChange({ ...blocks, sections: next })
        },
        remove(key: T['sections'][number]) {
            onChange({
                ...blocks,
                sections: sections.filter(section => section !== key),
                pageBreakAfter: pageBreakAfter.filter(section => section !== key),
            })
        },
        restore(key: T['sections'][number]) {
            onChange({ ...blocks, sections: [...sections, key] })
        },
        togglePageBreakAfter(key: NonNullable<T['pageBreakAfter']>[number]) {
            onChange({
                ...blocks,
                pageBreakAfter: pageBreakAfter.includes(key)
                    ? pageBreakAfter.filter(section => section !== key)
                    : [...pageBreakAfter, key],
            })
        },
    }
}
