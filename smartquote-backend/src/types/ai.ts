// SmartQuote-AI/src/types/ai.ts

export interface GeneratedOffer {
    title: string;
    items: {
        name: string;
        description?: string;
        quantity: number;
        unit: string;
        unitPrice: number;
        vatRate: number;
    }[];
    notes?: string;
    validDays: number;
}

export interface ClientAnalysis {
    score: number;
    potential: 'wysoki' | 'średni' | 'niski';
    summary: string;
    recommendations: string[];
    nextAction: string;
    risks: string[];
}

export interface PriceInsightResult {
    suggestedMin: number;
    suggestedMax: number;
    marketAnalysis: string;
    marginWarning: string | null;
    confidence: 'low' | 'medium' | 'high';
    historicalData?: {
        avgPrice: number;
        minPrice: number;
        maxPrice: number;
        sampleSize: number;
    };
}
