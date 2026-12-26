// src/lib/pdf/puppeteer.ts
// Thin wrapper around puppeteer-core + @sparticuz/chromium.
// Works on Vercel (downloads chromium to /tmp) and locally
// when PUPPETEER_EXECUTABLE_PATH points to a local Chrome installation.

import { symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Browser, Page } from 'puppeteer-core'
import { applyPrintPagination } from './print-preview'

function boundedEnvNumber(name: string, fallback: number, min: number, max: number): number {
    const parsed = Number(process.env[name])
    return Number.isFinite(parsed) && parsed >= min && parsed <= max ? Math.floor(parsed) : fallback
}

const SET_CONTENT_TIMEOUT_MS = boundedEnvNumber('PDF_SET_CONTENT_TIMEOUT_MS', 15_000, 100, 120_000)
const FONT_READY_TIMEOUT_MS = boundedEnvNumber('PDF_FONT_READY_TIMEOUT_MS', 3_000, 100, 30_000)
const IMAGE_READY_TIMEOUT_MS = boundedEnvNumber('PDF_IMAGE_READY_TIMEOUT_MS', 5_000, 100, 60_000)
const PDF_RENDER_TIMEOUT_MS = boundedEnvNumber('PDF_RENDER_TIMEOUT_MS', 15_000, 100, 120_000)
const MAX_HTML_BYTES = boundedEnvNumber('PDF_MAX_HTML_BYTES', 20 * 1024 * 1024, 1024, 100 * 1024 * 1024)

function elapsed(startedAt: number): number {
    return Date.now() - startedAt
}

export function isPdfResourceUrlAllowed(rawUrl: string): boolean {
    try {
        const protocol = new URL(rawUrl).protocol
        return protocol === 'data:' || protocol === 'blob:' || protocol === 'about:'
    } catch {
        return false
    }
}

async function linkDocumentFonts(): Promise<void> {
    try {
        await symlink(join(process.cwd(), 'fonts'), join(tmpdir(), 'fonts', 'documents'))
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    }
}

// Launches a fresh, unshared browser per call. A module-level cached instance
// previously raced across concurrent invocations sharing one lambda: whichever
// request finished first closed the browser out from under the other.
async function launchBrowser(): Promise<Browser> {
    const puppeteer = await import('puppeteer-core')

    let executablePath: string
    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        executablePath = process.env.PUPPETEER_EXECUTABLE_PATH
    } else {
        const chromium = await import('@sparticuz/chromium')
        executablePath = await chromium.default.executablePath()
        await linkDocumentFonts()
    }

    const chromiumArgs = process.env.PUPPETEER_EXECUTABLE_PATH
        ? []
        : (await import('@sparticuz/chromium')).default.args

    return puppeteer.default.launch({
        args: [
            ...chromiumArgs,
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
        ],
        executablePath,
        headless: true,
    })
}

export async function htmlToPdfBuffer(html: string): Promise<Buffer> {
    html = applyPrintPagination(html)
    const htmlBytes = Buffer.byteLength(html, 'utf8')
    if (htmlBytes > MAX_HTML_BYTES) {
        throw new RangeError(`PDF HTML exceeds the ${MAX_HTML_BYTES}-byte limit`)
    }

    const totalStartedAt = Date.now()
    const browserStartedAt = Date.now()
    const browser = await launchBrowser()
    const browserMs = elapsed(browserStartedAt)
    let page: Page | null = null
    let pageMs = 0
    let contentMs = 0
    let imagesMs = 0
    let fontsMs = 0
    let pdfMs = 0
    let imageStatus: 'ready' | 'timeout' = 'ready'
    let fontStatus: 'ready' | 'timeout' = 'ready'

    try {
        const pageStartedAt = Date.now()
        page = await browser.newPage()
        pageMs = elapsed(pageStartedAt)

        await page.setRequestInterception(true)
        page.on('request', (request) => {
            const operation = isPdfResourceUrlAllowed(request.url())
                ? request.continue()
                : request.abort('blockedbyclient')
            void operation.catch(() => { /* page may have closed between event and resolution */ })
        })

        // Emulate print media before content loads. The pagination script
        // measures DOM boxes on DOMContentLoaded, so it must see print layout.
        await page.emulateMediaType('print')

        // Parse the DOM but do not block on load: one slow logo or thumbnail
        // should not hang the whole PDF request.
        const contentStartedAt = Date.now()
        await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: SET_CONTENT_TIMEOUT_MS })
        contentMs = elapsed(contentStartedAt)

        const imagesStartedAt = Date.now()
        try {
            await page.waitForFunction(
                () => Array.from(document.images).every((image) => image.complete),
                { timeout: IMAGE_READY_TIMEOUT_MS },
            )
        } catch (error) {
            if (error instanceof Error && error.name === 'TimeoutError') imageStatus = 'timeout'
            else throw error
        }
        imagesMs = elapsed(imagesStartedAt)

        if (imageStatus === 'timeout') {
            console.warn('[pdf-render] image wait timed out', {
                imageTimeoutMs: IMAGE_READY_TIMEOUT_MS,
                htmlBytes,
            })
        }

        const fontsStartedAt = Date.now()
        try {
            await page.waitForFunction(
                () => document.fonts.status === 'loaded',
                { timeout: FONT_READY_TIMEOUT_MS },
            )
        } catch (error) {
            if (error instanceof Error && error.name === 'TimeoutError') fontStatus = 'timeout'
            else throw error
        }
        fontsMs = elapsed(fontsStartedAt)

        if (fontStatus === 'timeout') {
            console.warn('[pdf-render] font wait timed out', {
                fontTimeoutMs: FONT_READY_TIMEOUT_MS,
                htmlBytes,
            })
        }

        const pdfStartedAt = Date.now()
        const pdf = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '0', right: '0', bottom: '0', left: '0' },
            timeout: PDF_RENDER_TIMEOUT_MS,
        })
        pdfMs = elapsed(pdfStartedAt)

        console.info('[pdf-render] success', {
            totalMs: elapsed(totalStartedAt),
            browserMs,
            pageMs,
            contentMs,
            imagesMs,
            imageStatus,
            fontsMs,
            fontStatus,
            pdfMs,
            htmlBytes,
            pdfBytes: pdf.length,
            memory: process.memoryUsage(),
        })

        return Buffer.from(pdf)
    } catch (error) {
        console.error('[pdf-render] failed', {
            totalMs: elapsed(totalStartedAt),
            browserMs,
            pageMs,
            contentMs,
            imagesMs,
            imageStatus,
            fontsMs,
            fontStatus,
            pdfMs,
            htmlBytes,
            error: error instanceof Error ? error.message : String(error),
            memory: process.memoryUsage(),
        })
        throw error
    } finally {
        if (page) {
            try { await page.close() } catch { /* browser may already be disconnected */ }
        }
        try { await browser.close() } catch { /* ignore */ }
    }
}
