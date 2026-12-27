import { test, expect } from '@playwright/test';

// Christmas is now a dated campaign. Exercise it with a deterministic Lisbon date.
test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(new Date('2026-12-12T12:00:00Z')); });

test('Winter scene is available without compromising the team content', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('O lobby ainda');
  await expect(page.locator('.winter-tree-stage canvas')).toBeVisible();
  await expect(page.locator('[data-home-player]')).toHaveCount(3);
  await expect(page.locator('.lux-lineup > a')).toHaveCount(7);
  await expect(page.locator('.lux-score')).toHaveCount(3);
  await expect(page.locator('.winter-palette')).toHaveCount(0);
  const variant = await page.locator('.winter-tree-stage').getAttribute('data-tree-variant');
  expect(['christmas', 'ice', 'shush']).toContain(variant);
  const lightControl = page.getByRole('button', { name: 'Luzes' });
  await expect(lightControl).toHaveAttribute('aria-pressed','true');
  await lightControl.click();
  await expect(page.getByRole('button', { name: 'Luzes' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Luzes' }).click();
  const frozen = page.getByRole('button', { name: /Pausar/ });
  await frozen.click();
  await expect(page.getByRole('button', { name: /Reproduzir/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.winter-tree-stage')).toHaveAttribute('data-tree-variant', variant!);
  await page.getByRole('button', { name: /Reproduzir/ }).click();
  await expect(page.getByRole('button', { name: /Pausar/ })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const viewport = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
  expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.width + 1);
});

test('Winter scene remains accessible with reduced motion and keyboard controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.signature-intro')).toHaveCount(0);
  const tree = page.locator('.winter-tree-stage canvas');
  await expect(tree).toHaveAttribute('role', 'img');
  await expect(tree).toHaveAttribute('aria-label', /Árvore de Natal/);
  await tree.focus();
  await expect(tree).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Luzes' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Luzes' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button',{name:'Reproduzir'})).toBeDisabled();
  const scene=()=>tree.evaluate(el=>(el as HTMLCanvasElement).toDataURL());
  const before=await scene();
  await page.getByRole('button',{name:'Rodar à esquerda'}).click();
  expect(await scene()).not.toBe(before);
  await page.getByRole('button',{name:'Rodar à direita'}).click();
  expect(await scene()).toBe(before);
  await expect(page.locator('.winter-tree-stage')).toBeVisible();
});
