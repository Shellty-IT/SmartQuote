// src/services/email/email-attachment-resolver.ts
import { config } from '../../config';
import { pdfService } from '../pdf';
import { mapToPDFContract, mapToPDFOffer } from '../pdf/data-mapper';
import { safePdfFilename } from '../pdf/helpers';
import { offersRepository } from '../../repositories/offers.repository';
import { contractsRepository } from '../../repositories/contracts.repository';
import { emailComposerRepository } from '../../repositories/email-composer.repository';
import { NotFoundError } from '../../errors/domain.errors';
import type { EmailAttachment } from '../../types';
import type { MailAttachment } from './email-transport';

async function generateOfferPdfAttachment(offerId: string, userId: string): Promise<MailAttachment> {
    const offer = await offersRepository.findByIdWithUser(offerId, userId);
    if (!offer) throw new NotFoundError('Oferta');

    return {
        filename: safePdfFilename(`Oferta_${offer.number}.pdf`),
        content: await pdfService.generateOfferPDF({ ...mapToPDFOffer(offer), acceptanceLog: null }),
        contentType: 'application/pdf',
    };
}

async function generateContractPdfAttachment(contractId: string, userId: string): Promise<MailAttachment> {
    const contract = await contractsRepository.findByIdWithUser(contractId, userId);
    if (!contract) throw new NotFoundError('Umowa');

    return {
        filename: safePdfFilename(`Umowa_${contract.number}.pdf`),
        content: await pdfService.generateContractPDF({ ...mapToPDFContract(contract), signatureLog: null }),
        contentType: 'application/pdf',
    };
}

export async function resolveAttachments(
    attachments: EmailAttachment[],
    userId: string,
): Promise<{
    mailAttachments: MailAttachment[];
    linkLines: string[];
}> {
    const mailAttachments: MailAttachment[] = [];
    const linkLines: string[] = [];

    for (const att of attachments) {
        if (att.type === 'offer_pdf') {
            mailAttachments.push(await generateOfferPdfAttachment(att.resourceId, userId));
        } else if (att.type === 'contract_pdf') {
            mailAttachments.push(await generateContractPdfAttachment(att.resourceId, userId));
        } else if (att.type === 'offer_link') {
            const offer = await emailComposerRepository.findOfferPublicToken(att.resourceId, userId);
            if (offer?.publicToken) {
                linkLines.push(`Oferta ${offer.number}: ${config.frontendUrl}/offer/view/${offer.publicToken}`);
            }
        } else if (att.type === 'contract_link') {
            const contract = await emailComposerRepository.findContractPublicToken(att.resourceId, userId);
            if (contract?.publicToken) {
                linkLines.push(`Umowa ${contract.number}: ${config.frontendUrl}/contract/view/${contract.publicToken}`);
            }
        }
    }

    return { mailAttachments, linkLines };
}
