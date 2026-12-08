# Victis Life

Victis Life is an Android-only app from Victis. It is completely free, has no tracking of any kind, and keeps all data on the device.

## Rules

- **Android only.** Do not add iOS, desktop, or other platform targets.
- **No analytics, ads SDKs, or tracking libraries** without the owner's explicit approval.
- **All data stays on the device.** Do not add accounts, cloud sync, remote storage, or any feature that sends user data off the device.
- **Report a bug is the one thing that goes online.** Derek, 2026-12-07: "The bug report can reach Cloudflare and go to the servers there, but what I don't want is I don't want them to use our storage. They can use our bug report." So no sync, no accounts, and nothing else sent to our servers. `victis-report-bug.js` is copied unchanged from `Z:\Workshop\VictisApps\_kits\report-bug\web\`: change the kit, then copy it, never edit the copy.
- **Delete protection.** Derek, 2026-12-08: "Add it to all apps". Delete protection: an optional PIN before anything is deleted, and Recently deleted keeps what you delete for 30 days, on this phone only. `victis-delete-guard.js` is copied unchanged from `Z:\Workshop\VictisApps\_kits\delete-guard\web\` (change the kit, then copy it, never edit the copy); it makes no network calls. It keeps localStorage keys `victis-delete-guard.victis-life.pin`, `.tries`, `.forgot` and `.trash`, none of which go in a backup. Every delete goes through `guardDelete()` in `index.html`: the app's own question (unchanged), then the delete PIN when one is set, then a copy in Recently deleted, then the delete; if the copy can't be kept, nothing is deleted. Guarded: a food log entry (Meals), a session note, the oldest note a save pushes past the last 20 (kept without the PIN: the person is saving, not deleting), today's movement (Workout's Undo), a bill, an income, a debt, a savings goal, a savings habit and an expense (Budget), and, on tabs Victis Life doesn't show today, a weight entry and a habit. Not deletes: editing, logging today's movement or weight again (it replaces today's), restoring a backup (it only adds, and only fills an empty budget), removing a PIN. `vdgRestore()` puts an item back into its saved list at the place it was (`{ key, item, index }`), leaves it alone if it's already there, and the screens reload it. The Delete protection card (`VdgCard`) sits next to Report a bug; Android Back closes its sheets first. The app's own PIN lock is separate and unchanged. Tests: `tests/delete-guard.spec.js`. Victis Life's screens don't follow other tabs' storage events, so a restore tells them with a `victis-restored` event (`useStorage` and `WorkoutNotes` listen for it).
- **Secrets never go in the repo.** That includes signing keystores (`.jks`, `.keystore`), key passwords, `local.properties`, `.env` files, and API keys. Check staged files before every commit.
- **Built for F-Droid.** Every Victis app follows the F-Droid standard in `.github/fdroid/F-DROID.md` (master copy in the victis-systems repo). The "F-Droid check" on every pull request enforces it: keep it green.

## Existing network calls

One, and only when the person asks for it. Do not add any other without the owner's explicit approval.

- Report a bug sends the person's words, the app version and the Android version to the Victis bug intake (`bugs.victis.systems`), only when they tap Send. With no connection the report waits on the phone and sends by itself once it's back online. The internet permission is optional and is only ever used to send a bug report you write. Nothing else in the app goes online, and your data stays on your phone.

- Backup, restore and the Excel export use tools that ship with the app (`jszip.min.js`, JSZip 3.10.1; `xlsx.full.min.js`, SheetJS 0.18.5) and work offline. The Android build takes the same versions from npm.
- The barcode lookup (Open Food Facts) and exercise search (wger) components were never shown anywhere in the app, so they were removed on 2026-12-04. Nothing else ever contacted an outside service.

The app is built for phones that are offline most of the time, so every feature must work with no connection. In the Android build (`android-app/`, see `BUILD.md`), the internet permission is optional and is only ever used to send a bug report you write. Nothing else in the app goes online, and your data stays on your phone.

## Removed code

Firebase sign-in, cloud sync, cloud account delete, Remote Config, the coach's Firebase server call, and the mailing-list signup were removed from `index.html`. Do not add them back. Some coach labels and settings remain, but nothing calls a coach server.
