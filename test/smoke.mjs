// Smoke test: demo-mode join flow, map render, drawer, admin preview mode.
import pkg from '/opt/npm-tools/node_modules/playwright/index.js';
const { chromium } = pkg;

const BASE = 'http://127.0.0.1:4173';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('text=Join UniSQ Animal Science', { timeout: 10000 });
  console.log('✓ Join screen rendered');

  await page.fill('input[placeholder="JOIN CODE"]', 'WILD26');
  await page.fill('input[placeholder="Your name"]', 'Test Student');
  await page.click('text=Start Activity');
  await page.waitForSelector('#map', { timeout: 10000 });
  await page.waitForTimeout(800);
  console.log('✓ Joined demo activity, map rendered');

  await page.click('.menu-btn');
  await page.waitForSelector('.drawer.on', { timeout: 5000 });
  const rowCount = await page.locator('.drow').count();
  if (rowCount < 5) throw new Error(`Expected >=5 stations in drawer, got ${rowCount}`);
  console.log(`✓ Drawer shows ${rowCount} stations`);

  await page.click('text=LECTURER ADMIN');
  await page.waitForSelector('text=Sign in', { timeout: 5000 });
  const signUpLink = await page.locator('text=Create account').count();
  if (signUpLink > 0) throw new Error('Public sign-up option should no longer exist on the login screen');
  const usernameField = await page.locator('input[placeholder="Username"]').count();
  if (usernameField === 0) throw new Error('Expected a Username field, found none (still labeled Email?)');
  console.log('✓ Login screen is sign-in only, labeled Username');

  await page.waitForSelector('text=Continue in Preview Mode', { timeout: 5000 });
  await page.click('text=Continue in Preview Mode');
  await page.waitForSelector('text=Lecturer Admin', { timeout: 5000 });
  console.log('✓ Admin preview mode opened');

  await page.click('text=Overview');
  await page.waitForSelector('text=Join code', { timeout: 5000 });
  console.log('✓ Overview tab shows join code');

  // This smoke run has no Supabase backend configured (demo mode), so
  // the "create blank activity" button is correctly absent — it only
  // appears once BACKEND_ENABLED is true. Just confirm demo mode still
  // shows its own explanatory import button instead.
  const importBtn = page.locator('text=Import demo content into a new activity set');
  if ((await importBtn.count()) === 0) throw new Error('Expected the demo-mode import message button on Overview');
  console.log('✓ Overview shows the right call-to-action for demo mode (no backend connected)');

  await page.click('.atab:has-text("Icon")');
  await page.waitForSelector('text=App name', { timeout: 5000 });
  console.log('✓ Icon (branding) tab renders');

  await page.click('.atab:has-text("Lecturers")');
  await page.waitForSelector('text=Connect a Supabase backend to create and manage lecturer accounts', { timeout: 5000 });
  console.log('✓ Lecturers tab renders (account creation disabled without a backend, as expected in demo mode)');

  await page.click('.atab:has-text("Edit")');
  await page.waitForTimeout(300);
  const stationBtns = page.locator('.acard[style*="cursor"]');
  const stationBtnCount = await stationBtns.count();
  if (stationBtnCount > 0) {
    await stationBtns.first().click();
    await page.waitForSelector('text=Briefing video', { timeout: 5000 });
    console.log('✓ Edit form exposes the briefing-video field');
  }

  await browser.close();

  if (errors.length) {
    console.error('Console/page errors detected:');
    for (const e of errors) console.error(' -', e);
    process.exit(1);
  }
  console.log('\nAll smoke checks passed.');
})().catch((e) => {
  console.error('Smoke test failed:', e);
  process.exit(1);
});
