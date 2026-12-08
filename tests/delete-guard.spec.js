// Delete protection (victis-delete-guard.js, the shared _kits/delete-guard kit): the optional delete PIN asked
// before anything is deleted, and Recently deleted, which keeps what's deleted for 30 days on this phone.
// Derek, 2026-12-08: "Add it to all apps". Made-up meals, notes and budget only.
const { test, expect, readStorage, settle } = require('./fixtures');
const { SEEN_BADGES, openTab, start, openSettings } = require('./app');

const APP = 'victis-life';
const TRASH = `victis-delete-guard.${APP}.trash`;
const NOTES = 'vs_workout_notes_general';
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());

const pinSheet = (page) => page.locator('.vdg-back[data-vdg="pin"]');
const trashItems = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), TRASH);
const ids = (list) => (list || []).map((x) => x.id);
/** The ✕ button in the row that shows `text`. */
const xIn = (page, text) =>
  page.locator('div').filter({ hasText: text }).filter({ has: page.locator('button', { hasText: /^✕$/ }) }).last().locator('button', { hasText: /^✕$/ }).first();

const BUDGET = {
  ft_finance_bills: [
    { id: 'bill1', name: 'Rent', category: 'Housing', amount: 1100, dueDay: 1 },
    { id: 'bill2', name: 'Phone', category: 'Subscriptions', amount: 45, dueDay: 15 },
  ],
  ft_finance_incomes: [
    { id: 'inc1', label: 'Warehouse job', amount: '2400' },
    { id: 'inc2', label: 'Tips', amount: '350' },
  ],
  ft_finance_debts: [{ id: 'debt1', name: 'Store card', balance: 1800, apr: 24.99, limit: 3000, type: 'revolving', minPayment: 36 }],
  ft_finance_savings_goals: [{ id: 'goal1', name: 'Emergency fund', target: 1000, saved: 150 }],
  ft_finance_floor_goals: [{ id: 'floor1', text: 'Pack lunch on work days', consequence: '', paused: false, completed: false, created: '2026-11-02' }],
  ft_finance_expenses: [{ id: 1794000000000, amount: 42.5, label: 'Groceries', category: 'Food & Dining', note: '', date: '2026-11-20', month: '2026-11' }],
};
const MEALS = {
  ft_nutrition_log: [
    { id: 1795400000000, date: TODAY, meal: 'Breakfast', desc: 'Example oatmeal with banana', serving: 'Medium', synced: false },
    { id: 1795410000000, date: TODAY, meal: 'Lunch', desc: 'Example soup', serving: 'Medium', synced: false },
  ],
};

async function openCard(page) {
  if (await page.locator('#guard-card').isVisible()) return page.locator('#guard-card');
  await openSettings(page);
  await page.getByRole('button', { name: '💾 Data' }).click();
  await page.locator('#guard-card').scrollIntoViewIfNeeded();
  await expect(page.locator('#guard-card')).toBeVisible();
  return page.locator('#guard-card');
}
async function setPin(page, pin) {
  const card = await openCard(page);
  await card.locator('[data-act="guard-settings"]').click();
  const s = page.locator('.vdg-back[data-vdg="settings"]');
  await s.getByRole('button', { name: 'Set a PIN' }).click();
  const set = page.locator('.vdg-back[data-vdg="set-pin"]');
  await set.locator('input').nth(0).fill(pin);
  await set.locator('input').nth(1).fill(pin);
  await set.getByRole('button', { name: 'Save the PIN' }).click();
  await expect(set).toHaveCount(0);
  await s.getByRole('button', { name: 'Close' }).click();
  await expect(card).toContainText('Delete PIN is on.');
}
async function typePin(page, pin) {
  await pinSheet(page).locator('input').fill(pin);
  await pinSheet(page).getByRole('button', { name: 'Delete' }).click();
}
async function bringBack(page, label) {
  // dispatchEvent: the Budget screen is wider than the phone (see BudgetLife's layout.spec.js), so Playwright's
  // scroll-into-view never settles there.
  const card = await openCard(page);
  await card.locator('[data-act="guard-trash"]').dispatchEvent('click');
  const trash = page.locator('.vdg-back[data-vdg="trash"]');
  await trash.getByRole('button', { name: 'Bring back ' + label, exact: true }).first().dispatchEvent('click');
  await expect(trash).toContainText('Brought back:');
  await trash.getByRole('button', { name: 'Close' }).dispatchEvent('click');
  await expect(trash).toHaveCount(0);
  await settle(page);
}
async function reopen(page) {
  await page.reload();
  await page.getByRole('button', { name: '🏠 Home' }).waitFor();
  await page.waitForTimeout(400);
}
async function showFoodLog(page) {
  await openTab(page, 'Meals');
  await page.locator('button', { hasText: /^Show today's food log/ }).click();
}

test("Profile → Data has Delete protection; a wrong PIN deletes no meal, the right one does, and Recently deleted brings it back", async ({ page, errors, blocked }) => {
  await start(page, { ...SEEN_BADGES, ...MEALS });
  const card = await openCard(page);
  await expect(card).toContainText('An optional PIN before anything is deleted, and Recently deleted keeps what you delete for 30 days, on this phone only.');
  await expect(card).toContainText('Delete PIN is off.');
  await setPin(page, '2580');
  expect(await page.evaluate((k) => localStorage.getItem(k), `victis-delete-guard.${APP}.pin`)).not.toContain('2580');
  await reopen(page);

  await showFoodLog(page);
  await xIn(page, 'Example oatmeal with banana').click();
  await expect(pinSheet(page)).toContainText('To delete this food entry, enter the delete PIN.');
  await typePin(page, '0000');
  await expect(pinSheet(page)).toContainText("That PIN isn't right.");
  await pinSheet(page).getByRole('button', { name: 'Cancel' }).click();
  await settle(page);
  expect(ids((await readStorage(page, ['ft_nutrition_log'])).ft_nutrition_log)).toEqual([1795400000000, 1795410000000]);
  expect(await trashItems(page)).toEqual([]);

  await xIn(page, 'Example oatmeal with banana').click();
  await typePin(page, '2580');
  await settle(page);
  expect(ids((await readStorage(page, ['ft_nutrition_log'])).ft_nutrition_log)).toEqual([1795410000000]);
  await expect(page.getByText('Example oatmeal with banana')).toHaveCount(0);

  await bringBack(page, (await trashItems(page))[0].label);
  expect((await trashItems(page))).toEqual([]);
  expect(ids((await readStorage(page, ['ft_nutrition_log'])).ft_nutrition_log)).toEqual([1795400000000, 1795410000000]);
  await page.keyboard.press('Escape');
  await reopen(page);
  await showFoodLog(page);
  await expect(page.getByText('Example oatmeal with banana')).toBeVisible();
  expect(errors).toEqual([]);
  expect(blocked).toEqual([]);
});

test('budget deletes (bill, income, debt, savings goal, savings habit) wait in Recently deleted and come back', async ({ page, errors }) => {
  await start(page, { ...SEEN_BADGES, ...BUDGET });
  await openTab(page, 'Budget');
  await page.locator('button', { hasText: /^💰\s*BILLS$/ }).click();
  await xIn(page, 'Rent').dispatchEvent('click');
  await settle(page);
  await page.getByRole('button', { name: '💳 Debts' }).click();
  await xIn(page, 'Store card').dispatchEvent('click');
  await settle(page);
  await page.getByRole('button', { name: '🏦 Savings' }).click();
  await xIn(page, 'Emergency fund').dispatchEvent('click');
  await settle(page);
  await page.locator('button', { hasText: /INCOME$/ }).first().click();
  await page.locator('div').filter({ has: page.locator('input[value="Warehouse job"]') }).filter({ has: page.locator('button', { hasText: /^✕$/ }) }).last().locator('button', { hasText: /^✕$/ }).dispatchEvent('click');
  await settle(page);
  const gone = await readStorage(page);
  expect(ids(gone.ft_finance_bills)).toEqual(['bill2']);
  expect(ids(gone.ft_finance_debts)).toEqual([]);
  expect(ids(gone.ft_finance_savings_goals)).toEqual([]);
  expect(ids(gone.ft_finance_incomes)).toEqual(['inc2']);
  const labels = (await trashItems(page)).map((x) => x.label).sort();
  expect(labels).toEqual(['Bill: Rent', 'Debt: Store card', 'Income: Warehouse job', 'Savings goal: Emergency fund']);
  for (const l of labels) await bringBack(page, l);
  const back = await readStorage(page);
  expect(ids(back.ft_finance_bills)).toEqual(['bill1', 'bill2']);
  expect(ids(back.ft_finance_debts)).toEqual(['debt1']);
  expect(ids(back.ft_finance_savings_goals)).toEqual(['goal1']);
  expect(ids(back.ft_finance_incomes)).toEqual(['inc1', 'inc2']);
  // The savings habit and the expense list go through the same helper; drive them the way their buttons do.
  const more = await page.evaluate(async () => {
    const out = [];
    for (const [kind, key] of [['savings-habit', 'ft_finance_floor_goals'], ['expense', 'ft_finance_expenses']]) {
      const list = JSON.parse(localStorage.getItem(key));
      const gd = await guardDelete('x', kind, kind + ' test', { key, item: list[0], index: 0 });
      localStorage.setItem(key, JSON.stringify(list.slice(1)));
      const kept = VictisDeleteGuard.list().find((x) => x.id === gd.id);
      out.push([kind, await vdgRestore(kept), JSON.parse(localStorage.getItem(key)).length === list.length]);
    }
    return out;
  });
  for (const [kind, ok, whole] of more) { expect(ok, kind).toBe(true); expect(whole, kind).toBe(true); }
  expect(errors).toEqual([]);
});

test("session notes: a deleted note and the oldest one a 21st pushes out both wait in Recently deleted; today's Undo too", async ({ page, errors }) => {
  const twenty = Array.from({ length: 20 }, (_, i) => ({ text: `Example note ${20 - i}`, date: `2026-11-${String(30 - i).padStart(2, '0')}`, time: '07:00' }));
  await start(page, { ...SEEN_BADGES, [NOTES]: twenty, ft_workouts: [{ id: 1795500000000, date: TODAY, type: 'walk', duration: '25', feel: null }] });
  await openTab(page, 'Workout');
  await page.locator('textarea').first().fill('Example note 21');
  await page.getByRole('button', { name: 'Save', exact: true }).first().click();
  await settle(page);
  let notes = (await readStorage(page, [NOTES]))[NOTES];
  expect(notes).toHaveLength(20);
  expect(notes.map((n) => n.text)).not.toContain('Example note 1');
  expect((await trashItems(page)).map((x) => x.data.item.text)).toEqual(['Example note 1']);

  await page.locator('div').filter({ hasText: 'Example note 21' }).filter({ has: page.locator('button', { hasText: '🗑' }) }).last().locator('button', { hasText: '🗑' }).click();
  await settle(page);
  notes = (await readStorage(page, [NOTES]))[NOTES];
  expect(notes.map((n) => n.text)).not.toContain('Example note 21');
  await bringBack(page, (await trashItems(page)).find((x) => x.data.item.text === 'Example note 21').label);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Example note 21')).toBeVisible();
  expect((await readStorage(page, [NOTES]))[NOTES][0].text).toBe('Example note 21');

  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await settle(page);
  expect((await readStorage(page, ['ft_workouts'])).ft_workouts).toEqual([]);
  const undoItem = (await trashItems(page)).find((x) => x.kind === 'workout');
  expect(undoItem.label).toMatch(/^Workout: Walk, 25 min \(/);
  await bringBack(page, undoItem.label);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(ids((await readStorage(page, ['ft_workouts'])).ft_workouts)).toEqual([1795500000000]);
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("when Recently deleted can't keep a copy (phone full), nothing is deleted", async ({ page }) => {
  await start(page, { ...SEEN_BADGES, ...MEALS });
  await showFoodLog(page);
  await page.evaluate(() => {
    let i = 0, size = 1 << 20;
    while (size >= 256) { try { localStorage.setItem('junk' + i++, 'x'.repeat(size)); } catch (e) { size >>= 1; } }
  });
  await xIn(page, 'Example soup').click();
  await expect(page.getByRole('alert').filter({ hasText: 'nothing was deleted' })).toBeVisible();
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('junk')).forEach((k) => localStorage.removeItem(k)));
  expect(ids((await readStorage(page, ['ft_nutrition_log'])).ft_nutrition_log)).toEqual([1795400000000, 1795410000000]);
});

test('Android Back closes the PIN sheet first and deletes nothing; the app lock PIN is untouched', async ({ page, errors }) => {
  await start(page, { ...SEEN_BADGES, ...MEALS });
  await setPin(page, '2468');
  await reopen(page);
  await showFoodLog(page);
  await xIn(page, 'Example soup').click();
  await expect(pinSheet(page)).toBeVisible();
  const handled = await page.evaluate(() => {
    const ev = new CustomEvent('victisandroidback', { cancelable: true });
    window.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(handled).toBe(true);
  await expect(pinSheet(page)).toHaveCount(0);
  expect(ids((await readStorage(page, ['ft_nutrition_log'])).ft_nutrition_log)).toEqual([1795400000000, 1795410000000]);
  expect(await page.evaluate(() => localStorage.getItem('vs_app_pin'))).toBeNull();
  expect(errors).toEqual([]);
});
