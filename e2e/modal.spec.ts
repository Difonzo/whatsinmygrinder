import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusables(dialog: Locator) {
  return dialog.evaluate((element, selector) => {
    return Array.from(element.querySelectorAll<HTMLElement>(selector)).filter((node) => node.offsetParent !== null);
  }, focusableSelector);
}

async function focusIsAt(dialog: Locator, position: 'first' | 'last') {
  return dialog.evaluate(
    (element, { selector, position }) => {
      const items = Array.from(element.querySelectorAll<HTMLElement>(selector)).filter((node) => node.offsetParent !== null);
      const target = position === 'first' ? items[0] : items[items.length - 1];
      return target !== undefined && target === document.activeElement;
    },
    { selector: focusableSelector, position }
  );
}

async function openFirstRecentCoffee(page: Page) {
  await page.goto('/');
  const card = page.getByRole('article').first();
  const link = card.locator('.card-link');
  const name = (await link.innerText()).trim();
  await link.scrollIntoViewIfNeeded();
  await link.click();
  const dialog = page.getByRole('dialog', { name });
  await expect(dialog).toBeVisible();
  return { card, link, name, dialog };
}

test.describe('coffee modal', () => {
  test('traps focus, marks the page inert and locks scrolling', async ({ page }) => {
    const { link, dialog } = await openFirstRecentCoffee(page);

    await expect(dialog).toBeFocused();
    await expect.poll(() => page.locator('.app-shell').evaluate((element) => (element as HTMLElement).inert)).toBe(true);
    await expect.poll(() => page.evaluate(() => document.body.style.position)).toBe('fixed');
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden');

    const items = await focusables(dialog);
    expect(items.length).toBeGreaterThan(1);

    // Shift+Tab from the dialog wraps to the last control, Tab from the last wraps back.
    await page.keyboard.press('Shift+Tab');
    await expect.poll(() => focusIsAt(dialog, 'last')).toBe(true);
    await page.keyboard.press('Tab');
    await expect.poll(() => focusIsAt(dialog, 'first')).toBe(true);

    // Focus cannot escape into the inert page behind the dialog.
    await expect(link).not.toBeFocused();
  });

  test('closes with Escape, restores focus and the scroll position', async ({ page }) => {
    await page.goto('/');
    const card = page.getByRole('article').first();
    const link = card.locator('.card-link');
    await page.evaluate(() => window.scrollTo(0, 300));
    await link.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(0);

    await link.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.body.style.position)).toBe('fixed');

    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
    await expect(page).not.toHaveURL(/#coffee\//);
    await expect(link).toBeFocused();
    await expect.poll(() => page.locator('.app-shell').evaluate((element) => (element as HTMLElement).inert)).toBe(false);
    await expect.poll(() => page.evaluate(() => document.body.style.position)).toBe('');
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
    await expect.poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - scrollBefore)).toBeLessThanOrEqual(1);
  });

  test('closes from the close button and opens a deep link on reload', async ({ page }) => {
    const { dialog } = await openFirstRecentCoffee(page);
    await page.getByRole('button', { name: 'Close details' }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('article').first().locator('.card-link').click();
    const reopened = page.getByRole('dialog');
    await expect(reopened).toBeVisible();
    const url = page.url();

    await page.reload();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(page.url()).toBe(url);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('renders the agricultural producer from the card in the details', async ({ page }) => {
    await page.goto('/');
    const card = page
      .getByRole('article')
      .filter({ has: page.locator('.producer') })
      .first();
    await expect(card).toBeVisible();
    const producer = await card.locator('.producer').evaluate((element) => (element.textContent ?? '').replace(/^Producer\s+/, '').trim());
    const name = (await card.locator('.card-link').innerText()).trim();

    await card.locator('.card-link').click();

    const dialog = page.getByRole('dialog', { name });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Producer', { exact: true })).toBeVisible();
    await expect(dialog.getByText(producer, { exact: true })).toBeVisible();
  });
});
