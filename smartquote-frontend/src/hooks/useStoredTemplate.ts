'use client'

import { useCallback, useEffect, useState } from 'react'
import { readStoredTemplate, storeTemplate } from '@/lib/default-templates'

const SAVED_INDICATOR_MS = 2000

export function useStoredTemplate<T>(storageKey: string, merge: (saved: unknown) => T) {
    const [value, setValue] = useState<T>(() => merge(readStoredTemplate(storageKey)))
    const [savedAt, setSavedAt] = useState<number | null>(null)

    useEffect(() => {
        if (savedAt === null) return
        const timer = setTimeout(() => setSavedAt(null), SAVED_INDICATOR_MS)
        return () => clearTimeout(timer)
    }, [savedAt])

    const update = useCallback((next: T) => {
        setValue(next)
        storeTemplate(storageKey, next)
        setSavedAt(Date.now())
    }, [storageKey])

    const reset = useCallback(() => {
        const defaults = merge(null)
        setValue(defaults)
        storeTemplate(storageKey, defaults)
    }, [storageKey, merge])

    return { value, isSaved: savedAt !== null, update, reset }
}
