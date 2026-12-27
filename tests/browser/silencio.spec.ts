import { test, expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const roster = '/esports/valorant/roster';
const focused = ['desktop-1366', 'mobile-390', 'mobile-webkit'];

async function openStudio(page: Page, query = '') {
  await page.goto('/silencio/' + query);
  await expect(page.locator('main')).toHaveAttribute('data-ready', 'true', { timeout: 10000 });
}

test('poster studio keeps all seven players reachable at every size', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStudio(page, '?player=th0maz7');
  const selector = page.locator('.picker button');
  await expect(selector).toHaveCount(7);
  await expect(selector.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#toggle')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('1');
  await expect(selector.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await selector.nth(2).focus();
  await page.keyboard.press('End');
  await expect(selector.last()).toBeFocused();
  await expect(page.locator('#back')).toHaveAttribute('href', roster + '/catty');
  await page.locator('#all').click();
  await expect(page.locator('#light')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#screen')).toHaveAccessibleName(/Catty/);
  const clipped = await page.locator('header a,header button,.picker button').evaluateAll((nodes) =>
    nodes
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5;
      })
      .map((el) => el.getAttribute('aria-label')),
  );
  expect(clipped).toEqual([]);
  // The moving marker must stay inside its seventh of the grid. An overflowing
  // pseudo-element can silently increase the layout viewport on mobile.
  const layout = await page.evaluate(() => ({
    page: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    strip: document.querySelector('.picker')!.scrollWidth,
  }));
  expect(layout.page).toBeLessThanOrEqual(layout.viewport);
  expect(layout.strip).toBeLessThanOrEqual(layout.viewport);
});

test('open a player from the dossier, fix the lighting and download both posters', async ({ page }, info) => {
  test.skip(!focused.includes(info.project.name), 'Representative desktop, touch and WebKit engines');
  test.setTimeout(60000);
  await page.addInitScript(() => localStorage.setItem('shush:quiet-motion', '1'));
  await page.goto(roster + '?player=more');
  await page.getByRole('button', { name: 'Abrir dossier de More', exact: true }).click();
  await page.getByRole('link', { name: /Criar cartaz de More/ }).click();
  await expect(page.locator('#screen')).toHaveAccessibleName(/More/, { timeout: 10000 });
  for (const pos of ['left', 'center', 'right', 'auto']) {
    await page.locator('#light').click();
    await expect(page.locator('#light')).toHaveAttribute('data-position', pos);
  }
  for (const name of ['More', 'Os-sete']) {
    if (name === 'Os-sete') await page.locator('#all').click();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()]);
    expect(download.suggestedFilename()).toBe('SHUSH-' + name + '.png');
    const data = await readFile(await download.path());
    expect(data.subarray(1, 4).toString()).toBe('PNG');
    expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([1080, 1350]);
    expect(data.length).toBeGreaterThan(100000);
  }
  await page.locator('#all').click();
  const [profile] = await Promise.all([
    page.waitForResponse((response) => response.request().isNavigationRequest() && response.url().endsWith(roster + '/more')),
    page.locator('#back').click(),
  ]);
  expect(await profile.text()).toContain('id="selected-player-name">More</h2>');
  await expect(page).toHaveURL(new RegExp('/roster[?]player=more$'));
  await expect(page.locator('#selected-player-name')).toHaveText('More');
});

test('light survives swipe, switching back and motion controls', async ({ page }, info) => {
  test.skip(!focused.includes(info.project.name));
  await openStudio(page);
  await page.locator('#light').click();
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * 0.8, height * 0.46);
  await page.mouse.down();
  await page.mouse.move(width * 0.16, height * 0.46, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('#screen')).toHaveAccessibleName(/More/);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#light')).toHaveAttribute('data-position', 'left');
  await page.locator('#toggle').click();
  await page.locator('.picker button').last().click();
  await page.reload();
  await expect(page.locator('#screen')).toHaveAccessibleName(/Catty/, { timeout: 10000 });
  await expect(page.locator('#toggle')).toHaveAttribute('aria-pressed', 'true');
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
});

test('studio exposes recovery when a photo is missing', async ({ page }, info) => {
  test.skip(!focused.includes(info.project.name));
  await page.route('**/avatars/levi-jersey.webp', (route) => route.abort());
  await page.goto('/silencio/');
  await expect(page.locator('#retry')).toBeVisible();
  await page.unroute('**/avatars/levi-jersey.webp');
  await page.locator('#retry').click();
  await expect(page.locator('#save')).toBeVisible({ timeout: 10000 });
});
