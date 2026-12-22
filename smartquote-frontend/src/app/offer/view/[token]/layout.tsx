// SmartQuote-AI/src/app/offer/views/[token]/layout.tsx
import type { Metadata, Viewport } from 'next';
import { PublicDocumentLayout } from '@/components/public/PublicDocumentLayout';

export const viewport: Viewport = {
    themeColor: '#06b6d4',
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
};

export const metadata: Metadata = {
    title: 'Oferta handlowa — SmartQuote',
    description: 'Interaktywna oferta handlowa',
};

export default function PublicOfferLayout({ children }: { children: React.ReactNode }) {
    return <PublicDocumentLayout>{children}</PublicDocumentLayout>;
}
