import { chooseDay, creation, draft, expect, inDays, next, read, reservation, save, test } from './helpers.ts';

test('a reservation for delivery, from the first step to tracking', async ({ page }) => {
  await page.goto('/reserve-pastry.html?pastry=pavlova');
  await page.locator('.chip-radio', { hasText: 'Large' }).click();
  await page.locator('#qty-plus').click();
  await next(page);

  await expect(page).toHaveURL(/reserve-details/);
  await expect(page.locator('#pastry-summary')).toContainText('2 items');
  await chooseDay(page);
  await page.locator('#allergies').fill('No nuts');
  await next(page);

  await expect(page).toHaveURL(/reserve-contact/);
  await next(page);
  await expect(page.locator('#form-error')).toBeVisible();
  await page.locator('#name').fill('Lina Test');
  await page.locator('#phone').fill('0555 12 34 56');
  await page.locator('#street').fill('12 Rue des Jasmins');
  await page.locator('#area').fill('Hydra');
  await page.locator('#city').fill('Algiers');
  await next(page);

  await expect(page).toHaveURL(/reserve-review/);
  await expect(page.locator('#receipt-size')).toContainText('Large');
  await expect(page.locator('#receipt-address')).toContainText('Hydra');
  await expect(page.locator('#receipt-allergies')).toHaveText('No nuts');
  await page.locator('#send-btn').click();

  await expect(page).toHaveURL(/thank-you/);
  const [saved] = await read(page, 'reservations');
  expect(saved).toMatchObject({ status: 'new', size: 'large', quantity: 2, fulfilment: 'delivery', name: 'Lina Test' });
  await expect(page.locator('#thanks-ref')).toHaveText(saved.id);
  expect(await read(page, 'reservation-draft')).toBeNull();

  await page.locator('#track-link').click();
  await expect(page.locator('#track-ref')).toHaveValue(saved.id);
  await page.locator('#track-phone').fill('0666 00 00 00');
  await page.locator('#track-form button').click();
  await expect(page.locator('#track-missing')).toBeVisible();
  await page.locator('#track-phone').fill('+213 555 12 34 56');
  await page.locator('#track-form button').click();
  await expect(page.locator('#track-result')).toBeVisible();
});

test('a custom cake needs an idea and five days', async ({ page }) => {
  await page.goto('/reserve-pastry.html');
  await expect(page.locator('#custom-idea')).toBeHidden();
  await page.locator('.pastry-option', { hasText: 'Custom Cake' }).click();
  await page.locator('#qty-plus').click();
  await page.locator('#custom-idea-link').click();

  await expect(page).toHaveURL(/custom-request/);
  await page.locator('#custom-form button[type="submit"]').click();
  await expect(page.locator('#custom-idea-message')).toBeVisible();
  await page.locator('#custom-idea').fill('A blue cake with white ribbons');
  await page.locator('#custom-form button[type="submit"]').click();

  await expect(page).toHaveURL(/reserve-details/);
  await expect(page.locator('.calendar__note')).toContainText('5 days');
  expect(await read(page, 'reservation-draft')).toMatchObject({ pastry: 'custom-cake', quantity: 2, idea: 'A blue cake with white ribbons' });
});

test('a full day is closed, and a step cannot be skipped', async ({ page }) => {
  const date = inDays(10);
  await save(page, { reservations: ['SD-1', 'SD-2', 'SD-3'].map(id => reservation(id, { date })), 'reservation-draft': draft({ date }) });
  await page.goto('/reserve-review.html');
  await expect(page).toHaveURL(/reserve-details/);
  await expect(page.locator('.calendar__note')).toContainText('filled up');

  await save(page, { 'reservation-draft': draft({ date: inDays(20), phone: '12' }) });
  await page.goto('/reserve-review.html');
  await expect(page).toHaveURL(/reserve-contact/);

  await page.evaluate(() => localStorage.clear());
  await page.goto('/reserve-review.html');
  await expect(page).toHaveURL(/reserve-pastry/);
});

test('"Back" keeps what was typed', async ({ page }) => {
  await save(page, { 'reservation-draft': draft({ name: '', phone: '' }) });
  await page.goto('/reserve-contact.html');
  await page.locator('#name').fill('Amira');
  await page.locator('.reserve__actions .back-link').click();
  await expect(page).toHaveURL(/reserve-details/);
  await page.goto('/reserve-contact.html');
  await expect(page.locator('#name')).toHaveValue('Amira');
});

test('five inspiration photos at most, and a wrong file is refused', async ({ page }) => {
  await save(page, { 'reservation-draft': draft() });
  await page.goto('/reserve-details.html');
  const photo = 'assets/icons/favicon/favicon-32.png';
  await page.locator('#inspiration').setInputFiles([photo, 'assets/icons/heart.svg']);
  await expect(page.locator('#upload-status')).toContainText('JPG or PNG');
  await expect(page.locator('#upload-list li')).toHaveCount(1);
  await page.locator('#inspiration').setInputFiles(Array(6).fill(photo));
  await expect(page.locator('#upload-status')).toContainText('up to 5');
  await expect(page.locator('#upload-list li')).toHaveCount(5);
});

test('the confirmation page without an order', async ({ page }) => {
  await page.goto('/thank-you.html');
  await expect(page.locator('h1')).toHaveText('We couldn’t find this order');
  await expect(page.locator('.tracker')).toBeHidden();
});

test('the confirmation page saves the order in a calendar and copies the reference', async ({ page }) => {
  const day = inDays(10);
  await save(page, { reservations: [reservation('SD-777777', { date: day, time: '14:00-16:00' })] });
  await page.goto('/thank-you.html?ref=SD-777777');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#add-calendar').click()]);
  expect(download.suggestedFilename()).toBe('sodam-SD-777777.ics');
  const file = await (await import('node:fs/promises')).readFile(await download.path(), 'utf8');
  // 14:00 in Algiers is 13:00 UTC
  expect(file).toContain(`DTSTART:${day.replace(/-/g, '')}T130000Z`);
  expect(file).toContain(`DTEND:${day.replace(/-/g, '')}T150000Z`);
  expect(file).toContain('SUMMARY:Sodam Pastry · Individual Pavlova');
  expect(file.replace(/\r\n /g, '')).toContain('track-order.html?ref=SD-777777');
  expect(file.split('\r\n').every(line => new TextEncoder().encode(line).length <= 75)).toBe(true);
  await expect(page.locator('#keep-status')).toContainText('Calendar file saved');

  await page.locator('#copy-ref').click();
  await expect(page.locator('#keep-status')).toContainText('SD-777777');
});

test('no calendar file without a date', async ({ page }) => {
  await save(page, { reservations: [reservation('SD-888888', { date: undefined, time: undefined })] });
  await page.goto('/thank-you.html?ref=SD-888888');
  await expect(page.locator('#copy-ref')).toBeVisible();
  await expect(page.locator('#add-calendar')).toBeHidden();
});

test('a creation is reserved from the gallery', async ({ page }) => {
  await save(page, { creations: [creation('a', '2026-01-01'), creation('b', '2026-01-02', { category: 'macarons' })] });
  await page.goto('/creations.html');
  await page.locator('[data-filter="macarons"]').click();
  await expect(page.locator('.gallery-card')).toHaveCount(1);
  await page.locator('.gallery-card__link').click();
  await expect(page.locator('#selection-title')).toHaveText('Pastry b');
  await expect(page.locator('.size-options')).toContainText('Box of 12');
});

test('on a phone, choosing a pastry goes down to its size and quantity', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the size is beside the list on wider screens');
  await save(page, { motion: 'paused' });
  await page.goto('/reserve-pastry.html');
  await page.locator('.pastry-option', { hasText: 'Dome cake' }).first().click();
  await expect(page.locator('#selection-title')).toBeInViewport();
  await expect(page.locator('#selection-title')).toHaveText(/Dome cake/i);
});
