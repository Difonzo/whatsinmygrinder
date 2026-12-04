import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

function param(page: Page, key: string) {
  return page.evaluate((name) => new URL(location.href).searchParams.get(name), key);
}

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
    await expect(page.getByRole('link', { name: /average rating/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /decaf coffees/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /light roasts/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /most tasted note/ })).toBeVisible();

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

  test('shows the now in the grinder hero and opens its details', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('.now-hero');
    await expect(hero).toBeVisible();
    const name = (await hero.getByRole('heading', { level: 1 }).innerText()).trim();
    const latestName = (await page.getByRole('article').first().locator('.card-link').innerText()).trim();
    expect(name).toBe(latestName);

    await hero.click();
    await expect(page.getByRole('dialog', { name })).toBeVisible();
  });

  test('shows the rating distribution and the tasting timeline', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 2, name: 'Rating distribution' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Tasting timeline' })).toBeVisible();
    await expect(page.locator('.rating-column')).toHaveCount(10);
    await expect(page.locator('.timeline-list li')).toHaveCount(12);
  });

  test('links the rating bars and timeline months to the filtered archive', async ({ page }) => {
    await page.goto('/');

    const ratingBar = page.locator('a.rating-column').first();
    const rating = new URL((await ratingBar.getAttribute('href'))!, 'http://localhost').searchParams.get('rating');
    expect(rating).not.toBeNull();
    await ratingBar.click();

    await expect.poll(() => param(page, 'rating')).toBe(rating);
    await expect(page.getByRole('combobox', { name: 'Rating', exact: true })).toHaveValue(rating!);
    const ratingLabels = await page
      .locator('.coffee-card .rating[role="img"]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('aria-label')));
    expect(ratingLabels.length).toBeGreaterThan(0);
    expect(ratingLabels.every((label) => label === `Rated ${rating} out of 5`)).toBe(true);

    await page.goto('/');
    const monthRow = page.locator('a.timeline-row').first();
    const month = new URL((await monthRow.getAttribute('href'))!, 'http://localhost').searchParams.get('month');
    expect(month).not.toBeNull();
    await monthRow.click();

    await expect.poll(() => param(page, 'month')).toBe(month);
    await expect(page.getByRole('combobox', { name: 'Tasted', exact: true })).toHaveValue(month!);
    const dates = await page
      .locator('.coffee-card time')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('datetime')));
    expect(dates.length).toBeGreaterThan(0);
    expect(dates.every((date) => date?.startsWith(month!))).toBe(true);
  });

  test('opens the archive from a profile stat with the matching filter', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: /decaf coffees/ }).click();

    await expect(page).toHaveURL(/[?&]decaf=yes/);
    await expect(page.getByRole('heading', { level: 1, name: 'All coffees' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Decaf', exact: true })).toHaveValue('yes');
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
