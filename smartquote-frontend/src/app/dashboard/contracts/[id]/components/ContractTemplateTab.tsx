// src/app/dashboard/contracts/[id]/components/ContractTemplateTab.tsx
// Tab for editing and downloading the contract template.
// Mirrors the TemplateTab pattern used for offer proposals.
'use client'

import { useCallback, useMemo, useState } from 'react'
import { Eye, Download } from 'lucide-react'
import { Button } from '@/components/ui'
import { PdfPreviewModal } from '@/components/pdf/PdfPreviewModal'
import { ContractBlocksEditor } from '@/components/contracts/editor/ContractBlocksEditor'
import { useToast } from '@/contexts/ToastContext'
import { usePdfPreview } from '@/hooks/usePdfPreview'
import { useTranslations } from '@/i18n'
import { contractsApi } from '@/lib/api'
import { downloadContractDocument, getContractHtmlPreviewUrl } from '@/lib/document-pdf'
import { resolveContractBlocks, type ContractBlocks, type ContractBlockTemplate } from '@/lib/pdf/contract-block-registry'
import { downloadBlob } from '@/lib/utils'
import type { Contract } from '@/types'

const FILENAME_SUFFIXES: Record<Contract['templateType'], string> = {
    classic: '',
    short: '_strona',
    services: '_sklep',
    dedicated: '_system_dedykowany',
    sla: '_opieka_it',
    mobile: '_aplikacja_mobilna',
}

interface ActionBarProps {
    onPreview: () => void
    isPreviewing?: boolean
    onDownload: () => void
    isDownloading: boolean
    hint: string
}

function ActionBar({ onPreview, isPreviewing = false, onDownload, isDownloading, hint }: ActionBarProps) {
    const t = useTranslations('contractDetailPage')

    return (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
            <Button variant="outline" onClick={onPreview} disabled={isPreviewing}>
                <Eye className="h-4 w-4" />
                {isPreviewing ? '…' : t.templatePreviewBtn}
            </Button>
            <Button variant="outline" onClick={onDownload} disabled={isDownloading}>
                <Download className="h-4 w-4" />
                {isDownloading ? '…' : t.templateDownloadBtn}
            </Button>
            <p className="flex-1 text-xs text-muted-foreground">{hint}</p>
        </div>
    )
}

interface TemplateProps {
    contract: Contract
    onDownload: () => void
    isDownloading: boolean
}

function ClassicTemplate({ contract, onDownload, isDownloading }: TemplateProps) {
    const t = useTranslations('contractDetailPage')
    const preview = usePdfPreview()

    return (
        <div className="space-y-6">
            <ActionBar
                onPreview={() => preview.open(
                    () => downloadContractDocument(contract.id, 'classic'),
                    () => t.toasts.pdfPreviewError,
                )}
                isPreviewing={preview.isLoading}
                onDownload={onDownload}
                isDownloading={isDownloading}
                hint={t.classicTemplateHint}
            />
            <PdfPreviewModal
                isOpen={preview.isOpen}
                onClose={preview.close}
                pdfUrl={preview.url}
                error={preview.error}
                title={t.pdfPreview.title.replace('{number}', contract.number)}
                frameTitle={t.pdfPreview.frameTitle}
                openInNewTabLabel={t.pdfPreview.openInNewTab}
                loadingLabel={t.pdfPreview.loading}
            />
        </div>
    )
}

interface BlockTemplateProps<K extends ContractBlockTemplate> extends TemplateProps {
    type: K
    onSaved: () => void
}

function BlockTemplate<K extends ContractBlockTemplate>({
    type,
    contract,
    onSaved,
    onDownload,
    isDownloading,
}: BlockTemplateProps<K>) {
    const t = useTranslations('contractDetailPage')
    const toast = useToast()
    const [blocks, setBlocks] = useState<ContractBlocks[K]>(
        () => resolveContractBlocks(type, contract.blocks, contract.number),
    )
    const [isPreviewOpen, setIsPreviewOpen] = useState(false)
    const previewTitle = type === 'short' ? t.templateShortPreviewTitle : t.contractPreviewTitle

    const aiContext = useMemo(() => ({
        title: contract.title,
        clientName: contract.client?.name ?? '',
        totalGross: 0,
        currency: 'PLN',
    }), [contract.title, contract.client?.name])

    const handleBlocksChange = useCallback(async (updated: ContractBlocks[K]) => {
        setBlocks(updated)
        try {
            await contractsApi.update(contract.id, { blocks: updated })
            onSaved()
        } catch {
            toast.error(t.templateSaveError, contract.number)
        }
    }, [contract.id, contract.number, t.templateSaveError, toast, onSaved])

    return (
        <div className="space-y-6">
            <ContractBlocksEditor
                type={type}
                blocks={blocks}
                onBlocksChange={handleBlocksChange}
                onDownloadPdf={onDownload}
                isDownloading={isDownloading}
                aiContext={aiContext}
            />
            <ActionBar
                onPreview={() => setIsPreviewOpen(true)}
                onDownload={onDownload}
                isDownloading={isDownloading}
                hint={t.clickSectionHint}
            />
            <PdfPreviewModal
                isOpen={isPreviewOpen}
                onClose={() => setIsPreviewOpen(false)}
                pdfUrl={getContractHtmlPreviewUrl(contract.id, type)}
                error={null}
                title={previewTitle.replace('{number}', contract.number)}
                frameTitle={t.contractPreviewFrameTitle}
                openInNewTabLabel={t.pdfPreview.openInNewTab}
                loadingLabel={t.pdfPreview.loading}
                frameType="html"
            />
        </div>
    )
}

interface ContractTemplateTabProps {
    contract: Contract
    onSaved: () => void
}

export function ContractTemplateTab({ contract, onSaved }: ContractTemplateTabProps) {
    const { toasts } = useTranslations('contractDetailPage')
    const toast = useToast()
    const type = contract.templateType ?? 'classic'
    const [isDownloading, setIsDownloading] = useState(false)

    const handleDownload = async () => {
        setIsDownloading(true)
        try {
            const filename = `Umowa_${contract.number.replace(/\//g, '-')}${FILENAME_SUFFIXES[type]}.pdf`
            downloadBlob(await downloadContractDocument(contract.id, type), filename)
            toast.success(toasts.pdfDownloaded, contract.number)
        } catch {
            toast.error(toasts.pdfError, toasts.pdfErrorDesc)
        } finally {
            setIsDownloading(false)
        }
    }

    const templateProps = { contract, onDownload: handleDownload, isDownloading }

    return type === 'classic'
        ? <ClassicTemplate {...templateProps} />
        : <BlockTemplate key={type} type={type} onSaved={onSaved} {...templateProps} />
}
