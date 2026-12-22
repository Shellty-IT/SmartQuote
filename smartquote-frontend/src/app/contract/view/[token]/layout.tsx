// src/app/contract/views/[token]/layout.tsx
import type { Metadata, Viewport } from 'next';
import { PublicDocumentLayout } from '@/components/public/PublicDocumentLayout';

export const viewport: Viewport = {
    themeColor: '#059669',
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
};

export const metadata: Metadata = {
    title: 'Umowa — SmartQuote',
    description: 'Dokument umowy',
};

export default function PublicContractLayout({ children }: { children: React.ReactNode }) {
    return <PublicDocumentLayout>{children}</PublicDocumentLayout>;
}
