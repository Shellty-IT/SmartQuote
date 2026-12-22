import { z } from 'zod';

const tokenParams = z.object({
    token: z.string().min(1, 'Token jest wymagany'),
});

export const publicContractTokenSchema = z.object({ params: tokenParams });

export const signPublicContractSchema = z.object({
    params: tokenParams,
    body: z.object({
        signerName: z.string().min(2, 'Imię i nazwisko musi mieć minimum 2 znaki'),
        signerEmail: z.string().email('Podaj prawidłowy adres email'),
        signatureImage: z.string()
            .max(2 * 1024 * 1024, 'Podpis jest za duży')
            .refine(
                (val) => /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(val),
                'Nieprawidłowy format podpisu'
            ),
    }),
});
