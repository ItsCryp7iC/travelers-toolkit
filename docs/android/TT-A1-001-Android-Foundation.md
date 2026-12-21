# TT-A1-001 — Android foundation

## Implementation

Branch `feat/tt-a1-001-android-foundation`, web baseline `d97d18a`.

Tauri 2 hosts the existing React/Vite frontend in an Android WebView. The Android build runs Vite in `android` mode and packages `dist-android/` inside the native application via `frontendDist: ../dist-android` in the Android-specific Tauri configuration. The original TT-A1 foundation used a shared `dist/` directory; the focused correction isolates both outputs. Browser development and production continue to use `dist/`, their existing modes, URL routes and `/api` development proxy. Android development retains physical-device HMR and has no API proxy. Both output paths are ignored by Git and ESLint.

Android mode skips startup account session probes, disables Google authentication, HoYoLAB connections, automatic cloud writes and the interactive automatic restore. The existing Zustand/browser storage remains the prototype's local persistence. Android system backup is disabled. The native Rust entry point exposes no application commands or plugins. The app manifest declares internet access for remote images and development. The merged manifest additionally includes `ACCESS_LOCAL_NETWORK` from Tauri and an AndroidX signature-level dynamic-receiver permission.

## Dependencies and configuration

| Component | Version/configuration |
| --- | --- |
| Tauri CLI | 2.13.1 (local npm dev dependency) |
| Tauri Rust crate | 2.13.1 |
| Tauri build crate | 2.8.1 |
| Application | Traveler's Toolkit 0.1.0, version code 1 |
| Rust package | `travelers_toolkit` |
| Android namespace and base ID | `io.github.itscryp7ic.travelerstoolkit` |
| Debug ID | `io.github.itscryp7ic.travelerstoolkit.debug` |
| Minimum / compile / target SDK | 24 / 37 / 37 |
| NDK | 30.0.16248370 |
| Gradle wrapper | 9.9.2 |
| Android Gradle Plugin | 9.5.2 |
| Kotlin Gradle Plugin | 2.2.10 |
| APK ABI | ARM64-v8a (`aarch64-linux-android`) |

## Repository layout

- `src/platform/android.js` selects local-only Android behavior from the Vite build mode.
- `src-tauri/Cargo.toml`, `Cargo.lock`, `build.rs`, `src/` contain the native foundation.
- `src-tauri/tauri.conf.json` defines application metadata and bundled frontend location. `tauri.android.conf.json` sets Android-specific Vite commands.
- `src-tauri/gen/android/` contains the generated Gradle project, wrapper, Kotlin activity, app manifest, icons and resources. Track these source files so the configuration is reproducible.
- Tauri launcher assets derive from the existing `public/logo.svg` (`npm.cmd run tauri -- icon public/logo.svg --fit contain`).

Keep both npm and Cargo lockfiles. Tauri's generated per-build Gradle files, Kotlin bindings, native binary staging files, schemas, local SDK paths, Android Studio metadata, Gradle caches, Rust target files and APK/AAB outputs are ignored. Avoid regenerating the Android project over these tracked sources without reviewing the diff. Preserve the manifest backup setting and the MainActivity WebView back-navigation override. ESLint excludes generated Rust/Gradle artifacts.

## Windows development environment

Install Node.js 24.19.0, npm 11.17.0, Rust/Cargo 1.99.1, Rustup 1.29.2, the Visual Studio C++ build tools, Android Studio, Android SDK platforms `platforms;android-37.0` and `platforms;android-36`, Build Tools 36.0.0, Platform Tools, Android command-line tools and NDK 30.0.16248370. Install all four Rust Android targets with rustup. Temurin JDK 17.0.21 successfully ran Gradle and AGP; Android Studio JBR 25 is also available. Gradle automatically installed the missing `platforms;android-36` revision 2 for Tauri's Android library; the app uses SDK 37. Use the project-local shell environment if a different Java installation is needed.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:NDK_HOME = "$env:ANDROID_HOME\ndk\30.0.16248370"
# If required for Android Gradle builds only:
# $env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
# $env:Path = "$env:JAVA_HOME\bin;$env:Path"
npm.cmd ci
```

## Commands

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run android:dev
npm.cmd run android:build
# Equivalent explicit CLI commands:
npm.cmd run tauri -- android dev
npm.cmd run tauri -- android build --debug --apk --target aarch64
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
```

The development server uses port 5173 in Android mode, with `TAURI_DEV_HOST` for device access and port 1421 for HMR. The normal web server keeps Vite's existing behavior. The Android APK uses bundled files and does not require a Vite server, a production website or API credentials at runtime. In Android mode Vite removes the Google Fonts stylesheet and preconnect links in both served and built HTML; the bundled font and optional remote game images continue to work through the existing resource paths.

## Known limitations

- Toolkit JSON backup import and export are temporarily disabled on Android. Import requires preview and recovery; export requires evidence of a device round trip. GOOD import, Activity History, ordinary local edits and web Toolkit transfer remain available. Android Google Drive and HoYoLAB request boundaries, login-event effects and stale-flag UI state enforce local-only operation.

- TT-A1 retains the responsive web UI and local storage. Android UI, native storage, reminders, widgets, account flows, asset caching, native file access and release signing are later phases.
- External images and fonts can be unavailable offline. Browser-style navigation and Android Back passed the emulator smoke test. TT-A1-002 physical-device functional acceptance subsequently passed; detailed release performance, layout insets and accessibility remain to be benchmarked.
- Android local data is isolated from browser data. Use synthetic records in the prototype.
- The debug build is signed by Gradle's debug key and permits cleartext development traffic. No release signing credentials are required.

## Physical device checklist (TT-A1-002 passed)

- Confirm the installed package is the debug ID and the target is the ARM64 Redmi Note 11 Pro+ 5G (Android 13/API 33).
- Stop the development server. Install the debug APK, enable airplane mode, and cold-launch.
- Open Dashboard, Characters, Weapons, Planner, Inventory, Character Builds and Settings via the existing navigation.
- Confirm remote image failures do not block rendering and all local routes load their bundled chunks.
- Navigate backward using Android Back, then relaunch. Check there are no account probes, automatic restores or uploads.
- Create a synthetic local edit and check that it survives an app restart. Record WebView version, device OS, APK size and any log errors.

## Validation results

| Check | Outcome |
| --- | --- |
| `npm.cmd run validate:hoyolab` | Passed, 0 integrity violations |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd run lint` | Passed, 0 errors, 137 existing warnings |
| `npm.cmd run test:run -- --maxWorkers=2` | Passed, 122/122 files and 2202/2202 tests (193.41 s). The initial concurrent run had six timeouts; the isolated rerun passed all tests. |
| `npm.cmd run build` | Passed; existing large-chunk warning and Vite plugin timing advisory |
| `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check` | Passed |
| `npm.cmd run android:build` | Passed; ARM64 Rust compilation, Gradle/Kotlin and APK packaging succeeded |
| `aapt dump badging` | Debug package ID, version 0.1.0/code 1, min SDK 24 and target SDK 37, ARM64-v8a only |
| `apksigner verify --verbose` | Passed, one signer, APK Signature Scheme v2 |
| APK ZIP and ELF inspection | Archive integrity passed, only native library is `lib/arm64-v8a/libtravelers_toolkit_lib.so`, ELF64 AArch64 (machine 183) |

New native build warnings originate from the Tauri/AGP legacy DSL, deprecated Kotlin/Android APIs in generated code, and Windows symlink permission fallback to copying native binaries. The icon generator also warned about a malformed system font. No new web ESLint warnings were introduced. `npm audit --package-lock-only --json` compared with the baseline lockfile reports the same 13 advisories (8 moderate, 3 high, 2 critical) affecting the same packages; the Tauri dependency introduces no additional npm audit findings. The successful Vitest run printed existing jsdom navigation/scroll implementation notices. The debug APK retains native debug symbols, so its size is expected to exceed the later release APK target.

### Historical TT-A1-001 APK artifact

The measurements below describe the original debug artifact. Its exact bytes are preserved at `%TEMP%\TT-A1-foundation-corrections\benchmark-debug.apk`; the Gradle output path now holds the corrected build recorded below.

`src-tauri\gen\android\app\build\outputs\apk\universal\debug\app-universal-debug.apk`

- Size: 132,760,396 bytes (126.61 MiB).
- SHA-256: `E660C93C6C5E3399DA9CC2C5AECBA67BDB096D8782FC53269CA69E7937B37F42`.
- APK native architecture: ARM64-v8a only. Gradle labels the output `universalDebug`, but no other ABI is packaged.
- Confirmed embedded `index.html` and all six requested lazy route chunk keys in the compiled ARM64 library. Database Builder is omitted from the Android production bundle.

### Emulator smoke test

Used the existing Android API 37 x86_64 emulator with ARM64 translation support in read-only mode. Android System WebView was 145.0.7632.218. Enabled airplane mode and disabled Wi-Fi, installed the final signed ARM64 APK, and cold-launched the bundled UI. Debug WebView inspection confirmed `http://tauri.localhost/` and the following rendered routes: Dashboard, Characters (My Roster), Weapons (My Armory), Character Builds, Planner, Inventory and Settings. All six lazy route chunks loaded from the packaged local origin. Auto-backup, Google sync and HoYoLAB sign-in controls were disabled. The observed route sequence and reload generated zero local API requests and zero JavaScript exceptions; Android Back returned from Settings to Inventory. The emulator was shut down after testing. No physical-device APK installation or runtime test was performed during TT-A1-001.

### Subsequent physical-device acceptance (TT-A1-002)

User-supplied acceptance evidence records a successful offline smoke test and local data persistence on the Redmi Note 11 Pro+ 5G (Android 13/API 33, ARM64, WebView 159.0.8154.107). The debug APK measured 126.61 MiB. Cold launch TotalTime was 1762 ms and WaitTime 1793 ms; app process PSS was 229209 KB and RSS 344840 KB. Graphics PSS was 74484 KB, native heap PSS 32680 KB and Java heap PSS 17392 KB. See [TT-A1-003](TT-A1-003-APK-Size-And-Release-Benchmark.md) for the size analysis and release benchmark plan.

## Focused foundation correction pass ? validation and rebuilt artifacts

This correction retains the original TT-A1 application, dependencies, persistence, calculations and Android project source. The earlier TT-A1-002 device acceptance and TT-A1-003 size benchmark refer to the original artifacts. The corrected APKs have not been installed or smoke-tested on any device.

### Changes and temporary constraints

- Web Vite output `dist/`; Android Vite output `dist-android/`, with Android Tauri `frontendDist: ../dist-android`. The Android dev server retains `TAURI_DEV_HOST`, strict port 5173 and WebSocket HMR on 1421. The `/api` proxy is web-only. Vite watches neither build output nor native artifacts. Both output directories are ignored by Git/ESLint.
- Google Fonts stylesheet and preconnect links are removed by the Android Vite HTML transform for development and build. Web HTML, the packaged WOFF2 font and optional game images retain existing behavior.
- Toolkit JSON backup controls and click/change handlers are disabled only in Android mode. No verified physical-device Toolkit export round trip was found in prior acceptance evidence. Import is deferred until preview/recovery, export until tested round-trip support. GOOD, Activity History and ordinary local edits remain usable.
- Drive calls reject before fetch; notes/session calls reject or return unavailable; HoYoLAB login, cookie and preview modals do not initiate account actions, including when directly mounted. Direct remote plan application is blocked. Android login/auto-backup events and stale account flags cannot start requests, schedule cloud backups, report account success or overwrite local records. Web request contracts and login-event behavior are retained. No native privileges or commands were added.

### Commands and verification results

| Check | Result |
| --- | --- |
| Focused regression (`npm.cmd run test:run -- src/platform/androidIsolation.test.jsx src/pages/Settings.test.jsx src/layouts/AppLayout.test.jsx src/store/slices/syncSlice.test.js src/utils/googleAuthHelper.test.js src/components/hoyolab/HoyoLoginModal.test.jsx src/components/HoyolabSyncPreviewModal.test.jsx --maxWorkers=2`) | 7 files, 129 tests passed; 7 new targeted cases (Android direct requests, stale flags, login events with populated/empty records, disabled file controls and unchanged local data, direct modals, web service and file-transfer positive controls). |
| `npm.cmd run validate:hoyolab` | Passed, 0 integrity violations |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd run lint` | Passed, 0 errors and 137 baseline warnings |
| `npm.cmd run test:run -- --maxWorkers=2` | Passed, 123/123 files and 2209/2209 tests (415.61 s) |
| `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check` | Passed |
| `npm.cmd run build` (twice) | Both passed |
| `npm.cmd run android:build` | Passed |
| `npm.cmd run tauri -- android build --apk --target aarch64` | Passed, unsigned |
| Local dev inspection | Web /api retained; Android proxy absent; dev HTML excludes Google Fonts links, bundled font and Vite client retained; Vite HMR WebSocket connected on 1421 using loopback host. The server was closed and the probe process stopped after dependency optimizer cleanup lingered. Physical-device HMR remains untested. |
| APK archive, ELF and package metadata | Both valid ZIPs, ARM64-v8a ELF64 AArch64 only, expected IDs, version 0.1.0/code 1, min API 24, target API 37 |
| Git diff whitespace check | Passed |

Known warnings remain at baseline: 137 ESLint warnings, expected jsdom navigation/scroll notices, Vite large chunk/timing warnings and Windows native library symlink fallback. The unsigned release signature check reports missing META-INF/MANIFEST.MF as expected; release zipalign passed. No release signing, phone installation, staging, commit, deployment or Android project regeneration occurred.

### Output isolation evidence

SHA-256 inventories of relative file paths were recorded outside the repository in `%TEMP%\TT-A1-foundation-corrections`. All 54 web paths/hashes matched after debug and release builds without rebuilding web. The 51 Android paths/hashes matched between Android debug and release builds. A second web build reproduced all 54 original web paths/hashes and left all 51 Android output paths/hashes intact. Both snapshots also matched after the local development probe. `git check-ignore dist-android/index.html` confirmed the new output is ignored.

Both APKs contain the effective Tauri config with `../dist-android`, the empty capabilities array, no plugins and the existing mobile entry point. Exact Brotli payload matching against the Android output found all 51 logical files (50 unique payloads), including `index.html`, local font, main Dashboard code and Characters, Weapons, Planner, Inventory, Character Builds and Settings lazy chunks. Android HTML has neither Google Fonts domain; executable Database Builder chunk and write-file script marker are absent from Android payload (web retains them). Settings and Changelog may retain textual labels/history.

### Corrected rebuilt APKs (separate from historical benchmark)

| Artifact | Bytes | SHA-256 | Signing |
| --- | --- | --- | --- |
| Debug | 132,760,396 (126.61 MiB) | `BBAD3ABBF614C04F581DD04235A685170CCE314697DA96345537150BF755B0E2` | v2 verified |
| Release | 12,109,977 (11.55 MiB) | `2D8C1AB19021A1A579197DBD5D69E251B2824757CE8BF0DF3368E3D4833483DD` | Unsigned; alignment passed |

- Debug output: `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`, application ID `io.github.itscryp7ic.travelerstoolkit.debug`.
- Release output: `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk`, application ID `io.github.itscryp7ic.travelerstoolkit`.
- Original benchmark artifacts preserved outside the build output as `benchmark-debug.apk` and `benchmark-release-unsigned.apk` in the evidence directory above. Their SHA-256 values remain `E660C93C6C5E3399DA9CC2C5AECBA67BDB096D8782FC53269CA69E7937B37F42` and `993CF467BFA402FBFDD9453218F51CDC4DCDC1F14C903EDE7901C90F2263F6FB`.

### Remaining physical-device acceptance

When authorized, install the corrected debug APK on the Redmi Note 11 Pro+ 5G and verify offline cold startup, lazy navigation/Back, local edits surviving restart, disabled Toolkit file import/export, GOOD and Activity History, account controls and absence of account requests, offline bundled font, and optional image fallbacks. Verify physical-device dev HMR separately. Release signing and release performance benchmarks remain separate work.
