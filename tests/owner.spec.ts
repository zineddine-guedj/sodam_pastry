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

test('a half-written creation is not lost by accident', async ({ page }) => {
  await signedIn(page);
  await page.goto('/admin/creations.html');
  // Nothing typed: leaving asks nothing
  await page.locator('[data-id="1"] [data-action="edit"]').click();
  await expect(page.locator('#creation-title')).toHaveValue('Pastry 1');

  await page.locator('#creation-title').fill('Pastry 1, with roses');
  const asked: string[] = [];
  page.on('dialog', dialog => { asked.push(dialog.type()); dialog.dismiss(); });
  await page.locator('[data-id="2"] [data-action="edit"]').click();
  await expect(page.locator('#creation-title')).toHaveValue('Pastry 1, with roses');
  expect(asked).toEqual(['confirm']);
  expect(await page.evaluate(() => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  })).toBe(true);

  // Once saved, it leaves freely
  await page.locator('#creation-form button[value="published"]').click();
  await expect(page.locator('#form-status')).toContainText('Saved');
  await page.locator('[data-id="2"] [data-action="edit"]').click();
  await expect(page.locator('#creation-title')).toHaveValue('Pastry 2');
  expect(asked).toEqual(['confirm']);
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

test('the month calendar shows the busy days and opens one', async ({ page }) => {
  const day = inDays(40);
  await save(page, {
    reservations: [1, 2, 3].map(n => reservation(`SD-${n}`, { status: 'confirmed', date: day }))
      .concat([reservation('SD-4', { status: 'cancelled', date: day })])
  });
  await signedIn(page);
  await page.goto('/admin/index.html');
  await page.locator('[data-view="month"]').click();
  await expect(page.locator('#capacity')).toBeHidden();
  await expect(page).toHaveURL(/view=month/);
  await expect(page.locator('#month-grid a[aria-current="date"]')).toHaveCount(1);
  const target = new Date(`${day}T12:00:00`);
  const now = new Date();
  const steps = (target.getFullYear() - now.getFullYear()) * 12 + target.getMonth() - now.getMonth();
  for (let step = 0; step < steps; step++) await page.locator('#month-next').click();
  const cell = page.locator(`#month-grid a[href$="date=${day}"]`);
  await expect(cell).toHaveClass(/is-full/);
  await expect(cell).toContainText('3 of 3 orders, full');
  await expect(page.locator('#month-total')).toContainText('3 orders this month · 1 full day');
  // A reload keeps the month
  await page.reload();
  await expect(page.locator(`#month-grid a[href$="date=${day}"]`)).toBeVisible();
  await page.locator(`#month-grid a[href$="date=${day}"]`).click();
  // A day of the month opens its day sheet: the cancelled order is not on it
  await expect(page).toHaveURL(new RegExp(`day\\.html\\?date=${day}`));
  await expect(page.locator('.day-order')).toHaveCount(3);
});

test('the owner downloads a copy and restores it', async ({ page }) => {
  await signedIn(page);
  await page.goto('/admin/index.html');
  await expect(page.locator('#backup-last')).toHaveText('No copy downloaded yet. It takes a second.');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#backup-download').click()]);
  expect(download.suggestedFilename()).toMatch(/^sodam-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();
  const copy = JSON.parse(await (await import('node:fs/promises')).readFile(file, 'utf8'));
  expect(copy).toMatchObject({ app: 'sodam-pastry', version: 1 });
  expect(copy.reservations.map((item: { id: string }) => item.id)).toEqual(['SD-123456']);
  expect(copy.creations).toHaveLength(5);
  await expect(page.locator('#backup-last')).toContainText('today');

  // Something changes in the browser, then the copy is put back
  await page.evaluate(() => localStorage.setItem('sodam:reservations', JSON.stringify([])));
  await page.locator('#backup-file').setInputFiles(file);
  await expect(page.locator('#restore-dialog')).toBeVisible();
  await expect(page.locator('#restore-text')).toContainText('It holds 1 reservation, 5 creations and 0 messages');
  await expect(page.locator('#restore-text')).toContainText('what this browser has now: 0 reservations');
  await page.locator('#restore-dialog .btn[value="keep"]').click();
  expect(await read(page, 'reservations')).toEqual([]);

  await page.locator('#backup-file').setInputFiles(file);
  await page.locator('#restore-dialog .btn[value="restore"]').click();
  await expect(page.locator('#backup-status')).toContainText('restored: 1 reservation');
  expect((await read(page, 'reservations'))[0].id).toBe('SD-123456');
  await expect(page.locator('[data-kpi="new"] .kpi__number')).toHaveText('1');

  // A wrong file changes nothing
  await page.locator('#backup-file').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"other"}') });
  await expect(page.locator('#backup-status')).toHaveText('This file is not a copy of Sodam Pastry.');
  await page.locator('#backup-file').setInputFiles({ name: 'broken.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...copy, reservations: [{ id: 'SD-1', status: 'eaten' }] })) });
  await expect(page.locator('#backup-status')).toHaveText('This copy is damaged: nothing was changed.');
  await expect(page.locator('#restore-dialog')).toBeHidden();
  expect((await read(page, 'reservations'))[0].id).toBe('SD-123456');
});

test('the day sheet lists one day for the kitchen', async ({ page }) => {
  const day = inDays(6);
  await save(page, { reservations: [
    reservation('SD-3', { date: day, time: '16:00-18:00', status: 'confirmed', fulfilment: 'delivery', street: '12 Rue des Jasmins', city: 'Algiers',
      quote: 6500, depositReceived: 2000, ownerNotes: 'Wants pink roses', allergies: 'No nuts', message: 'Happy birthday, Lina' }),
    reservation('SD-1', { date: day, time: '10:00-12:00', status: 'new', quantity: 2 }),
    reservation('SD-2', { date: day, status: 'cancelled' }),
    reservation('SD-4', { date: inDays(7), status: 'confirmed' })
  ] });
  await signedIn(page);
  await page.goto(`/admin/reservations.html?date=${day}`);
  await page.locator('#day-sheet-link').click();
  await expect(page).toHaveURL(new RegExp(`day\\.html\\?date=${day}`));

  const orders = page.locator('.day-order');
  await expect(orders).toHaveCount(2);
  await expect(orders.nth(0)).toContainText('10:00–12:00');
  await expect(orders.nth(0)).toContainText('SD-1 · New, not confirmed yet');
  await expect(orders.nth(1)).toContainText('Message on the cake: “Happy birthday, Lina”');
  await expect(orders.nth(1).locator('.day-order__allergies')).toHaveText('Allergies and requests: No nuts');
  await expect(orders.nth(1)).toContainText('6,500 DA · 2,000 DA received · 4,500 DA to collect');
  await expect(orders.nth(1)).toContainText('Notes: Wants pink roses');
  await expect(page.locator('#sheet-summary')).toHaveText('2 orders of 3 · 1 delivery · 1 pickup · 1 not confirmed yet · 4,500 DA to collect');
  await expect(page.locator('#prep-list')).toHaveText('3 × Individual Pavlova · Medium · 6–8 servings');

  await page.locator('#day-next').click();
  await expect(page).toHaveURL(new RegExp(`date=${inDays(7)}`));
  await expect(orders).toHaveCount(1);
  await page.locator('#day-next').click();
  await expect(orders).toHaveCount(0);
  await expect(page.locator('#sheet-empty')).toBeVisible();
  await expect(page.locator('#day-print')).toBeDisabled();
});

test('the reservations page reminds the owner to keep a copy', async ({ page }) => {
  await signedIn(page);
  await page.goto('/admin/reservations.html');
  await expect(page.locator('#backup-nudge')).toContainText('no copy has been made yet');
  await page.evaluate(() => localStorage.setItem('sodam:last-backup', JSON.stringify(new Date(Date.now() - 20 * 86_400_000).toISOString())));
  await page.reload();
  await expect(page.locator('#backup-nudge')).toContainText('Your last copy is 20 days old.');
  await page.locator('#backup-nudge a').click();
  await expect(page).toHaveURL(/index\.html#backup-title/);
  await Promise.all([page.waitForEvent('download'), page.locator('#backup-download').click()]);
  await page.goto('/admin/reservations.html');
  await expect(page.locator('#backup-nudge')).toBeHidden();
  // From the overview, "Coming up" opens today's day sheet
  await page.goto('/admin/index.html');
  await page.locator('section[aria-labelledby="upcoming-title"] a[href="day.html"]').click();
  await expect(page.locator('#day-title')).toHaveText('Today in the kitchen');
});

test('reservations can be searched', async ({ page }) => {
  await save(page, { reservations: [reservation('SD-1', { quantity: undefined }), reservation('SD-2', { name: 'Karim Ouali' })] });
  await signedIn(page);
  await page.goto('/admin/reservations.html');
  await page.locator('#reservation-search').fill('karim');
  await expect(page.locator('#reservation-list .reservation-card')).toHaveCount(1);
  await expect(page.locator('#look-name')).toHaveText('Karim Ouali');
  // A reservation saved without a quantity is one item
  await page.locator('#reservation-search').fill('SD-1');
  await expect(page.locator('#look-servings')).toHaveText('6–8 · 1 item');
});

test('the owner keeps the price, the deposit and private notes on an order', async ({ page }) => {
  await signedIn(page);
  await page.goto('/admin/reservations.html?id=SD-123456');
  await page.locator('#look-quote').fill('6500');
  await expect(page.locator('#look-deposit-help')).toHaveText('30% of the quote is 1,950 DA.');
  await page.locator('#look-deposit').fill('9000');
  await page.locator('#look-notes').click();
  await expect(page.locator('#money-status')).toHaveText('The deposit is more than the quote.');
  await expect(page.locator('#look-deposit')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#look-deposit').fill('2000');
  await page.locator('#look-notes').fill('Wants pink roses');
  await page.locator('#look-notes').blur();
  await expect(page.locator('#money-status')).toHaveText('Saved for SD-123456.');
  await expect(page.locator('#look-deposit-help')).toHaveText('Left to pay: 4,500 DA.');
  const [saved] = await read(page, 'reservations');
  expect(saved).toMatchObject({ quote: 6500, depositReceived: 2000, ownerNotes: 'Wants pink roses' });
  await expect(page.locator('.reservation-card[data-id="SD-123456"]')).toContainText('6,500 DA · 2,000 DA received');

  // Kept after a reload, found by the search, and never shown to the customer
  await page.reload();
  await expect(page.locator('#look-notes')).toHaveValue('Wants pink roses');
  await page.locator('#reservation-search').fill('pink roses');
  await expect(page.locator('#reservation-list .reservation-card')).toHaveCount(1);
  await page.goto('/thank-you.html?ref=SD-123456');
  await expect(page.locator('main')).not.toContainText('pink roses');
  await expect(page.locator('main')).not.toContainText('6,500');
});

test('the reservations shown are exported to a spreadsheet', async ({ page }) => {
  await save(page, { reservations: [
    reservation('SD-1', { name: 'Amel, "Mimi"', quote: 6500, depositReceived: 2000, ownerNotes: 'Wants pink roses\nand a ribbon' }),
    reservation('SD-2', { name: '=HYPERLINK("x")', status: 'cancelled' })
  ] });
  await signedIn(page);
  await page.goto('/admin/reservations.html');
  await expect(page.locator('#export-csv')).toHaveText('Export to a spreadsheet · 2');
  await page.locator('[data-filter="new"]').click();
  await expect(page.locator('#export-csv')).toHaveText('Export to a spreadsheet · 1');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export-csv').click()]);
  expect(download.suggestedFilename()).toMatch(/^sodam-reservations-\d{4}-\d{2}-\d{2}\.csv$/);
  const file = await (await import('node:fs/promises')).readFile(await download.path(), 'utf8');
  expect(file.startsWith('\uFEFFReference,Status,')).toBe(true);
  expect(file).toContain('SD-1,New,');
  expect(file).toContain('"Amel, ""Mimi"""');
  expect(file).toContain(',6500,2000,4500,"Wants pink roses\nand a ribbon"');
  expect(file).not.toContain('SD-2');
  await expect(page.getByRole('status').filter({ hasText: 'exported' })).toContainText('1 reservation exported');

  await page.locator('[data-filter="cancelled"]').click();
  const [second] = await Promise.all([page.waitForEvent('download'), page.locator('#export-csv').click()]);
  // A name that looks like a formula stays text
  expect(await (await import('node:fs/promises')).readFile(await second.path(), 'utf8')).toContain(`"'=HYPERLINK(""x"")"`);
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
