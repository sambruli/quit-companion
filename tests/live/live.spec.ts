import { test, expect } from '@playwright/test';
// Smoke test against the deployed site: npx playwright test -c tests/live
test('live site: loads, SOS starts, works offline with no network', async ({ page, context }) => {
  await page.goto('https://sambruli.github.io/quit-companion/');
  await page.getByTestId('onboarding-skip').click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  const network: string[] = [];
  page.on('response', (r) => { if (!r.fromServiceWorker()) network.push(r.url()); });
  page.on('requestfailed', (r) => network.push(`FAILED ${r.url()}`));
  await page.reload();
  await expect(page.getByRole('button', { name: /Volpe del deserto/ })).toBeVisible();
  await page.getByTestId('sos-button').click();
  await expect(page.getByTestId('sos-running')).toBeVisible();
  await page.screenshot({ path: 'screenshots/10-live-offline-sos.png' });
  expect(network).toEqual([]);
});
