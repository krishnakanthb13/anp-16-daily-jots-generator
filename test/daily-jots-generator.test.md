# Test Report — daily-jots-generator (anp-16)

**Date:** 2026-12-03
**Command:** `node --experimental-vm-modules node_modules/jest/bin/jest.js "anp-16-daily-jots-generator/test" --verbose`
**Raw Execution Log:** [daily-jots-generator.test.log](./daily-jots-generator.test.log)

| Metric | Result |
|:---|:---|
| Total test suites | 4 ✅ |
| Total tests | 43 |
| Passed | 43 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 10/10 |
| Regression Coverage | Yes |

---

## Test Suite Breakdown

### 1. [constants.test.js](./constants.test.js) — 4/4 Passed
- **Happy Path:** Verifies `DEFAULT_TAG`, `DEFAULT_DAYS`, `MAX_DAYS` (`3650`), `"Previous Parameters [Do not Edit!]"`, `SORT_ORDER` options, `MS_PER_SECOND` / `EPOCH_SECONDS_THRESHOLD`, `INSERT_FALLBACK_MESSAGE`, and that `LARGE_LIST_CONFIRM_THRESHOLD` sits between `DEFAULT_DAYS` and `MAX_DAYS`.

### 2. [dateUtils.test.js](./dateUtils.test.js) — 20/20 Passed
- **Happy Path:** `toUnixSeconds`, `getSuffix` (1–31 and the last-two-digits teen rule beyond 31), chronological & reverse `generateDates` across month/year boundaries, `formatGenerationSummary` (singular/plural days), `serializeSavedParams` / `parseSavedParams` roundtrip.
- **Edge Cases:** Array/CSV/blank tag normalization; tag prefix stripping (`#`, `@~/`, slashes) and rejection of control characters/backslashes; no tag-controlled newline or double `@~/` prefix in generated bullets; summary-tag asterisk escaping; strict `normalizeDayCount` (`0`, `-3`, `1e3`, `10.9`, text → default; oversized → `MAX_DAYS`); impossible calendar dates rejected (`2026-02-30`, `2026-13-01`, `2026-00-10`); ISO datetime parsed as a local calendar day; `parseStartDate` across `Date`, epoch seconds/ms, numeric strings, `YYYY-MM-DD`, and invalid inputs; non-array `result` and invalid `fallbackDate`; invalid/non-positive `generateDates` arguments.
- **Error Handling & Security:** Malformed/non-object `Previous Parameters [Do not Edit!]` JSON fallback and `MAX_DAYS` clamping across `parseSavedParams`, `parseDailyJotInputs`, and `generateDates`.
- **Regression:** Verifies `- @~/` bullet formatting without trailing `\` or `\~` characters.

### 3. [amplenoteApi.test.js](./amplenoteApi.test.js) — 10/10 Passed
- **Happy Path:** `loadSavedParams` & `saveParams` (including in-memory cache preferring fresh values over a stale `app.settings` snapshot), `promptDailyJotsConfig` (native `date` picker, `tags`, `string`, `select`), `notifyCancelled` / `showAlert`, and `insertMarkdownAtCursor` returning `""` on `true` / `undefined`.
- **Edge Cases:** `replaceSelection` returning `false` or unavailable → alerts and returns `null`; missing `app` / `app.context` methods.
- **Error Handling:** `app.prompt` missing or rejecting → `promptDailyJotsConfig` rejects (cancel vs. failure distinguished); `setSetting` / `alert` rejections logged safely; `replaceSelection` errors logged with an alert and `null` return (no raw-Markdown fallback).

### 4. [daily-jots-generator.test.js](./daily-jots-generator.test.js) — 9/9 Passed
- **Happy Path:** Full `insertText["List"]` execution producing bulleted `@~/` links + italic summary bullet, inserting via `replaceSelection`, and persisting/pre-filling `Previous Parameters [Do not Edit!]`; cache-based prefill when `app.settings` is stale.
- **Edge Cases:** Prompt cancellation (`null`) alerts user without persisting settings or modifying the note; prompt **failure** reports an error (not a cancellation); cursor insertion unavailable alerts and returns `""` while still persisting settings; large lists require confirmation (declined → cancelled) and show a status when confirmed.
- **Error Handling:** Top-level error boundary logs error, alerts user via `app.alert`, and returns `""`.
