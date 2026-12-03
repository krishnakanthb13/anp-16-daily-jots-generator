# Daily Jots Generator (`anp-16-daily-jots-generator`)

An Amplenote plugin that inserts a clean, customizable bulleted list of Daily Jot note references (`- @~/<tag>/<Month> <Day><ordinal>, <Year>`) plus a concise generation summary directly at your cursor.

- **1-Click Install:** [Amplenote Plugin Directory](https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY)
- **Video Walkthrough:** [Watch on YouTube](https://youtu.be/sd8ju49R-us)
- **Suggested Material Icon:** `event_note`

---

## Installation

### Option 1: 1-Click Install (Recommended)
Install directly from the [Amplenote Plugin Directory](https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY).

### Option 2: Manual Plugin Note Setup
1. **Create a Plugin Note**: Create a new note in Amplenote (for example, `Daily Jots Generator Plugin`).
2. **Setup Metadata Table**: At the very top of the note, create a two-column table with `name`, `description`, `icon`, and `setting` rows (see the **Plugin Note Settings Table** below).
3. **Add Settings**: Ensure the `setting` row for `Previous Parameters [Do not Edit!]` is present if you want it visible in the plugin note table (the plugin also reads and updates it automatically via `app.setSetting`).
4. **Insert Code Block**: Below the table, add a single JavaScript code block (` ```javascript `).
5. **Paste Compiled Code**: Build (or copy directly from) [`build/daily-jots-generator.compiled.js`](./build/daily-jots-generator.compiled.js) and paste its full contents into that code block.
   ```bash
   # Build from repository root if regenerating the bundle
   node esbuild.js 16
   ```
6. **Activate**: Open **Account Settings** → **Plugins** in Amplenote and select the plugin note you created.

### Plugin Note Settings Table

| Field | Value |
| :--- | :--- |
| `name` | Daily Jots Generator |
| `description` | Generate a bulleted list of Daily Jot references with configurable tag, start date, day count, and sort order. |
| `icon` | `event_note` |
| `setting` | `Previous Parameters [Do not Edit!]` |

---

## Usage

### Commands

| Trigger | Action | Description |
| :--- | :--- | :--- |
| `{Daily Jots Generator: List}` | `insertText["List"]` | Opens a configuration prompt and inserts bulleted Daily Jot references plus a summary bullet at the cursor. |

### Prompt Options

1. **Tag** (`tags` picker): Target tag prefix for the generated `@~/<tag>/...` entries (defaults to `daily-jots`, remembered across runs).
2. **Start Date** (native `date` picker): Starting calendar day (always defaults to today).
3. **Number of Days** (`string`): Plain whole number of days to generate (`1`–`3650`; invalid values fall back to `10`). Lists above `366` days ask for confirmation first and report progress via `app.context.setStatus`.
4. **Sort Order** (`select`): `Chronological (Oldest → Newest)` or `Reverse Chronological (Newest → Oldest)`.

### Example Output

```markdown
- @~/-0-planner/December 5th, 2026
- @~/-0-planner/December 4th, 2026
- @~/-0-planner/December 3rd, 2026
- *Generated on Dec 3, 2026, 7:09 PM · Tag: -0-planner · 3 days (Reverse) · Start: Dec 3, 2026*
```

### Features & Safeguards

- **Clean Markdown Insertion**: Inserts bullets via `app.context.replaceSelection` (avoiding backslash-escaped `~` and trailing `\` hard breaks). If the cursor selection context is unavailable, the plugin alerts you instead of inserting escaped plain text.
- **Persistent Preferences (`Previous Parameters [Do not Edit!]`)**: Automatically saves your last-used **Tag**, **Number of Days**, and **Sort Order** via `app.setSetting` and mirrors them in an in-memory cache so back-to-back runs never read stale `app.settings`.
- **Safe Tag Handling**: Strips leading `#` / `@~/` and surrounding slashes, rejects control characters (including newlines) or backslashes, and escapes `*` in the summary bullet.
- **Impossible Dates Rejected**: Calendar-shaped start dates such as `2026-02-30` fall back to today instead of silently rolling over.

---

## Configuration

| Setting Key | Managed By | Default | Description |
|---|---|---|---|
| `Previous Parameters [Do not Edit!]` | Plugin (`app.setSetting`) | `{"tag":"daily-jots","days":10,"order":"chronological"}` | Stores your last-used tag, day count (clamped to `3650`; invalid/incomplete values fall back to `10`), and sort order as JSON. Start Date always defaults to today. |

> **Note on day counts:** Only plain whole numbers are accepted. Values like `0`, `-3`, `1e3`, `10.9`, or text fall back to the default (`10`) rather than being partially parsed.

---

## Technical Details

- **Entry Point ([`daily-jots-generator.js`](./daily-jots-generator.js))**: Thin `insertText["List"]` orchestrator with large-list confirmation and top-level error handling.
- **Modular Source (`lib/`)**:
  - [`lib/constants.js`](./lib/constants.js) — Defaults, `MAX_DAYS` (`3650`), `LARGE_LIST_CONFIRM_THRESHOLD` (`366`), prompt metadata, and setting keys.
  - [`lib/dateUtils.js`](./lib/dateUtils.js) — Pure, side-effect-free date parsing, tag normalization, ordinal suffixes, bullet generation, and summary formatting.
  - [`lib/api/amplenoteApi.js`](./lib/api/amplenoteApi.js) — Isolated `app.*` wrappers for prompt dialogs, settings persistence + in-memory cache, alerts, and `replaceSelection`.
- **Bundling (`esbuild.js`)**: Running `node esbuild.js 16` from the repository root bundles the ESM modules into a single Amplenote-ready IIFE at [`build/daily-jots-generator.compiled.js`](./build/daily-jots-generator.compiled.js).

### Development, Testing & Verification

```bash
# Format & lint (local binaries; avoids npx notices)
node node_modules/prettier/bin/prettier.cjs --check "anp-16-daily-jots-generator/daily-jots-generator.js" "anp-16-daily-jots-generator/lib/**/*.js" "anp-16-daily-jots-generator/test/*.js"
node node_modules/eslint/bin/eslint.js "anp-16-daily-jots-generator/daily-jots-generator.js" "anp-16-daily-jots-generator/lib" "anp-16-daily-jots-generator/test"

# Run Jest unit & regression tests (local binary; avoids an npx network fetch)
node --experimental-vm-modules node_modules/jest/bin/jest.js "anp-16-daily-jots-generator/test" --verbose

# Bundle compiled output
node esbuild.js 16
```

---

## Documentation

- [Code Documentation](./CODE_DOCUMENTATION.md) — Architecture and module-by-module API reference.
- [Design Philosophy](./DESIGN_PHILOSOPHY.md) — Rationale behind prompt UX, Markdown insertion, and persistence choices.
- [Security Audit](./SECURITY.md) — Vulnerability scan results and dependency audit.
- [Test Report](./test/daily-jots-generator.test.md) — Automated Jest coverage (4 suites, 43 tests).
- [Audit](./ds.md) — Findings, fixes, and verification notes.
- [Release Notes](./RELEASE_NOTES.md) — Version changelog (`v0.0.10`).
- [Social Media Drafts](./SOCIAL_MEDIA.md) — Release announcement drafts.
- [YouTube Prep](./youtube/PREP.md) — Video metadata, TTS director prompt, and walkthrough scripts ([Watch Video](https://youtu.be/sd8ju49R-us)).
- [Amplenote Plugin Directory](https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY) — 1-click installation page.

---

## License

Licensed under the GNU General Public License v3.0 — see [LICENSE](./LICENSE).
