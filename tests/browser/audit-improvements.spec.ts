import { test, expect } from '@playwright/test';

const representative = (name: string) => ['desktop-1366', 'mobile-390', 'mobile-webkit'].includes(name);
test('the first route becomes interactive without waiting for image decoding', async ({ page }, info) => {
  test.skip(!representative(info.project.name), 'Representative entrance engines');
  await page.addInitScript(() => { HTMLImageElement.prototype.decode = () => new Promise<void>(() => {}); });
  await page.goto('/');
  await expect(page.locator('.shush-root')).toHaveAttribute('data-entering', 'false');
  await expect(page.locator('#shush-boot-stage')).toHaveCount(0);
  await page.locator('.team-link').click();
  await expect(page).toHaveURL(/roster$/);
  await expect(page.locator('#selected-player-name')).toBeVisible();
});

test('optional quiet motion persists across pages and can be reversed', async ({page}, info) => {
  test.skip(!representative(info.project.name), 'Representative controls');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/?intro=1', {waitUntil:'domcontentloaded'});
  const control = page.getByRole('combobox', {name:'Movimento'});
  await expect(control).toHaveValue('system');
  await expect(page.locator('.signature-intro')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-quiet-motion','');
  await expect(page.locator('.scene-light')).toHaveCount(0);
  await control.selectOption('reduced');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/content');
  await expect(control).toHaveValue('reduced');
  await expect(page.locator('.scene-light')).toHaveCount(0);
  await control.selectOption('full');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await expect(control).toHaveValue('full');
  await expect(page.locator('.creator-feature .scene-light')).toHaveCount(2);
});

test('spring secrets preserve the revised brand story', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-28T12:00:00Z') });
  await page.goto('/');
  await expect(page.locator('.season-hidden-grid button')).toHaveCount(3);
  for (const button of await page.locator('.season-hidden-grid button').all()) await button.click();
  await expect(page.locator('.season-hidden-grid')).not.toContainText(/Less|aspas|LOUD/);
});
