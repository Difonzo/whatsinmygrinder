import { expect, test } from './fixtures';

async function themeColor(page: import('@playwright/test').Page) {
  return page.evaluate(() => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content ?? '');
}

async function surfaceColor(page: import('@playwright/test').Page) {
  return page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--surface').trim());
}

test.describe('theme', () => {
  test('switches palette and mode and keeps the theme-color meta in sync', async ({ page }) => {
    await page.goto('/');
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-palette', 'difonzo');
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('combobox', { name: 'Theme', exact: true })).toHaveValue('difonzo');

    await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('paolo');
    await expect(root).toHaveAttribute('data-palette', 'paolo');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('wimg-palette'))).toBe('paolo');
    await expect.poll(() => themeColor(page)).toBe(await surfaceColor(page));

    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('wimg-theme'))).toBe('light');
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
    await expect.poll(() => themeColor(page)).toBe(await surfaceColor(page));

    const lightSurface = await surfaceColor(page);
    expect(lightSurface).not.toBe('#0c0b0a');
    await expect.poll(() => themeColor(page)).toBe(lightSurface);
  });

  test('restores the saved theme after a reload', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('lorenzo');
    await page.getByRole('button', { name: 'Switch to light theme' }).click();

    await page.reload();
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-palette', 'lorenzo');
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(page.getByRole('combobox', { name: 'Theme', exact: true })).toHaveValue('lorenzo');
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
    await expect.poll(() => themeColor(page)).toBe(await surfaceColor(page));
  });

  test('syncs a theme change across tabs', async ({ page, context }) => {
    await page.goto('/');
    const other = await context.newPage();
    await other.goto('/');
    await expect(other.locator('html')).toHaveAttribute('data-palette', 'difonzo');

    await page.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('paolo');
    await expect(other.locator('html')).toHaveAttribute('data-palette', 'paolo');

    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(other.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect.poll(() => themeColor(other)).toBe(await surfaceColor(other));

    await other.close();
  });

  test('ignores unknown stored values', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('wimg-palette', 'not-a-palette');
      localStorage.setItem('wimg-theme', 'sepia');
    });
    await page.reload();

    await expect(page.locator('html')).toHaveAttribute('data-palette', 'difonzo');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
