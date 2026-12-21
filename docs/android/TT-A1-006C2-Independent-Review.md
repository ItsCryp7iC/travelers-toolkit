# Traveler’s Toolkit · Inventory scrolling diagnostic

**21 December 2026 · TT-A1-006C2 · Independent review**

**Decision — Proceed to the TT-A1-007 source review. Keep Inventory rendering open for profiling.** There is evidence of elevated Android deadline misses. The run cannot establish the percentage of dropped visible frames or the cause. Emon reported smooth scrolling. No production change or repeat of the full suite is warranted from these data alone.

## Evidence

Run `TT-A1-006C2-20261220-220145-930-62888e` contained 13 archive entries. CRC checks passed. The diagnostic recorded the expected B1 APK hash, offline operation, approximately 60 Hz and thermal status 0 at both boundaries of every trial. Scroll cues lasted 30.004–30.016 seconds. Reset-to-capture spans were 30.826–30.898 seconds. Tab, item count and cadence were operator declarations.

The post-reset process counters started at zero. The new epoch matched the final capture in each trial. Process and selected-window totals agreed for both current and legacy counters. Recalculated percentages matched all six trials. All 720 CSV frame timestamps and statuses agreed with their corresponding selected-window JSON records. The ZIP contains parsed evidence, without the original ADB text or PowerShell source.

| Trial | Declared view | Current janky / total | Current | Legacy | Diagnostic status |
|---|---|---:|---:|---:|---|
| 1 | Inventory All · 551 | 1,240 / 1,510 | 82.12% | 90.99% | Invalid timing rows |
| 2 | Characters table · 3 | 35 / 1,354 | 2.58% | 1.70% | Reliable |
| 3 | Inventory All · 551 | 1,273 / 1,621 | 78.53% | 92.41% | Invalid timing rows |
| 4 | Characters table · 3 | 60 / 1,421 | 4.22% | 4.15% | Reliable |
| 5 | Inventory Normal Boss · 50 | 1,671 / 1,671 | 100.00% | 97.55% | Invalid timing rows and changed category |
| 6 | Characters cards · 3 | 7 / 1,709 | 0.41% | 1.76% | Changed view |

Only trials 2 and 4 qualified for the script’s aggregate. Their weighted current rate is 3.42%. The official Inventory aggregate is unavailable. For diagnostic purposes, trials 1 and 3 together recorded 2,513 / 3,131 current misses (80.26%) and 2,872 / 3,131 legacy misses (91.73%). These counters corroborate the direction of the earlier finding. Treat both values as provisional. A three-entry roster is a weak comparison for a 551-card grid. Trials 5 and 6 are separate exploratory observations.

## Why scrolling could feel smooth

Two distinct timestamp problems appear in the recent records.

- FrameCompleted predates IntendedVsync in rows 119–120 of trials 1 and 3 and row 120 of trial 5. This explains all five malformed records. The reason for those values remains unknown.
- DisplayPresentTime predates IntendedVsync in rows 117–120 of every trial, including those marked reliable for completion timing. A presentation analysis must check this field independently.

For an exploratory cadence check, retain only records where IntendedVsync ≤ FrameCompleted ≤ DisplayPresentTime. This leaves the first 116 entries per trial. Subtract consecutive presentation timestamps within each trial, never across trial boundaries. Count gaps from 15 to 18 ms as approximately one 60 Hz interval. This band is descriptive and separate from Android’s jank classification.

| Trial | Presentation span | Median gap | Gaps in 15–18 ms | Median intended vsync to presentation |
|---|---:|---:|---:|---:|
| 1 | 2.09 s | 16.68 ms | 105 / 115 | 65.86 ms |
| 2 | 3.46 s | 16.71 ms | 109 / 115 | 32.49 ms |
| 3 | 2.12 s | 16.72 ms | 113 / 115 | 57.49 ms |
| 4 | 1.92 s | 16.71 ms | 115 / 115 | 49.03 ms |
| 5 | 2.15 s | 16.71 ms | 113 / 115 | 65.77 ms |
| 6 | 1.94 s | 16.71 ms | 114 / 115 | 48.92 ms |

Across the two All trials, 218 of 230 gaps (94.8%) were near one refresh interval. The pooled median was 16.70 ms. The longest gap reached 200.14 ms in trial 3. Only about 4.21 seconds of those two trials are represented. These timestamps can show regular spacing even when individual frames finish late. They do not measure touch-to-display latency or continuous WebView FPS. See [Perfetto FrameTimeline](https://perfetto.dev/docs/data-sources/frametimeline) for presentation timing and high-latency states.

## Follow-up

Keep the current UI. Before optimizing, compare short Perfetto FrameTimeline traces for the same package and workload. Check actual presentation gaps, late frames, dropped frames and queueing. Keep the traces local. If the issue persists, compare the identical Inventory All dataset with and without card blur in isolated builds. Change one variable at a time. Do not infer that mounting 551 cards is the cause from one 50-item trial.
