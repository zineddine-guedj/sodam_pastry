import { test as base, expect, type Page } from '@playwright/test';

export { expect };

/** Every test fails on a script error. Other websites (fonts) are not contacted. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(url => url.hostname !== '127.0.0.1', route => route.abort());
    await use(page);
    expect(errors, 'script errors').toEqual([]);
  }
});

/** Puts data in the browser before the first page opens. The sample creations stay out unless asked for. */
export async function save(page: Page, values: Record<string, unknown>) {
  values = { 'samples-added': true, ...values };
  await page.goto('/about.html');
  await page.evaluate(items => {
    for (const [key, value] of Object.entries(items)) {
      localStorage.setItem(`sodam:${key}`, typeof value === 'string' ? value : JSON.stringify(value));
    }
  }, values);
}
export const read = (page: Page, key: string) => page.evaluate(name => JSON.parse(localStorage.getItem(`sodam:${name}`) || 'null'), key);

export const inDays = (days: number) => {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(date);
};

export const creation = (id: string, date: string, more = {}) => ({
  id, title: `Pastry ${id}`, description: 'A little garden of sweetness.', servings: '', category: 'pavlova',
  date, status: 'published', photos: ['/assets/images/pavlova.webp'], updatedAt: '', ...more
});
export const reservation = (id: string, more = {}) => ({
  id, status: 'new', createdAt: new Date().toISOString(), pastry: 'pavlova', pastryName: 'Individual Pavlova', category: 'pavlova',
  size: 'medium', servings: '6–8', quantity: 1, date: inDays(10), time: '14:00-16:00', fulfilment: 'pickup',
  name: 'Lina Test', phone: '0555 12 34 56', ...more
});
/** A reservation ready to be sent. */
export const draft = (more = {}) => {
  const { id, status, createdAt, ...values } = reservation('');
  return { ...values, ...more };
};

export const next = (page: Page) => page.locator('.reserve__actions button[type="submit"]').click();

/** Chooses the first free day of next month: always far enough. */
export async function chooseDay(page: Page) {
  await page.locator('#cal-next').click();
  await page.locator('.calendar__day:not(:disabled)').first().click();
}
