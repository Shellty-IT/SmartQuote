// src/hooks/useResizablePanel.ts
// Drag-to-resize panel hook shared by document editors.
import {
    useState,
    useRef,
    useCallback,
    useEffect,
    type CSSProperties,
    type MouseEvent as ReactMouseEvent,
} from 'react'

const DEFAULT_PREVIEW_RATIO = 0.55
const MIN_PREVIEW_WIDTH = 320
const MIN_EDITOR_WIDTH = 280
const HANDLE_WIDTH = 8

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function clampPreviewRatio(ratio: number, containerWidth: number) {
    const availableWidth = Math.max(1, containerWidth - HANDLE_WIDTH)
    const minRatio = MIN_PREVIEW_WIDTH / availableWidth
    const maxRatio = (availableWidth - MIN_EDITOR_WIDTH) / availableWidth

    if (minRatio > maxRatio) return clamp(ratio, 0, 1)
    return clamp(ratio, minRatio, maxRatio)
}

function readSavedRatio(storageKey: string) {
    if (typeof window === 'undefined') return DEFAULT_PREVIEW_RATIO
    try {
        const saved = parseFloat(localStorage.getItem(storageKey) ?? '')
        if (saved > 0 && saved < 1) return saved
    } catch { /* ignore */ }
    return DEFAULT_PREVIEW_RATIO
}

export function useResizablePanel(storageKey: string) {
    const containerRef = useRef<HTMLDivElement | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [previewRatio, setPreviewRatio] = useState(() => readSavedRatio(storageKey))

    useEffect(() => {
        const handleResize = () => {
            const containerWidth = containerRef.current?.getBoundingClientRect().width
            if (!containerWidth) return
            setPreviewRatio(current => clampPreviewRatio(current, containerWidth))
        }

        handleResize()
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    const onResizeMouseDown = useCallback((e: ReactMouseEvent) => {
        e.preventDefault()

        const container = containerRef.current
        if (!container) return

        let ratio: number | null = null
        setIsDragging(true)

        const onMouseMove = (ev: MouseEvent) => {
            const rect = container.getBoundingClientRect()
            const availableWidth = Math.max(1, rect.width - HANDLE_WIDTH)
            ratio = clampPreviewRatio((ev.clientX - rect.left) / availableWidth, rect.width)
            setPreviewRatio(ratio)
        }

        const onMouseUp = () => {
            setIsDragging(false)
            if (ratio !== null) {
                try { localStorage.setItem(storageKey, String(ratio)) } catch { /* quota */ }
            }
            document.removeEventListener('mousemove', onMouseMove)
            document.removeEventListener('mouseup', onMouseUp)
        }

        document.addEventListener('mousemove', onMouseMove)
        document.addEventListener('mouseup', onMouseUp)
    }, [storageKey])

    const transition = isDragging ? 'none' : undefined

    const previewPanelStyle: CSSProperties = {
        flex: `0 0 calc(${previewRatio * 100}% - ${HANDLE_WIDTH * previewRatio}px)`,
        minWidth: MIN_PREVIEW_WIDTH,
        transition,
    }

    const editorPanelStyle: CSSProperties = {
        flex: '1 1 0',
        minWidth: MIN_EDITOR_WIDTH,
        transition,
    }

    const handleStyle: CSSProperties = {
        flex: `0 0 ${HANDLE_WIDTH}px`,
        transition,
    }

    return {
        containerRef,
        previewPanelStyle,
        editorPanelStyle,
        handleStyle,
        isDragging,
        onResizeMouseDown,
    }
}
