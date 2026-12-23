import { test, expect } from '@playwright/test';
import { login } from './helpers';

test('Item template can be created, inserted into an offer, edited and deleted', async ({ page }) => {
    test.setTimeout(120_000);
    await login(page);

    const name = `Zestaw-E2E-${Date.now()}`;
    const itemName = `Pozycja z zestawu ${name}`;

    await page.goto('/dashboard/offer-templates');
    await page.getByRole('link', { name: 'Nowy szablon' }).click();
    await page.waitForURL('**/offer-templates/new');
    await page.locator('input').first().fill(name);
    await page.getByPlaceholder('Nazwa pozycji *').fill(itemName);
    await page.getByRole('button', { name: 'Zapisz szablon' }).click();
    await expect(page.getByText(name, { exact: true })).toBeVisible({ timeout: 15000 });

    await page.goto('/dashboard/offers/new');
    await page.getByTestId('offer-client-card').first().click();
    await page.getByTestId('offer-next-button').click();
    await page.getByTestId('offer-step-type-choice').waitFor();
    await page.getByTestId('offer-next-button').click();
    await page.getByRole('button', { name: 'Użyj szablonu' }).click();
    const selector = page.getByRole('dialog');
    await selector.getByRole('button', { name: new RegExp(name) }).click();
    await selector.getByRole('button', { name: 'Wstaw pozycje' }).click();
    const preview = page.frameLocator('iframe[title="Podgląd oferty klasycznej"]');
    await expect(preview.getByText(itemName)).toBeVisible();

    await page.goto('/dashboard/offer-templates');
    await page.getByRole('link', { name: `Edytuj: ${name}` }).click();
    await page.getByPlaceholder('Nazwa pozycji *').waitFor();
    await page.locator('input').first().fill(`${name}-nowy`);
    await page.getByRole('button', { name: 'Zapisz zmiany' }).click();

    await page.getByRole('button', { name: `Usuń: ${name}-nowy` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Usuń' }).click();
    await expect(page.getByRole('button', { name: `Usuń: ${name}-nowy` })).toHaveCount(0);
});
