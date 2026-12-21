# TT-A1-007C — Android Foundation Final Corrections

Branch `feat/tt-a1-001-android-foundation`, baseline `d97d18a`. The TT-A1-007B independent review was supplied from `%USERPROFILE%\Downloads\TT-A1-007B-Independent-Review.md`. All three functional findings and four whitespace findings were confirmed in the existing foundation source. The original working tree was preserved, with a preflight tracked diff, status and source SHA-256 inventory recorded outside the checkout. Original debug/release outputs were copied before rebuilding. External benchmark APKs and signing material remain separate.

## Confirmed findings and changes

- Weapon editor identity was inconsistent in edit mode. The selection arrow exposed the catalog while Save Progress continued targeting `existingWeapon.id`. The shared editor now derives the displayed weapon and step from the current edit record, removes the picker transition from Edit mode, and rejects selection in the handler. Add mode retains the picker. Previous/next navigation identifies records by unique ID, including same-name copies. The existing save payload, assignment, refinement, forging and event bonus behavior is retained.
- The Android Back-only dirty check left explicit close, backdrop, Escape, Cancel and record-switch paths unprotected. `useAndroidEditorBack` now offers the same discard decision to those paths. Accepted saves close directly. Android removal asks once for explicit removal confirmation. Switching equipped weapons requests discard when the old weapon's draft progression would be lost. The Add Weapon return-to-picker action confirms and clears a discarded draft on Android. Character and batch weapon picker/configuration steps retain their selections and configuration upon returning, so those transitions preserve the draft. Android Escape follows the registered overlay priority and arrow keys in form inputs remain local. Native keyboard-first Back behavior and web dismissal contracts remain as before.
- Nested legal links previously stored a single parent and lost it on Back. Legal navigation now retains the parent chain inside the existing replaced history entry, collapses links to an existing ancestor, and pops one parent per Back. The supported legal pages bound the chain. Direct legal launch returns to Dashboard. Top-level route and category replacement stay intact.
- Removed the operational packaging prompt from the 006C2 independent review, retained its findings, and replaced personal checkout and temporary paths in the 001, 003 and 006B1 reports. Preserved historical measurements and hashes. Corrected the Architecture Markdown hard break and excess terminal blank lines in the two Gradle scripts and Android Back hook.

## Regression coverage

Synthetic fixtures for duplicate weapon names and distinct IDs, real weapon/character editor controls, clean/dirty Add flow, rejected/accepted discard, successful save, explicit removal, Back, Escape, backdrop, close and Cancel, arrow navigation, bulk and batch editors, Android overlay priority, web positive controls, nested/repeated/direct legal navigation, account and Toolkit JSON isolation. Existing weapon and character editor suites also passed during focused validation.

## Files changed in this pass

- `src/components/AddWeaponModal.jsx`, `CharacterModal.jsx`, `AddCharacterModal.jsx`, `BatchAddWeaponModal.jsx`, `BulkEditCharacterModal.jsx`, `BulkEditWeaponModal.jsx` (all under `src/components/`).
- `src/pages/Weapons.jsx`, `src/platform/androidBack.js`, `src/platform/AndroidNavigation.jsx`.
- `src/platform/AndroidNavigation.test.jsx`, `src/components/ModalsResponsiveR6A.test.jsx`.
- `src-tauri/gen/android/build.gradle.kts`, `src-tauri/gen/android/buildSrc/build.gradle.kts` (whitespace only).
- Android documentation `TT-A1-001-Android-Foundation.md`, `TT-A1-003-APK-Size-And-Release-Benchmark.md`, `TT-A1-006B1-Navigation-And-Viewport.md`, `TT-A1-006C2-Independent-Review.md`, `TT-Android-Architecture.md` and this new report.

The prior 106 proposed commit candidates gain one existing test file and this new report, for 108 candidates. The 11 unreferenced generated desktop icons remain excluded from the proposal. The real Git index remains empty of changes.

## Validation

| Check | Result |
| --- | --- |
| Focused tests | 79/79, 5 files |
| HoYoLAB validation | 0 integrity violations |
| Typecheck | Passed |
| ESLint | 0 errors, 135 existing warnings |
| Full Vitest suite (`--maxWorkers=2`) | 124/124 files, 2229/2229 tests, 259.72 s |
| Web production build and repeat | Passed |
| Rust formatting | Passed |
| ARM64 Android debug APK build | Passed |
| Full proposed candidate diff check (temporary Git index) | Passed |
| Browser viewport geometry | 72/72 route/width combinations without document overflow |

Commands were run sequentially: `npm.cmd run validate:hoyolab`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test:run -- --maxWorkers=2`, `npm.cmd run build`, `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check`, `npm.cmd run android:build`, then a second web build. The full test run emitted existing jsdom navigation and scrollTo diagnostics without failures. Build warnings include the existing chunk size/plug-in timing warnings, Android Gradle deprecation notices and Windows symlink fallback. No new lint warning was introduced.

## Corrected debug artifact and build isolation

- APK: `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`.
- Size: 132,772,844 bytes.
- SHA-256: `6388430485AFEB8FC52192C4EEAA6CF1EF0C24972DB9A73F7A773E99342C6BFB`.
- Application ID `io.github.itscryp7ic.travelerstoolkit.debug`, version 0.1.0 (1), min API 24, target/compile 37. Single ARM64-v8a native library, ELF64 AArch64. ZIP CRC, standard Android Debug signature v2 and 16 KiB alignment verified. No release rebuilt or signed.
- Effective frontendDist `../dist-android`; all 52 logical frontend files match the actual embedded Tauri payload by SHA-256. Android HTML excludes Google Fonts links and the executable DevBuilder chunk is absent. Web positive controls retain the fonts and DevBuilder chunk. The effective capabilities remain the Android main-window app listener registration/removal and an empty default capability. Manifest backup remains disabled; debug cleartext remains enabled.
- 55 web files retained identical relative paths and hashes through the Android build. Repeated web build reproduced the first web snapshot and preserved all 52 Android files byte for byte. Both dist directories and APK outputs are ignored.
- Existing debug artifact SHA-256 `F337643D70F5EE16501BEA7B364E5D2CF61342E1C0D32DBACF231D8A54199BC7` preserved outside the build output. Existing unsigned release SHA-256 `2D8C1AB19021A1A579197DBD5D69E251B2824757CE8BF0DF3368E3D4833483DD` unchanged. All nine external historical benchmark APK hashes unchanged.
- Preflight, verification logs, APK copies, source and output hash inventories and candidate list are stored under `%TEMP%\tt-007c-preflight-20261221-212441`. Source audit compares 522 original files, with 18 intended existing-file changes and one new report, no removals and no unrelated hash changes. HEAD and branch unchanged and real index unstaged.

## Emulator regression

Installed the new ARM64 debug artifact into the isolated read-only API 37 emulator, with airplane mode enabled and synthetic Amber plus two same-name weapon records. The physical Redmi was never operated.

- Offline Dashboard and the synthetic roster rendered. Characters to Privacy to Terms returned through Privacy to Characters using system Back.
- Weapon Edit mode omitted the catalog picker. Previous/next navigated between the two distinct records and restored the correct progression draft. The second record's event bonus save changed only its bonus and derived costs, leaving the first record byte-for-byte identical in persisted state.
- Dirty system Back displayed the actual native discard alert. Tapping Cancel retained the weapon modal, route and checked event bonus. Pressing Back again and tapping OK dismissed the editor while retaining Weapons. The successful save closed without a discard prompt.
- Back from Weapons returned to Dashboard with history length one. Settled viewport 411 x 866 CSS pixels, scale 1, scrollWidth and clientWidth 411.
- On Characters, opening the batch selector and focusing search showed the IME (viewport 411 x 554). First system Back restored 411 x 866 while retaining the dialog, second dismissed the dialog and retained Characters, third returned to Dashboard.

The initial automation assumed a Cards view while Characters was in Table view; the synthetic row was subsequently confirmed. Two attempts to accept a second Back using a DevTools dialog handler did not close the editor. A fresh isolated native dialog test, with actual Android Cancel/OK buttons and DevTools only reading state, passed the two decisions. Additional duplicate navigation/save and keyboard regressions passed independently. The read-only emulator was shut down without retaining session changes. No new physical-device acceptance is claimed.

## Physical-device acceptance checklist

Use synthetic records on the corrected debug APK. Verify edit identity and duplicates, previous/next, cancel/accept dirty Back, close, backdrop, Escape with a hardware keyboard, keyboard-first Back, character removal and save. Verify legal cross-links and return to the starting section, category replacement and root Dashboard Back. Repeat offline rendering, local persistence, account/file restrictions, insets, orientation and viewport checks. Physical-device testing is separate from this correction. The previous signed benchmark remains historical. Inventory rendering latency investigation remains deferred to TT-A12; native account integrations and Toolkit JSON transfer remain disabled, and CSP/FileProvider boundaries remain future review items. No new dependencies, capabilities, Rust commands or data migrations were introduced.

## TT-A1-007D — Final Physical-Device Acceptance

User-confirmed physical-device acceptance on 21 December 2026. Device Redmi Note 11 Pro+ 5G, model 2201116SI, Android 13 / API 33, ARM64-v8a. This acceptance applies to `io.github.itscryp7ic.travelerstoolkit.debug`, APK size 132,772,844 bytes, SHA-256 `6388430485AFEB8FC52192C4EEAA6CF1EF0C24972DB9A73F7A773E99342C6BFB`. The user verified the checksum, updated the existing debug application successfully, preserved the benchmark application and retained existing application data.

| Launch | Status | LaunchState | TotalTime | WaitTime |
| --- | --- | --- | ---: | ---: |
| 1 | OK | COLD | 1339 ms | 1376 ms |
| 2 | OK | COLD | 1024 ms | 1034 ms |

The user confirmed all requested functional acceptance checks passed:

- Existing data retention and persistence following process termination.
- Weapon identity protection, duplicate weapon navigation, previous and next record navigation and unsaved draft confirmation.
- Nested legal-page Back navigation, Android system Back behavior and keyboard-first dismissal.
- System bar and viewport clearance, and offline functionality.

These two reported cold launch timings are observations of the corrected debug APK. The emulator regression above and historical signed release benchmark are separate evidence. No additional measurements or physical-device operations were performed in TT-A1-008. Inventory rendering investigation remains deferred to TT-A12.
