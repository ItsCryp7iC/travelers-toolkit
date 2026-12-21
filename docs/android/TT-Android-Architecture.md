# Traveler’s Toolkit for Android

**Architecture and implementation specification · TT-A0 · 20 December 2026**

**Status** · Product choices confirmed. Engineering plan proposed. No Android build or device measurements yet.

[Repository baseline · d97d18a](https://github.com/ItsCryp7iC/travelers-toolkit/tree/d97d18a6631a2e0f6b4b0bcb2216784d728370e5) · [Website](https://travelers-toolkit.vercel.app/) · Suggested repository location `docs/android/TT-Android-Architecture.md`

## 1. Product decisions

Traveler’s Toolkit serves two platforms. The website supports detailed planning and bulk edits. The Android app brings those same records to a phone, works offline and adds reminders and home screen widgets. Windows desktop development is out of scope.

| Decision | Agreed direction |
| --- | --- |
| Foundation | Tauri 2, Rust and the current React/Vite frontend in the existing repository |
| Experience | Dedicated Android layout using shared components and the Starry Night theme |
| Resources | Cache on demand with an optional full offline download |
| Services | Keep FastAPI. Use native Rust services on the device and Kotlin for Android integrations |
| Distribution | GitHub Releases first |
| Identity | Keep the name Traveler’s Toolkit |
| Access | Local use without signing in. Google Drive and HoYoLAB are optional and independent |
| Background work | User-configurable with battery-conscious defaults |
| Updates | Built-in update check with user approval for download and installation |
| Later work | Consider floating companion and screenshot OCR after the first stable release |
| Licensing | Free and open-source software. Review third-party content separately |

**First useful milestone.** Install an APK on a Redmi Note 11 Pro+ 5G, launch it in airplane mode without a development server, open Planner and verify that a local test reminder and a home screen widget work after the UI closes. TT-A1 and TT-A2 together prove this path. The prototype uses synthetic data.

## 2. Repository findings and their implications

Source review covers the shared application and backup integration at the linked revision. Runtime tests, a full feature audit and device checks remain outstanding.

| Evidence at the baseline | Android consequence |
| --- | --- |
| [App.jsx](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/src/App.jsx) uses BrowserRouter, lazy routes and session checks on startup. [Vite](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/vite.config.js) proxies development API requests. | Bundle the production frontend. Test nested navigation and lazy chunks offline. Local launch must skip session probes when disconnected. Route service requests through an explicit platform client. |
| [Local persistence](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/src/store/persistence.ts) uses store version 8. [Backup v1](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/src/utils/backupPayload.ts) omits goals and manual resin state. | Distinguish store migrations from portable backup versions. Declare every transferable field before promising device parity. |
| [AppLayout](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/src/layouts/AppLayout.jsx) initiates restore after interactive login based on three collections. Some edits do not trigger backup. [FastAPI](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/backend/google_api.py) updates one automatic Drive file. | Login alone must never replace local progress on Android. Stale writers require protection on both platforms. |
| [Google login](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/src/utils/googleAuthHelper.js) expects a popup and opener messages. [Session requests](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/src/store/slices/sessionSlice.js) use relative URLs. | Implement a mobile authorization return path. Keep browser cookies and native sessions separate. |
| [Image helpers](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/src/utils/assetHelper.js) build remote URLs. The [README](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/README.md) describes a bundled builds catalog and separate Activity History export. | A cold offline launch needs placeholders. Preserve separate history export. Record which assets and catalogs have redistribution clearance. |

## 3. Platform boundaries

| Owner | Responsibilities | Boundary |
| --- | --- | --- |
| Shared React, TypeScript and Zustand | Components, state in memory, calculations, validation rules, catalogs, import preview and navigation intents | Keep a single source for game rules. Profile before moving calculations to Rust. |
| Web adapter | Browser storage, web OAuth and same-origin requests | Preserve web routes, shareable build URLs and current deployment. Web builds need no Android SDK. |
| Android UI | Touch layout, Back behavior, accessibility, keyboard and insets | Reuse shared models. Keep Database Builder out of Android production routes and bundles. |
| Rust core | SQLite transactions, migrations, resources, transfer validation and communication with FastAPI | Expose narrow typed commands. Restrict destinations and file access. Never offer arbitrary SQL, URL fetching or shell execution to the UI. |
| Kotlin plugin | Notifications, widgets, work scheduling, document picker, secure key access and installer handoff | Work without a running WebView. Store only the minimum display snapshot needed by a widget. |
| FastAPI | Existing integrations, mobile session exchange and future revision checks | Server secrets stay on the server. Keep web origin protections in place. |

**Proposed layout.** Introduce `src/platform/` for adapters and `src/services/` for shared contracts as needed. Place the Tauri project in `src-tauri/`. Keep reusable Kotlin code in a local Tauri mobile plugin. Document how to reproduce any required Android project customization. Ensure routine regeneration cannot erase native behavior.

**Startup.** Select the platform adapter, open and migrate storage, hydrate the store, then allow edits and optional network work. Suppress empty initial writes during hydration. On failure offer retry and recovery while preserving the original data. Keep Tauri commands accessible only to trusted bundled code. Open external guides in the browser.

**Interaction.** Start with Home, Characters, Planner, Inventory and More. Put Weapons, Builds, Achievements, History and Settings under More. Back dismisses the top sheet or dialog before navigating. Test tap alternatives for hover actions, screen-reader labels, enlarged text and numeric keyboards. Retain accessible bulk editing.

## 4. Data ownership and recovery

| Data | Proposed handling |
| --- | --- |
| Roster, weapon instances and links, inventory, achievements, region and display timezone | Preserve backup v1 compatibility. Validate stable IDs and relationships before import. |
| Goals and manual resin reference values | Add explicit coverage to the next portable schema. Preserve existing values when older files omit them. Include the observation timestamp for estimates. |
| Activity History | Keep the existing independent export and import workflow. State this clearly during migration. |
| Widget preferences, granted permissions, device identity, sync cursor and cache | Device-local. Do not activate cloud writes or developer mode from imported settings. |
| Account sessions | Protect sensitive values using Keystore-backed encryption. Exclude from exports, automatic device backups, logs, diagnostics and widget data. |
| Images and downloadable catalogs | Disposable cache and separately managed offline packs. Clearing them must preserve all player records. |

**Transfer from the website.** Treat the phone as a fresh installation. Offer file import or an explicit cloud restore preview. Show included, missing and conflicting sections. Save a recovery snapshot before replacement. Apply accepted changes in one transaction. Recognize GOOD, Toolkit backup and Activity History as distinct formats. Test transfers in both directions with synthetic fixtures.

**Separate version numbers.** Maintain independent versions for the application, SQLite schema, portable backups and resource manifests. A new backup schema needs matching frontend and backend validators. Preserve the v1 reader and reject unsupported newer formats without mutating records.

### Cross-device conflict rule

Keep Android automatic cloud uploads off through TT-A7. Drive backups provide recovery today. Enabling automatic cross-device writes at TT-A8 requires the following behavior.

1. Bind the local profile to the selected cloud account explicitly. Fetch remote metadata before proposing upload or restore.
2. Track a base revision and local changes per profile. When both versions changed, preserve both and show a comparison. Never decide solely by the device clock.
3. Require an atomic conditional write at the authoritative store or a proven equivalent. A read followed by an unconditional write leaves a race. Include a retry identifier and return a conflict when the base revision is stale.
4. Test legacy web clients that can still overwrite the old automatic file. Isolate the new revisioned data from those writes or migrate every writer safely. Retain old backups for recovery.
5. If safe concurrency remains unproven, ship manual transfer and restore previews only. Clearly label the limitation and defer automatic sync.

**Required race test.** Start two clients at revision 10. The PC changes inventory and saves revision 11. The offline phone edits a weapon against revision 10. Reconnect and verify the PC edit survives, the phone edit remains recoverable and a retry produces no duplicate. Repeat with simultaneous writes, expired sessions and a disconnect mid-upload.

## 5. Native services

### Accounts and network

- Start in local mode. Render usable screens with no network, account, notification permission or backend. Avoid repeated login prompts after failure.
- Use system browser authorization or a supported native authorization flow for Google. For a browser handoff, validate state and bind a single-use, short-lived exchange code to the initiating app session with PKCE. Verify the HTTPS App Link and signing association. Reject wrong hosts, replay, mismatched state and expired codes. Keep credentials out of URLs.
- Keep HoYoLAB optional and read-only toward the game. Preserve the import preview. Disconnect clears the relevant session, scheduled work and private widget content while preserving the player’s imported local records.
- Proposed defaults are manual refresh and local reminders. Offer opt-in background refresh with network constraints, unique work, backoff and last-success time. Stop retries on revoked credentials. Keep cloud auto-backup and HoYoLAB refresh as independent controls.

### Reminders and widgets

Use one locally scheduled reminder for the next selected threshold. Recompute after resin changes, a fresh observation, a schedule change or reboot. Apply region-specific reset rules separately from the phone’s display timezone. Suppress duplicates and cancel obsolete work. Ordinary reminders may be delayed by Android power management.

Store a versioned, minimal widget snapshot after committed changes. Show the estimate, observation time and a stale or disconnected state. Periodic WorkManager requests have a 15-minute minimum interval and widget updatePeriodMillis has a 30-minute minimum. Neither guarantees precise delivery. Refresh on relevant events and offer manual refresh. Test closing the UI separately from force-stopping the package.

### Resources and application updates

- Bundle essential interface assets, allowed game data and fallbacks. Cache images on demand. Show optional pack size and available space. Pin downloaded packs separately from the evictable cache.
- Validate resource origin, schema, compatibility, size and integrity before activating a staged download. Keep the previous valid set until activation succeeds. Accept data and assets only. Block executable scripts and paths outside the resource directory.
- Check the designated GitHub repository’s stable releases. Show version, size and release notes. Let the user decline. Prefer a user-initiated browser download and Android installer handoff for the first release. If downloading internally, verify package identity, expected signer, integrity and increasing version code before handing off. Never silently install or request blanket file access.
- Keep signing keys outside Git and logs. Back up the release key securely. Test upgrades with a separate test signing identity. Check applicable Android developer verification and distribution requirements before public rollout.

## 6. Delivery phases and acceptance tests

Each row defines a deliverable and observable evidence. Retain the agreed phase IDs. Do not infer that completing one phase authorizes publication.

| Phase | Deliverable | Evidence needed to close the phase |
| --- | --- | --- |
| TT-A0 | Architecture and compatibility audit | Record the baseline commit, applicable repository rules, web checks, device and tool versions, unresolved dependencies and package identity proposal. This document covers the design and static review only. |
| TT-A1 | Android foundation | Install a debug APK with bundled Vite output. Stop Vite, turn on airplane mode, cold-launch Dashboard and Planner and open a lazy route. Demonstrate Back behavior and an unchanged web build. |
| TT-A2 | Native feasibility | Invoke a narrow Rust command and a Kotlin test operation. Schedule one test reminder and display a synthetic widget after closing the UI. Verify denial, retry, cancellation and stale display. Record actual device results. |
| TT-A3 | Platform adapters | Test matching web and Android service contracts. Show that browser builds omit native dependencies at runtime and local-only startup makes no account calls. |
| TT-A4 | Mobile interface | On a small screen edit a character, assign a weapon, find a build and change inventory without clipped controls. Verify tablet layout, keyboard, Back and existing desktop URLs. |
| TT-A5 | SQLite and migrations | Save offline edits, kill the process, relaunch and verify IDs and totals. Interrupt a migration and recover. Simulate storage exhaustion. No silent reset. |
| TT-A6 | Asset manager | Test offline first launch, cache hit, interrupted download, low storage, incompatible manifest, rollback and safe cache clearing. |
| TT-A7 | Account integrations | Connect each service independently with a test account. Verify cancellation, session expiry, logout and invalid callbacks. No automatic cloud replacement or upload. |
| TT-A8 | Cross-device safety | Pass the race test, legacy writer test, account switch, retries and restore with goals-only or achievements-only local progress. Report automatic sync as deferred if any protection remains unverified. |
| TT-A9 | Production reminders | Verify one alert per threshold, permission denial, reboot, region switch, stale-data handling and rescheduling after spending resin. |
| TT-A10 | Production widgets | Verify resin and Today views with the UI closed, resizing, tap navigation, stale labels, account disconnect and removal of the final widget. |
| TT-A11 | Native file handling | Round-trip supported Toolkit fields between web and Android, preserve separate history and preview GOOD imports. Reject malformed, oversized and unsupported files. Cancel without writes. |
| TT-A12 | Performance, privacy and reliability | Record repeatable benchmarks, check permission prompts and logs, run upgrade and rollback scenarios, and reconcile third-party credits with every bundled or downloadable resource. |
| TT-A13 | Distribution and update check | Produce a signed release candidate. Test upgrade from an older build with player records intact, decline, offline failure, invalid signer and downgrade. Prepare GitHub release notes and installation instructions. Publish only on release authorization. |
| TT-A14+ | Post-stable research | Evaluate a user-controlled overlay and offline OCR of selected screenshots separately. Review permission, accessibility, privacy, battery and game rules first. Exclude game process access and automated gameplay. |

### Performance evidence

Treat the original targets as hypotheses. Use an ARM64 release build on the Redmi Note 11 Pro+ 5G. Record OS and WebView versions, build ID, dataset, network and cache state. Compare at least ten cold and ten warm launches and report median and slowest time to a usable screen. Record download, installed and optional pack sizes separately.

| Target | Measurement |
| --- | --- |
| ARM64 APK under 25 MB | Measure the signed split APK before optional downloads |
| Cold launch under 2 s and warm launch under 500 ms | Measure to a usable Dashboard with data loaded. Report offline and online runs separately |
| Smooth 60 FPS interaction | Record frame timing and missed frames while scrolling a large inventory and editing the roster on a 60 Hz display |
| Quiet idle behavior | Measure background network and wakeups with sync disabled and repeat with it enabled. Investigate unexpected traffic |

## 7. Implementation handoff

**Next work item · TT-A0 verification.** Run the baseline in a real checkout before introducing Tauri. Scope the first change to Android foundation after baseline findings are recorded. Leave production account behavior, game data, web deployment and release configuration unchanged during the prototype.

1. Read the current repository instructions and inspect the working tree. Preserve unrelated work. For any Achievements-specific work, follow [AGENTS.md](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/AGENTS.md), including reading the complete `IMPLEMENTATION.md` before inspecting that feature and following its phase restrictions.
2. Compare the current commit with the baseline. Review the package scripts, frontend entry, lazy asset paths, service calls and deployment assumptions that changed. Record pre-existing failures separately.
3. In a clean development checkout with dependencies installed, run the following PowerShell checks from the repository root. Use `npm ci` in a fresh checkout if needed.

```powershell
git status --short --branch
git rev-parse HEAD
node --version
npm --version
npm run validate:hoyolab
npm run typecheck
npm run lint
npm run test:run -- --maxWorkers=2
npm run build
```

4. Inventory the Windows host toolchain with the commands below. Check Android Studio, SDK platform and build tools, NDK, CMake, Java, Windows C++ build tools and USB debugging against current Tauri requirements. Record missing tools as setup work. Redact device serials from shared reports.

```powershell
rustc --version
cargo --version
rustup target list --installed
java -version
Get-Item Env:JAVA_HOME, Env:ANDROID_HOME, Env:NDK_HOME -ErrorAction SilentlyContinue
adb devices -l
```

5. Before release signing, settle the permanent application ID, minimum Android version, supported ABIs, release-key custody, verified link host and OAuth configuration. Use a distinct debug identity. No production secrets are needed to demonstrate TT-A1 or TT-A2.
6. For native changes add formatting, lint and unit checks for the relevant Rust crates, Kotlin tests, APK build and physical-device smoke tests. For backend changes test session and backup contracts. Run relevant web checks after shared changes. Report commands and outcomes, skipped checks, known failures, files changed and the next phase. Keep credentials and real backups out of test fixtures.

## 8. Engineering references

- Tauri 2 · [Prerequisites](https://v2.tauri.app/start/prerequisites/) · [Vite configuration](https://v2.tauri.app/start/frontend/vite/) · [CLI](https://v2.tauri.app/reference/cli/) · [Kotlin plugins](https://v2.tauri.app/develop/plugins/develop-mobile/) · [Capabilities](https://v2.tauri.app/security/capabilities/)
- Identity · [Google OAuth policies](https://developers.google.com/identity/protocols/oauth2/policies) · [Android App Links](https://developer.android.com/training/app-links/about) · [Android Keystore](https://developer.android.com/privacy-and-security/keystore)
- Android behavior · [WorkManager scheduling](https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started/define-work) · [Widget refresh](https://developer.android.com/develop/ui/views/appwidgets/advanced) · [Alarm scheduling](https://developer.android.com/develop/background-work/services/alarms/schedule) · [Notification permission](https://developer.android.com/develop/ui/views/notifications/notification-permission) · [System document picker](https://developer.android.com/training/data-storage/shared/documents-files)
- Release review · [App signing](https://developer.android.com/studio/publish/app-signing) · [Android developer verification](https://developer.android.com/developer-verification) · [Third-party content notice](https://github.com/ItsCryp7iC/travelers-toolkit/blob/d97d18a/THIRD_PARTY_CONTENT.md)
