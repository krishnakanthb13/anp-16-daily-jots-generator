# Security Audit — daily-jots-generator

**Date**: 2026-12-03 (Post-Fix Verification)
**Auditor**: Agent

## Summary

| Severity    | Count |
|-------------|-------|
| 🔴 Critical | 0     |
| 🟡 Warning  | 0     |
| 🟢 Passed   | 9     |

## Findings

### 🔴 Critical
- None found.

### 🟡 Warning
- None remaining.

### 🟢 Passed
- **Bounded loop / DoS protection**: `MAX_DAYS = 3650` ([lib/constants.js](./lib/constants.js#L5)) is enforced across `normalizeDayCount()`, `parseSavedParams()`, `parseDailyJotInputs()`, and `generateDates()` ([lib/dateUtils.js](./lib/dateUtils.js#L125-L266)), preventing runaway loops or exceeding Amplenote's Markdown payload cap.
- **No hardcoded secrets**: Scanned all `.js` files ([daily-jots-generator.js](./daily-jots-generator.js), [lib/](./lib/), [build/](./build/)); only `SETTINGS_KEY_PREVIOUS_PARAM` (`"Previous Parameters [Do not Edit!]"`) matched `key` (a non-secret Amplenote setting identifier).
- **No `eval()` / dynamic code execution**: Zero occurrences of `eval(`, `new Function`, `innerHTML`, or `document.write`.
- **No HTML/DOM XSS vectors**: Plugin outputs Markdown bullets only via `app.context.replaceSelection` (and renders no custom HTML embeds or raw HTML strings). There is no plain-string fallback that hands unescaped content back to the editor.
- **No external network requests**: Zero `fetch(` or external HTTP calls; all data stays local to the Amplenote client and `app.settings`.
- **Safe settings deserialization**: `parseSavedParams()` ([lib/dateUtils.js](./lib/dateUtils.js)) wraps `JSON.parse()` in `try/catch`, checks object shape, and falls back to safe defaults on malformed data.
- **Tag injection / Markdown breakout prevented**: `normalizeTagInput()` ([lib/dateUtils.js](./lib/dateUtils.js)) strips a leading `#`/`@~/` and surrounding slashes and rejects any tag containing ASCII control characters (newlines included) or backslashes, so a tag value cannot inject extra Markdown lines or corrupt the `@~/...` reference. `formatGenerationSummary()` escapes asterisks in the tag so the italic wrapper can't be broken.
- **No silent degradation into escaped output**: `insertMarkdownAtCursor()` ([lib/api/amplenoteApi.js](./lib/api/amplenoteApi.js)) never returns raw Markdown on failure — it alerts the user and returns `null`, avoiding the `\~`/trailing-`\` escaping the plugin exists to prevent.
- **Dependency audit (`npm audit`)**: `0` vulnerabilities reported across root [package.json](../package.json) (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`); this plugin imports zero third-party runtime packages.

---

## Prior Audit — 2026-12-03 (Initial Sweep)

| Severity    | Count |
|-------------|-------|
| 🔴 Critical | 0     |
| 🟡 Warning  | 1     |
| 🟢 Passed   | 6     |

### Prior Findings
- **🟡 Warning (Resolved)**: Unbounded loop on user-supplied day count in `parseDailyJotInputs()` and `generateDates()` ([lib/dateUtils.js](./lib/dateUtils.js)) — fixed by introducing `MAX_DAYS = 3650` clamping.
