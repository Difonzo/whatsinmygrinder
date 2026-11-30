import { expect, test as base } from '@playwright/test';

interface Guards {
  consoleErrors: string[];
  unmockedLocalRequests: string[];
}

/**
 * Shared setup for the browser tests.
 *
 * - Any `console.error` or uncaught page error fails the test.
 * - Any request to `/__local/**` that a test did not mock fails the test, so the
 *   suite can never write to `data/` or hit a real network import.
 */
export const test = base.extend<Guards>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await use(errors);
      expect(errors, 'browser console must stay free of errors').toEqual([]);
    },
    { auto: true }
  ],
  unmockedLocalRequests: [
    async ({ page }, use) => {
      const requests: string[] = [];
      await page.route('**/__local/**', async (route) => {
        const request = route.request();
        requests.push(`${request.method()} ${new URL(request.url()).pathname}`);
        await route.fulfill({
          status: 501,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'E2E request was not mocked.' })
        });
      });
      await use(requests);
      expect(requests, 'tests must mock every /__local request').toEqual([]);
    },
    { auto: true }
  ]
});

export { expect };

/**
 * Tests that deliberately simulate a failing local endpoint make the browser log
 * a "Failed to load resource" error. Wait for that expected log and then drop it,
 * so any other console error still fails the test.
 */
export async function expectAndDiscardResourceError(errors: string[], fragment: string) {
  await expect.poll(() => errors.some((message) => message.includes(fragment))).toBe(true);
  const index = errors.findIndex((message) => message.includes(fragment));
  errors.splice(index, 1);
}
