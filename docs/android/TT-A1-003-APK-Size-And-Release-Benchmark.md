# TT-A1-003 — Android APK size analysis and release benchmark

Branch `feat/tt-a1-001-android-foundation`, HEAD `d97d18a`. Investigation only. The TT-A1-001 working tree and existing build configuration have been preserved.

> Historical benchmark: the original debug and release APKs are preserved in `%TEMP%\TT-A1-foundation-corrections` as `benchmark-debug.apk` and `benchmark-release-unsigned.apk`. Gradle output paths now contain the later corrected foundation artifacts. See [TT-A1-001 correction results](TT-A1-001-Android-Foundation.md#focused-foundation-correction-pass--validation-and-rebuilt-artifacts) for the new hashes and validation evidence. The measurements below remain historical.

## Executive summary

The default ARM64 release build succeeded with an unsigned APK of **12,122,653 B (11.56 MiB)**. Compared with the accepted debug APK (132,760,396 B (126.61 MiB)), this is a reduction of 120,637,743 B (115.05 MiB) (90.87%). The unsigned artifact is below both 25,000,000 bytes and 25 MiB. Signed release measurement remains a later acceptance item.

The debug APK stores its 125,446,296 B (119.63 MiB) native library without ZIP compression. DWARF sections account for 102,944,555 bytes, and static symbol/string tables add 9,674,307 bytes. Combined, these consume 84.83% of the entire debug APK. The release excludes DWARF but retains 3,595,363 bytes of static symbols and strings. The frontend is present in both, with identical decoded content and smaller release Brotli payloads. No production configuration changes were needed.

## TT-A1-002 physical-device acceptance (prior evidence supplied by user)

| Measurement | Accepted debug result |
| --- | --- |
| Device | Redmi Note 11 Pro+ 5G, Android 13/API 33, ARM64 |
| WebView | 159.0.8154.107 |
| Functional acceptance | Passed, including offline launch and data persistence |
| Cold launch TotalTime / WaitTime | 1762 ms / 1793 ms |
| App process PSS / RSS | 229209 KB / 344840 KB |
| Graphics PSS | 74484 KB |
| Native heap PSS | 32680 KB |
| Java heap PSS | 17392 KB |

These are prior host-process measurements, provided as acceptance evidence. TT-A1-003 did not install, uninstall, run, or benchmark anything on the phone.

## Artifacts and manifest verification

- Debug original: `src-tauri\gen\android\app\build\outputs\apk\universal\debug\app-universal-debug.apk`.
- Verified duplicate saved before any build: `%TEMP%\tt-a1-003-benchmark\preserved-debug.apk`.
- Release: `src-tauri\gen\android\app\build\outputs\apk\universal\release\app-universal-release-unsigned.apk`.
- Debug SHA-256: `E660C93C6C5E3399DA9CC2C5AECBA67BDB096D8782FC53269CA69E7937B37F42` (matches expected; original rehashed after release build).
- Release SHA-256: `993CF467BFA402FBFDD9453218F51CDC4DCDC1F14C903EDE7901C90F2263F6FB`.

| Property | Debug | Release |
| --- | --- | --- |
| APK bytes | 132,760,396 B (126.61 MiB) | 12,122,653 B (11.56 MiB) |
| Application ID | `io.github.itscryp7ic.travelerstoolkit.debug` | `io.github.itscryp7ic.travelerstoolkit` |
| Version name / code | 0.1.0 / 1 | 0.1.0 / 1 |
| Min / compile / target SDK | 24 / 37 / 37 | 24 / 37 / 37 |
| ABI directory | `lib/arm64-v8a/` | `lib/arm64-v8a/` |
| ELF architecture | ELF64 AArch64 (183) | ELF64 AArch64 (183) |
| Manifest debuggable | true | absent (default false) |
| Cleartext traffic | true | false |
| Signing | v2 verified, 1 signer | Unsigned; apksigner reports missing META-INF/MANIFEST.MF |
| ZIP integrity | Passed | Passed |
| Frontend embedded | 51 asset keys matched | 51 keys matched |
| Native library | `libtravelers_toolkit_lib.so` | `libtravelers_toolkit_lib.so` |

Release `zipalign -c -P 16 4` passed. Native compilation took 4m 38s and the second Gradle-triggered Cargo invocation took 2.20s; these are build times, separate from runtime launch measurements. Gradle generated an unsigned APK successfully (CLI exit 0). The artifact can be measured and inspected; installation requires signing. No keystore was created. The additional `.dm` baseline-profile outputs beside the release APK are separate artifacts.

## APK composition

All table values below are exact bytes. Compressed refers to ZIP entry payload size, uncompressed to ZIP entry contents. The final APK also includes headers, the central directory, alignment padding and (debug only) signature overhead. Embedded frontend resources are a subset of the native library, counted only once. The adjusted decoded frontend sizes are reported separately.

| Component | Debug ZIP | Debug raw | Entries | Release ZIP | Release raw | Entries |
| --- | --- | --- | --- | --- | --- | --- |
| Native libraries | 125,446,296 | 125,446,296 | 1 | 10,382,816 | 10,382,816 | 1 |
| DEX | 5,515,805 | 13,528,660 | 8 | 695,000 | 1,470,200 | 1 |
| Android resources | 1,575,742 | 1,862,018 | 848 | 922,210 | 1,127,191 | 607 |
| Manifest | 1,919 | 6,772 | 1 | 1,853 | 6,504 | 1 |
| ZIP assets | 1,295 | 2,619 | 1 | 3,055 | 4,428 | 3 |
| META-INF | 13,236 | 35,352 | 60 | 13,063 | 35,165 | 59 |
| Other | 12,830 | 52,853 | 9 | 13,114 | 53,481 | 10 |
| ZIP payload total | 132,567,123 | 140,934,570 | 928 | 12,031,111 | 13,079,785 | 682 |
| Container overhead | 193,273 | — | — | 91,542 | — | — |
| Final APK | 132,760,396 | — | — | 12,122,653 | — | — |

Native library and compiled resource table use ZIP STORE (method 0); DEX, manifest and metadata generally use DEFLATE (method 8). Both manifests set `extractNativeLibs=false`. Native code is available for loading directly from the APK. ZIP-entry uncompressed totals do not represent installed disk consumption or decoded runtime allocations.

### DEX and resources

| DEX | Debug ZIP | Debug raw | Release ZIP | Release raw |
| --- | --- | --- | --- | --- |
| classes.dex | 4,198,800 | 9,953,524 | 695,000 | 1,470,200 |
| classes2.dex | 14,320 | 29,008 | 0 | 0 |
| classes3.dex | 1,413 | 3,116 | 0 | 0 |
| classes4.dex | 30,184 | 68,884 | 0 | 0 |
| classes5.dex | 123,817 | 488,816 | 0 | 0 |
| classes6.dex | 33,475 | 75,100 | 0 | 0 |
| classes7.dex | 32,886 | 129,304 | 0 | 0 |
| classes8.dex | 1,080,910 | 2,780,908 | 0 | 0 |

Android compiled `resources.arsc` shrinks from 1,036,608 bytes to 541,980 bytes (stored). Debug has 217 native PNG/WebP/JPEG entries totaling 329,578 bytes, including 15 launcher PNGs totaling 239,305 bytes. Release has 160 raster entries totaling 235,143 bytes, some with optimized resource names. All measured raster ZIP entries are stored. No standalone Android font file is packaged; the frontend font is inside the ELF. The app asset `tauri.conf.json` is 2,619 raw bytes in both APKs (1,295 debug / 1,246 release ZIP). Release additionally contains `assets/dexopt/baseline.prof` (1,569 B) and `.profm` (240 B). META-INF consists primarily of licenses, AndroidX/Kotlin version metadata and dependency records. Other entries include Kotlin built-ins, `DebugProbesKt.bin` (777 ZIP / 1,728 raw in both builds), plus release Kotlin tooling metadata (284 ZIP / 628 raw).

### Largest 25 entries by compressed size

#### Debug

| Rank | Entry | ZIP bytes | Raw bytes |
| --- | --- | --- | --- |
| 1 | `lib/arm64-v8a/libtravelers_toolkit_lib.so` | 125,446,296 | 125,446,296 |
| 2 | `classes.dex` | 4,198,800 | 9,953,524 |
| 3 | `classes8.dex` | 1,080,910 | 2,780,908 |
| 4 | `resources.arsc` | 1,036,608 | 1,036,608 |
| 5 | `classes5.dex` | 123,817 | 488,816 |
| 6 | `res/mipmap-xxxhdpi-v4/ic_launcher_foreground.png` | 35,798 | 35,798 |
| 7 | `classes6.dex` | 33,475 | 75,100 |
| 8 | `classes7.dex` | 32,886 | 129,304 |
| 9 | `res/mipmap-xxxhdpi-v4/ic_launcher_round.png` | 30,277 | 30,277 |
| 10 | `classes4.dex` | 30,184 | 68,884 |
| 11 | `res/mipmap-xxxhdpi-v4/ic_launcher.png` | 27,374 | 27,374 |
| 12 | `res/mipmap-xxhdpi-v4/ic_launcher_foreground.png` | 26,034 | 26,034 |
| 13 | `res/mipmap-xxhdpi-v4/ic_launcher_round.png` | 20,563 | 20,563 |
| 14 | `res/mipmap-xxhdpi-v4/ic_launcher.png` | 18,413 | 18,413 |
| 15 | `res/mipmap-xhdpi-v4/ic_launcher_foreground.png` | 16,912 | 16,912 |
| 16 | `classes2.dex` | 14,320 | 29,008 |
| 17 | `res/mipmap-hdpi-v4/ic_launcher_foreground.png` | 12,428 | 12,428 |
| 18 | `res/mipmap-xhdpi-v4/ic_launcher_round.png` | 11,505 | 11,505 |
| 19 | `res/mipmap-xhdpi-v4/ic_launcher.png` | 10,310 | 10,310 |
| 20 | `res/mipmap-mdpi-v4/ic_launcher_foreground.png` | 8,000 | 8,000 |
| 21 | `res/mipmap-hdpi-v4/ic_launcher_round.png` | 7,429 | 7,429 |
| 22 | `res/mipmap-hdpi-v4/ic_launcher.png` | 6,679 | 6,679 |
| 23 | `kotlin/kotlin.kotlin_builtins` | 5,342 | 29,399 |
| 24 | `res/mipmap-mdpi-v4/ic_launcher_round.png` | 3,973 | 3,973 |
| 25 | `META-INF/FastDoubleParser-LICENSE` | 3,949 | 11,358 |

#### Release

| Rank | Entry | ZIP bytes | Raw bytes |
| --- | --- | --- | --- |
| 1 | `lib/arm64-v8a/libtravelers_toolkit_lib.so` | 10,382,816 | 10,382,816 |
| 2 | `classes.dex` | 695,000 | 1,470,200 |
| 3 | `resources.arsc` | 541,980 | 541,980 |
| 4 | `res/as.png` | 35,798 | 35,798 |
| 5 | `res/o-.png` | 27,374 | 27,374 |
| 6 | `res/Lf.png` | 26,034 | 26,034 |
| 7 | `res/RJ.png` | 18,413 | 18,413 |
| 8 | `res/Em.png` | 16,912 | 16,912 |
| 9 | `res/zr.png` | 12,428 | 12,428 |
| 10 | `res/FS.png` | 10,310 | 10,310 |
| 11 | `res/QZ.png` | 8,000 | 8,000 |
| 12 | `res/yn.png` | 6,601 | 6,601 |
| 13 | `kotlin/kotlin.kotlin_builtins` | 5,342 | 29,399 |
| 14 | `META-INF/FastDoubleParser-LICENSE` | 3,949 | 11,358 |
| 15 | `META-INF/androidx/annotation/annotation/LICENSE.txt` | 3,563 | 10,175 |
| 16 | `META-INF/androidx/lifecycle/lifecycle-common/LICENSE.txt` | 3,563 | 10,175 |
| 17 | `res/9w.png` | 3,499 | 3,499 |
| 18 | `res/qD.9.png` | 2,834 | 2,834 |
| 19 | `res/MF.9.png` | 2,816 | 2,816 |
| 20 | `res/NA.9.png` | 2,505 | 2,505 |
| 21 | `res/zV.9.png` | 2,463 | 2,463 |
| 22 | `res/1I.9.png` | 2,305 | 2,305 |
| 23 | `AndroidManifest.xml` | 1,853 | 6,504 |
| 24 | `kotlin/collections/collections.kotlin_builtins` | 1,834 | 8,308 |
| 25 | `res/Li.9.png` | 1,779 | 1,779 |

## Native library ELF (measured with NDK llvm-readelf and section headers)

| Section | Debug bytes | Release bytes |
| --- | --- | --- |
| `.text` | 7,763,328 | 3,612,288 |
| `.rodata` | 1,749,888 | 1,425,728 |
| `.data` | 4,424 | 4,408 |
| `.debug_info` | 43,760,359 | 0 |
| `.debug_str` | 40,512,873 | 0 |
| `.debug_line` | 9,216,074 | 0 |
| `.debug_abbrev` | 494,111 | 0 |
| `.debug_aranges` | 1,402,672 | 0 |
| `.debug_ranges` | 6,270,432 | 0 |
| `.debug_loc` | 1,288,034 | 0 |
| `.symtab` | 2,918,232 | 1,275,960 |
| `.strtab` | 6,756,075 | 2,319,403 |
| `.dynsym` | 2,520 | 2,496 |
| `.dynstr` | 2,542 | 2,520 |
| `.eh_frame` | 1,407,708 | 500,604 |
| `.gcc_except_table` | 515,420 | 398,272 |
| `.rela.dyn` | 562,752 | 399,936 |
| `.data.rel.ro` | 525,408 | 364,672 |
| `.bss` | 11,040 | 11,040 |
| DWARF total | 102,944,555 | 0 |
| Static symbol/string tables | 9,674,307 | 3,595,363 |
| Combined | 112,618,862 | 3,595,363 |
| ELF file | 125,446,296 | 10,382,816 |

Zero indicates absence for the named debug sections. `.bss` is NOBITS, so it occupies memory rather than file payload. ELF headers, alignment and remaining sections contribute to overall size. `.dynsym`/`.dynstr` are dynamic linking metadata and are distinct from static symbol tables. Both `.symtab` and `.strtab` remain in the release APK. The packaged release library SHA-256 matches the Cargo release output exactly (`61402CE623E876B633375BA52F2CB8F2501A0F87D2FF1B133C7870E3673FF601`), so packaging performed no effective stripping of static symbols. Debug symbols are conclusively the dominant debug APK contributor. The remaining release static tables are measurable potential optimization space, while dynamic linking requirements must be preserved.

## Frontend bundle audit

The existing web `dist` was copied before the build. After release inspection, `npm.cmd run build` succeeded and all 54 output file paths and SHA-256 hashes matched the initial web snapshot exactly. The repository dist directory therefore contains the original-equivalent web production output once again. The release hook ran `npm run build -- --mode android`, producing the Android Vite output. For each APK, I located the Tauri codegen Brotli cache and searched for exact payload bytes within the ELF `.rodata` section, decoded with Node zlib and matched SHA-256 against Android dist files. This verifies content, including lazy-loaded files, independently of filename strings.

| Type | Android files | Android dist bytes | Web files | Web dist bytes | Unique decoded bytes | Debug embedded ZIP-stored bytes | Release embedded ZIP-stored bytes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| JavaScript | 27 | 3,574,449 | 30 | 3,658,165 | 3,574,449 | 694,229 | 568,526 |
| CSS | 1 | 118,319 | 1 | 118,319 | 118,319 | 21,329 | 17,932 |
| Images | 20 | 248,930 | 20 | 248,930 | 232,166 | 221,734 | 221,745 |
| Fonts | 1 | 28,144 | 1 | 28,144 | 28,144 | 28,148 | 28,146 |
| HTML | 1 | 2,258 | 1 | 2,423 | 2,258 | 942 | 771 |
| JSON | 1 | 143 | 1 | 143 | 143 | 132 | 102 |
| Total | 51 | 3,972,243 | 54 | 4,056,124 | 3,955,479 | 966,514 | 837,222 |

Android/web output differs. Android has 51 logical files, 50 unique contents; web has 54 files. The 16,764-byte `favicon.svg` and `logo.svg` are byte-identical; Tauri shares the same content-addressed payload. Their debug compressed bytes occur only once in `.rodata`. All Android dist files match both APKs with zero unmatched files. Tauri codegen uses Brotli quality 2 for debug and 9 for release; the measured compression difference is 129,292 B, with no decoded content difference. The 837,222-byte release embedded payload is already included in the 10,382,816-byte ELF and is about 6.91% of the APK. The sole packaged font is `fonts/genshin-font.woff2` (28,144 raw B); Cinzel is referenced remotely in HTML and is not a bundled font.

### Largest Android frontend files

| File | Raw bytes | Debug Brotli | Release Brotli |
| --- | --- | --- | --- |
| `assets/builds-Dmu3pYIa.js` | 1,268,728 | 175,765 | 118,673 |
| `assets/useStore-CGBDzfXq.js` | 507,220 | 77,283 | 66,640 |
| `assets/achievementCatalog-FLeoLaA0.js` | 417,742 | 77,265 | 70,007 |
| `assets/index-BKdCA6Hg.js` | 396,402 | 111,241 | 97,053 |
| `assets/Planner-BdG9TQeR.js` | 174,490 | 40,635 | 32,867 |
| `assets/Settings-CowZYRDu.js` | 129,089 | 31,440 | 26,024 |
| `assets/Changelog-BTnfxLJw.js` | 118,903 | 36,583 | 33,244 |
| `assets/index-DrOtZt2i.css` | 118,319 | 21,329 | 17,932 |
| `assets/Characters-BwC0KOfc.js` | 90,811 | 18,486 | 15,419 |
| `bg.webp` | 71,456 | 71,461 | 71,461 |
| `assets/Weapons-tBXTMRTQ.js` | 68,418 | 14,893 | 12,581 |
| `assets/Builds-DQmNw8bt.js` | 66,358 | 15,724 | 12,722 |
| `assets/FloatingHorizontalScrollbar-Db8v8qZr.js` | 62,253 | 17,947 | 15,792 |
| `assets/character_gems-T5LLX-zq.js` | 61,581 | 12,830 | 11,808 |
| `assets/Achievements-D2LGGxvE.js` | 59,728 | 14,643 | 12,404 |

### Development content and duplicate data

- The Android build eliminates the web `DevBuilder` chunk and its executable database update tooling. The web has a separate `hoyolabIntegrity` chunk; Android retains shared runtime mapping data/helpers in other chunks where needed. The `Settings` chunk still contains disabled DB Builder labels, and Changelog contains historical references to `update_db.cjs` and maintenance. These references do not establish an executable builder in the Android package.
- Only standalone frontend JSON is `vercel.json` (143 raw B; 132 debug / 102 release embedded B), a web deployment artifact unnecessary for Android routing. Game data is compiled into JS literals: `builds.json` (2,755,576 source B) produces the 1,268,728 B builds chunk; the 417,742 B catalog chunk and 507,220 B shared store chunk also contain data. `costs.json` (279,158 source B), character/weapon/material data and mappings support offline workflows. Source JSON size is not additive to the JS chunk sizes.
- No `.map`, test/fixture files, repository documentation, npm tooling directories or standalone maintenance databases were found in the output or embedded asset keys. No sourceMappingURL marker was found in bundled JS. In-app Changelog and privacy/terms remain legitimate content. The release includes small Kotlin tooling metadata and coroutine debug probe metadata through Android dependencies.
- SHA-256 file audit found only the identical logo/favicon pair. A Babel AST scan for exact repeated array/object/string literals of 4,096 characters or larger found no duplicate large literals. This cannot prove semantic deduplication across differently encoded records; no wholesale duplicate game database was detected. All public image filenames except favicon are referenced literally by the output; favicon content is already shared. Dynamic asset references can escape literal scanning, so no other unused asset was established. No assets were removed.

## Current configuration and default release build

| Setting | Effective baseline / evidence |
| --- | --- |
| Cargo release profile | No explicit profile block. Cargo default opt-level 3, debug false, strip none, lto false (local thin LTO may apply), codegen-units 16, panic unwind, debug assertions off, overflow checks off, incremental false. |
| Cargo debug | Default dev profile: opt-level 0, full debug info, strip none, codegen-units 256, panic unwind, assertions and incremental enabled. |
| Tauri features | No explicit extra crate features in Cargo.toml. Actual release fingerprint: common-controls-v6, compression, custom-protocol, dbus, default, dynamic-acl, tauri-runtime-wry, webkit2gtk, webview2-com, wry, x11. Platform-specific features do not imply desktop libraries are packaged; ELF dependencies and ABI checked. |
| Android minification / resources | Debug explicitly isMinifyEnabled=false. Release explicit optimization.enable=true (AGP 9.5.2 enables code and resource optimization). R8 generated mapping.txt, usage.txt and resources.txt; measured one DEX and reduced resource payload. |
| Native packaging | Debug explicitly keepDebugSymbols for four ABI patterns; CLI target aarch64 limits actual APK ABI. Release has no keepDebugSymbols override. Both library entries are ZIP STORE with extractNativeLibs=false. Release packaged binary matches Cargo bytes. |
| APK compression | Default AGP entry handling; no custom compression or native packaging override. DEX compressed; images and resource table generally stored. ZIP alignment verified for release. |
| Toolchain | Tauri CLI/Rust 2.13.1, tauri-build 2.8.1, Rust/Cargo 1.99.1, Gradle 9.9.2, AGP 9.5.2, NDK 30.0.16248370, JDK 17, Vite 8.2.1. |

Sources: [Cargo profiles](https://doc.rust-lang.org/cargo/reference/profiles.html), [AGP optimization DSL](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization), local `src-tauri/Cargo.toml`, Gradle configuration, Cargo fingerprint, Tauri codegen 2.8.1 `embedded_assets.rs`, and the output files. No profile settings, dependencies, or persistent Gradle configuration were changed.

## Comparison

| Metric | Debug bytes | Release bytes | Reduction bytes | Reduction % |
| --- | --- | --- | --- | --- |
| APK total | 132,760,396 | 12,122,653 | 120,637,743 | 90.87% |
| Native library (ZIP/raw) | 125,446,296 | 10,382,816 | 115,063,480 | 91.72% |
| DWARF | 102,944,555 | 0 | 102,944,555 | 100.00% |
| Static symbols/strings | 9,674,307 | 3,595,363 | 6,078,944 | 62.84% |
| DWARF + static tables | 112,618,862 | 3,595,363 | 109,023,499 | 96.81% |
| Frontend unique decoded | 3,955,479 | 3,955,479 | 0 | 0.00% |
| Frontend embedded Brotli | 966,514 | 837,222 | 129,292 | 13.38% |
| DEX ZIP | 5,515,805 | 695,000 | 4,820,805 | 87.40% |
| DEX raw | 13,528,660 | 1,470,200 | 12,058,460 | 89.13% |
| Android resources ZIP | 1,575,742 | 922,210 | 653,532 | 41.47% |
| Android resources raw | 1,862,018 | 1,127,191 | 734,827 | 39.46% |

The release is below 25 MB by 12,877,347 bytes (decimal). Native debug symbol removal dominates. Existing R8 optimization accounts for much of the DEX and resource reduction; the smaller optimized code is another factor. APK size does not establish installed size, cold launch improvement, runtime RAM, frame pacing or battery change.

## Optimization recommendations (estimates; no implementation)

| Rank / candidate | Expected size impact | Complexity | Regression risk | Phase |
| --- | --- | --- | --- | --- |
| 1. Evaluate release static symbol stripping | Up to ~3.60 MB of current static symbol/string sections, before alignment; actual savings require A/B. Preserve symbol-bearing artifacts for crash analysis. | Low | Low–medium (symbolication/JNI needs verification) | TT-A12, verify before TT-A13 |
| 2. Benchmark Cargo size profiles, thin/fat LTO and codegen units | Potential reduction in optimized native code, currently 3.61 MB .text; magnitude unmeasured and settings interact. | Medium | Medium (startup, CPU, build times) | TT-A12 |
| 3. Audit native dependency features and R8 keep rules | Remaining 10.38 MB ELF / 0.70 MB DEX / 0.92 MB ZIP resources bound available savings; measure each change separately. | Medium–high | Medium–high (JNI/reflective access, WebView, future native plugins) | TT-A3 and TT-A12 |
| 4. Lazy/resource-pack game catalogs and cache policy | Entire builds payload is 118,673 B release; total bundled frontend only 837,222 B. Benefits for parsed memory/loading are separate hypotheses; preserve offline essentials. | High | High (offline completeness, schema/cache consistency) | TT-A6 |
| 5. Remove proven unused web metadata and maintenance-only content | vercel.json 102 B embedded; incidental labels/changelog tiny; duplicate favicon already shares payload. | Low | Low for deployment metadata; medium for shared data | TT-A3/TT-A6 |
| 6. Reassess native-library ZIP compression | May reduce download bytes but could increase extracted installed size, startup work and compatibility requirements. Unmeasured, keep direct-load baseline. | Medium | Medium | TT-A12/TT-A13 |

The under-25 MB unsigned baseline is already achieved; prioritize functional/native milestones, release smoke and controlled performance measurements before changing production settings. Evaluate final signed APK size after all required features are included.

## Commands and reproduction

Run from repository root using the existing lockfiles and toolchain; preserve the original APK and compare its hash before invoking the build. The Android build command used the default release invocation with no --debug, custom flags, or signing keys. The final web rebuild verified reproducibility of the existing web snapshot.

```powershell
git status --short --branch
npm.cmd run tauri -- android build --help
$debug = "src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk"
$release = "src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk"
Get-FileHash $debug -Algorithm SHA256
Copy-Item $debug "$env:TEMP/preserved-debug.apk"
npm.cmd run tauri -- android build --apk --target aarch64
Get-FileHash $release -Algorithm SHA256
& "$env:ANDROID_HOME/build-tools/36.0.0/aapt.exe" dump badging $release
& "$env:ANDROID_HOME/build-tools/36.0.0/aapt.exe" dump xmltree $release AndroidManifest.xml
& "$env:ANDROID_HOME/build-tools/36.0.0/apksigner.bat" verify --verbose $release
& "$env:ANDROID_HOME/build-tools/36.0.0/zipalign.exe" -c -P 16 4 $release
cargo tree --manifest-path src-tauri/Cargo.toml --locked --target aarch64-linux-android -e features -i tauri
npm.cmd run build
```

Temporary analysis directory: `%TEMP%\tt-a1-003-benchmark`. Contains preserved APK, copied web/Android dist, `apk_audit.py` (Python zipfile inventory/ELF section parsing), `frontend.mjs` (Node SHA-256/Brotli/ELF matching), JSON inventories, extracted libraries, `llvm-readelf -h -S -W` output, manifest/badging and release build log. These artifacts are outside tracked source. To repeat the exact analysis with the preserved snapshots, run the scripts against the APKs and respective `src-tauri/target/aarch64-linux-android/<profile>/build` directories. ZIP entry `compress_size` and `file_size` give separate byte counts; read ELF section headers for disk sizes and exclude NOBITS from on-disk accounting. Recheck original debug SHA-256 after all build steps.

## Known limitations and status

Release APK is unsigned and its on-device behavior has not been tested. The build reports existing large-chunk, AGP legacy DSL, generated Kotlin API deprecation and Windows symlink fallback warnings. Native and frontend source bytes were audited by file/chunk/section; exact semantic costs of individual dependencies or dead game records require linker maps and module-level analysis. APK hashes identify these measured artifacts; bit-for-bit reproduction across machines is not established. The existing TT-A1-001 code/configuration changes remain in the working tree; TT-A1-003 added this report and updated the prior report with user-supplied acceptance. No source/dependency/optimization changes, phone operations, commits, pushes, or deployments.

## Runtime benchmark plan

Run this procedure in a subsequent authorized test session. The release package has a different ID from the accepted debug package. Preserve the existing debug installation and use a temporary test-signing identity for the release. Specify a fixed synthetic dataset, including a populated roster, armory, inventory and build selections. Record APK hash, signer type, Android and WebView versions, screen refresh rate, brightness, thermal state, battery level, free storage, and network/cache state. Use the same device and settings for comparisons. Run offline and online suites separately, with the development server stopped.

### Startup

Use the Android SDK ADB executable and select the authorized test device explicitly. Record at least ten launches per type with the same data and cache state.

```powershell
$adb = "$env:ANDROID_HOME\platform-tools\adb.exe"
$serial = '<authorized-device-serial>'
$pkg = 'io.github.itscryp7ic.travelerstoolkit'
$activity = "$pkg/io.github.itscryp7ic.travelerstoolkit.MainActivity"
& $adb -s $serial shell dumpsys webviewupdate
# Cold: stop the package and verify that its process has exited.
& $adb -s $serial shell am force-stop $pkg
& $adb -s $serial shell pidof $pkg
& $adb -s $serial shell am start -W -n $activity
# Retained-process launch: press Home, wait, confirm PID, then reopen.
& $adb -s $serial shell input keyevent KEYCODE_HOME
Start-Sleep -Seconds 10
& $adb -s $serial shell pidof $pkg
& $adb -s $serial shell am start -W -n $activity
```

Record `LaunchState`, `TotalTime`, `WaitTime`, PID and elapsed time to a usable Dashboard. The latter requires video or instrumentation to identify the point at which the dataset is rendered and controls respond. Activity launch timing alone may precede WebView readiness. Home/resume with a retained Activity is a hot launch. Classify by observed launch state and measure warm Activity recreation with process retention where supported. Keep first-install/cold-cache results separate from subsequent process-cold runs. Report each sample, median and maximum, then compare with the 2 s cold and 500 ms warm usability targets.

### Memory

Use a 30-second settle period on Dashboard, Characters, Inventory and Character Builds. Record host process data three times in each state. Navigate through all four screens ten times, return to Dashboard and settle 60 seconds. Press Home and capture background snapshots at one and five minutes. Record PSS, RSS, graphics PSS, native and Java heap PSS, PID, timestamps and fixture state. Repeated measurements help distinguish retained caches from sustained growth.

```powershell
& $adb -s $serial shell pidof $pkg
& $adb -s $serial shell dumpsys meminfo $pkg
& $adb -s $serial shell dumpsys activity processes
& $adb -s $serial shell dumpsys activity services
& $adb -s $serial shell ps -A -o USER,PID,PPID,NAME,ARGS
# Use only a renderer PID whose binding to Toolkit is verified.
& $adb -s $serial shell dumpsys meminfo '<verified-renderer-pid>'
```

WebView provider and sandbox processes may belong to unrelated applications. Capture process snapshots before and after a cold launch and inspect ActivityManager's service bindings for an explicit connection from Toolkit to the isolated renderer. Correlate PID, binding and lifecycle across launch and force-stop. A provider name or UID alone is insufficient. Report host and attributable renderer PSS individually, with a combined PSS if attribution is certain. Shared memory makes summed RSS unsuitable as a unique-memory total. When renderer attribution is ambiguous or access is restricted, record renderer memory as unavailable. The previous host PSS/RSS readings do not establish total WebView memory consumption.

### Frame timing, CPU and battery

At 60 Hz, repeat an identical 30-second scroll and navigation sequence five times on Characters and Inventory, and repeat on Builds. Collect gfxinfo framestats, presented-frame timing and missed vsyncs in a Perfetto FrameTimeline/SurfaceFlinger trace where available. Identify the Toolkit surface and relevant renderer, and record p50/p95/p99 frame duration, janky frames and dropped frames relative to a 16.67 ms frame budget. Gfxinfo covers Android UI rendering and can omit WebView content timing. Use compositor traces and video as corroborating evidence.

```powershell
& $adb -s $serial shell dumpsys gfxinfo $pkg reset
# Perform the controlled scroll/navigation sequence.
& $adb -s $serial shell dumpsys gfxinfo $pkg framestats
& $adb -s $serial shell dumpsys cpuinfo
& $adb -s $serial shell dumpsys batterystats $pkg
& $adb -s $serial shell dumpsys battery
```

Observe the app in the background with accounts/sync disabled, screen off and the device unplugged for 15–30 minutes. Capture before/after CPU snapshots, wakelocks, jobs/alarms and battery statistics using the package UID and verified renderer attribution. Compare against a matching idle interval with the package stopped. Avoid resetting global battery history. Record interval length, temperature and system noise. USB charging invalidates discharge comparisons. Report CPU time, wakeups and battery use as measurements or clearly labeled estimates. Runtime RAM and energy changes must be tested independently of APK size.

References: [Android dumpsys](https://developer.android.com/tools/dumpsys), [Android rendering metrics](https://developer.android.com/topic/performance/issues/render), [Perfetto](https://perfetto.dev/docs/).
