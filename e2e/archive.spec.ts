import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

async function counts(page: Page) {
  const text = await page.locator('.results-bar p').innerText();
  const match = text.match(/Showing\s+(\d+)\s+of\s+(\d+)\s+coffees/);
  if (!match) throw new Error(`Unexpected results bar: ${text}`);
  return { shown: Number(match[1]), total: Number(match[2]) };
}

async function param(page: Page, key: string) {
  return page.evaluate((name) => new URL(location.href).searchParams.get(name), key);
}

test.describe('archive', () => {
  test('search is case-insensitive, syncs the URL and announces results', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation').getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'All coffees' })).toBeVisible();

    const total = (await counts(page)).total;
    expect(total).toBeGreaterThan(0);

    await page.getByLabel('Search the archive').fill('KENYA');

    await expect.poll(() => param(page, 'search')).toBe('KENYA');
    const upper = await counts(page);
    expect(upper.shown).toBeGreaterThan(0);
    expect(upper.shown).toBeLessThan(total);
    await expect(page.getByRole('article')).toHaveCount(upper.shown);
    await expect(page.locator('p[aria-live="polite"]')).toHaveText(`Showing ${upper.shown} of ${total} coffees`);

    await page.getByLabel('Search the archive').fill('kenya');
    await expect.poll(() => param(page, 'search')).toBe('kenya');
    await expect.poll(async () => (await counts(page)).shown).toBe(upper.shown);

    await page.getByRole('combobox', { name: 'Origin', exact: true }).selectOption('Kenya');
    await expect.poll(() => param(page, 'origin')).toBe('Kenya');
    await expect.poll(async () => (await counts(page)).shown).toBeLessThanOrEqual(upper.shown);

    await page.getByRole('button', { name: 'Reset filters' }).click();
    await expect(page).toHaveURL(/\?view=archive$/);
    await expect(page.getByLabel('Search the archive')).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Origin', exact: true })).toHaveValue('');
    await expect(page.getByRole('article')).toHaveCount(total);
    await expect.poll(async () => (await counts(page)).shown).toBe(total);
  });

  test('canonicalises filter values from the URL', async ({ page }) => {
    await page.goto('/?view=archive&roastery=dak+coffee+roasters&sort=name');

    const roaster = page.getByRole('combobox', { name: 'Roaster', exact: true });
    await expect(roaster).toHaveValue('DAK Coffee Roasters');
    await expect(page.getByRole('combobox', { name: 'Sort by', exact: true })).toHaveValue('name');
    await expect.poll(() => param(page, 'roastery')).toBe('DAK Coffee Roasters');

    const { shown, total } = await counts(page);
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThan(total);
    await expect(page.getByRole('article')).toHaveCount(shown);
    await expect(page.locator('.coffee-card .roastery').first()).toHaveText('DAK Coffee Roasters');
    await expect
      .poll(() => page.locator('.coffee-card .roastery').allTextContents())
      .toEqual(Array.from({ length: shown }, () => 'DAK Coffee Roasters'));
  });

  test('falls back to safe defaults for invalid URL values', async ({ page }) => {
    await page.goto('/?view=archive&brewMethod=tea&roast=burnt&decaf=maybe&rating=great&sort=random');

    await expect(page.getByRole('combobox', { name: 'Brew method', exact: true })).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Roast', exact: true })).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Decaf', exact: true })).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Rating', exact: true })).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Sort by', exact: true })).toHaveValue('date');
  });

  test('combines selects and keeps every choice in the URL', async ({ page }) => {
    await page.goto('/?view=archive');
    const total = (await counts(page)).total;

    await page.getByRole('combobox', { name: 'Brew method', exact: true }).selectOption('filter,omni');
    await expect.poll(() => param(page, 'brewMethod')).toBe('filter,omni');

    await page.getByRole('combobox', { name: 'Decaf', exact: true }).selectOption('yes');
    await expect.poll(() => param(page, 'decaf')).toBe('yes');

    await page.getByRole('combobox', { name: 'Rating', exact: true }).selectOption('rated');
    await expect.poll(() => param(page, 'rating')).toBe('rated');

    await page.getByRole('combobox', { name: 'Sort by', exact: true }).selectOption('rating');
    await expect.poll(() => param(page, 'sort')).toBe('rating');

    const filtered = await counts(page);
    expect(filtered.shown).toBeGreaterThan(0);
    expect(filtered.shown).toBeLessThan(total);
    await expect(page.getByRole('article')).toHaveCount(filtered.shown);

    // Cards are sorted by rating, highest first, while the list is filtered.
    const ratings = await page.locator('.coffee-card .rating[role="img"]').evaluateAll((elements) =>
      elements.map((element) => {
        const label = element.getAttribute('aria-label') ?? '';
        const match = label.match(/Rated ([\d.]+) out of 5/);
        return match ? Number(match[1]) : -1;
      })
    );
    expect(ratings.every((rating) => rating >= 0)).toBe(true);
    expect([...ratings].sort((a, b) => b - a)).toEqual(ratings);
  });

  test('shows an empty state and can clear all filters', async ({ page }) => {
    await page.goto('/?view=archive');
    const total = (await counts(page)).total;

    await page.getByLabel('Search the archive').fill('this-coffee-does-not-exist');
    await expect(page.getByText('No coffees match the filters.')).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
    await expect.poll(async () => (await counts(page)).shown).toBe(0);

    await page.getByRole('button', { name: /Clear filters/ }).click();
    await expect(page.getByRole('article')).toHaveCount(total);
    await expect(page).toHaveURL(/\?view=archive$/);
  });
});
