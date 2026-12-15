/* An automatic accessibility check (axe-core) of every page, in the three languages, and of the owner studio.
   It finds missing names, labels, wrong roles and low contrast. It does not replace a person with a screen reader. */
import AxeBuilder from '@axe-core/playwright';
import { readdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { creation, draft, expect, reservation, save, test } from './helpers.ts';

const pages = readdirSync('.').filter(name => name.endsWith('.html'));
const address: Record<string, string> = { 'creation-detail.html': 'creation-detail.html?id=a', 'thank-you.html': 'thank-you.html?ref=SD-123456' };
const data = {
  creations: [creation('a', '2026-01-01')],
  reservations: [reservation('SD-123456', { quote: 6500, depositReceived: 2000, ownerNotes: 'Wants pink roses' })],
  messages: [{ id: 'MSG-1', name: 'Hana', email: 'hana@example.com', message: 'Hello', createdAt: new Date().toISOString() }],
  // Animations paused: axe reads the page as it ends, not halfway through a fade
  motion: 'paused'
};

/** Every problem, one line each, so a failure says what to fix and where. */
async function problems(page: Page, label: string) {
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-translating'));
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return result.violations.flatMap(rule => rule.nodes.map(node => `${label}  ${rule.impact} ${rule.id}: ${node.target.join(' ')}`));
}

for (const language of ['en', 'fr', 'ar']) {
  test(`every page passes the accessibility check (${language})`, async ({ page }) => {
    test.slow();
    const found: string[] = [];
    for (const name of pages) {
      await save(page, { ...data, language, 'reservation-draft': draft() });
      await page.goto(`/${address[name] ?? name}`);
      found.push(...await problems(page, name));
    }
    expect(found).toEqual([]);
  });
}

test('the owner studio passes the accessibility check', async ({ page }) => {
  test.slow();
  await save(page, data);
  const found: string[] = [];
  await page.goto('/admin/login.html');
  found.push(...await problems(page, 'login.html'));
  await page.evaluate(() => sessionStorage.setItem('sodam:admin-session', 'active'));
  const views = [...readdirSync('admin').filter(name => name.endsWith('.html') && name !== 'login.html'),
    'index.html?view=month', 'reservations.html?id=SD-123456', `day.html?date=${data.reservations[0]!.date}`];
  for (const view of views) {
    await page.goto(`/admin/${view}`);
    found.push(...await problems(page, view));
  }
  expect(found).toEqual([]);
});
