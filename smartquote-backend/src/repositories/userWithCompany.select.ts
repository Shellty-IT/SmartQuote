import { Prisma } from '@prisma/client';

export const userWithCompanySelect = {
    id: true,
    email: true,
    name: true,
    phone: true,
    companyInfo: {
        select: {
            name: true,
            nip: true,
            address: true,
            city: true,
            postalCode: true,
            phone: true,
            email: true,
            website: true,
            logo: true,
            logoLight: true,
        },
    },
} satisfies Prisma.UserSelect;
