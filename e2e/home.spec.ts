import { expect, test } from './fixtures';

test.describe('home', () => {
  test('shows the ranking, recent coffees and archive statistics', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Ranking — whatsinmygrinder');
    await expect(page.getByRole('heading', { level: 2, name: 'Ranking' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Latest coffees' })).toBeVisible();

    const archiveLink = page.getByRole('link', { name: /coffees in archive/ });
    await expect(archiveLink).toBeVisible();
    await expect(page.getByRole('link', { name: /roasteries/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /origins/ })).toBeVisible();

    // The home page loads the six most recent tastings as cards.
    await expect(page.getByRole('article')).toHaveCount(6);
    await expect(page.locator('.coffee-card .producer').first()).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
  });

  test('opens the archive from a stat card without a full page reload', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      (window as Window & { __spaMarker?: string }).__spaMarker = 'still-here';
    });

    await page.getByRole('link', { name: /coffees in archive/ }).click();

    await expect(page).toHaveURL(/\?view=archive$/);
    await expect(page.getByRole('heading', { level: 1, name: 'All coffees' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Archive' })).toHaveAttribute('aria-current', 'page');

    const marker = await page.evaluate(() => (window as Window & { __spaMarker?: string }).__spaMarker);
    expect(marker).toBe('still-here');
    await expect.poll(() => page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);
  });

  test('opens a coffee detail from the ranking list', async ({ page }) => {
    await page.goto('/');
    const firstRow = page.locator('.rank-row').first();
    const name = (await firstRow.locator('.rank-name strong').innerText()).trim();

    await firstRow.click();

    await expect(page).toHaveURL(/#coffee\/[a-z0-9-]+$/);
    await expect(page.getByRole('dialog', { name })).toBeVisible();
  });
});
