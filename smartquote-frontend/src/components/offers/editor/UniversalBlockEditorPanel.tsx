// src/components/offers/editor/UniversalBlockEditorPanel.tsx
// Side panel for editing blocks in "Szablon uniwersalny" offer template.
'use client'

import type { EditorPanelView } from '@/hooks/useEditorPanel'
import type { UniversalBlocks, UniversalSectionKey } from '@/lib/pdf/universal-blocks'
import {
    CoverEditor, SummaryEditor, NeedsEditor, ScopeEditor,
    TimelineEditor, PricingEditor, TermsEditor, FooterEditor,
} from './universal-block-editors'
import type { OfferContext } from './block-editors'
import { SectionedBlockPanel } from './SectionedBlockPanel'

export type EditableUniversalBlockKey = UniversalSectionKey | 'cover' | 'footer'

const ALL_SECTION_KEYS: UniversalSectionKey[] = ['summary', 'needs', 'scope', 'timeline', 'pricing', 'terms']

const SECTION_LABELS: Record<UniversalSectionKey, string> = {
    summary:  'Streszczenie',
    needs:    'Potrzeby klienta',
    scope:    'Zakres prac',
    timeline: 'Harmonogram',
    pricing:  'Wycena',
    terms:    'Warunki współpracy',
}

function renderEditor(key: EditableUniversalBlockKey, blocks: UniversalBlocks, onChange: (b: UniversalBlocks) => void, offerContext?: OfferContext) {
    switch (key) {
        case 'cover':    return <CoverEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'footer':   return <FooterEditor blocks={blocks} onChange={onChange} />
        case 'summary':  return <SummaryEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'needs':    return <NeedsEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'scope':    return <ScopeEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'timeline': return <TimelineEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
        case 'pricing':  return <PricingEditor blocks={blocks} onChange={onChange} />
        case 'terms':    return <TermsEditor blocks={blocks} onChange={onChange} offerContext={offerContext} />
    }
}

interface UniversalBlockEditorPanelProps {
    view: NonNullable<EditorPanelView<EditableUniversalBlockKey>>
    blocks: UniversalBlocks
    onChange: (b: UniversalBlocks) => void
    onClose: () => void
    onOpenSections: () => void
    offerContext?: OfferContext
}

export function UniversalBlockEditorPanel({ offerContext, ...panel }: UniversalBlockEditorPanelProps) {
    return (
        <SectionedBlockPanel
            {...panel}
            sectionLabels={SECTION_LABELS}
            allSections={ALL_SECTION_KEYS}
            renderEditor={(key) => renderEditor(key, panel.blocks, panel.onChange, offerContext)}
        />
    )
}
