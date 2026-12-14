import { creation, expect, read, reservation, save, test } from './helpers.ts';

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
