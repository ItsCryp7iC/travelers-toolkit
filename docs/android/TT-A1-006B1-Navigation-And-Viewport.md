# TT-A1-006B1 — Android Navigation and Viewport

## Scope and root causes

Branch `feat/tt-a1-001-android-foundation`, baseline `d97d18a`. Existing uncommitted TT-A1 work is retained. The physical-device observations motivating this correction predate the rebuilt debug artifact below.

The previous MainActivity explicitly enabled Wry's default WebView history callback. BrowserRouter pushed new entries for top-level navigation and query tabs. Modal Escape handlers were independent of Android system Back. Edge-to-edge system bars received no application-owned insets. Planner's nested non-shrinking flex groups forced the populated page to 799 CSS pixels. Character and weapon action rows also exceeded the narrow viewport. WebView zoom had no explicit application policy.

## Changes

- AndroidNavigation wraps the existing BrowserRouter only in Android mode. Internal top-level destinations and query tabs replace entries. Privacy, Terms and Changelog links retain their originating route and query as the parent. Legacy Builds URLs retain the existing redirect.
- Android Back uses Tauri 2.13.1's core app plugin and `@tauri-apps/api` 2.13.0's supported `onBackButtonPress`. Native IME dismissal has system priority. Registered confirmations outrank popup controls, modals/editors and drawers. Within a rank the most recently opened layer wins. The coordinator then returns nested routes to their recorded parent, and top-level routes to Dashboard. Dashboard without overlays unregisters the callback so Tauri and Android handle root Back. The app never calls exit.
- Active overlays register through their own React lifecycle. Listener operations are serialized, callbacks use the latest committed state, and Back commits a single operation synchronously. Editor Back asks before discarding altered drafts. Existing web Escape handlers remain.
- MainActivity leaves Tauri's native history dispatcher as the sole Back integration. Android's content root applies system bar, cutout and IME insets once via WindowInsetsCompat, consuming them before child views. The WebView viewport therefore owns the effective safe rectangle and CSS fixed/sticky offsets continue to reference that rectangle. Dark system bar icon styling and adjustResize are configured.
- Android WebView disables browser-style zoom support and built-in/displayed zoom controls. The web viewport, Android accessibility magnification and font scaling are unaffected.
- Planner flex groups wrap within available space, and Character/Weapon action rows can wrap. The main shell and page content can shrink. Intentional tab strip scrolling is preserved.
- Added only the Android main-window core app register/remove listener permissions. No Rust commands or additional native APIs are exposed. Existing account and Toolkit file restrictions remain.

## Layout evidence

Synthetic Amber progression fixture, Android production bundle served locally, real headless Chrome via CDP. Each route was checked at 320, 360, 375, 390, 393, 412, 430 and 600 CSS pixels. The Planner fixture had crafting-aware mode and bonuses enabled. Before correction all eight Planner widths had document scrollWidth 799, and the bonus group extended to 794.42px. Characters overflowed at 320/360/375 (386px document); Weapons at 320/360 (375/376px document).

After correction, document scrollWidth equaled clientWidth for all 72 measurements across Dashboard, Characters, Weapons, Builds, Planner, Inventory, Achievements, Activity History and Settings. No Planner crafting control extended beyond the viewport. Raw browser records are in the local temporary evidence logs `tt-006b1-layout-before.log` and `tt-006b1-layout-after.log`.

## Files

New frontend files are `src/platform/AndroidNavigation.jsx`, `src/platform/androidBack.js` and `src/platform/AndroidNavigation.test.jsx`. The new Android capability is `src-tauri/capabilities/android-back.json`.

Updated `package.json`, `package-lock.json`, `src/App.jsx`, `src/layouts/AppLayout.jsx`, Dashboard, Characters, Weapons, Builds, Inventory, and Planner pages. Overlay registrations were added to CharacterInfoModal, CharacterModal, AddCharacterModal, AddWeaponModal, BatchAddWeaponModal, BulkEditCharacterModal, BulkEditWeaponModal, CustomSelect, GoodImportModal, ActivityClearModal, ActivityImportModal, ProgressionRepairModal, CraftingSessionDrawer, CraftingSessionReplacementModal, ApplyCraftingResultsModal and PlannerInventoryQuantityInput. The native activity and AndroidManifest were updated. Generated WryActivity and TauriActivity were inspected.

## Commands and acceptance

Run focused platform regression tests, then `npm.cmd run validate:hoyolab`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test:run -- --maxWorkers=2`, `npm.cmd run build`, `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check` and `npm.cmd run android:build`. Web output is `dist/`; Android output is `dist-android/`.

Physical-device checklist for the corrected debug APK:

- Check keyboard Back first, confirmation, editor, drawer and route priority; verify unsaved draft cancellation and repeated Back.
- Switch Planner/Inventory categories repeatedly, return to Dashboard and then verify normal root Back.
- Verify full header/profile visibility, cutout and bottom bar clearance, gesture and three-button navigation, portrait/landscape, keyboard resize and dark system bar readability.
- Check all crafting controls at normal scale, pinch behavior and accessibility font/magnification settings.
- Repeat existing offline/account/file acceptance with synthetic data.

No physical phone installation or data clearing is authorized for this correction.

## Validation results

| Check | Result |
| --- | --- |
| Focused Android Back and account isolation | 13/13 across two files |
| HoYoLAB validation | 0 integrity violations |
| Typecheck | Passed |
| ESLint | 0 errors, 135 existing warnings |
| Final isolated Vitest invocation | 124/124 files, 2215/2215 tests passed |
| Earlier concurrent Vitest invocation | 122/124 files and 2210/2214 tests passed |
| Isolated retry of Builds and Dashboard | 2/2 files, 37/37 tests passed (all four initial failures recovered) |
| Rust formatting | Passed |
| Web production build | Passed |
| ARM64 Android debug build | Passed |
| Git diff whitespace check | Passed |

The initial complete suite overlapped build and emulator startup. Dashboard had three five-second timeouts and Builds had one asynchronous role-selection assertion failure. All four passed on isolated retry without changing those tests. The final full suite was rerun in isolation after the weapon-dialog correction and passed all 2215 tests across 124 files in 492.38 seconds. Existing jsdom navigation/scrollTo diagnostic messages appeared without test failures. The new Back tests cover one-layer dismissal, nested priority, dirty-editor cancellation, sibling navigation, nested parent routes, root-listener removal, StrictMode, web history and the actual conditionally mounted batch-weapon component.

## Corrected APK

- Path: `src-tauri\gen\android\app\build\outputs\apk\universal\debug\app-universal-debug.apk`
- Size: 132,772,188 bytes (126.62 MiB).
- SHA-256: `F337643D70F5EE16501BEA7B364E5D2CF61342E1C0D32DBACF231D8A54199BC7`
- Application ID: `io.github.itscryp7ic.travelerstoolkit.debug`, version 0.1.0 (1), minimum API 24 and target/compile API 37.
- Native ABI: arm64-v8a only; ELF64 AArch64. Bundled lazy routes are embedded in the Rust library. Effective frontendDist is `../dist-android`.
- Debug signature v2, ZIP integrity and 16 KiB alignment verified.
- An initial incremental package contained a 125 MB unused ZIP region. The artifact was moved to temporary evidence and the same debug build was rerun with the output absent. The recreated intermediate artifact was 132,772,188 bytes, SHA-256 `FCDF416A4860DB9BEEA70B47C484CF33706D811DFA6A0C2CFF6019D7C4C571DF`. A subsequent native test uncovered the batch-weapon registration defect below. The final rebuilt artifact is the size and hash above.
- All 55 web output paths and SHA-256 values remained identical through the initial and recreated Android builds. The final weapon-dialog correction also passed its own web snapshot comparison. The isolated TT-A1-006A benchmark APK retains SHA-256 `275CB347EC1639012B155F9D700EF3091BEAAB1633B041D4A71CAD4F7B8C529C`. Its signing identity and historical measurements remain untouched.

Evidence directory: `%TEMP%\tt-006b1-evidence`. The final artifact remains in the normal ignored Android build directory.

The inverse isolation check also passed. All 52 Android output paths and SHA-256 values remained identical after a web rebuild, and the 55 rebuilt web files matched the first web snapshot. Both output directories and APK output are ignored. Android output contains no Database Builder or StagingModal chunk.

## Emulator acceptance

The isolated read-only Android API 37 emulator was booted and the debug APK installed there using adb explicitly targeting the emulator. The phone was never used. The first startup competed for resources and was stopped; the second startup completed. A transient System UI ANR dialog initially intercepted system input. After dismissing it with Wait, native Back was delivered to Toolkit.

The intermediate APK passed drawer and character dialog dismissal but exposed a real missing registration in the batch weapon dialog. Both actual callers mount BatchAddWeaponModal conditionally and do not supply an isOpen prop. Registration now follows its mounted lifetime. A regression test mounts the actual component without an isOpen prop.

The final APK (SHA-256 above) was installed in the same read-only emulator and exercised with system key events. Observed results:

- Dashboard drawer closed while the route stayed Dashboard.
- Add-character and batch-weapon dialogs closed while their current routes remained active.
- Top-level Settings and Planner returned directly to Dashboard. History length remained one.
- Root Back returned to the launcher and the app PID was still present immediately afterward; no application exit command was used.
- Native WebView bounds at 1080 x 2400 physical pixels were (0, 63) to (1080, 2337). Portrait CSS viewport was 411 x 866 at scale 1 and document scrollWidth 411. At 2400 x 1080 physical pixels the WebView bounds were (0, 63) to (2400, 1017), CSS viewport 914 x 363 and scrollWidth 914. Returning to portrait momentarily reported scale 0.865 during the resize; the settled repeat measured 411 x 866, scrollWidth 411 and scale 1. No double-applied inset was observed.
- With the IME reported shown on the character selector, first Back retained the dialog, second Back dismissed the dialog and retained Characters, and third Back returned to Dashboard. System keyboard interaction was exercised without saving progression.
- No JavaScript exceptions were reported in the native route and rotation smoke test.

The emulator session used synthetic/no local roster data and airplane mode for the final acceptance. It was shut down without persisting emulator changes. Native confirmation of gesture/three-button variants, display cutout, actual Redmi font scaling and pinch behavior, fully populated crafting and editor drafts remains on the physical-device checklist. The browser geometry check used a populated synthetic Amber fixture.

Raw local evidence includes `%TEMP%/tt-006b1-native-final-retry.log` and `%TEMP%/tt-006b1-keyboard.log`.

Final repeat after the batch-weapon fix and the isolated 2215-test pass: web rebuild succeeded, 52 Android output hashes and 55 web output hashes remained unchanged, and all 72 real browser geometry measurements passed again (zero overflow). Raw final geometry evidence is in %TEMP%/tt-006b1-evidence/layout-final.log.

## TT-A1-006C user-confirmed physical-device acceptance

The user confirmed all requested TT-A1-006B1 functional acceptance tests passed on the Redmi Note 11 Pro+ 5G (model 2201116SI, Android 13 / API 33). The user also confirmed the corrected application now feels like an Android application. This is user-reported acceptance of the corrected debug build.

Future observations for separate UI work:

- Remote Achievements navigation icon unavailable offline.
- Dashboard unavailable-account section occupies considerable vertical space.
- Some Planner control labels remain small.

The TT-A1-006C preparation task leaves these UI observations deferred and performs no physical-device operations.
