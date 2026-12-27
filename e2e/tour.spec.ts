import { addBlock, audioFixture, blocks, expect, loadAudio, openTab, rows, test } from './fixtures';

test.use({ isFirstVisit: true });

const kStops = [
  ['Bring a banger', 'song'],
  ['Poke the lights', 'lights'],
  ['Now get picky', 'timeline'],
  ['So. Many. Rows.', 'long-light'],
  ['Look, no mouse', 'tools'],
  ['Feeling lazy? Same', 'auto-style'],
  ['Teach it some taste', 'auto-tuning'],
  ['Make some room', 'phone-window'],
  ['Knobs for nerds', 'panel'],
  ['Ship it!', 'export']
];

for (const [size, width, height] of [
  ['large', 1440, 900],
  ['small', 390, 844]
] as const) {
  test(`the first visit starts a tour that circles things on a ${size} screen`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Oh hey, welcome!');
    await dialog.getByRole('button', { name: 'Show me around' }).click();
    for (const [title, target] of kStops) {
      await expect(dialog).toHaveAccessibleName(title);
      await expect(dialog).toBeInViewport({ ratio: 1 });
      // The ring is around the element, as far as that is on the screen.
      await expect
        .poll(() =>
          page.evaluate((name) => {
            const ring = document.querySelector('[data-testid="tour-ring"]')!;
            const [a, b] = [ring, document.querySelector(`[data-tour="${name}"]`)!].map((e) =>
              e.getBoundingClientRect()
            );
            const near = (x: number, y: number) => Math.abs(x - y) <= 7;
            return (
              near(a.left, Math.max(4, b.left)) && near(a.top, Math.max(4, b.top)) && a.width > 20
            );
          }, target)
        )
        .toBe(true);
      await page.keyboard.press('Enter');
    }
    await expect(dialog).toBeHidden();
    // The demo is gone, and nothing it changed is left.
    await expect(page.getByRole('button', { name: 'Choose a song' })).toBeVisible();
    await expect(blocks(page)).toHaveCount(0);
    await expect(page.getByRole('radio', { name: 'Phone (1)', exact: true })).toBeChecked();
    await expect(page.getByRole('button', { name: 'Float' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
    await expect(page.getByRole('tab', { name: 'Create' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await page.reload();
    await expect(page.getByRole('button', { name: 'Choose a song' })).toBeVisible();
    await expect(dialog).toBeHidden();
  });
}

test('the tour can be skipped, and shown again from the settings', async ({ page }) => {
  await page.goto('/');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Skip' }).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('hasSeenTour'))).toBe('true');

  await openTab(page, 'Settings');
  await page.getByRole('button', { name: 'Show me around again' }).click();
  await expect(dialog).toHaveAccessibleName('Oh hey, welcome!');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toHaveAccessibleName('Poke the lights');
  await page.keyboard.press('ArrowLeft');
  await expect(dialog).toHaveAccessibleName('Bring a banger');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  // The panel is back where it was.
  await expect(page.getByRole('tab', { name: 'Settings' })).toHaveAttribute(
    'aria-selected',
    'true'
  );
});

test('the demo plays silently, on Phone (2)', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Show me around' }).click();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toContainText('Phone (2) is our stunt double');
  await expect(rows(page)).toHaveCount(33);
  const time = page.locator('[data-tour="tools"] .tabular-nums').first();
  const before = await time.textContent();
  await expect.poll(() => time.textContent()).not.toBe(before);
  // The next step but one stands still again.
  for (let i = 0; i < 2; i++) await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const after = await time.textContent();
  await page.waitForTimeout(300);
  expect(await time.textContent()).toBe(after);
});

test('the tour leaves a project as it is', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await loadAudio(page);
  await addBlock(page, 1, 200);
  await openTab(page, 'Settings');
  await page.getByRole('button', { name: 'Show me around again' }).click();
  const dialog = page.getByRole('dialog');
  // Phone (1) with 5 zones has no long lights to fold.
  for (let i = 0; i < 9; i++) {
    await expect(dialog).not.toHaveAccessibleName('So. Many. Rows.');
    await expect(dialog).not.toContainText('stunt double');
    await page.keyboard.press('Enter');
  }
  await expect(dialog).toHaveAccessibleName('Ship it!');
  await page.keyboard.press('Enter');
  await expect(blocks(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Export' })).toBeEnabled();
});

test('the hint about the Easter egg is true', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  const name = page.getByRole('heading', { level: 1 });
  await name.dblclick();
  await expect(name).toHaveClass(/neon/);
});

test('dropping a song during the tour goes on to trimming it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: 'Oh hey, welcome!' })).toBeVisible();
  const bytes = [...(await import('fs')).readFileSync(audioFixture)];
  const data = await page.evaluateHandle((content) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(content)], 'a.mp3', { type: 'audio/mpeg' }));
    return transfer;
  }, bytes);
  await page.dispatchEvent('main', 'drop', { dataTransfer: data });
  const trim = page.getByRole('dialog', { name: 'Trim your song' });
  await expect(trim).toBeVisible();
  await trim.getByRole('button', { name: 'Continue' }).click();
  await expect(rows(page)).toHaveCount(5);
  await expect(blocks(page)).toHaveCount(0);
  await expect(page.getByRole('dialog')).toBeHidden();
});
