import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'));
});

test('the first action follows the featured portrait during the signature', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('#shush-boot-stage')).toHaveCount(0);
  await expect(page.locator('.campaign-title .section-kicker')).toHaveText('VALORANT / PORTUGAL');
  await expect(page.locator('.replay-signature path')).toHaveCount(7);
  const cta = page.locator('.campaign-title .site-button');
  const profile = await page.locator('.campaign-credit').getAttribute('href');
  expect(profile).toMatch(/roster\?player=\w+$/);
  await expect(cta).toHaveAttribute('href', profile!);
  await cta.click();
  await expect(page).toHaveURL(profile!);
  await expect(page.locator('#selected-player-name')).toHaveText('More');
  await page.locator('.shush-motion-toggle').focus();
  await page.keyboard.press('7');
  await expect(page).toHaveURL(profile!);
  await page.locator('.player-card-select').first().focus();
  await page.keyboard.press('7');
  await expect(page.locator('#selected-player-name')).toHaveText('Catty');
});

test('a reduced-motion visit keeps the match shortcut and suppresses replay', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?intro=1');
  await expect(page.locator('html')).toHaveAttribute('data-quiet-motion','');
  await expect(page.locator('dialog.signature-intro')).toHaveCount(0);
  await expect(page.locator('.replay-signature')).toBeHidden();
  await page.locator('.campaign-archive a').first().click();
  await expect(page.locator('.verified-match.is-linked .match-detail')).toHaveAttribute('open','');
});

test('copying an archive search includes the query only on request', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{
    writeText: async (s:string) => sessionStorage.setItem('test-copy',s)
  }}));
  await page.goto('/esports/valorant/premier');
  await expect(page.locator('#shush-boot-stage')).toHaveCount(0);
  await page.locator('#match-opponent').fill('EnLitro');
  await page.locator('#match-map-filter').selectOption({label:'Haven'});
  await page.locator('#match-order').selectOption('oldest');
  await expect(page).not.toHaveURL(/[?&]q=/);
  await page.getByRole('button',{name:'Copiar pesquisa'}).click();
  const url = await page.evaluate(() => sessionStorage.getItem('test-copy'));
  expect(url).toContain('q=EnLitro');
  await page.goto(url!);
  await expect(page.locator('#match-opponent')).toHaveValue('EnLitro');
  await expect(page.locator('#match-map-filter')).toHaveValue('Haven');
  await expect(page.locator('#match-order')).toHaveValue('oldest');
  await expect(page.locator('.verified-match')).toHaveCount(1);
  await page.getByRole('button',{name:'Limpar filtros'}).click();
  await expect(page.locator('.verified-match')).toHaveCount(10);
});

test('legacy navigation preserves creator anchors and separates team contacts', async ({page}) => {
  for (const id of ['more','th0maz7']) {
    await page.goto('/content/'+id);
    await expect(page.locator('#creator-'+id)).toBeInViewport();
  }
  await page.goto('/company/contact');
  await expect(page).toHaveURL(/company#contact$/);
  await expect(page.locator('#contact')).toBeInViewport();
  await expect(page.locator('#contact a[href*="backora"]')).toHaveCount(0);
});
