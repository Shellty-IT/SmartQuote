import { Prisma } from '@prisma/client'
import prisma from '../lib/prisma'

async function nextDocumentNumber(series: 'OFF' | 'UMW', table: 'offers' | 'contracts', userId: string): Promise<string> {
    const year = new Date().getFullYear()
    const prefix = `${series}/${year}/`

    // Use SQL MAX with numeric cast to avoid lexicographic ordering bugs
    // (e.g. '999' > '1000' alphabetically breaks the string-sort approach).
    //
    // IMPORTANT: prefix.length + 1 is embedded as a raw SQL literal via
    // Prisma.raw() instead of a parameterised value — this avoids the
    // "function substring(text, bigint) does not exist" error that occurs
    // when Prisma infers the JS number as PostgreSQL bigint.
    const startPos = Prisma.raw(String(prefix.length + 1))

    const result = await prisma.$queryRaw<[{ max_num: bigint | null }]>(
        Prisma.sql`
            SELECT MAX(CAST(SUBSTRING("number", ${startPos}) AS INTEGER)) AS max_num
            FROM ${Prisma.raw(`"${table}"`)}
            WHERE "userId" = ${userId}
            AND "number" LIKE ${prefix + '%'}
        `,
    )

    const maxNum = result[0]?.max_num != null ? Number(result[0].max_num) : 0
    const nextNumber = maxNum + 1
    return `${prefix}${nextNumber.toString().padStart(3, '0')}`
}

export function generateOfferNumber(userId: string): Promise<string> {
    return nextDocumentNumber('OFF', 'offers', userId)
}

export function generateContractNumber(userId: string): Promise<string> {
    return nextDocumentNumber('UMW', 'contracts', userId)
}
