import { creation, draft, expect, inDays, read, reservation, save, test } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await save(page, {
    creations: [1, 2, 3, 4, 5].map(day => creation(String(day), `2026-01-0${day}`)),
    reservations: [reservation('SD-123456')]
  });
});

async function signIn(page: import('@playwright/test').Page) {
  await page.goto('/admin/creations.html');
  await expect(page).toHaveURL(/login/);
  await page.locator('#owner-email').fill('owner@example.com');
  await page.locator('#owner-password').fill('demo');
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page).toHaveURL(/admin\/creations/);
}
const signedIn = (page: import('@playwright/test').Page) => page.evaluate(() => sessionStorage.setItem('sodam:admin-session', 'active'));

test('the owner chooses the signature creations', async ({ page }) => {
  const titles = page.locator('#signature-list .pastry-card__title');
  await page.goto('/index.html');
  await expect(titles).toHaveText(['Pastry 5', 'Pastry 4', 'Pastry 3']); // none chosen: the newest

  await signIn(page);
  const star = (id: string) => page.locator(`[data-id="${id}"] [data-action="signature"]`);
  for (const id of ['1', '2', '4']) await star(id).click();
  await expect(star('1')).toHaveAttribute('aria-pressed', 'true');
  await star('5').click();
  await expect(page.locator('#signature-status')).toContainText('You already have 3 signatures');
  await star('2').click();
  await expect(page.locator('#signature-status')).toContainText('2 of 3');

  // Editing keeps the choice; hiding the creation removes it
  await page.locator('[data-id="1"] [data-action="edit"]').click();
  await page.locator('#creation-form button[value="published"]').click();
  await page.goto('/index.html');
  await expect(titles).toHaveText(['Pastry 4', 'Pastry 1']);
  await page.goto('/admin/creations.html');
  await page.locator('[data-id="1"] [data-action="edit"]').click();
  await page.locator('#creation-form button[value="draft"]').click();
  await page.goto('/index.html');
  await expect(titles).toHaveText(['Pastry 4']);
});

test('the owner moves a reservation on, and the customer sees it', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/reservations.html');
  await page.locator('#closer-look [data-action="advance"]').click();
  expect((await read(page, 'reservations'))[0].status).toBe('confirmed');
  await page.goto('/thank-you.html?ref=SD-123456');
  await expect(page.locator('#thanks-status')).toContainText('Confirmed');
});

test('the overview counts what needs the owner and opens one day', async ({ page }) => {
  await save(page, {
    reservations: [reservation('SD-1'), reservation('SD-2', { status: 'confirmed', date: inDays(1) })],
    messages: [{ id: 'MSG-1', name: 'Hana', email: 'hana@example.com', message: 'Gluten-free?', createdAt: new Date().toISOString() }]
  });
  await signedIn(page);
  await page.goto('/admin/index.html');
  await expect(page.locator('[data-kpi="new"] .kpi__number')).toHaveText('1');
  await expect(page.locator('[data-kpi="deposits"] .kpi__number')).toHaveText('1');
  await expect(page.locator('[data-kpi="messages"] .kpi__number')).toHaveText('1');
  await expect(page.locator('[data-badge="reservations"]')).toContainText('1');
  await expect(page.locator('#capacity a')).toHaveCount(14);
  await page.locator(`#capacity a[href$="${inDays(1)}"]`).click();
  await expect(page.locator('#reservation-list .reservation-card')).toHaveCount(1);
  await expect(page.locator('#look-ref')).toHaveText('SD-2');
  await page.locator('#date-filter-clear').click();
  await expect(page.locator('#reservation-list .reservation-card')).toHaveCount(2);
});

test('reservations can be searched', async ({ page }) => {
  await save(page, { reservations: [reservation('SD-1'), reservation('SD-2', { name: 'Karim Ouali' })] });
  await signedIn(page);
  await page.goto('/admin/reservations.html');
  await page.locator('#reservation-search').fill('karim');
  await expect(page.locator('#reservation-list .reservation-card')).toHaveCount(1);
  await expect(page.locator('#look-name')).toHaveText('Karim Ouali');
});

test('the owner reads and deletes a message', async ({ page }) => {
  await save(page, { messages: [
    { id: 'MSG-2', name: 'Walid', email: 'walid@example.com', message: 'Delivery on Friday?', createdAt: new Date().toISOString() },
    { id: 'MSG-1', name: 'Hana', email: 'hana@example.com', message: 'Gluten-free?', createdAt: new Date().toISOString() }
  ] });
  await signedIn(page);
  await page.goto('/admin/messages.html');
  await expect(page.locator('[data-badge="messages"]')).toContainText('2');
  await page.locator('[data-id="MSG-1"]').click();
  await expect(page.locator('#view-text')).toHaveText('Gluten-free?');
  await expect(page.locator('#view-reply')).toHaveAttribute('href', /^mailto:hana%40example\.com\?subject=/);
  await expect(page.locator('[data-badge="messages"]')).toContainText('1');
  expect((await read(page, 'messages')).find((item: { id: string }) => item.id === 'MSG-1').read).toBe(true);
  await page.locator('#view-delete').click();
  await page.locator('#delete-dialog button[value="remove"]').click();
  await expect(page.locator('#message-list li')).toHaveCount(1);
  expect((await read(page, 'messages')).map((item: { id: string }) => item.id)).toEqual(['MSG-2']);
});

test('the rules reach the reservation calendar', async ({ page }) => {
  await signedIn(page);
  await page.goto('/admin/rules.html');
  await expect(page.locator('#savebar')).not.toHaveClass(/is-dirty/);
  await page.locator('[aria-controls="rule-limit"][data-step="1"]').click();
  await page.locator('.switch:has([value="10:00-12:00"])').click();
  const closed = inDays(15);
  await page.locator('#closed-from').fill(closed);
  await page.locator('#closed-note').fill('Holidays');
  await page.locator('#closed-add').click();
  await expect(page.locator('#closed-list')).toContainText('Holidays');
  await expect(page.locator('#savebar')).toHaveClass(/is-dirty/);
  await page.locator('#rules-form button[type="submit"]').click();
  await expect(page.locator('#rules-status')).toContainText('Saved');
  const rules = await read(page, 'config');
  expect(rules.dailyLimit).toBe(4);
  expect(rules.timeSlots).toEqual(['14:00-16:00', '16:00-18:00']);
  expect(rules.closedDates).toEqual([{ from: closed, to: closed, note: 'Holidays' }]);

  // The customer side
  await save(page, { 'reservation-draft': draft({ date: closed }) });
  await page.goto('/reserve-details.html');
  await expect(page.locator('.calendar__note')).toContainText('closed that day');
  await expect(page.locator('.chip-radio:has([value="10:00-12:00"])')).toBeHidden();
  const month = Number(closed.slice(5, 7)) - 1;
  if (month !== new Date().getMonth()) await page.locator('#cal-next').click();
  await expect(page.locator(`[data-date="${closed}"]`)).toBeDisabled();
  await expect(page.locator(`[data-date="${closed}"]`)).toHaveAttribute('aria-label', /closed/);
  await expect(page.locator('.calendar__legend')).toContainText('Fully booked');
  await expect(page.locator('.calendar__legend')).toContainText('Closed');
});

test('the standard notice reaches the texts of the website', async ({ page }) => {
  await signedIn(page);
  await page.goto('/admin/rules.html');
  await expect(page.locator('#rule-notice')).toHaveValue('48');
  await page.locator('[aria-controls="rule-notice"][data-step="12"]').click();
  await page.locator('[aria-controls="rule-notice"][data-step="12"]').click();
  await expect(page.locator('#preview-lines')).toContainText('Book at least 3 days ahead, and 5 days for a custom cake.');
  await page.locator('#rules-form button[type="submit"]').click();
  await expect(page.locator('#rules-status')).toContainText('Saved');
  expect((await read(page, 'config')).noticeHours).toBe(72);

  await page.goto('/index.html');
  await expect(page.locator('.site-footer__sub').first()).toHaveText('Orders require 3 days notice');
  await expect(page.locator('.hero__note')).toContainText('Small batches · 3 days notice');
  await page.goto('/questions.html?lang=fr');
  await expect(page.locator('.site-footer__sub').first()).toHaveText('Commandes 3 jours à l’avance');
  await expect(page.locator('main')).toContainText('Au moins 3 jours, et 5 jours pour un gâteau sur mesure.');
});

test('the owner returns to the page they asked for after signing in', async ({ page }) => {
  await page.goto('/admin/rules.html');
  await expect(page).toHaveURL(/login\.html\?next=rules\.html/);
  await page.locator('#owner-email').fill('owner@example.com');
  await page.locator('#owner-password').fill('demo');
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page).toHaveURL(/admin\/rules\.html$/);
});

test('the owner deletes a finished reservation, then all the cancelled ones', async ({ page }) => {
  await save(page, { reservations: [
    reservation('SD-1', { status: 'completed' }), reservation('SD-2', { status: 'cancelled' }),
    reservation('SD-3', { status: 'cancelled' }), reservation('SD-4')
  ] });
  await signedIn(page);
  await page.goto('/admin/reservations.html?id=SD-4');
  await expect(page.locator('#closer-look [data-action="delete"]')).toBeHidden(); // still open: cancel it first

  await page.goto('/admin/reservations.html?id=SD-1');
  await page.locator('#closer-look [data-action="delete"]').click();
  await expect(page.locator('#delete-title')).toHaveText('Delete SD-1, Lina Test?');
  await page.locator('#delete-dialog .btn[value="keep"]').click();
  expect(await read(page, 'reservations')).toHaveLength(4);
  await page.locator('#closer-look [data-action="delete"]').click();
  await page.locator('#confirm-delete').click();
  await expect(page.getByRole('status').filter({ hasText: 'Reservation SD-1 deleted.' })).toBeVisible();
  expect((await read(page, 'reservations')).map((item: { id: string }) => item.id)).toEqual(['SD-2', 'SD-3', 'SD-4']);

  await expect(page.locator('#delete-cancelled')).toBeHidden();
  await page.locator('[data-filter="cancelled"]').click();
  await page.locator('#delete-cancelled').click();
  await expect(page.locator('#delete-title')).toHaveText('Delete all 2 cancelled reservations?');
  await page.locator('#confirm-delete').click();
  await expect(page.getByRole('status').filter({ hasText: '2 cancelled reservations deleted.' })).toBeVisible();
  expect((await read(page, 'reservations')).map((item: { id: string }) => item.id)).toEqual(['SD-4']);
  await expect(page.locator('#empty-state')).toBeVisible();

  // The sample requests do not come back once everything is deleted
  await save(page, { reservations: [] });
  await page.goto('/admin/reservations.html');
  await expect(page.locator('#reservation-list .reservation-card')).toHaveCount(0);
});

test('a click anywhere on a reservation opens it beside the list', async ({ page }) => {
  await save(page, { reservations: [reservation('SD-1'), reservation('SD-2', { name: 'Karim Ouali' })] });
  await signedIn(page);
  await page.goto('/admin/reservations.html');
  const card = page.locator('.reservation-card[data-id="SD-2"]');
  await card.locator('.reservation-card__name').click();
  await expect(card).toHaveClass(/is-selected/);
  await expect(card).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.reservation-card[data-id="SD-1"]')).not.toHaveClass(/is-selected/);
  await expect(page.locator('#look-name')).toHaveText('Karim Ouali');
});
