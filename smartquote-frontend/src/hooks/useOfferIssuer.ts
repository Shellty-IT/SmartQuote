'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import { settingsApi } from '@/lib/api'
import type { OfferIssuer } from '@/lib/pdf/offer-preview-data'
import type { CompanyInfo } from '@/types'

export function useOfferIssuer(): OfferIssuer {
    const { data: session } = useSession()
    const [company, setCompany] = useState<CompanyInfo | null>(null)
    const [avatar, setAvatar] = useState<string | null>(null)
    const name = session?.user?.name ?? null
    const email = session?.user?.email ?? ''

    useEffect(() => {
        settingsApi.getCompany().then(setCompany).catch(() => {})
        settingsApi.getProfile().then(profile => setAvatar(profile.avatar)).catch(() => {})
    }, [])

    return useMemo(() => ({ name, email, avatar, company }), [name, email, avatar, company])
}
