// Breaks found by trying to break the app on purpose (2026-12-04), one test
// each. Every test here failed on main before the fix in the same pull request.
const fs = require('fs');
const JSZip = require('jszip');
const { test, expect, seedStorage, readStorage, openApp, settle } = require('./fixtures');
const { RAW, SEEN_BADGES, noonPT, start, openSettings, openDataSheet } = require('./app');

const CRASH = 'Something went wrong';
const TABS = ['🥗 Nutrition', '💰 Budget', '💪 Workout', '🏠 Home'];

/** Open the app without waiting for a normal first screen, then check it did not crash. */
async function expectAppOpens(page) {
  await expect(page.getByRole('button', { name: '🏠 Home', exact: true })).toBeVisible({ timeout: 15_000 });
  // Saved data is read just after the first paint; a crash shows up then.
  await settle(page, 800);
  await expect(page.getByText(CRASH)).toHaveCount(0);
  for (const tab of TABS) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    await settle(page, 300);
    await expect(page.getByText(CRASH), `the ${tab} tab crashed`).toHaveCount(0);
  }
}

test.describe('saved data of the wrong shape', () => {
  test('a damaged list or setting on the phone does not stop the app opening', async ({ page, errors }) => {
    // Before the fix any one of these made the app show "Something went wrong"
    // on every launch, and refreshing could not get past it.
    await seedStorage(page, {
      ft_weights: {},
      ft_workouts: 'oops',
      ft_profile: null,
      ft_nutrition_log: { a: 1 },
      ft_water: [null, { id: 1, date: '2026-11-20', amount: 8 }],
      ft_finance_bills: 'x',
      ft_badges: {},
      ft_phases: {},
    }, RAW);
    await page.goto('/index.html');
    await expectAppOpens(page);
    expect(errors).toEqual([]);
  });

  test('restoring a backup whose budget file is damaged does not stop the app opening', async ({ page, errors }) => {
    // The ZIP restore writes budget.json's values straight into storage and
    // restarts the app. A wrong value there used to lock the app on the crash screen.
    const zip = new JSZip();
    zip.file('budget.json', JSON.stringify({
      app: 'victis-life',
      version: 1,
      keys: { ft_finance_bills: 'oops', ft_finance_log: [1, 2], ft_finance_kids: null },
    }));
    const buffer = await zip.generateAsync({ type: 'nodebuffer' });

    await start(page);
    await openDataSheet(page, 'import');
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByText(/Import from ZIP/).first().click(),
    ]);
    const restarted = page.waitForEvent('load', { timeout: 15_000 });
    await chooser.setFiles({ name: 'VictisBackup_damaged.zip', mimeType: 'application/zip', buffer });
    await expect(page.getByText(/budget: 3 restored/)).toBeVisible();
    await restarted;
    await expectAppOpens(page);
    expect(errors).toEqual([]);
  });
});

test.describe('backup and restore keep what was typed', () => {
  const NOTE = 'Felt "strong", then\nstopped early';
  const FORMULA_NOTE = '=SUM(A1:A9)';
  const FOOD = 'rice, beans and "hot" sauce';
  const SAMPLE = {
    ft_workouts: [
      { id: 1795400000001, date: '2026-11-20', type: 'strength', exercise: 'Bench press, flat', sets: 3, reps: 8, weight: 135, note: NOTE },
      { id: 1795400000002, date: '2026-11-20', type: 'strength', exercise: 'Squat', sets: 5, reps: 5, weight: 185, note: FORMULA_NOTE },
    ],
    ft_nutrition_log: [
      { id: 1795400000003, date: '2026-11-20', meal: 'Lunch', desc: FOOD, serving: 'Medium', synced: false, calories: 540, protein: 21, carbs: 88, fat: 11, nutri: 1 },
    ],
    ft_weights: [{ date: '2026-11-20', v: 180.5, unit: 'lbs' }],
    ...SEEN_BADGES,
  };

  async function makeBackup(page, testInfo) {
    await openDataSheet(page, 'export');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByText(/Backup as ZIP/).first().click(),
    ]);
    const file = testInfo.outputPath(download.suggestedFilename() || 'backup.zip');
    await download.saveAs(file);
    return file;
  }

  async function zipText(file, name) {
    const zip = await JSZip.loadAsync(fs.readFileSync(file));
    const entry = zip.file(name);
    return entry ? entry.async('text') : null;
  }

  async function restoreInto(page, file) {
    await seedStorage(page, {}, RAW);
    await openApp(page);
    await openDataSheet(page, 'import');
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByText(/Import from ZIP/).first().click(),
    ]);
    await chooser.setFiles(file);
    await expect(page.getByText(/✓ strength:/).first()).toBeVisible();
    await settle(page, 600);
    await page.reload();
    await openApp(page);
    return readStorage(page);
  }

  test('notes with quotes, commas and line breaks come back exactly, with no made-up entries', async ({ page, errors }, testInfo) => {
    // Before the fix the restore split the file at every line break, even inside
    // a note, and dropped every quote mark: the note came back as "Felt strong,
    // then" and its second line became a workout of its own.
    await start(page, SAMPLE);
    const file = await makeBackup(page, testInfo);
    const restored = await restoreInto(page, file);
    const workouts = restored.ft_workouts || [];
    expect(workouts.map((w) => w.date)).toEqual(['2026-11-20', '2026-11-20']);
    const bench = workouts.find((w) => w.exercise === 'Bench press, flat');
    expect(bench, JSON.stringify(workouts)).toBeTruthy();
    expect(bench.note).toBe(NOTE);
    expect(workouts.find((w) => w.exercise === 'Squat').note).toBe(FORMULA_NOTE);
    expect(errors).toEqual([]);
  });

  test('the backup names each food that was logged, and restore brings the name back', async ({ page, errors }, testInfo) => {
    // Before the fix the backup wrote the food's name from a field the app never
    // fills, so every food in the backup was nameless.
    await start(page, SAMPLE);
    const file = await makeBackup(page, testInfo);
    const csv = await zipText(file, 'nutrition_log.csv');
    expect(csv).toContain('"rice, beans and ""hot"" sauce"');
    const restored = await restoreInto(page, file);
    const food = (restored.ft_nutrition_log || [])[0];
    expect(food, JSON.stringify(restored.ft_nutrition_log)).toBeTruthy();
    expect(food.desc).toBe(FOOD);
    // The saved calories are kept, not estimated again.
    expect(Number(food.calories)).toBe(540);
    await page.getByRole('button', { name: '🥗 Nutrition', exact: true }).click();
    expect(errors).toEqual([]);
  });

  test('a note that starts with = is not a formula when the backup is opened in a spreadsheet', async ({ page }, testInfo) => {
    await start(page, SAMPLE);
    const file = await makeBackup(page, testInfo);
    const csv = await zipText(file, 'strength.csv');
    const lines = csv.split('\n');
    expect(lines.some((l) => l.includes(",'=SUM(A1:A9)")), csv).toBe(true);
    expect(lines.some((l) => /(^|,)=/.test(l)), csv).toBe(false);
  });
});

test('any text survives being written to CSV and read back', async ({ page }) => {
  await start(page);
  const { cells, back, csv } = await page.evaluate(() => {
    const cells = ['plain', 'a,b', 'say "hi"', 'line1\nline2', 'win\r\nline', '=1+2', '+44 20', '-5', '-3.25', '@home', '-', '', 'emoji 💪🏽', "'quoted'", '"""'];
    const csv = makeCSV([['Text', 'After'], ...cells.map((c) => [c, 'x'])]);
    return { cells, back: victisParseCSV(csv), csv };
  });
  expect(back[0]).toEqual(['Text', 'After']);
  cells.forEach((c, i) => expect(back[i + 1], `row for ${JSON.stringify(c)}\n${csv}`).toEqual([c, 'x']));
  expect(csv).toContain("\n'=1+2,x");
  expect(csv).toContain("\n-5,x");
});

test('a bill paid on its due day says it was paid on time', async ({ page, errors }) => {
  // Before the fix the paid date was read as midnight in London, which is the
  // day before in the US, so rent paid on the 1st said "Paid 30 days late".
  await page.clock.install({ time: noonPT('2026-12-01') });
  await start(page, {
    ft_finance_bills: [{ id: 'rent1', name: 'Rent', amount: 1200, dueDay: 1, category: 'Housing' }],
    ft_finance_log: { 'rent1_2026-12': true, 'rent1_2026-12_date': '2026-12-01' },
  });
  await page.getByRole('button', { name: '💰 Budget', exact: true }).click();
  await page.locator('button', { hasText: /^💰\s*BILLS$/ }).click();
  await expect(page.getByText('✓ Paid on time')).toBeVisible();
  await expect(page.getByText(/days? late/)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('age from a birthdate turns over on the birthday, not the day before', async ({ page, errors }) => {
  // Feb 28 2026, the day before a March 1 birthday: still 35.
  await page.clock.install({ time: noonPT('2026-02-28') });
  await start(page);
  await openSettings(page);
  await page.locator('input[type="date"]').first().fill('1990-03-01');
  await expect(page.getByText(/Age will auto-calculate: ?35\b/)).toBeVisible();
  expect(errors).toEqual([]);
});
