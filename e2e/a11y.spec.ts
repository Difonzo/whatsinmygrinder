import { expect, test } from './fixtures';
import { expectNoSeriousViolations } from './axe';

test.describe('accessibility', () => {
  test('home has no serious or critical axe violations', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 2, name: 'Ranking' })).toBeVisible();
    await expectNoSeriousViolations(page, 'home');
  });

  test('archive has no serious or critical axe violations', async ({ page }) => {
    await page.goto('/?view=archive');
    await expect(page.getByRole('heading', { level: 1, name: 'All coffees' })).toBeVisible();
    await expectNoSeriousViolations(page, 'archive');
  });

  test('coffee modal has no serious or critical axe violations', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('article').first().locator('.card-link').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectNoSeriousViolations(page, 'coffee modal');
  });

  test('editor has no serious or critical axe violations', async ({ page }) => {
    await page.goto('/?view=editor');
    await expect(page.getByRole('heading', { level: 1, name: 'Archive editor' })).toBeVisible();
    await expectNoSeriousViolations(page, 'editor');
  });
});
