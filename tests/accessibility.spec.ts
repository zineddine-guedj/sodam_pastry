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
  // From the top: after a form moves to its first mistake, links above it pass under the sticky header,
  // which axe would count as covered. focusIsVisible() checks what matters there.
  await page.evaluate(() => window.scrollTo(0, 0));
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return result.violations.flatMap(rule => rule.nodes.map(node => `${label}  ${rule.impact} ${rule.id}: ${node.target.join(' ')}`));
}

/** The field a form sends the visitor to is not hidden under the sticky header (WCAG 2.4.11). */
async function focusIsVisible(page: Page, label: string) {
  const problem = await page.evaluate(() => {
    const focused = document.activeElement as HTMLElement | null;
    if (!focused || focused === document.body) return 'nothing has the focus';
    const box = focused.getBoundingClientRect();
    for (const header of document.querySelectorAll<HTMLElement>('.site-header, .studio-side')) {
      if (!/sticky|fixed/.test(getComputedStyle(header).position)) continue;
      const bar = header.getBoundingClientRect();
      const covered = box.top < bar.bottom - 1 && box.bottom > bar.top && box.left < bar.right && box.right > bar.left;
      if (covered) return `#${focused.id || focused.tagName} is at ${Math.round(box.top)}px, under the header that ends at ${Math.round(bar.bottom)}px`;
    }
    return box.bottom <= innerHeight + 1 && box.top >= 0 ? '' : `#${focused.id || focused.tagName} is out of the screen, at ${Math.round(box.top)}px`;
  });
  return problem ? [`${label}  focus hidden: ${problem}`] : [];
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

/* ---------- What people actually see: menus, mistakes in forms, chosen days, dialogs ---------- */
for (const language of ['en', 'ar']) {
  test(`menus, form messages and chosen days pass the accessibility check (${language})`, async ({ page }) => {
    test.slow();
    const found: string[] = [];
    await save(page, { ...data, language, 'reservation-draft': draft() });

    // The phone menu, open (on a computer the menu is always shown)
    await page.goto('/index.html');
    const toggle = page.locator('.nav-toggle');
    if (await toggle.isVisible()) {
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    }
    found.push(...await problems(page, 'index.html, menu'));

    // Forms sent empty: every message shown at once
    for (const [name, form] of [['contact.html', '#message-form'], ['custom-request.html', '#custom-form'], ['track-order.html', '#track-form'], ['reserve-contact.html', '#contact-form']]) {
      await page.goto(`/${name}`);
      for (const field of await page.locator(`${form} input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]):not([type="file"]), ${form} textarea`).all()) {
        if (await field.isEditable()) await field.fill('');
      }
      await page.locator(`${form} [type="submit"], .reserve__actions [type="submit"]`).first().click();
      await expect(page.locator('.is-invalid, [aria-invalid="true"], #form-error:not([hidden]), #track-missing:not([hidden])').first()).toBeVisible();
      await page.waitForTimeout(400); // the smooth scroll to the first mistake
      found.push(...await focusIsVisible(page, `${name}, sent empty`));
      found.push(...await problems(page, `${name}, sent empty`));
    }

    // A chosen day and time window
    await page.goto('/reserve-details.html');
    await page.locator('#cal-next').click();
    await page.locator('.calendar__day:not(:disabled)').first().click();
    found.push(...await problems(page, 'reserve-details.html, day chosen'));

    expect(found).toEqual([]);
  });
}

test('the owner studio dialogs and menus pass the accessibility check', async ({ page }) => {
  test.slow();
  await save(page, { ...data, reservations: [...data.reservations, reservation('SD-999', { status: 'cancelled' })] });
  await page.evaluate(() => sessionStorage.setItem('sodam:admin-session', 'active'));
  const found: string[] = [];

  // The phone menu, open
  await page.goto('/admin/index.html');
  const toggle = page.locator('.nav-toggle');
  if (await toggle.isVisible()) {
    await toggle.click();
    found.push(...await problems(page, 'index.html, menu'));
    await toggle.click();
  }

  // Each "are you sure?"
  await page.locator('#backup-file').setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    app: 'sodam-pastry', version: 1, exportedAt: new Date().toISOString(), reservations: [], creations: [], messages: [], rules: null })) });
  await expect(page.locator('#restore-dialog')).toBeVisible();
  found.push(...await problems(page, 'index.html, restore dialog'));

  await page.goto('/admin/reservations.html?status=cancelled');
  await page.locator('#delete-cancelled').click();
  await expect(page.locator('#delete-dialog')).toBeVisible();
  found.push(...await problems(page, 'reservations.html, delete dialog'));

  await page.goto('/admin/creations.html');
  await page.locator('[data-action="delete"]').first().click();
  await expect(page.locator('#delete-dialog')).toBeVisible();
  found.push(...await problems(page, 'creations.html, delete dialog'));

  await page.goto('/admin/messages.html?id=MSG-1');
  await page.locator('#view-delete').click();
  await expect(page.locator('#delete-dialog')).toBeVisible();
  found.push(...await problems(page, 'messages.html, delete dialog'));

  // Mistakes in the forms
  await page.goto('/admin/reservations.html?id=SD-123456');
  await page.locator('#look-deposit').fill('99999');
  await page.locator('#look-notes').click();
  await expect(page.locator('#look-deposit')).toHaveAttribute('aria-invalid', 'true');
  found.push(...await problems(page, 'reservations.html, deposit too high'));

  await page.goto('/admin/creations.html');
  await page.locator('#creation-form button[value="published"]').click();
  await expect(page.locator('#creation-form .is-invalid').first()).toBeVisible();
  await page.waitForTimeout(400);
  found.push(...await focusIsVisible(page, 'creations.html, sent empty'));
  found.push(...await problems(page, 'creations.html, sent empty'));

  await page.goto('/admin/rules.html');
  await page.locator('#rule-limit').fill('0');
  await page.locator('#rules-form button[type="submit"]').click();
  found.push(...await problems(page, 'rules.html, wrong number'));

  await page.evaluate(() => sessionStorage.removeItem('sodam:admin-session'));
  await page.goto('/admin/login.html');
  await page.locator('#login-form button[type="submit"]').click();
  found.push(...await problems(page, 'login.html, sent empty'));

  expect(found).toEqual([]);
});
