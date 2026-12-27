import type { Page } from '@playwright/test';
import { chooseDevice, expect, openEditor, test } from './fixtures';
import { openMatrix, settingsOf } from './matrix';

/** The old option used to fade out while the new one faded in, which looked like a flash back. */
test('only one phone ever looks selected while switching', async ({ page }) => {
  await openEditor(page);
  await chooseDevice(page, 'Phone (2a)');
  const seen = await page.evaluate(async () => {
    const options = [...document.querySelectorAll<HTMLElement>('header [role=radio]')];
    const target = options.find((option) => option.ariaLabel === 'Phone (3a)')!;
    const looks = new Set<string>();
    target.click();
    const end = performance.now() + 600;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      const filled = options.filter(
        (option) =>
          !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(getComputedStyle(option).backgroundColor)
      );
      looks.add(filled.map((option) => option.ariaLabel).join(' and '));
    }
    return [...looks];
  });
  expect(seen.at(-1)).toBe('Phone (3a)');
  expect(seen.filter((look) => look !== 'Phone (2a)')).toEqual(['Phone (3a)']);
});

test.describe('on a narrow screen', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  const picked = (page: Page, name: string) =>
    page.getByRole('button', { name: `Phone: ${name}`, exact: true });

  test('the phone is chosen with arrows or from a list with a search', async ({ page }) => {
    await openEditor(page);
    await expect(page.getByRole('radio', { name: 'Phone (1)', exact: true })).toBeHidden();
    await page.getByRole('button', { name: 'Next phone' }).click();
    await expect(picked(page, 'Phone (2)')).toBeVisible();

    await picked(page, 'Phone (2)').click();
    await expect(page.getByRole('option')).toHaveCount(8);
    await expect(page.getByRole('option', { selected: true })).toBeInViewport({ ratio: 1 });
    await page.getByRole('combobox', { name: 'Search phones' }).fill('4a pro');
    await page.getByRole('option', { name: 'Phone (4a) Pro' }).click();
    await expect(page).toHaveURL(/np4a-pro$/);
    await page.getByRole('button', { name: 'Next phone' }).click();
    await expect(picked(page, 'Phone (4b)')).toBeVisible();
    await expect(page).not.toHaveURL(/np4a-pro/);
  });
});

test('effects can be searched from the side panel too', async ({ page }) => {
  await openMatrix(page);
  const settings = settingsOf(page);
  await settings.getByRole('button', { name: 'Effect: Ripple' }).click();
  await expect(page.getByRole('option', { selected: true })).toBeInViewport({ ratio: 1 });
  await page.getByRole('combobox', { name: 'Search effects' }).fill('night dri');
  await page.keyboard.press('Enter');
  await expect(settings.getByRole('button', { name: 'Effect: Night drive' })).toBeFocused();
  await expect(page.locator('[data-effect="night-drive"]')).toBeInViewport();
});
