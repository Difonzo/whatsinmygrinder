import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

function param(page: Page, key: string) {
  return page.evaluate((name) => new URL(location.href).searchParams.get(name), key);
}

function exact(value: string) {
  return new RegExp(`^${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
}

test.describe('filter links', () => {
  test('a card parameter opens the archive with the matching filter', async ({ page }) => {
    await page.goto('/');
    const card = page
      .getByRole('article')
      .filter({ has: page.locator('a.roastery') })
      .first();
    const roastery = (await card.locator('a.roastery').innerText()).trim();

    await page.evaluate(() => {
      (window as Window & { __spaMarker?: string }).__spaMarker = 'still-here';
    });
    await card.locator('a.roastery').click();

    await expect(page.getByRole('heading', { level: 1, name: 'All coffees' })).toBeVisible();
    await expect.poll(async () => (await param(page, 'roastery'))?.toLowerCase()).toBe(roastery.toLowerCase());
    await expect(page.getByRole('combobox', { name: 'Roaster', exact: true })).toHaveValue(exact(roastery));
    await expect(page.locator('.coffee-card .roastery').first()).toHaveText(exact(roastery));
    await expect.poll(() => page.evaluate(() => (window as Window & { __spaMarker?: string }).__spaMarker)).toBe('still-here');
  });

  test('a badge on an archive card applies the filter without reloading', async ({ page }) => {
    await page.goto('/?view=archive');
    const card = page
      .getByRole('article')
      .filter({ has: page.getByRole('link', { name: /Filter by process:/ }) })
      .first();
    const process = (await card.getByRole('link', { name: /Filter by process:/ }).innerText()).trim();

    await page.evaluate(() => {
      (window as Window & { __spaMarker?: string }).__spaMarker = 'still-here';
    });
    await card.getByRole('link', { name: /Filter by process:/ }).click();

    await expect.poll(async () => (await param(page, 'process'))?.toLowerCase()).toBe(process.toLowerCase());
    await expect(page.getByRole('combobox', { name: 'Process', exact: true })).toHaveValue(exact(process));
    await expect.poll(() => page.evaluate(() => (window as Window & { __spaMarker?: string }).__spaMarker)).toBe('still-here');
  });

  test('a parameter in the coffee details filters the archive and closes the dialog', async ({ page }) => {
    await page.goto('/?view=archive');
    const card = page
      .getByRole('article')
      .filter({ has: page.getByRole('link', { name: /Filter by process:/ }) })
      .first();
    const process = (await card.getByRole('link', { name: /Filter by process:/ }).innerText()).trim();

    await card.locator('.card-link').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('link', { name: /Filter by process:/ }).click();

    await expect(dialog).toBeHidden();
    await expect(page).not.toHaveURL(/#coffee\//);
    await expect.poll(async () => (await param(page, 'process'))?.toLowerCase()).toBe(process.toLowerCase());
    await expect(page.getByRole('combobox', { name: 'Process', exact: true })).toHaveValue(exact(process));
  });
});
