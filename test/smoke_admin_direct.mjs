// Regression test for the "lecturer has no way into admin without a
// join code" bug: a lecturer must be able to reach the admin panel
// directly from the join screen, without ever joining an activity as
// a student first.
import pkg from '/opt/npm-tools/node_modules/playwright/index.js';
const { chromium } = pkg;

const BASE = 'http://127.0.0.1:4173';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('text=Join UniSQ Animal Science', { timeout: 10000 });
  console.log('✓ Join screen rendered (no activity joined yet)');

  // This is the direct path a brand new lecturer must have, with
  // zero prior join-code entry.
  await page.click('text=Lecturer Admin');
  await page.waitForSelector('text=Continue in Preview Mode', { timeout: 5000 });
  await page.click('text=Continue in Preview Mode');

  // In demo/preview mode there is no backend, so no activity set can
  // be auto-loaded — the panel must show the "Welcome / get started"
  // screen rather than going blank.
  await page.waitForSelector('text=Welcome', { timeout: 5000 });
  const getStarted = await page.locator('text=Get started').count();
  if (getStarted === 0) throw new Error('Expected the "Get started" welcome card when no activity is loaded');
  console.log('✓ Admin panel reachable directly from the join screen, shows welcome/get-started state');

  await browser.close();
  if (errors.length) {
    console.error('Page errors:', errors);
    process.exit(1);
  }
  console.log('\nRegression check passed.');
})().catch((e) => {
  console.error('Smoke test failed:', e);
  process.exit(1);
});
