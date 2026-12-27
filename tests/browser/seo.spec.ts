import { test, expect } from '@playwright/test';

test('SEO follows navigation and canonicalizes player query parameters', async ({ page }) => {
  await page.goto('/esports/valorant/roster?player=lyel');
  await expect(page).toHaveTitle('Jogadores de VALORANT — SHUSH');
  await expect(page.locator('#selected-player-name')).toHaveText('Lyel');
  const canonical = 'https://shush.pt/esports/valorant/roster';
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  const schemaPage = () => page.locator('#shush-schema').evaluate(element =>
    JSON.parse(element.textContent || '{}')['@graph'].find((item: Record<string, unknown>) =>
      item['@type'] === 'WebPage' || item['@type'] === 'AboutPage'));
  expect((await schemaPage()).url).toBe(canonical);
  await page.locator('footer a[href="/company"]').click();
  await expect(page).toHaveTitle('Sobre a SHUSH — A equipa e a nossa história');
  await expect.poll(async () => (await schemaPage()).url).toBe('https://shush.pt/company');
  expect((await schemaPage())['@type']).toBe('AboutPage');
  await page.goBack();
  await expect.poll(async () => (await schemaPage()).url).toBe(canonical);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index,follow,max-image-preview:large');
});

test('player shares serve the selected portrait before JavaScript and keep interactive links working', async ({ browser, page, baseURL }, info) => {
  test.skip(info.project.name !== 'mobile-390', 'One complete pass over the seven generated documents');
  test.setTimeout(60_000);
  const staticContext = await browser.newContext({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const preview = await staticContext.newPage();
    const roster = '/esports/valorant/roster';
    const names = { dstx: 'DSTX', more: 'More', th0maz7: 'Th0maz', lyel: 'Lyel', tz: 'TZ', levi: 'Levi', catty: 'Catty' };
    for (const [id, name] of Object.entries(names)) {
      const path = roster + '/' + id;
      const response = await preview.goto(path);
      expect(response?.status()).toBe(200);
      await expect(preview.locator('#selected-player-name')).toHaveText(name);
      await expect(preview.locator('.roster-portrait img')).toHaveAttribute('alt', 'Retrato de ' + name);
      await expect(preview.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://shush.pt' + path);
      await expect(preview.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://shush.pt/social/player-' + id + '.jpg');
      await page.goto(path + '?ref=test#roster');
      await expect(page.locator('#shush-boot-stage')).toHaveCount(0);
      await expect(page.locator('#selected-player-name')).toHaveText(name);
      await expect(page).toHaveURL(roster + '?ref=test&player=' + id + '#roster');
    }
  } finally { await staticContext.close(); }
});
