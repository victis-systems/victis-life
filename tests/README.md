# Tests

Browser tests for Victis Life. They open the real `index.html` in headless
Chromium at phone width (390 px), in the America/Los_Angeles time zone, and never
touch the internet: every request that is not to the local test server is
blocked. The app serves its own `jszip.min.js` and `xlsx.full.min.js`, so
backup, restore and the Excel export run offline here exactly as on a phone.

Nothing here ships with the app. GitHub runs these on every pull request
(`.github/workflows/tests.yml`).

## Run them

```
npm ci
npx playwright install chromium
npx playwright test
```

## What is covered

| File | What it checks |
| --- | --- |
| `screens.spec.js` | Home, Nutrition, Budget and Workout open with no console errors and no request leaving the phone; the Excel export downloads a workbook offline |
| `fixes.spec.js` | One test for each break found on 2026-12-04: damaged saved data or a damaged budget file in a backup no longer locks the app on the crash screen; backup and restore keep notes with quotes, commas and line breaks and the names of logged foods; a note starting with `=` is not a spreadsheet formula; a bill paid on its due day says "Paid on time"; age from a birthdate turns over on the birthday |
| `report-bug.spec.js` | Report a bug (Settings > Data) sends only the words, the app name and its version; a report made offline waits on the phone and sends when back online; the privacy policy says what it sends. The bug intake is faked: nothing reaches bugs.victis.systems |
| `footer.spec.js` | The bottom of Home has a plain "Created by Victis Systems" link to https://victis.systems (no query string, no referrer) that opens a new tab and leaves the app where it was, with nothing covering it. The site is faked: nothing reaches victis.systems |
| `fonts.spec.js` | The text is drawn in Inter, loaded from the app's own `fonts/` folder (no Google font, no font from outside); the Report a bug sheet is in Inter too, and no request leaves the test server |
