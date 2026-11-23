import { test, expect } from '@playwright/test';

test.use({ baseURL: 'http://localhost:4201' });

test('registro, login y acceso a Mis Cursos (flujo de sesión)', async ({ page }) => {
  const email = `e2e_${Date.now()}@test.com`;
  const password = 'Password123!';

  // ── Registro ──
  await page.goto('/auth/registro');
  await page.locator('#nombre').fill('E2E');
  await page.locator('#apellido').fill('Usuario');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.locator('#confirmPassword').fill(password);
  await page.locator('input[type="checkbox"]').check(); // Acepto términos
  await page.getByRole('button', { name: /Crear Cuenta/ }).click();

  // Registro exitoso → home
  await expect(page).toHaveURL(/.*\/$/);

  // Sesión persistente
  const token = await page.evaluate(() => localStorage.getItem('luxray_token'));
  expect(token).toBeTruthy();

  // ── Login ──
  await page.goto('/auth/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: /Iniciar Sesión/ }).click();

  // Tras el login hay sesión activa
  const token2 = await page.evaluate(() => localStorage.getItem('luxray_token'));
  expect(token2).toBeTruthy();

  // ── Acceso a Mis Cursos (guard permite) ──
  await page.getByRole('link', { name: /Mis Cursos/ }).click();
  await expect(page).toHaveURL(/mis-cursos/);
});

test('sin sesión, el guard de Mis Cursos redirige a /auth/login', async ({ page }) => {
  // Contexto limpio: sin sesión
  await page.goto('/mis-cursos');
  await expect(page).toHaveURL(/.*\/auth\/login/);
});
