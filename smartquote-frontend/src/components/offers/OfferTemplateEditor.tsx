'use client'

import { useMemo, type FunctionComponent } from 'react'
import { ProposalDocumentEditor } from '@/components/offers/editor/ProposalDocumentEditor'
import { ShopDocumentEditor } from '@/components/offers/ShopDocumentEditor'
import { WebsiteV2DocumentEditor } from '@/components/offers/WebsiteV2DocumentEditor'
import { WebsiteV3DocumentEditor } from '@/components/offers/WebsiteV3DocumentEditor'
import { SupportDocumentEditor } from '@/components/offers/SupportDocumentEditor'
import { MobileAppDocumentEditor } from '@/components/offers/MobileAppDocumentEditor'
import { MobileSimpleDocumentEditor } from '@/components/offers/MobileSimpleDocumentEditor'
import { UniversalDocumentEditor } from '@/components/offers/UniversalDocumentEditor'
import type { OfferContext } from '@/components/offers/editor/block-editors'
import type { OfferBlocks, OfferBlockTemplate } from '@/lib/pdf/offer-block-registry'
import { toDocumentData, toSummaryData, type OfferIssuer, type OfferPreview } from '@/lib/pdf/offer-preview-data'

type DocumentData = ReturnType<typeof toDocumentData>
type SummaryData = ReturnType<typeof toSummaryData>

interface OfferData {
    proposal: DocumentData
    shop: DocumentData
    website_v2: DocumentData
    website_v3: DocumentData
    support: SummaryData
    mobile_app: SummaryData
    mobile_simple: SummaryData
    universal: SummaryData
}

interface EditorProps<TBlocks> {
    blocks: TBlocks
    onBlocksChange: (blocks: TBlocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    offerContext?: OfferContext
}

interface TemplateEditor<TBlocks, TData> {
    Editor: FunctionComponent<EditorProps<TBlocks> & { offer: TData }>
    toData: (offer: OfferPreview, issuer: OfferIssuer) => TData
}

const TEMPLATE_EDITORS: { [K in OfferBlockTemplate]: TemplateEditor<OfferBlocks[K], OfferData[K]> } = {
    proposal: { Editor: ProposalDocumentEditor, toData: toDocumentData },
    shop: { Editor: ShopDocumentEditor, toData: toDocumentData },
    website_v2: { Editor: WebsiteV2DocumentEditor, toData: toDocumentData },
    website_v3: { Editor: WebsiteV3DocumentEditor, toData: toDocumentData },
    support: { Editor: SupportDocumentEditor, toData: toSummaryData },
    mobile_app: { Editor: MobileAppDocumentEditor, toData: toSummaryData },
    mobile_simple: { Editor: MobileSimpleDocumentEditor, toData: toSummaryData },
    universal: { Editor: UniversalDocumentEditor, toData: toSummaryData },
}

interface OfferTemplateEditorProps<K extends OfferBlockTemplate> extends EditorProps<OfferBlocks[K]> {
    type: K
    offer: OfferPreview
    issuer: OfferIssuer
}

export function OfferTemplateEditor<K extends OfferBlockTemplate>({
    type,
    offer,
    issuer,
    ...editorProps
}: OfferTemplateEditorProps<K>) {
    const { Editor, toData } = TEMPLATE_EDITORS[type]
    const data = useMemo(() => toData(offer, issuer), [toData, offer, issuer])

    return <Editor {...editorProps} offer={data} />
}
