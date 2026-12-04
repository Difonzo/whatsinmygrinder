import type { Dialog } from '@playwright/test';
import { expect, expectAndDiscardResourceError, test } from './fixtures';

interface SavedCoffee {
  slug: string;
  data: { name: string | null; packageNotes: string[]; rating: number | null };
}

test.describe('editor (development only)', () => {
  test('keeps the JSON panel in sync with the form and reserialises it on blur', async ({ page }) => {
    await page.goto('/?view=editor');
    const name = page.getByLabel('Name', { exact: true });
    const json = page.getByRole('textbox', { name: 'Coffee JSON' });

    await expect(name).not.toHaveValue('');
    await expect(json).not.toHaveValue('');
    const original = await json.inputValue();
    expect(JSON.parse(original).name).toBe(await name.inputValue());

    await name.fill('Edited by the test');
    await expect(json).toHaveValue(/"name": "Edited by the test"/);

    // While the panel is focused the typed text is preserved, even if it is not pretty-printed.
    const compact = JSON.stringify({ name: 'Typed in JSON', roastery: 'Typed Roaster' });
    await json.fill(compact);
    await expect(name).toHaveValue('Typed in JSON');
    await expect(json).toHaveValue(compact);

    await page.getByRole('heading', { level: 1, name: 'Archive editor' }).click();
    await expect(json).toHaveValue(/"name": "Typed in JSON"/);
    const reserialised = await json.inputValue();
    expect(JSON.parse(reserialised).roastery).toBe('Typed Roaster');
    expect(reserialised).toContain('\n  "name"');

    await page.getByRole('combobox', { name: 'Producer' }).fill('Test Farm');
    await expect(json).toHaveValue(/"producer": "Test Farm"/);
  });

  test('validates JSON, reflects it in the form and blocks saving invalid JSON', async ({ page }) => {
    await page.goto('/?view=editor');
    const json = page.getByRole('textbox', { name: 'Coffee JSON' });
    const name = page.getByLabel('Name', { exact: true });

    await json.fill('{ this is not json');
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(json).toHaveAttribute('aria-invalid', 'true');

    await page.getByRole('button', { name: /^Save to/ }).click();
    await expect(page.getByRole('status')).toHaveText('Fix the JSON before saving.');

    await json.fill(JSON.stringify({ name: 'From JSON', rating: 4, packageNotes: ['Citrus', 'Honey'] }));
    await expect(json).toHaveAttribute('aria-invalid', 'false');
    await expect(name).toHaveValue('From JSON');
    await expect(page.getByRole('slider', { name: 'Rating' })).toHaveAttribute('aria-valuenow', '4');

    await page.getByRole('heading', { level: 1, name: 'Archive editor' }).click();
    await expect(json).toHaveValue(/"name": "From JSON"/);
    await expect(json).toHaveValue(/"rating": 4/);
  });

  test('suggests roasters with keyboard, mouse and Escape', async ({ page }) => {
    await page.goto('/?view=editor');
    const roaster = page.getByRole('combobox', { name: 'Roaster' });
    const listbox = page.getByRole('listbox');

    await roaster.click();
    await expect(listbox).toBeVisible();
    await expect(roaster).toHaveAttribute('aria-expanded', 'true');
    const options = listbox.getByRole('option');
    expect(await options.count()).toBeGreaterThan(1);

    await page.keyboard.press('Escape');
    await expect(listbox).toBeHidden();

    await roaster.press('ArrowDown');
    await expect(listbox).toBeVisible();
    const second = (await options.nth(1).innerText()).trim();
    await page.keyboard.press('Enter');
    await expect(roaster).toHaveValue(second);
    await expect(listbox).toBeHidden();
    await expect(roaster).toHaveAttribute('aria-expanded', 'false');

    await roaster.press('ArrowDown');
    await expect(listbox).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(listbox).toBeHidden();
    await expect(roaster).toHaveValue(second);

    await roaster.click();
    await roaster.fill('dak');
    await expect(listbox.getByRole('option')).toHaveCount(1);
    await listbox.getByRole('option', { name: 'DAK Coffee Roasters' }).click();
    await expect(roaster).toHaveValue('DAK Coffee Roasters');
    await expect(listbox).toBeHidden();
  });

  test('edits the rating with the keyboard, the mouse and the reset button', async ({ page }) => {
    await page.goto('/?view=editor');
    await page.getByRole('button', { name: /New coffee/ }).click();
    const slider = page.getByRole('slider', { name: 'Rating' });

    await expect(slider).toHaveAttribute('aria-valuenow', '0.5');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Not rated');

    await slider.focus();
    await slider.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuenow', '0.5');
    await slider.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuenow', '1');
    await expect(slider).toHaveAttribute('aria-valuetext', '1 out of 5');
    await slider.press('End');
    await expect(slider).toHaveAttribute('aria-valuenow', '5');
    await slider.press('Home');
    await expect(slider).toHaveAttribute('aria-valuenow', '0.5');

    const thirdStar = slider.locator('.stars span').nth(2);
    await thirdStar.scrollIntoViewIfNeeded();
    const box = await thirdStar.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width - 3, box!.y + box!.height / 2);
    await expect(slider).toHaveAttribute('aria-valuenow', '3');

    await page.getByRole('button', { name: 'No rating' }).click();
    await expect(slider).toHaveAttribute('aria-valuenow', '0.5');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Not rated');
  });

  test('generates the slug for new coffees until it is edited by hand', async ({ page }) => {
    await page.goto('/?view=editor');
    await page.getByRole('button', { name: /New coffee/ }).click();
    const slug = page.getByRole('textbox', { name: /Slug/ });
    await expect(slug).toBeEditable();

    await page.getByLabel('Name', { exact: true }).fill('Test Bean');
    await expect(slug).toHaveValue('test-bean');

    await page.getByRole('combobox', { name: 'Roaster' }).fill('Test Roaster');
    await expect(slug).toHaveValue('test-roaster-test-bean');

    await slug.fill('my-custom-slug');
    await page.getByLabel('Name', { exact: true }).fill('Another Name');
    await expect(slug).toHaveValue('my-custom-slug');
  });

  test('guards unsaved changes when leaving the editor', async ({ page }) => {
    await page.goto('/?view=editor');
    await page.getByRole('button', { name: /New coffee/ }).click();
    await page.getByLabel('Name', { exact: true }).fill('Unsaved draft');

    const prompts: Dialog[] = [];
    let accept = false;
    page.on('dialog', async (dialog) => {
      prompts.push(dialog);
      if (accept) await dialog.accept();
      else await dialog.dismiss();
    });

    const archive = page.getByRole('navigation').getByRole('button', { name: 'Archive' });
    await archive.click();
    await expect(page).toHaveURL(/\?view=editor$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Archive editor' })).toBeVisible();
    expect(prompts).toHaveLength(1);
    expect(prompts[0].type()).toBe('confirm');
    expect(prompts[0].message()).toContain('unsaved changes');

    accept = true;
    await archive.click();
    await expect(page).toHaveURL(/\?view=archive$/);
    await expect(page.getByRole('heading', { level: 1, name: 'All coffees' })).toBeVisible();
    expect(prompts).toHaveLength(2);
  });

  test('saves through the mocked local endpoint and reports failures', async ({ page, consoleErrors }) => {
    const saves: SavedCoffee[] = [];
    let status = 200;
    await page.route('**/__local/coffees', async (route) => {
      saves.push(route.request().postDataJSON() as SavedCoffee);
      await route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(status === 200 ? { ok: true, path: 'data/coffees/test-bean.json' } : { error: 'Disk is full.' })
      });
    });

    await page.goto('/?view=editor');
    await page.getByRole('button', { name: /New coffee/ }).click();
    await page.getByLabel('Name', { exact: true }).fill('Test Bean');
    await page.getByRole('button', { name: /^Save to/ }).click();

    await expect(page.getByRole('status')).toHaveText('Saved data/coffees/test-bean.json');
    await expect(page.getByRole('heading', { level: 2, name: 'Coffee details' })).toBeVisible();
    expect(saves).toHaveLength(1);
    expect(saves[0].slug).toBe('test-bean');
    expect(saves[0].data.name).toBe('Test Bean');
    expect(saves[0].data.packageNotes).toEqual([]);

    await page.getByLabel('Name', { exact: true }).fill('Test Bean Two');
    status = 500;
    await page.getByRole('button', { name: /^Save to/ }).click();
    await expect(page.getByRole('status')).toHaveText('Disk is full.');
    await expectAndDiscardResourceError(consoleErrors, 'status of 500');
    expect(saves).toHaveLength(2);
    expect(saves[1].data.name).toBe('Test Bean Two');
  });

  test('rejects invalid slugs before calling the endpoint', async ({ page }) => {
    await page.goto('/?view=editor');
    await page.getByRole('button', { name: /New coffee/ }).click();
    await page.getByRole('textbox', { name: /Slug/ }).fill('Not A Valid Slug');
    await page.getByRole('button', { name: /^Save to/ }).click();

    await expect(page.getByRole('status')).toHaveText('Slug may contain only lowercase letters, numbers, and hyphens.');
  });

  test('edits and validates the site settings JSON', async ({ page }) => {
    const saves: unknown[] = [];
    await page.route('**/__local/site', async (route) => {
      saves.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, path: 'data/site.json' })
      });
    });

    await page.goto('/?view=editor');
    const siteJson = page.getByRole('textbox', { name: 'Site configuration JSON' });
    await expect(siteJson).toHaveValue(/"defaultPalette"/);

    const config = JSON.parse(await siteJson.inputValue());
    config.theme.defaultMode = 'light';
    config.home.stats.decaf = false;
    await siteJson.fill(JSON.stringify(config, null, 2));
    await page.getByRole('button', { name: 'Save data/site.json' }).click();

    await expect(page.getByRole('status', { name: 'Site settings status' })).toHaveText('Saved data/site.json');
    expect(saves).toEqual([{ data: config }]);

    await siteJson.fill('{ this is not json');
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByRole('button', { name: 'Save data/site.json' }).click();
    await expect(page.getByRole('status', { name: 'Site settings status' })).not.toHaveText('Saved data/site.json');
    expect(saves).toHaveLength(1);
  });

  test('imports product data from the mocked endpoint and shows import errors', async ({ page, consoleErrors }) => {
    const imports: { url: string }[] = [];
    let fail = false;
    await page.route('**/__local/import-product', async (route) => {
      imports.push(route.request().postDataJSON() as { url: string });
      await route.fulfill({
        status: fail ? 502 : 200,
        contentType: 'application/json',
        body: JSON.stringify(
          fail
            ? { error: 'Could not read the page.' }
            : {
                data: {
                  name: 'Imported Coffee',
                  roastery: 'Imported Roaster',
                  origin: 'Peru',
                  rating: 3,
                  myNotes: 'Imported notes'
                }
              }
        )
      });
    });

    await page.goto('/?view=editor');
    const ratingBefore = await page.getByRole('slider', { name: 'Rating' }).getAttribute('aria-valuenow');
    await page.getByLabel('Product page URL').fill('https://shop.example/coffee');
    await page.getByRole('button', { name: 'Autofill' }).click();

    await expect(page.getByRole('status')).toHaveText('Data imported. Review the fields before saving.');
    expect(imports).toEqual([{ url: 'https://shop.example/coffee' }]);
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Imported Coffee');
    await expect(page.getByRole('combobox', { name: 'Roaster' })).toHaveValue('Imported Roaster');
    await expect(page.getByRole('combobox', { name: 'Origin' })).toHaveValue('Peru');
    await expect(page.getByRole('slider', { name: 'Rating' })).toHaveAttribute('aria-valuenow', ratingBefore!);

    fail = true;
    await page.getByRole('button', { name: 'Autofill' }).click();
    await expect(page.getByRole('status')).toHaveText('Could not read the page.');
    await expectAndDiscardResourceError(consoleErrors, 'status of 502');
    expect(imports).toHaveLength(2);
  });
});
