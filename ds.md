# Audit — `anp-16-daily-jots-generator`

**Date:** 2026-12-03
**Scope:** `daily-jots-generator.js`, `lib/**`, `build/**`, `test/**`, Markdown docs
**Verdict (original):** A small, well-factored plugin with clean separation between pure date logic (`lib/dateUtils.js`) and Amplenote side effects (`lib/api/amplenoteApi.js`). The happy path is correct and the committed bundle matches source. The real weaknesses were **input hardening** (the tag was interpolated straight into generated Markdown), **silent coercion** of day counts / calendar dates, and **error-vs-cancel conflation** in the prompt wrapper. No secrets, `eval`, network calls, or live security holes.

> **Status: all 14 findings are resolved** (13 fixed in code/docs; #9 documented as an explicit, configurable assumption). See the [Resolution log](#resolution-log-2026-12-03) at the end. Tests grew 30 → **43** (all passing), lint + Prettier clean, bundle rebuilt and in sync, docs updated.

---

## How this audit was verified

| Check | Result |
|---|---|
| `node --experimental-vm-modules node_modules/jest/bin/jest.js anp-16-daily-jots-generator/test` | ✅ 4 suites / **43 tests** pass (30 at time of audit) |
| `node node_modules/eslint/bin/eslint.js …` (source + tests) | ✅ exit 0 |
| `node node_modules/prettier/bin/prettier.cjs --check …` | ✅ all files formatted |
| `node esbuild.js 16` then binary-diff vs committed bundle | ✅ **bundle in sync** with source (no drift) |
| Read Amplenote API reference (`prompt`, `context`, `settings`, `alert`, `execution-environment`) | ✅ usage matches documented contract |
| Behavioral probes against `lib/dateUtils.js` | ⚠️ reproduced 5 defects (below) |

The claims in `SECURITY.md` and `test/daily-jots-generator.test.md` are broadly accurate: 30/30 tests pass, lint is clean, the bundle is reproducible, and the plugin imports no third-party runtime packages.

---

## Findings summary

| # | Severity | Finding |
|---|----------|---------|
| 1 | 🟠 Medium | Prompt failures are reported to the user as “cancelled” (error is hidden) |
| 2 | 🟠 Medium | Tag input is not sanitized → malformed/multi-line Markdown injection into the note |
| 3 | 🟠 Medium | Impossible calendar dates silently roll over (`2026-02-30` → Mar 2) |
| 4 | 🟡 Low | `replaceSelection` fallback returns raw Markdown → the exact `\~` / trailing-`\` regression the plugin avoids |
| 5 | 🟡 Low | Saved-parameter prefill can be stale (`app.settings` update not guaranteed before next run) |
| 6 | 🟡 Low | Day-count parsing is silently lenient (`0`/blank/negative/`abc` → 10; `1e3` → 1) |
| 7 | 🟡 Low | `getSuffix` is only correct for 1–31 (exported: `111 → "st"`) |
| 8 | 🟡 Low | `date` prompt representation / timezone assumption is unverified (possible off-by-one) |
| 9 | 🟡 Low | Hard-coded `en-US` locale + English ordinals — confirm it matches Amplenote Jot titles |
| 10 | 🟡 Low | Up to 3,650-line insert with no confirmation/progress |
| 11 | 🟡 Low | Test suite misses all of the above failure paths |
| 12 | ⚪ Nit | Committed UTF-16 test log with `npx`/PowerShell error preamble; triplicated test reports |
| 13 | ⚪ Nit | Minor doc inaccuracies (day clamping, error vs cancel wording) |
| 14 | ⚪ Nit | Packaging parity with sibling plugins (no `LICENSE`, release/social notes) |

---

## Findings (by severity)

### 🟠 Medium — 1. Prompt error is reported as “cancelled”

**Where:** `lib/api/amplenoteApi.js:43-81` (`promptDailyJotsConfig`) and `daily-jots-generator.js:31-34`

`promptDailyJotsConfig` returns `null` for **both** “user cancelled” (`app.prompt` resolves `null`) **and** any failure: missing `app.prompt` (line 44-47) or a thrown/rejected prompt (lines 77-80). The caller cannot tell them apart:

```js
const result = await promptDailyJotsConfig(app, { ... });
if (!result) {
    await notifyCancelled(app);   // "Daily Jots generation cancelled."
    return "";
}
```

So if the prompt crashes (e.g. a host regression, a bad input object, an exception), the user is told they cancelled. The real error only goes to `console.error`, which end users never see. This is misleading and hurts supportability.

**Recommendation:** Distinguish the two outcomes. Either let `promptDailyJotsConfig` throw on failure (keep `null` strictly for cancel) and let the handler’s top-level `catch` surface an error alert, or return a tagged result:

```js
// api
return { status: "ok", values };   // or { status: "cancelled" } / throw on error
// handler
if (outcome.status === "cancelled") { await notifyCancelled(app); return ""; }
```

---

### 🟠 Medium — 2. Tag input is not sanitized → malformed / multi-line Markdown injection

**Where:** `lib/dateUtils.js:44-54` (`normalizeTagInput`), consumed at `:204` (`generateDates`) and `:238` (`formatGenerationSummary`)

`normalizeTagInput` only trims and takes the first comma-segment. The tag is then interpolated **verbatim** into generated Markdown:

```js
`- @~/${tagSelect}/${monthName} ${day}${suffix}, ${date.getFullYear()}`
```

Confirmed behaviors:

| Input | Output |
|---|---|
| `"work\n- evil"` | `- @~/work` + newline + `- evil/December 3rd, 2026` → **extra injected bullet** |
| `"#daily-jots"` | `- @~/#daily-jots/December 3rd, 2026` → malformed tag path |
| `"@~/work"` | `- @~/@~/work/December 3rd, 2026` → double prefix |
| `"my*tag*"` (summary) | `- *Generated on … · Tag: my*tag* · …*` → breaks the italic wrapping |

A newline in the tag is the concerning one: it lets a single tag value emit arbitrary extra Markdown lines. The `tags` prompt normally returns clean names, so this is **defense-in-depth / correctness rather than a live exploit**, but it becomes relevant if a tag ever arrives from synced/imported data or a future prompt change.

**Recommendation:** Normalize once at the boundary and reject/sanitize control characters and path/prefix characters:

```js
export function normalizeTagInput(tagInput) {
  const raw = Array.isArray(tagInput) ? tagInput[0] : String(tagInput ?? "");
  const first = String(raw).split(",")[0].trim()
    .replace(/^#/, "")            // strip leading "#"
    .replace(/^@~\//, "");        // strip accidental "@~/" prefix
  // reject newlines / control chars and path-breaking chars
  if (!first || /[\u0000-\u001f\u007f]/.test(first) || first.includes("\\")) return DEFAULT_TAG;
  return first;
}
```

Also consider warning the user (or falling back to `DEFAULT_TAG`) when a tag contains characters that can break a `@~/...` reference, and escape/neutralize `*` in the summary line.

---

### 🟠 Medium — 3. Impossible calendar dates silently roll over

**Where:** `lib/dateUtils.js:96-104` (`parseStartDate` YMD branch + generic `new Date(...)` fallback)

`new Date(year, month-1, day)` is used without a round-trip check, so out-of-range components roll forward instead of being rejected:

```
parseStartDate("2026-02-30") -> Mon Mar 02 2026
parseStartDate("2026-13-01") -> Fri Jan 01 2027
parseStartDate("2026-00-10") -> Wed Dec 10 2025
```

A native date picker won’t normally emit these, but the same function accepts stored/typed/string values (and the generic `new Date(trimmed)` fallback at line 103 is even looser). A typo or corrupted value silently shifts the generated range by days/months.

**Recommendation:** After constructing the date, verify the round-trip and return the fallback on mismatch:

```js
const dt = new Date(y, m - 1, d);
if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
  return fallbackDate;
}
return dt;
```

And restrict the free-form `new Date(trimmed)` fallback (e.g. to ISO-8601) or drop it, since the known prompt formats are already handled explicitly.

---

### 🟡 Low — 4. `replaceSelection` fallback returns raw Markdown (escaped output)

**Where:** `lib/api/amplenoteApi.js:118-130` (`insertMarkdownAtCursor`), used at `daily-jots-generator.js:45`

Per the API reference, `app.context.replaceSelection` returns a `Boolean` and is simply **absent when the action isn’t invoked from a cursor/selection in a note** (`amplenote_references/app-interface/context.md:98-113`). When it is missing, returns `false`, or throws, the wrapper falls back to returning the Markdown string:

```js
return markdown;   // line 129
```

Returning the raw string is precisely the path the plugin’s own `DESIGN_PHILOSOPHY.md` says produces `\~` escaping and trailing-`\` hard breaks — i.e. on the fallback path the plugin silently emits the broken output it was built to avoid. It’s rare (the `{` insertText flow normally has a cursor), but it degrades silently rather than telling the user.

**Recommendation:** On fallback, fail loudly and safely instead of returning escaped Markdown:

```js
// if replaceSelection is unavailable/false/threw:
await showAlert(app, "Couldn't insert at the cursor. Place your cursor in a note and try again.");
return null;            // or ""
```

Alternatively follow `anp-05-extract-to-note`, which implements a note-content rewrite fallback for multi-block selections (`lib/extractToNote.js`). At minimum, alert before returning Markdown so the user knows the output may be escaped.

---

### 🟡 Low — 5. Saved-parameter prefill can be stale

**Where:** `lib/api/amplenoteApi.js:15-34` (`loadSavedParams` / `saveParams`)

The wrapper reads defaults from `app.settings[...]` and writes via `app.setSetting`. The reference explicitly states the updated value **“is not guaranteed to be updated in `app.settings` before the next invocation of a plugin function”** (`amplenote_references/app-interface/settings.md:30`). Because the execution context is kept alive between calls (`amplenote_references/appendices/execution-environment.md:22`), the next run can pre-fill from the *previous* settings snapshot.

In practice the last-used tag/days/order may occasionally not be remembered on back-to-back runs — the exact feature the plugin advertises.

**Recommendation:** Keep a module-level `lastSavedParams` in memory (persisted across invocations) and prefer it when it is newer than the settings snapshot:

```js
let lastSaved = null;                       // survives across invocations
export function loadSavedParams(app) {
  return lastSaved ?? parseSavedParams(app?.settings?.[SETTINGS_KEY_PREVIOUS_PARAM]);
}
export async function saveParams(app, params) {
  lastSaved = { tag: params.tagSelect, days: params.numberOfDays, order: params.sortOrder };
  // ...setSetting best-effort...
}
```

Optionally call `app.context.refreshSettings()` if you need cross-device freshness (it may hit the network; use sparingly).

---

### 🟡 Low — 6. Day-count parsing is silently lenient

**Where:** `lib/dateUtils.js:165` (`parseInt(numberDays, 10)`), `:171` (fallback to `DEFAULT_DAYS`), `:128-133` (saved params)

`parseInt` + “non-positive/invalid → `DEFAULT_DAYS`” produces surprising results with no feedback:

| User enters | Result |
|---|---|
| `abc` | 10 |
| `0` | 10 (not “none”, not “1”) |
| `-3` | 10 |
| `1e3` | **1** (`parseInt` stops at `e`) |
| `10.9` | 10 |
| blank | 10 |

Silently substituting 10 for an explicit `0`/garbage can surprise users, and scientific notation silently generating 1 entry is a genuine parse bug.

**Recommendation:** Validate strictly with a digits-only regex (`/^\d+$/`) and clamp to `1..MAX_DAYS`, then surface feedback (alert or prompt re-entry) when the value is invalid rather than silently defaulting. For example:

```js
const trimmed = String(numberDays ?? "").trim();
const parsed = /^\d+$/.test(trimmed) ? parseInt(trimmed, 10) : NaN;
if (!Number.isFinite(parsed) || parsed < 1) {
  // either default with a notice, or reject
}
```

---

### 🟡 Low — 7. `getSuffix` is only correct for 1–31

**Where:** `lib/dateUtils.js:28-36`

The 11–13 exception is checked against the whole number, not the last two digits:

```
getSuffix(111) -> "st"   // should be "th"
getSuffix(112) -> "nd"   // should be "th"
getSuffix(113) -> "rd"   // should be "th"
```

Not reachable today (day-of-month is 1–31), but the function is exported and could be reused. Cheap to make robust:

```js
export function getSuffix(day) {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return "th";
  switch (day % 10) { case 1: return "st"; case 2: return "nd"; case 3: return "rd"; default: return "th"; }
}
```

---

### 🟡 Low — 8. `date` prompt representation / timezone assumption is unverified

**Where:** `lib/dateUtils.js:63-67` (`epochToDate`), `:76-105` (`parseStartDate`), `daily-jots-generator.js:27` (`toUnixSeconds`)

The default value passed to the `date` input is epoch **seconds** (`toUnixSeconds(today)`), and the returned value is normalized through `epochToDate`/`new Date(...)`. The API reference documents the input *types* but not the exact representation a `date` input returns. If the host returns a **UTC-based** instant (epoch or a `Z`-suffixed ISO string) rather than local midnight, then in negative UTC offsets `new Date(...)` lands on the previous calendar day and the whole generated range shifts one day earlier:

```js
// Local timezone is UTC-5, picker returns UTC midnight of Dec 3
new Date(Date.UTC(2026, 11, 3)).getDate();   // 2  -> first bullet becomes Dec 2
```

Note the code already special-cases bare `YYYY-MM-DD` to build a **local** date (good — that’s exactly the UTC pitfall), but `Z`-suffixed strings still fall through to the generic `new Date(trimmed)` at line 103.

**Recommendation:** Verify in-app what a `date` input returns. If it is UTC-based, normalize to calendar components explicitly (`new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())`) before generating. Add a regression test pinned to a negative-offset timezone.

---

### 🟡 Low — 9. Hard-coded `en-US` locale + English ordinals

**Where:** `lib/constants.js:32` (`DATE_LOCALE = "en-US"`), `lib/dateUtils.js:195` (`Intl.DateTimeFormat`), `:28-36` (`getSuffix`)

Generated titles are always English (`"December 3rd, 2026"`). That is fine **if Amplenote’s Daily Jot note titles are themselves locale-independent**. If Amplenote localizes Jot titles for non-English users, the generated `@~/…` references won’t resolve to the existing notes.

**Recommendation:** Confirm the assumption against Amplenote’s Jot naming. If titles can be localized, make `DATE_LOCALE` (and the ordinal strategy) reflect the jot-title language rather than hard-coding English.

---

### 🟡 Low — 10. Large inserts have no guardrail

**Where:** `lib/dateUtils.js:190-208`, `lib/constants.js:5` (`MAX_DAYS = 3650`)

The cap prevents a runaway loop, but a single `replaceSelection` of up to 3,650 bullet lines is a large payload that can feel like a hang on slower devices, and there’s no confirmation or progress signal.

**Recommendation:** For very large counts (e.g. > 366), confirm first or use `app.context.setStatus("Generating N daily jots…")` while building/inserting. Keep the hard cap.

---

### 🟡 Low — 11. Test coverage gaps

**Where:** `test/*.test.js`

All 30 tests pass, but none exercise the failure modes above. Missing cases:

- prompt **error** vs **cancel** (only cancel is tested) — finding #1
- tags containing `#`, `@~/`, `*`, or newlines (injection/malformed output) — #2
- impossible dates `2026-02-30`, `2026-13-01`, `2026-00-10` — #3
- `replaceSelection` returning `false`/throwing → the fallback string is **escaped** in practice — #4
- stale `app.settings` after `saveParams` — #5
- `"1e3"`, `"0"`, `"-3"`, `""` day inputs — #6
- `getSuffix(111|112|113)` — #7
- date parsing under a negative-offset timezone — #8

**Recommendation:** Add focused unit tests for each; they are fast and pure. Also add an explicit test asserting the generated tag path is single-prefixed (`@~/tag/…`, never `@~/@~/…`) and contains no newline.

---

### ⚪ Nit — 12. Test artifacts are noisy / encoded oddly

**Where:** `test/daily-jots-generator.test.log`, `test/daily-jots-generator.test.txt`, `test/daily-jots-generator.test.md`

- The `.log` is **UTF-16LE** (BOM `FF FE`) and begins with a PowerShell/`npx` error preamble (`node.exe : npm notice run plugin-template@0.0.84 npx … RemoteException`) plus raw CLIXML progress noise. It reads as a garbled/duplicated run in diffs.
- The same result set is duplicated three ways (`.log`, `.txt`, `.md`), which can drift from the actual suite.

**Recommendation:** Prefer using the local jest binary in docs/scripts (`node_modules/.bin/jest` / `npm test`) instead of `npx`, commit a single UTF-8 test report (or none), and regenerate it as part of the check. This also removes the transient `npx` network dependency.

---

### ⚪ Nit — 13. Minor documentation inaccuracies

**Where:** `README.md`, `CODE_DOCUMENTATION.md`, `DESIGN_PHILOSOPHY.md`

- `CODE_DOCUMENTATION.md:58` says days are clamped to `1..MAX_DAYS`; in reality non-positive/invalid values fall back to `DEFAULT_DAYS = 10` (not `1`).
- The README/design docs describe prompt cancellation, but the code also shows the “cancelled” message on genuine prompt **failures** (finding #1), so the documented UX is slightly optimistic.
- README suggests `npx jest`, which triggered the `npx` notice/error captured in the log.

**Recommendation:** Align wording with actual behavior (defaults vs clamps; error vs cancel) and use the local test runner in the docs.

---

### ⚪ Nit — 14. Packaging parity

Sibling plugins (e.g. `anp-12-time-progress-bar`, `anp-25-zotero`) ship `LICENSE`, and some ship `RELEASE_NOTES.md` / `SOCIAL_MEDIA.md`. This plugin has none of those.

**Recommendation:** Add a `LICENSE` (and release notes if these are published to the plugin directory) for consistency.

---

## Verified positives

- **API contract usage is correct:** `app.prompt` with `"tags"`/`"date"`/`"string"`/`"select"` inputs, `limit: 1`, `value`/`options`/`placeholder`; `app.settings` + `app.setSetting` string values; `app.alert`; `app.context.replaceSelection` returning a Boolean. Matches `amplenote_references/`.
- **Bundle integrity:** rebuilding from source produces a byte-identical committed `build/daily-jots-generator.compiled.js` (verified this run).
- **Quality gates green:** 30/30 Jest tests pass; ESLint exit 0; Prettier check passes.
- **Clean separation:** pure, side-effect-free date/format logic in `lib/dateUtils.js`; all `app.*` access isolated in `lib/api/amplenoteApi.js`. Core logic is testable without host shims.
- **Bounded work:** `MAX_DAYS = 3650` enforced across `parseSavedParams`, `parseDailyJotInputs`, and `generateDates`.
- **Safe settings deserialization:** `JSON.parse` wrapped in `try/catch` with object-shape checks and safe defaults.
- **Good date arithmetic:** month/year boundary handling is correct; a DST boundary probe (`Mar 8–10`) produced contiguous days with no skip.
- **No dangerous sinks:** no `eval`, `new Function`, `innerHTML`, `document.write`, network calls, or hard-coded secrets.
- **Error boundaries:** the entry handler, prompt, settings write, alert, and insertion all have `try/catch`; the plugin never throws out of `insertText`.

---

## Quality & robustness improvements (recommended, in priority order)

1. **Separate “cancelled” from “failed”** in the prompt flow (finding #1) — highest user-facing payoff.
2. **Sanitize the tag once at the input boundary** (strip `#`/`@~/`, reject control chars/newlines/slashes; neutralize `*` in the summary) — finding #2.
3. **Validate calendar dates with a round-trip check** and tighten the free-form date fallback — finding #3.
4. **Make the insertion fallback loud** (alert + `null`) or implement a note-content fallback instead of returning escaped Markdown — finding #4.
5. **Add a module-level saved-params cache** (optionally `refreshSettings`) so prefill is never stale — finding #5.
6. **Strict day-count parsing** with user feedback; reject `1e3`/`0`/garbage explicitly — finding #6.
7. **Generalize `getSuffix`** to the last-two-digits rule — finding #7.
8. **Pin the date representation/timezone behavior** with an explicit regression test — finding #8.
9. **Expand the test suite** to cover every failure path in finding #11.
10. **Housekeeping:** single UTF-8 test report, local test runner in docs, add `LICENSE` — findings #12/#14.

---

## Reproduction appendix

```bash
# From repo root
node esbuild.js 16
node --experimental-vm-modules node_modules/jest/bin/jest.js "anp-16-daily-jots-generator/test"
node node_modules/eslint/bin/eslint.js "anp-16-daily-jots-generator/daily-jots-generator.js" "anp-16-daily-jots-generator/lib" "anp-16-daily-jots-generator/test"
node node_modules/prettier/bin/prettier.cjs --check "anp-16-daily-jots-generator/daily-jots-generator.js" "anp-16-daily-jots-generator/lib/**/*.js" "anp-16-daily-jots-generator/test/*.js"
```

```js
import {
  parseStartDate, parseDailyJotInputs, normalizeTagInput,
  generateDates, getSuffix, formatGenerationSummary
} from "./anp-16-daily-jots-generator/lib/dateUtils.js";

const fb = new Date(2026, 11, 3);

// #3 — impossible dates roll over
parseStartDate("2026-02-30", fb).toString(); // "Mon Mar 02 2026 …"
parseStartDate("2026-13-01", fb).toString(); // "Fri Jan 01 2027 …"
parseStartDate("2026-00-10", fb).toString(); // "Wed Dec 10 2025 …"

// #6 — silent day-count coercion
parseDailyJotInputs(["t", "2026-12-03", "abc",  "chronological"], fb).numberOfDays; // 10
parseDailyJotInputs(["t", "2026-12-03", "0",    "chronological"], fb).numberOfDays; // 10
parseDailyJotInputs(["t", "2026-12-03", "1e3",  "chronological"], fb).numberOfDays; // 1
parseDailyJotInputs(["t", "2026-12-03", "10.9", "chronological"], fb).numberOfDays; // 10

// #2 — tag is not sanitized
normalizeTagInput("#daily-jots");      // "#daily-jots"  -> "@~/#daily-jots/…"
normalizeTagInput("@~/work");          // "@~/work"      -> "@~/@~/work/…"
normalizeTagInput("work\n- injected"); // "work\n- injected"
generateDates(new Date(2026, 11, 3), 1, "work\n- evil", true);
// [ "- @~/work\n- evil/December 3rd, 2026" ]   <- extra bullet injected

formatGenerationSummary({
  generatedAt: new Date(2026, 11, 3, 19, 9),
  tagSelect: "my*tag*", numberOfDays: 1,
  startDate: new Date(2026, 11, 3), sortOrder: "chronological"
});
// "- *Generated on … · Tag: my*tag* · 1 day (Chronological) · Start: …*"  <- italics broken

// #7 — ordinal suffix beyond 31
[getSuffix(111), getSuffix(112), getSuffix(113)]; // ["st", "nd", "rd"]  (should be "th")
```

```js
// #1 — prompt error is indistinguishable from cancel
// promptDailyJotsConfig returns null when app.prompt is missing OR throws;
// daily-jots-generator.js then calls notifyCancelled() -> "Daily Jots generation cancelled."

// #4 — fallback path returns raw markdown
// insertMarkdownAtCursor(app, md) where app.context.replaceSelection is absent/false/throwing
// => returns `md`, which Amplenote inserts as plain text (escaped \~ and trailing \).
```

---

## Suggested patch sketches (for the top findings)

```js
// 1) Distinguish cancel vs failure
export async function promptDailyJotsConfig(app, { defaultStartDateSeconds, savedParams }) {
  if (typeof app?.prompt !== "function") throw new Error("Prompt unavailable");
  return await app.prompt(PROMPT_TITLE, { inputs: [ /* … */ ] }); // let errors propagate
}
// handler:
// try { result = await promptDailyJotsConfig(...); }
// catch (e) { await showAlert(app, `Couldn't open the dialog: ${e.message}`); return ""; }
// if (result == null) { await notifyCancelled(app); return ""; }

// 2) Sanitize the tag at the boundary
export function normalizeTagInput(tagInput) {
  const raw = Array.isArray(tagInput) ? tagInput[0] : tagInput;
  const t = String(raw ?? "").split(",")[0].trim()
    .replace(/^#/, "").replace(/^@~\//, "");
  if (!t || /[\u0000-\u001f\u007f\\]/.test(t)) return DEFAULT_TAG;
  return t;
}

// 3) Reject impossible dates
const y = +yearStr, m = +monthStr, d = +dayStr;
const dt = new Date(y, m - 1, d);
if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return fallbackDate;
return dt;
```

---

## Resolution log (2026-12-03)

All 14 findings were fixed in the same session. Verification: **43/43 tests pass**, ESLint exit 0, Prettier clean, `node esbuild.js 16` bundle byte-identical to the committed build, and a behavioral probe confirms every reproduction now behaves correctly.

| # | Finding | Fix | Where | Test(s) |
|---|---------|-----|-------|---------|
| 1 | Prompt error reported as “cancelled” | `promptDailyJotsConfig` now **throws** on missing/rejecting prompt; returns `null` only for real cancellation. Entry handler catches it locally and shows `"Couldn't open the Daily Jots dialog: …"` instead of the cancel message. | `lib/api/amplenoteApi.js`, `daily-jots-generator.js` | `amplenoteApi.test.js` “rejects promptDailyJotsConfig…”; `daily-jots-generator.test.js` “reports a prompt failure (not a cancellation)…” |
| 2 | Tag not sanitized (Markdown injection) | `normalizeTagInput` strips leading `#`/`@~/` and surrounding slashes, rejects control chars + backslashes (code-point scan, not a control-char regex). `generateDates` normalizes the tag defensively; `formatGenerationSummary` escapes `*`. | `lib/dateUtils.js` | `dateUtils.test.js` “strips tag prefixes…”, “never emits tag-controlled newlines…”, “escapes asterisks in the summary tag…” |
| 3 | Impossible dates roll over | New `buildLocalDate()` round-trip check; `parseStartDate` rejects `2026-02-30`/`2026-13-01`/`2026-00-10` → fallback instead of rolling. | `lib/dateUtils.js` | `dateUtils.test.js` “rejects impossible calendar dates…” |
| 4 | `replaceSelection` fallback returns escaped Markdown | `insertMarkdownAtCursor` now alerts (`INSERT_FALLBACK_MESSAGE`) and returns `null` instead of the raw Markdown; handler returns `""`. | `lib/api/amplenoteApi.js`, `lib/constants.js`, `daily-jots-generator.js` | `amplenoteApi.test.js` fallback tests; `daily-jots-generator.test.js` “alerts and returns empty string when cursor insertion is unavailable” |
| 5 | Stale saved-parameter prefill | Module-level `cachedParams` (survives across invocations) is preferred over `app.settings`; `saveParams` updates it; `resetSavedParamsCache()` for tests. | `lib/api/amplenoteApi.js` | `amplenoteApi.test.js` “prefers the in-memory cache…”; `daily-jots-generator.test.js` “prefills the next run from the in-memory cache…” |
| 6 | Day-count parsing silently lenient | New `normalizeDayCount()` accepts only whole numbers / plain digit strings; `0`, negatives, `1e3`, decimals, text → `DEFAULT_DAYS`; oversized → `MAX_DAYS`. Used by both parsers. | `lib/dateUtils.js` | `dateUtils.test.js` “normalizes day counts strictly…” |
| 7 | `getSuffix` wrong beyond 31 | Uses last-two-digits (`day % 100`) for the 11–13 exception. | `lib/dateUtils.js` | `dateUtils.test.js` “uses the last two digits for the teen exception beyond 31” |
| 8 | `date` representation / timezone assumption | `parseStartDate` treats calendar-shaped strings (incl. ISO datetime date portion, with `Z`/offset) as **local** calendar days via `buildLocalDate`, avoiding off-by-one in negative offsets. | `lib/dateUtils.js` | `dateUtils.test.js` “parses the date portion of an ISO datetime as a local calendar day” |
| 9 | Hard-coded `en-US` + English ordinals | Documented as an explicit assumption (Jot titles are English/locale-independent); left configurable via `DATE_LOCALE` constant. No functional change — flagged for future localization. | `lib/constants.js`, docs | — (documented) |
| 10 | Large inserts unguarded | `confirmLargeList()` asks for confirmation above `LARGE_LIST_CONFIRM_THRESHOLD` (366) and sets `app.context.setStatus(...)` while generating. | `daily-jots-generator.js`, `lib/constants.js` | `daily-jots-generator.test.js` two large-list tests |
| 11 | Test coverage gaps | Added 13 tests covering every finding above. | `test/**` | 43 total (was 30) |
| 12 | Noisy/encoded test artifacts | Regenerated `.log` as clean **UTF-8** using the local Jest binary (no `npx` preamble); refreshed `.md`/`.txt`. | `test/*.log`, `test/*.md`, `test/*.txt`, `README.md` | — |
| 13 | Doc inaccuracies | Corrected “clamped to 1..MAX_DAYS” wording (actual: invalid → `DEFAULT_DAYS`), clarified error-vs-cancel, updated to local test runner. | `README.md`, `CODE_DOCUMENTATION.md`, `DESIGN_PHILOSOPHY.md` | — |
| 14 | Packaging parity | Added GPL-3.0 `LICENSE`. | `LICENSE` | — |

### Notes / decisions

- **Finding 9** (locale) is intentionally **not** a code change: hard-coding `en-US` is only wrong if Amplenote localizes Jot titles, which must be confirmed against the host. The assumption is now documented rather than silently baked in.
- **Finding 4** changes the public contract of `insertMarkdownAtCursor` from “return markdown on failure” to “return `null` + alert”. Callers were updated; the old behavior was actively harmful (reintroduced escaped output).
- **Finding 5**’s in-memory cache is safe because the plugin sandbox is kept loaded between invocations (per the Amplenote execution-environment reference) and `resetSavedParamsCache()` gives tests isolation.
- The control-character check uses a code-point loop (`hasUnsafeTagChars`) instead of a regex, because ESLint’s `no-control-regex` rule flags `[\u0000-\u001f]` in a pattern.

### Post-fix verification

```bash
node --experimental-vm-modules node_modules/jest/bin/jest.js "anp-16-daily-jots-generator/test"   # 43/43 pass
node node_modules/eslint/bin/eslint.js "anp-16-daily-jots-generator/daily-jots-generator.js" "anp-16-daily-jots-generator/lib" "anp-16-daily-jots-generator/test"  # exit 0
node node_modules/prettier/bin/prettier.cjs --check "anp-16-daily-jots-generator/**/*.js"         # clean
node esbuild.js 16                                                                                 # bundle in sync
```

```
2026-02-30 -> FALLBACK      2026-13-01 -> FALLBACK      2026-00-10 -> FALLBACK
days abc/0/1e3/10.9 -> [10,10,10,10]      suffix 111/112/113 -> ["th","th","th"]
tag #daily-jots -> "daily-jots"          tag @~/work -> "work"          tag newline -> "daily-jots"
bullets with newline tag -> daily-jots bullets (no injection)
summary tag "my*tag*" -> "Tag: my\*tag\*" (italics intact)
```

