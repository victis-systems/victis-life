// Victis Life specifics: how to open it, how to move around, and sample data.
const { openApp, seedStorage } = require('./fixtures');

// Nothing to skip: Victis Life opens straight on Home. The Budget tab's
// first-run screen is marked as done so the Budget tests land on the budget.
const RAW = { vs_budget_first_launch_done: '1' };

// Badges the sample data earns, marked as already seen, or their popup covers
// the screen when the app opens.
const SEEN_BADGES = {
  ft_badges: [
    { id: 'first_weight', phase: null, icon: '🌱', name: 'First Step', desc: 'Logged your very first weight entry', color: '#00E5BB', earnedDate: '2026-11-20' },
    { id: 'first_workout', phase: null, icon: '⚡', name: 'Ignition', desc: 'Logged your very first workout', color: '#7C7CFF', earnedDate: '2026-11-20' },
  ],
  ft_badges_shown: ['first_weight', 'first_workout'],
};

// The main tabs. At phone width they sit in the bottom bar, where Nutrition is
// called Meals.
const TABS = [
  ['Meals', /^🥗\s*(Meals|Nutrition)$/],
  ['Budget', /^💰\s*Budget$/],
  ['Workout', /^💪\s*Workout$/],
  ['Home', /^🏠\s*Home$/],
];

/** Tap one of the main tabs: 'Meals', 'Budget', 'Workout' or 'Home'. */
async function openTab(page, which) {
  const [, name] = TABS.find(([label]) => label === which);
  await page.getByRole('button', { name }).first().click();
}

/** 12:00 noon Pacific on a YYYY-MM-DD day. */
function noonPT(day) {
  return new Date(`${day}T12:00:00-08:00`);
}

async function start(page, data = {}, raw = {}) {
  await seedStorage(page, data, { ...RAW, ...raw });
  await openApp(page);
  await page.getByRole('button', { name: '🏠 Home' }).waitFor();
}

/** Open the profile and settings sheet (the gear in the header). */
async function openSettings(page) {
  await page.locator('button', { hasText: '⚙' }).first().click();
  await page.getByRole('button', { name: '💾 Data' }).waitFor();
}

/** Open the Data sheet from settings (backup, restore and CSV files). */
async function openDataSheet(page, which = 'export') {
  await openSettings(page);
  await page.getByRole('button', { name: '💾 Data' }).click();
  await page.getByRole('button', { name: which === 'import' ? /Restore from Backup/ : /Backup Now/ }).click();
  await page.getByText(which === 'import' ? /Import from ZIP/ : /Backup as ZIP/).first().waitFor();
}

module.exports = { RAW, SEEN_BADGES, TABS, openTab, noonPT, start, openSettings, openDataSheet };
