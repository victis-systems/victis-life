// The app opens on every main tab with no errors and asks nothing of the internet.
const { test, expect, settle } = require('./fixtures');
const { SEEN_BADGES, start, openDataSheet } = require('./app');

test('every main tab opens with no errors and no request leaves the phone', async ({ page, errors, blocked }) => {
  await start(page);
  for (const tab of ['🥗 Nutrition', '💰 Budget', '💪 Workout', '🏠 Home']) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    await settle(page, 300);
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
  expect(blocked).toEqual([]);
});

test('the Excel export downloads a workbook with no internet', async ({ page, errors, blocked }) => {
  await start(page, { ft_weights: [{ date: '2026-11-20', v: 180.5, unit: 'lbs' }], ...SEEN_BADGES });
  await openDataSheet(page, 'export');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText(/Export to Excel/).first().click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.xlsx$/);
  expect(errors).toEqual([]);
  expect(blocked).toEqual([]);
});
