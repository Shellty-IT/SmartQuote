'use client'

import { useCallback, useEffect, useState } from 'react'

export function usePdfPreview() {
    const [isOpen, setIsOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [url, setUrl] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => () => {
        if (url) URL.revokeObjectURL(url)
    }, [url])

    const open = async (load: () => Promise<Blob>, describeError: (err: unknown) => string) => {
        setIsLoading(true)
        setError(null)
        try {
            setUrl(URL.createObjectURL(await load()))
        } catch (err) {
            setError(describeError(err))
        } finally {
            setIsOpen(true)
            setIsLoading(false)
        }
    }

    const close = useCallback(() => {
        setIsOpen(false)
        setError(null)
        setUrl(null)
    }, [])

    return { isOpen, isLoading, url, error, open, close }
}
