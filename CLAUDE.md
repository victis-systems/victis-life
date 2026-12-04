# Victis Life

Victis Life is an Android-only app from Victis. It is completely free, has no tracking of any kind, and keeps all data on the device.

## Rules

- **Android only.** Do not add iOS, desktop, or other platform targets.
- **No analytics, ads SDKs, or tracking libraries** without the owner's explicit approval.
- **All data stays on the device.** Do not add accounts, cloud sync, remote storage, or any feature that sends user data off the device.
- **Secrets never go in the repo.** That includes signing keystores (`.jks`, `.keystore`), key passwords, `local.properties`, `.env` files, and API keys. Check staged files before every commit.
- **Built for F-Droid.** Every Victis app follows the F-Droid standard in `.github/fdroid/F-DROID.md` (master copy in the victis-systems repo). The "F-Droid check" on every pull request enforces it: keep it green.

## Existing network calls

None. Do not add any without the owner's explicit approval.

- Backup, restore and the Excel export use tools that ship with the app (`jszip.min.js`, JSZip 3.10.1; `xlsx.full.min.js`, SheetJS 0.18.5) and work offline. The Android build takes the same versions from npm.
- The barcode lookup (Open Food Facts) and exercise search (wger) components were never shown anywhere in the app, so they were removed on 2026-12-04. Nothing else ever contacted an outside service.

The app is built for phones that are offline most of the time, so every feature must work with no connection. The Android build (`android-app/`, see `BUILD.md`) has no internet permission at all.

## Removed code

Firebase sign-in, cloud sync, cloud account delete, Remote Config, the coach's Firebase server call, and the mailing-list signup were removed from `index.html`. Do not add them back. Some coach labels and settings remain, but nothing calls a coach server.
