# Design Philosophy — `daily-jots-generator`

## Core Ideology

**Daily Jots Generator** turns a repetitive multi-day planning setup into a fast, predictable, single-prompt insertion—producing clean Amplenote Markdown bullets without corrupting syntax, losing preferences between runs, or cluttering the user's notebook.

---

## Key Architectural Decisions

### 1. Markdown-Safe Cursor Insertion (`replaceSelection` + Bullet Formatting)
Returning a multi-line `@~/...` string directly from an `insertText` action causes Amplenote to treat the payload as plain text—escaping `~` as `\~` and turning line breaks into trailing `\` hard breaks. Prefixing each entry with `- ` and inserting via `app.context.replaceSelection(markdown)` (returning `""` on success) lets Amplenote parse the output cleanly as a native bullet list, while preserving a string-return fallback if the selection context is unavailable.

### 2. Smart Memory Without Stale Dates (`Previous Parameters [Do not Edit!]`)
Users typically reuse the same planner tag, number of days, and sort order every time, while wanting **Start Date** to match the current day. Rather than leaving `Previous_Param` as a dead setting or forcing manual re-entry on every run, the plugin persists `{ tag, days, order }` as JSON under `Previous Parameters [Do not Edit!]` via `app.setSetting` and always resets **Start Date** to today via Amplenote's native `date` picker.

### 3. Unambiguous Prompt Controls
The original prompt used a free-text `MM/DD/YYYY` field and a confusing `"Reverse Chronological Order (Default: Chronological)"` checkbox whose boolean logic was inverted relative to its label. Replacing them with a native `type: "date"` picker and an explicit `"Sort Order"` dropdown (`Chronological (Oldest → Newest)` vs. `Reverse Chronological (Newest → Oldest)`) eliminates guesswork and input typos.

### 4. Strict Separation of Pure Logic and Side Effects
All date arithmetic, ordinal suffix rules, input normalization, settings JSON parsing, and summary formatting live in [`./lib/dateUtils.js`](./lib/dateUtils.js) with zero dependency on `app`. All `app.*` calls live exclusively in [`./lib/api/amplenoteApi.js`](./lib/api/amplenoteApi.js). This boundary keeps the entry point ([`./daily-jots-generator.js`](./daily-jots-generator.js)) slim and makes core logic trivially testable in Node/Jest without DOM or host shims.

### 5. Defensive Boundaries & Bounded Loops
External inputs from `app.prompt` and `app.settings` are never trusted blindly: malformed JSON falls back to defaults, date parsing tolerates all Amplenote `type: "date"` representations (epoch seconds, milliseconds, ISO `YYYY-MM-DD`, `Date` objects), day counts are clamped to `MAX_DAYS = 3650` to prevent accidental UI hangs, and every `app.*` call is guarded by `typeof` checks and `try/catch` blocks.
