// smartquote_backend/src/services/pdf/data-mapper.ts
import { PDFUser, PDFClient, PDFOffer, PDFContract } from './types';

interface UserWithCompany {
    id: string;
    email: string;
    name: string | null;
    phone: string | null;
    companyInfo: {
        name: string | null;
        nip: string | null;
        address: string | null;
        city: string | null;
        postalCode: string | null;
        phone: string | null;
        email: string | null;
        website?: string | null;
        logo?: string | null;
        logoLight?: string | null;
    } | null;
}

interface LeadContact {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    company: string | null;
}

type OfferRecord = Omit<PDFOffer, 'user' | 'client'> & {
    user: UserWithCompany;
    client: PDFClient | null;
    lead: LeadContact | null;
};

type ContractRecord = Omit<PDFContract, 'user'> & { user: UserWithCompany };

export function mapToPDFUser(user: UserWithCompany): PDFUser {
    return {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.companyInfo?.phone || user.phone,
        company: user.companyInfo?.name || null,
        nip: user.companyInfo?.nip || null,
        address: user.companyInfo?.address || null,
        city: user.companyInfo?.city || null,
        postalCode: user.companyInfo?.postalCode || null,
        logo: user.companyInfo?.logoLight || user.companyInfo?.logo || null,
        website: user.companyInfo?.website || null,
    };
}

function mapToPDFClient(client: PDFClient): PDFClient {
    return {
        id: client.id,
        type: client.type,
        name: client.name,
        email: client.email,
        phone: client.phone,
        company: client.company,
        nip: client.nip,
        address: client.address,
        city: client.city,
        postalCode: client.postalCode,
    };
}

function mapLeadToPDFClient(lead: LeadContact): PDFClient {
    return {
        id: lead.id,
        type: 'PERSON',
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        nip: null,
        address: null,
        city: null,
        postalCode: null,
    };
}

export function mapToPDFOffer(offer: OfferRecord): PDFOffer {
    return {
        ...offer,
        user: mapToPDFUser(offer.user),
        client: offer.client ? mapToPDFClient(offer.client) : mapLeadToPDFClient(offer.lead!),
    };
}

export function mapToPDFContract(contract: ContractRecord): PDFContract {
    return {
        ...contract,
        user: mapToPDFUser(contract.user),
        client: mapToPDFClient(contract.client),
    };
}
