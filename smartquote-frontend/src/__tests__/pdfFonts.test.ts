import { symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { htmlToPdfBuffer } from '@/lib/pdf/puppeteer'

vi.mock('node:fs/promises', () => ({ symlink: vi.fn() }))
vi.mock('@sparticuz/chromium', () => ({ default: { executablePath: async () => '/tmp/chromium', args: [] } }))
vi.mock('puppeteer-core', () => ({ default: { launch: vi.fn() } }))

const fsError = (code: string) => Object.assign(new Error(code), { code })

describe('fonts for the serverless PDF browser', () => {
    beforeEach(() => {
        vi.stubEnv('PUPPETEER_EXECUTABLE_PATH', '')
        vi.mocked(symlink).mockReset()
        vi.mocked(puppeteer.launch).mockReset().mockRejectedValue(new Error('browser launched'))
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('makes the bundled fonts available before launching the browser', async () => {
        await expect(htmlToPdfBuffer('<p></p>')).rejects.toThrow('browser launched')
        expect(symlink).toHaveBeenCalledWith(join(process.cwd(), 'fonts'), join(tmpdir(), 'fonts', 'documents'))
    })

    it('launches the browser again when the fonts are already linked', async () => {
        vi.mocked(symlink).mockRejectedValue(fsError('EEXIST'))
        await expect(htmlToPdfBuffer('<p></p>')).rejects.toThrow('browser launched')
    })

    it('reports a failure to link the fonts', async () => {
        vi.mocked(symlink).mockRejectedValue(fsError('ENOENT'))
        await expect(htmlToPdfBuffer('<p></p>')).rejects.toThrow('ENOENT')
        expect(puppeteer.launch).not.toHaveBeenCalled()
    })

    it('leaves a locally installed browser alone', async () => {
        vi.stubEnv('PUPPETEER_EXECUTABLE_PATH', '/usr/bin/chrome')
        await expect(htmlToPdfBuffer('<p></p>')).rejects.toThrow('browser launched')
        expect(symlink).not.toHaveBeenCalled()
    })
})
