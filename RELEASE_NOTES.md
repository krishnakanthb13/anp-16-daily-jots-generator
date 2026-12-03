# Release Notes: Daily Jots Generator Plugin

## v0.0.10 (2026-12-03)

**Modular ES Architecture, Markdown-Safe Bullet Output, Revamped Prompt UX, Smart Preference Persistence & 43-Test Hardened Release**

### 🚀 New Features
- **Official Plugin Marketplace Launch**: 1-click installation available directly in the Amplenote Plugin Directory at https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY.
- **Native Date Picker & Revamped Configuration Prompt**: Upgraded [`promptDailyJotsConfig()`](./lib/api/amplenoteApi.js#L79-L111) to use Amplenote's native `type: "date"` calendar picker (always defaulting to today) and an explicit `"Sort Order"` dropdown (`Chronological (Oldest → Newest)` vs. `Reverse Chronological (Newest → Oldest)`), replacing the manual `MM/DD/YYYY` field and inverted checkbox.
- **Smart Preference Persistence (`Previous Parameters [Do not Edit!]`)**: Wired `app.settings["Previous Parameters [Do not Edit!]"]` and `app.setSetting` via [`loadSavedParams()`](./lib/api/amplenoteApi.js#L37-L41) and [`saveParams()`](./lib/api/amplenoteApi.js#L51-L66) so your last-used **Tag**, **Number of Days**, and **Sort Order** automatically prefill on future runs.
- **Generation Summary Bullet**: Added [`formatGenerationSummary()`](./lib/dateUtils.js#L296-L315) to append a concise italic summary bullet (`- *Generated on … · Tag: … · N days (Order) · Start: …*`) at the bottom of every generated list.
- **Large-List Confirmation & Status Guard**: Added [`confirmLargeList()`](./daily-jots-generator.js#L31-L47) to ask for confirmation above `366` days (`LARGE_LIST_CONFIRM_THRESHOLD`) and show `app.context.setStatus` progress before generating up to `MAX_DAYS = 3650` entries.

### ⚡ Improvements
- **Modular ES Architecture & Single-File Bundle**: Refactored the monolithic script into [`daily-jots-generator.js`](./daily-jots-generator.js), [`lib/constants.js`](./lib/constants.js), [`lib/dateUtils.js`](./lib/dateUtils.js), and [`lib/api/amplenoteApi.js`](./lib/api/amplenoteApi.js), compiled into [`build/daily-jots-generator.compiled.js`](./build/daily-jots-generator.compiled.js) via `node esbuild.js 16`.
- **In-Memory Preference Cache**: Added a module-level `cachedParams` mirror in [`lib/api/amplenoteApi.js`](./lib/api/amplenoteApi.js#L18-L66) (with `resetSavedParamsCache()` for test isolation) so back-to-back runs remain fresh even before `app.settings` syncs.
- **Distinct Error vs. Cancellation Handling**: [`promptDailyJotsConfig()`](./lib/api/amplenoteApi.js#L79-L111) now rejects on unavailable or failing dialogs while reserving `null` strictly for user cancellation, ensuring failures alert clearly instead of claiming `"Daily Jots generation cancelled."`.
- **Loud Cursor-Insertion Fallback**: [`insertMarkdownAtCursor()`](./lib/api/amplenoteApi.js#L151-L166) alerts via `INSERT_FALLBACK_MESSAGE` and returns `null` when `app.context.replaceSelection` is unavailable or fails, instead of silently returning raw Markdown.
- **Hoisted Date Formatting**: Reuses a single `Intl.DateTimeFormat` instance across iterations in [`generateDates()`](./lib/dateUtils.js#L259-L283).

### 🐛 Bug Fixes
- **Eliminated Amplenote Backslash Corruption (`\~` & Trailing `\`)**: Prefixed generated `@~/...` entries as Markdown bullets (`- @~/...`) and inserted via `app.context.replaceSelection(markdown)` returning `""` on success, stopping Amplenote from escaping `~` and appending hard-break backslashes.
- **Strict Tag & Summary Sanitization**: Hardened [`normalizeTagInput()`](./lib/dateUtils.js#L65-L81) to strip leading `#` / `@~/` prefixes and surrounding slashes, reject ASCII control characters (including newlines) and backslashes, and escape `*` in [`formatGenerationSummary()`](./lib/dateUtils.js#L312) so tags cannot inject bullets or break italics.
- **Impossible Calendar Dates & Local-Day Parsing**: Added [`buildLocalDate()`](./lib/dateUtils.js#L105-L116) round-trip verification in [`parseStartDate()`](./lib/dateUtils.js#L147-L180) to reject impossible dates (`2026-02-30`, `2026-13-01`, `2026-00-10`) and parse ISO calendar strings in local time without UTC off-by-one shifts.
- **Strict Day-Count Parsing & Ordinal Suffixes**: Added [`normalizeDayCount()`](./lib/dateUtils.js#L125-L133) so `0`, negatives, `1e3`, decimals, and text fall back cleanly to `DEFAULT_DAYS` (`10`) while oversized values clamp to `MAX_DAYS` (`3650`), and fixed [`getSuffix()`](./lib/dateUtils.js#L28-L37) via `day % 100` for numbers beyond `31`.

### 📚 Documentation
- **Complete Plugin Documentation Suite**: Added and synchronized [`README.md`](./README.md), [`CODE_DOCUMENTATION.md`](./CODE_DOCUMENTATION.md), [`DESIGN_PHILOSOPHY.md`](./DESIGN_PHILOSOPHY.md), [`SECURITY.md`](./SECURITY.md) (`0` Critical, `0` Warnings), [`ds.md`](./ds.md), [`LICENSE`](./LICENSE) (GNU GPL v3), [`SOCIAL_MEDIA.md`](./SOCIAL_MEDIA.md), and [`youtube/PREP.md`](./youtube/PREP.md).
- **Walkthrough & Directory Links**: Published [YouTube Walkthrough](https://youtu.be/sd8ju49R-us) and [Amplenote Plugin Directory](https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY) listing.
- **Full JSDoc Coverage**: Added plugin file header and complete `@param` / `@returns` JSDoc annotations across [`daily-jots-generator.js`](./daily-jots-generator.js) and `lib/**/*.js`.

### 🏗️ Infrastructure & Maintenance
- **43 Passing Jest Tests Across 4 Suites**: Added comprehensive Happy Path, Edge Case, Error Handling, Security, and Regression tests logged in [`test/daily-jots-generator.test.md`](./test/daily-jots-generator.test.md), [`test/daily-jots-generator.test.txt`](./test/daily-jots-generator.test.txt), and [`test/daily-jots-generator.test.log`](./test/daily-jots-generator.test.log).
- **Clean Tooling Verification**: Passed ESLint (`0` errors), Prettier formatting checks, `npm audit` (`0` vulnerabilities), and byte-identical `node esbuild.js 16` bundle verification.
