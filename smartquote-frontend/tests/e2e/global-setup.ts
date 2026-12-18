import { chromium, request, type FullConfig } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { login } from './helpers';

export default async function globalSetup(config: FullConfig): Promise<void> {
    const { baseURL, storageState } = config.projects[0].use;
    if (!baseURL || typeof storageState !== 'string') {
        throw new Error('Playwright config must set use.baseURL and a use.storageState file path');
    }

    const origin = new URL(baseURL).origin;
    // Vercel preview deployments sit behind Deployment Protection (Vercel
    // Authentication) — this header is the documented way for automation to get
    // past that wall without disabling protection for real visitors.
    // https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection#protection-bypass-for-automation
    const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    const context = await request.newContext({
        extraHTTPHeaders: bypassSecret
            ? {
                'x-vercel-protection-bypass': bypassSecret,
                'x-vercel-set-bypass-cookie': 'true',
            }
            : undefined,
    });

    const browser = await chromium.launch();

    try {
        if (bypassSecret) {
            const response = await context.get(origin);
            if (!response.ok() || new URL(response.url()).origin !== origin) {
                throw new Error(`Vercel protection bypass failed for ${origin}: HTTP ${response.status()}`);
            }
        }
        const { cookies } = await context.storageState();

        const origins = [{ origin, localStorage: [{ name: 'smartquote-lang', value: 'pl' }] }];
        const loginContext = await browser.newContext({ baseURL, storageState: { cookies, origins } });
        await login(await loginContext.newPage());

        fs.mkdirSync(path.dirname(storageState), { recursive: true });
        fs.writeFileSync(
            storageState,
            JSON.stringify({ cookies: await loginContext.cookies(), origins }),
        );
    } finally {
        await browser.close();
        await context.dispose();
    }
}
