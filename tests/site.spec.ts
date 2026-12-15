import { readdirSync } from 'node:fs';
import { creation, draft, expect, reservation, save, test } from './helpers.ts';

const pages = readdirSync('.').filter(name => name.endsWith('.html'));
const address: Record<string, string> = { 'creation-detail.html': 'creation-detail.html?id=a', 'thank-you.html': 'thank-you.html?ref=SD-123456' };

for (const language of ['en', 'fr', 'ar']) {
  test(`every page opens and fits the screen (${language})`, async ({ page }) => {
    test.slow();
    for (const name of pages) {
      // Again for each page: the confirmation page clears the reservation in progress
      await save(page, { language, creations: [creation('a', '2026-01-01')], reservations: [reservation('SD-123456')], 'reservation-draft': draft() });
      await page.goto(`/${address[name] ?? name}`);
      await expect(page, name).toHaveURL(new RegExp(name));
      await expect(page.locator('html'), name).toHaveAttribute('lang', language);
      await expect(page.locator('h1'), name).toBeVisible();
      const tooWide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(tooWide, name).toBeLessThanOrEqual(0);
    }
  });
}

test('every owner page opens and fits the screen', async ({ page }) => {
  await save(page, { creations: [creation('a', '2026-01-01')], reservations: [reservation('SD-123456')],
    messages: [{ id: 'MSG-1', name: 'Hana', email: 'hana@example.com', message: 'Hello', createdAt: new Date().toISOString() }] });
  await page.evaluate(() => sessionStorage.setItem('sodam:admin-session', 'active'));
  for (const name of readdirSync('admin').filter(file => file.endsWith('.html') && file !== 'login.html')) {
    await page.goto(`/admin/${name}`);
    await expect(page, name).toHaveURL(new RegExp(name));
    await expect(page.locator('h1'), name).toBeVisible();
    await expect(page.locator('.studio-nav__link[aria-current="page"]'), name).toHaveCount(1);
    const tooWide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(tooWide, name).toBeLessThanOrEqual(0);
  }
});

test('the skip link goes to the content', async ({ page, browserName, isMobile }) => {
  test.skip(isMobile, 'for a keyboard');
  for (const name of ['/index.html', '/a/wrong/address.html']) {
    await page.goto(name);
    const link = page.locator('.skip-link');
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab'); // Safari reaches links with Option + Tab
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    expect(new URL(page.url()).pathname).toBe(name);
  }
});

test('changing the language keeps the typed text', async ({ page }) => {
  await page.goto('/custom-request.html');
  await page.locator('#custom-idea').fill('A blue cake with white ribbons');
  if (await page.locator('.nav-toggle').isVisible()) await page.locator('.nav-toggle').click();
  await page.locator('.nav [data-language="fr"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('#custom-idea')).toHaveValue('A blue cake with white ribbons');
});

test('pausing the animations is remembered', async ({ page }) => {
  await page.goto('/about.html');
  await page.locator('[data-motion-toggle]').click();
  await page.goto('/index.html');
  await expect(page.locator('[data-motion-toggle]')).toHaveText('Play animations');
  expect(await page.evaluate(() => document.getAnimations().filter(animation => animation.playState === 'running').length)).toBe(0);
});

test('a wrong address shows the "page not found" page', async ({ page }) => {
  const response = await page.goto('/a/wrong/address.html');
  expect(response?.status()).toBe(404);
  await page.locator('main a', { hasText: 'See creations' }).click();
  await expect(page).toHaveURL(/\/creations\.html$/);
});

test('the fonts come from this website, in every language', async ({ page }) => {
  const missing: string[] = [];
  page.on('response', response => { if (response.url().endsWith('.woff2') && !response.ok()) missing.push(response.url()); });
  const loaded = () => page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family.replace(/"/g, ''));
  });
  await page.goto('/index.html?lang=en');
  expect(await loaded()).toEqual(expect.arrayContaining(['Nunito', 'Cormorant Garamond', 'Noto Serif KR']));
  await page.goto('/index.html?lang=ar');
  expect(await loaded()).toEqual(expect.arrayContaining(['Tajawal', 'Amiri']));
  expect(missing).toEqual([]);
});

test('every page has the same header, footer and menus as partials/', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'Chrome', 'The files are the same for every browser');
  const { execFileSync } = await import('node:child_process');
  expect(() => execFileSync(process.execPath, ['tools/build-pages.ts', '--check'], { stdio: 'pipe' })).not.toThrow();
});

test('the notice is written with the right Arabic and French plural', async ({ page }) => {
  const rules = (noticeHours: number, customCakeNoticeDays: number) => ({
    noticeHours, customCakeNoticeDays, dailyLimit: 3, depositPercent: 30,
    timeSlots: ['10:00-12:00', '14:00-16:00', '16:00-18:00'], closedWeekdays: [], closedDates: []
  });
  const footer = page.locator('.site-footer__sub').first();
  const answer = page.locator('[data-notice^="At least"]');

  await save(page, { config: rules(72, 11) });
  await page.goto('/questions.html?lang=ar');
  await expect(footer).toHaveText('الطلب قبل 3 أيام على الأقل');
  await expect(answer).toContainText('و11 يومًا للكعكة الخاصة');

  await save(page, { config: rules(24, 3) });
  await page.goto('/questions.html?lang=ar');
  await expect(footer).toHaveText('الطلب قبل 24 ساعة على الأقل');
  await expect(answer).toContainText('و3 أيام للكعكة الخاصة');

  await save(page, { config: rules(48, 2) });
  await page.goto('/questions.html?lang=ar');
  await expect(footer).toHaveText('الطلب قبل 48 ساعة على الأقل');

  await save(page, { config: rules(168, 7) });
  await page.goto('/questions.html?lang=fr');
  await expect(footer).toHaveText('Commandes 7 jours à l’avance');
});

test('Android finds the home-screen icons in the manifest', async ({ page }) => {
  for (const address of ['/index.html', '/admin/login.html', '/a-page-that-does-not-exist']) {
    await page.goto(address);
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifestUrl = new URL(href!, page.url()).href;
    const response = await page.request.get(manifestUrl);
    expect(response.ok(), manifestUrl).toBe(true);
    const manifest = await response.json();
    expect(manifest.icons.map((icon: { sizes: string; purpose: string }) => `${icon.sizes} ${icon.purpose}`))
      .toEqual(['192x192 any', '512x512 any', '512x512 maskable']);
    for (const icon of manifest.icons) {
      const image = await page.request.get(new URL(icon.src, manifestUrl).href);
      expect(image.headers()['content-type']).toBe('image/png');
    }
  }
});

test('the sample creations are added once, after the ones already there, in the chosen language', async ({ page }) => {
  await save(page, { language: 'fr', creations: [creation('a', '2026-01-01')], 'samples-added': false });
  await page.goto('/creations.html');
  await expect(page.locator('.gallery__item')).toHaveCount(4);
  const card = page.locator('.gallery-card', { hasText: 'Pavlova individuelle aux figues' });
  await expect(card).toContainText('fondre dès la première bouchée');
  await expect.poll(() => card.locator('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth)).toBeGreaterThan(0);
  // Deleted by the owner, they never come back
  await page.evaluate(() => localStorage.setItem('sodam:creations', '[]'));
  await page.reload();
  await expect(page.locator('.gallery__item')).toHaveCount(0);
});

test('the sample creations the owner has not changed get the new texts', async ({ page }) => {
  await save(page, { 'samples-added': true, creations: [
    creation('flower-birthday-cake', '2026-10-12', { title: 'Flower birthday cake', category: 'custom-cakes',
      description: 'A blush dome cake for an 18th birthday, piped in pinks with cherries and dried raspberries, and dressed with fresh roses and chrysanthemums.' }),
    creation('fig-and-grape-mini-pavlovas', '2026-09-14', { title: 'Our pavlovas', description: 'Written by the owner.' })
  ] });
  await page.goto('/creations.html');
  await expect(page.locator('.gallery__item')).toHaveCount(2);
  await expect(page.locator('.gallery-card', { hasText: 'Flower dome cake' })).toContainText('Sweetness, shaped to perfection.');
  await expect(page.locator('.gallery-card', { hasText: 'Our pavlovas' })).toContainText('Written by the owner.');
});
