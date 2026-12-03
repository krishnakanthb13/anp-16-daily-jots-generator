# Test Report — daily-jots-generator (anp-16)

**Date:** 2026-12-03
**Duration:** 3.702 s
**Raw Execution Log:** [daily-jots-generator.test.log](./daily-jots-generator.test.log)

| Metric | Result |
|:---|:---|
| Total test suites | 4 ✅ |
| Total tests | 30 |
| Passed | 30 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 10/10 |
| Regression Coverage | Yes |

---

## Test Suite Breakdown

### 1. [constants.test.js](./constants.test.js) — 3/3 Passed
- **Happy Path:** Verifies `DEFAULT_TAG`, `DEFAULT_DAYS`, `MAX_DAYS` (`3650`), `"Previous Parameters [Do not Edit!]"`, `SORT_ORDER` options, and `MS_PER_SECOND` / `EPOCH_SECONDS_THRESHOLD`.

### 2. [dateUtils.test.js](./dateUtils.test.js) — 13/13 Passed
- **Happy Path:** `toUnixSeconds`, `getSuffix` (1–31), chronological & reverse `generateDates` across month/year boundaries, `formatGenerationSummary` (singular/plural days), `serializeSavedParams` / `parseSavedParams` roundtrip.
- **Edge Cases:** Array/CSV/blank tag normalization, `parseStartDate` across `Date`, epoch seconds/ms, numeric strings, `YYYY-MM-DD`, and invalid inputs; non-array `result` and invalid `fallbackDate`; invalid/non-positive `generateDates` arguments.
- **Error Handling & Security:** Malformed/non-object `Previous Parameters [Do not Edit!]` JSON fallback and `MAX_DAYS` clamping across `parseSavedParams`, `parseDailyJotInputs`, and `generateDates`.
- **Regression:** Verifies `- @~/` bullet formatting without trailing `\` or `\~` characters.

### 3. [amplenoteApi.test.js](./amplenoteApi.test.js) — 9/9 Passed
- **Happy Path:** `loadSavedParams` & `saveParams`, `promptDailyJotsConfig` (native `date` picker, `tags`, `string`, `select`), `notifyCancelled` / `showAlert`, and `insertMarkdownAtCursor` returning `""` on `true` / `undefined`.
- **Edge Cases:** `replaceSelection` returning `false` fallback and missing `app` / `app.context` methods.
- **Error Handling:** `app.prompt` missing or rejecting, `setSetting` / `alert` rejections logged safely, and `replaceSelection` errors logged with markdown fallback.

### 4. [daily-jots-generator.test.js](./daily-jots-generator.test.js) — 5/5 Passed
- **Happy Path:** Full `insertText["List"]` execution producing bulleted `@~/` links + italic summary bullet, inserting via `replaceSelection`, and persisting/pre-filling `Previous Parameters [Do not Edit!]`.
- **Edge Cases:** Prompt cancellation (`null`) alerts user without persisting settings or modifying the note; `replaceSelection` returning `false` falls back to returning the markdown string directly.
- **Error Handling:** Top-level error boundary logs error, alerts user via `app.alert`, and returns `""`.
