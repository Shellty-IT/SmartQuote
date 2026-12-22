import { useCallback, useState } from 'react'

export type EditorPanelView<TKey extends string> =
    | { kind: 'block'; key: TKey }
    | { kind: 'sections' }
    | null

export function useEditorPanel<TKey extends string>(blockKeys: readonly TKey[]) {
    const [view, setView] = useState<EditorPanelView<TKey>>(null)

    const selectBlock = useCallback((key: string) => {
        const blockKey = blockKeys.find(candidate => candidate === key)
        if (blockKey) setView({ kind: 'block', key: blockKey })
    }, [blockKeys])

    const openSections = useCallback(() => setView({ kind: 'sections' }), [])
    const toggleSections = useCallback(
        () => setView(current => current?.kind === 'sections' ? null : { kind: 'sections' }),
        [],
    )
    const closePanel = useCallback(() => setView(null), [])

    return {
        view,
        activeBlock: view?.kind === 'block' ? view.key : null,
        showSections: view?.kind === 'sections',
        selectBlock,
        openSections,
        toggleSections,
        closePanel,
    }
}
