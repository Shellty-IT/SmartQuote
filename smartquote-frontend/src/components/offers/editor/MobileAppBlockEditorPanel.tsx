// src/components/offers/editor/MobileAppBlockEditorPanel.tsx
// Side panel + section manager for "Aplikacja mobilna - zaawansowana".
'use client'

import type { EditorPanelView } from '@/hooks/useEditorPanel'
import type { MobileAppBlocks, MobileAppSectionKey } from '@/lib/pdf/mobile-app-blocks'
import {
    CoverEditor, FooterEditor, VisionEditor, PlatformEditor, ScopeEditor,
    ArchitectureEditor, TimelineEditor, PricingEditor, PostLaunchEditor, AboutEditor,
} from './mobile-app-block-editors'
import type { OfferContext } from './block-editors'
import { SectionedBlockPanel } from './SectionedBlockPanel'

export type EditableMobileAppBlockKey = MobileAppSectionKey | 'cover' | 'footer'

const ALL_SECTION_KEYS: MobileAppSectionKey[] = [
    'vision', 'platform', 'scope', 'architecture', 'timeline', 'pricing', 'postlaunch', 'about',
]

const SECTION_LABELS: Record<MobileAppSectionKey, string> = {
    vision: 'Wizja projektu',
    platform: 'Wybór technologii',
    scope: 'Zakres funkcji (MVP / Full)',
    architecture: 'Architektura techniczna',
    timeline: 'Harmonogram & Etapy',
    pricing: 'Szczegółowa wycena',
    postlaunch: 'Post-launch & Utrzymanie',
    about: 'O mnie / portfolio',
}

function renderEditor(key: EditableMobileAppBlockKey, blocks: MobileAppBlocks, onChange: (b: MobileAppBlocks) => void, offerContext?: OfferContext) {
    switch (key) {
        case 'cover':        return <CoverEditor blocks={blocks} onChange={onChange} />
        case 'footer':       return <FooterEditor blocks={blocks} onChange={onChange} />
        case 'vision':       return <VisionEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'platform':     return <PlatformEditor blocks={blocks} onChange={onChange} />
        case 'scope':        return <ScopeEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'architecture': return <ArchitectureEditor blocks={blocks} onChange={onChange} />
        case 'timeline':     return <TimelineEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'pricing':      return <PricingEditor blocks={blocks} onChange={onChange} />
        case 'postlaunch':   return <PostLaunchEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'about':        return <AboutEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
    }
}

interface MobileAppBlockEditorPanelProps {
    view: NonNullable<EditorPanelView<EditableMobileAppBlockKey>>
    blocks: MobileAppBlocks
    onChange: (b: MobileAppBlocks) => void
    onClose: () => void
    onOpenSections: () => void
    offerContext?: OfferContext
}

export function MobileAppBlockEditorPanel({ offerContext, ...panel }: MobileAppBlockEditorPanelProps) {
    return (
        <SectionedBlockPanel
            {...panel}
            sectionLabels={SECTION_LABELS}
            allSections={ALL_SECTION_KEYS}
            renderEditor={(key) => renderEditor(key, panel.blocks, panel.onChange, offerContext)}
        />
    )
}
