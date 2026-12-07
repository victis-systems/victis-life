# Victis Life changes

## 2026-12-04: Ready for F-Droid

- **Readable code.** The app's code in `index.html` was one 840 KB line. It is now laid out as readable JavaScript (Prettier); the code itself didn't change. F-Droid builds only from readable source.
- **No network code left.** The barcode lookup (Open Food Facts) and the exercise search (wger) were never shown on any screen, so their code is gone. Nothing on screen changes, and the app now contains no code that contacts an outside service.
- **Android build.** `android-app/` wraps the page with Capacitor, the same way as the other Life apps: no internet permission, the microphone only for voice entry, JSZip and SheetJS from npm. `BUILD.md` says how to build it. The "Android debug build" check builds it on every pull request and opens it on an emulator.
- **F-Droid listing.** The icon is added, and the description no longer mentions online features.

## 2026-11-24: Firebase and mailing-list code removed

Pull request #1. All of the app's code sits on one compiled line in `index.html`, so git shows this change as a single changed line. This entry is the readable record of what changed.

None of the removed code ever ran, because Firebase was never loaded. The app looks and works the same, all data stays on the device, and the only outside calls are still the barcode lookup (Open Food Facts), exercise search (wger) and the export libraries (cdnjs).

### What was removed

- **Google sign-in:** the sign-in hook (`useFirebaseAuth`), both "Sign in with Google" buttons (including `GoogleSignInButton`), and the sign-in details passed to the settings screen.
- **Cloud sync:** `syncToFirestore` and `loadFromFirestore`, the automatic cloud backup, the "Save to cloud" and "Load from cloud" panel, "Push to cloud" and "Pull from cloud" in the old finance tab, and the nutrition food-log sync.
- **Cloud account delete:** the "Right to Be Forgotten" box, which only deleted data held in the cloud.
- **Other Firebase reads:** the Remote Config update check, and the cloud food list and license reads that ran after sign-in.
- **Coach server call:** `runBackgroundAI` and `callAskCoach`, which called a Firebase server. Nothing in the app called them. Some coach labels and settings are still in the code.
- **Mailing list:** the "Get notified when new Victis apps launch" signup box (`MailingListSignup`).
- **Google-email checks:** the developer and family checks that read the signed-in Google email. They were always off without sign-in, so they are now set to off, and `victisIsDevEmail` is gone.

### What changed on screen

- Budget's header always says "Saved on this device". It used to say "Syncing when online" for signed-in users.
- Nothing else changes for someone using Victis Life, because the removed parts only showed for signed-in users or in other Victis builds.

### Every cut, by screen

**Shared helpers:** removed `runBackgroundAI`, `callAskCoach`, `MailingListSignup`, `useFirebaseAuth`, `syncToFirestore`, `loadFromFirestore`, `GoogleSignInButton`, `victisIsDevEmail`, and `VICTIS_DEV_HASH`, which only the developer email check used.

**Settings (`ProfileSetup`)**
- Stopped taking the sign-in details: user, sign in, sign out, sign-in errors, sync status and last sync time.
- Removed the unused "Sign in with Google" button.
- Removed the "Sign in with Google to sync your data" note.
- Removed the mailing-list signup box.
- Removed the cloud account delete box and its three on-screen states.
- Removed the family email list and check. The Finance tab option is kept, as it always showed without sign-in.

**Nutrition:** removed the cloud food-log sync and its status messages, and stopped taking the signed-in user.

**Budget (`FinanceApp`)**
- The header always says "Saved on this device".
- The developer check no longer reads the Google sign-in email.

**Old finance tab (`FinanceTab`, not shown anywhere in the app):** removed the "Push to cloud" and "Pull from cloud" buttons and the sign-in details they used.

**Error screen (`ErrorBoundary`):** stopped reading the Google sign-in email. The developer error screen still opens only from its on-device flag.

**Main app (`App`)**
- Removed the sign-in state and the sync status, last sync and cloud-loaded states.
- Removed the cloud load that ran after sign-in.
- Removed the Remote Config update check.
- Removed the automatic cloud backup and the "Save to cloud" handler.
- Removed the family email list and check.
- The developer home screen is no longer unlocked by the Google sign-in email.
- Stopped passing sign-in details to Nutrition, Settings and the privacy popup.
- Removed the stray " user=" debug text in the progress photos section.
- Removed the unused "Sign in with Google" button.
- Removed the "Cloud Backup" sign-in panel from the side panel, which the app never shows.

**Privacy popup:** stopped taking the signed-in user, which it never used.

`CLAUDE.md` now says this code was removed and should not come back.

### How it was checked

- The edited code parses. ESLint finds no new undefined names compared with before.
- A search of `index.html`, `sw.js` and `manifest.json` finds no `firebase`, `firestore`, `cloudfunctions`, `askCoach`, `mailing` or "Sign in with Google".
- The old and new pages were loaded side by side in a headless page loader (jsdom). Both opened Home, Nutrition, Budget and Workout, plus Settings and its Training, Privacy and Data tabs, with the same content and no console errors. The only file either one asked for was `foods.json`.
- Not checked: the camera barcode scanner and a real Android phone.
