import { test, expect, type Page } from '@playwright/test';

const shot = (page: Page, name: string) => page.screenshot({ path: `screenshots/${name}.png`, fullPage: true });

async function freshStart(page: Page) {
  await page.goto('./');
  await expect(page.getByTestId('onboarding-start')).toBeVisible();
}

test('onboarding: fill in and land on Today with checklist', async ({ page }) => {
  await freshStart(page);
  await shot(page, '01-onboarding');
  await page.getByTestId('quit-date').fill('2026-12-01');
  await page.getByTestId('cigs-per-day').fill('15');
  await page.getByTestId('reason-0').fill('Correre con mia figlia');
  await page.getByTestId('onboarding-start').click();
  await expect(page.getByTestId('sos-button')).toBeVisible();
  await expect(page.getByTestId('checklist')).toBeVisible();
  await expect(page.getByTestId('quitline-call')).toHaveAttribute('href', 'tel:+41848000181');
  await shot(page, '02-home');

  // Dismissed items never come back.
  await page.getByTestId('dismiss-tellSomeone').click();
  await page.reload();
  await expect(page.getByTestId('check-tellSomeone')).toHaveCount(0);
  await expect(page.getByTestId('check-medication')).toBeVisible();
});

test('craving SOS: skip onboarding, timer runs in one tap, finish and log', async ({ page }) => {
  await page.clock.install();
  const t0 = Date.now();
  await freshStart(page);
  await page.getByTestId('onboarding-skip').click();
  await page.getByTestId('sos-button').click();
  await expect(page.getByTestId('sos-running')).toBeVisible();
  await expect(page.getByTestId('sos-timer')).toContainText('5:00');
  expect(Date.now() - t0).toBeLessThan(60_000);
  await page.clock.fastForward(2_000);
  await expect(page.getByTestId('breath-label')).toHaveText('Inspira');
  await page.clock.fastForward(3_000);
  await expect(page.getByTestId('breath-label')).toHaveText('Espira');
  await expect(page.getByTestId('distraction')).not.toBeEmpty();
  await shot(page, '03-sos-running');

  await page.clock.fastForward(5 * 60_000);
  await expect(page.getByTestId('sos-passed')).toBeVisible();
  await shot(page, '04-sos-did-it-pass');
  await page.getByTestId('sos-passed').click();
  await expect(page.getByTestId('sos-passed-msg')).toBeVisible();
  await page.getByTestId('trigger-coffee').click();
  await page.getByTestId('intensity-3').click();
  await shot(page, '05-sos-log');
  await page.getByTestId('sos-log-save').click();
  await expect(page.getByTestId('sos-button')).toBeVisible();

  const events = await page.evaluate(
    () =>
      new Promise<unknown[]>((res) => {
        const r = indexedDB.open('quit-companion');
        r.onsuccess = () => {
          const q = r.result.transaction('events').objectStore('events').getAll();
          q.onsuccess = () => res(q.result);
        };
      }),
  );
  expect(events).toEqual([expect.objectContaining({ type: 'craving', outcome: 'passed', triggers: ['coffee'], intensity: 3 })]);
});

test('slip: logging a slip never resets smoke-free days', async ({ page }) => {
  await freshStart(page);
  await page.getByTestId('quit-date').fill('2026-11-01');
  await page.getByTestId('cigs-per-day').fill('20');
  await page.getByTestId('onboarding-start').click();
  const before = Number(await page.getByTestId('smoke-free-days').textContent());
  expect(before).toBeGreaterThan(5);

  await page.getByTestId('log-slip').click();
  await page.getByTestId('trigger-alcohol').click();
  await shot(page, '06-slip');
  await page.getByTestId('slip-save').click();
  await expect(page.getByTestId('slip-response')).toContainText('non è una ricaduta');
  await shot(page, '07-slip-response');
  await page.getByTestId('slip-back').click();
  await expect(page.getByTestId('smoke-free-days')).toHaveText(String(before));

  // Two more slips in the week: the help suggestion appears exactly once.
  const logSlip = async () => {
    await page.getByTestId('log-slip').click();
    await page.getByTestId('slip-save').click();
    await expect(page.getByTestId('slip-response')).toBeVisible();
  };
  await logSlip();
  await page.getByTestId('slip-back').click();
  await logSlip();
  await expect(page.getByTestId('slip-help')).toBeVisible();
  await page.getByTestId('slip-back').click();
  await logSlip();
  await expect(page.getByTestId('slip-help')).toHaveCount(0);
  await page.getByTestId('slip-back').click();
  expect(Number(await page.getByTestId('smoke-free-days').textContent())).toBe(before);
  await page.getByTestId('nav-progress').click();
  await shot(page, '08-progress');
});

test('language switch changes visible strings', async ({ page }) => {
  await freshStart(page);
  await page.getByTestId('onboarding-skip').click();
  await expect(page.getByTestId('sos-button')).toContainText('SOS voglia');
  await page.getByTestId('nav-settings').click();
  await page.getByTestId('settings-lang-en').check();
  await expect(page.getByTestId('nav-home')).toHaveText('Today');
  await page.getByTestId('nav-home').click();
  await expect(page.getByTestId('sos-button')).toContainText('Craving SOS');
  const text = await page.locator('body').innerText();
  for (const it of ['Oggi', 'Impostazioni', 'Ho fumato', 'Quello che funziona']) expect(text).not.toContain(it);
  await page.getByTestId('nav-settings').click();
  await shot(page, '09-settings-en');
});

test('export is valid JSON with all stores; wipe empties IndexedDB', async ({ page }) => {
  await freshStart(page);
  await page.getByTestId('onboarding-skip').click();
  await page.getByTestId('nav-settings').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export').click()]);
  const json = JSON.parse(await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString('utf8')));
  expect(Object.keys(json.stores).sort()).toEqual(['checklist', 'events', 'profile', 'settings']);
  expect(json.stores.profile).toHaveLength(1);

  page.once('dialog', (d) => d.accept());
  await page.getByTestId('wipe').click();
  await expect(page.getByTestId('onboarding-start')).toBeVisible();
  const counts = await page.evaluate(
    () =>
      new Promise<number[]>((res) => {
        const r = indexedDB.open('quit-companion');
        r.onsuccess = async () => {
          const names = ['profile', 'checklist', 'events', 'settings'];
          const tx = r.result.transaction(names);
          res(await Promise.all(names.map((n) => new Promise<number>((ok) => { const q = tx.objectStore(n).count(); q.onsuccess = () => ok(q.result); }))));
        };
      }),
  );
  expect(counts).toEqual([0, 0, 0, 0]);
});

test('works offline with zero network requests after first load', async ({ page, context }) => {
  await freshStart(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // now controlled by the service worker
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  const network: string[] = [];
  page.on('response', (r) => { if (!r.fromServiceWorker()) network.push(r.url()); });
  page.on('requestfailed', (r) => network.push(`FAILED ${r.url()}`));

  await page.reload();
  await page.getByTestId('onboarding-skip').click();
  await page.getByTestId('sos-button').click();
  await expect(page.getByTestId('sos-running')).toBeVisible();
  await page.goto('./#/progress');
  await page.goto('./#/settings');
  await expect(page.getByTestId('export')).toBeVisible();
  expect(network).toEqual([]);
});

test('fox: cheers on home, changes line on tap, comforts after a slip, can be hidden', async ({ page }) => {
  await freshStart(page);
  await page.getByTestId('quit-date').fill('2026-11-01');
  await page.getByTestId('reason-0').fill('Respirare in montagna');
  await page.getByTestId('onboarding-start').click();
  const fox = page.getByTestId('home-fox');
  await expect(fox).toContainText('giorni senza fumo');
  await fox.getByRole('button').click();
  await expect(fox).toContainText('Respirare in montagna');
  await shot(page, '13-home-fox');

  await page.getByTestId('log-slip').click();
  await page.getByTestId('slip-save').click();
  await expect(page.getByTestId('slip-fox')).toBeVisible();
  await shot(page, '14-slip-fox');
  await page.getByTestId('slip-back').click();

  await page.getByTestId('nav-settings').click();
  await page.getByTestId('fox-toggle').uncheck();
  await page.getByTestId('nav-home').click();
  await expect(page.getByTestId('home-fox')).toHaveCount(0);
});
