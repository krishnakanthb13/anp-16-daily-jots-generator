# Daily Jots Generator (`anp-16-daily-jots-generator`)

An Amplenote plugin that inserts a clean, customizable bulleted list of Daily Jot note references (`- @~/<tag>/<Month> <Day><ordinal>, <Year>`) plus a concise generation summary directly at your cursor.

---

## Quick Start

1. **Build the plugin bundle** (from the repository root):
   ```bash
   node esbuild.js 16
   ```
2. **Install in Amplenote**:
   - Create or open a plugin note in Amplenote and paste the contents of [`build/daily-jots-generator.compiled.js`](./build/daily-jots-generator.compiled.js) into its Code block.
   - Optionally add a setting row named `Previous Parameters [Do not Edit!]` in the plugin note's Settings table (or let the plugin create/update it automatically on first run).
3. **Run inside any note**:
   - Type `{` in the Amplenote editor and select **`Daily Jots Generator: List`**.
   - Choose your **Tag**, **Start Date** (defaults to today), **Number of Days**, and **Sort Order**, then submit.

---

## Features

- **Native Date Picker**: Pick any start date using Amplenote's `date` prompt control, defaulting automatically to today.
- **Persistent Preferences (`Previous Parameters [Do not Edit!]`)**: Automatically remembers your last-used **Tag**, **Number of Days**, and **Sort Order** across sessions so you don't have to re-enter them every time.
- **Chronological or Reverse Order**: Clear dropdown choice between `Chronological (Oldest → Newest)` and `Reverse Chronological (Newest → Oldest)`.
- **Clean Bullet Output**: Inserts Markdown bullets via `app.context.replaceSelection` (avoiding backslash-escaped `~` and trailing `\` line breaks), capped safely at `MAX_DAYS = 3650`. If the cursor insertion path is unavailable, the plugin alerts you instead of inserting escaped plain text.
- **Safe Tag Handling**: Tags are normalized (leading `#`/`@~/` stripped) and values containing control characters or backslashes are rejected, so a tag can never break out of a bullet or inject extra Markdown lines.
- **Impossible Dates Rejected**: Calendar-shaped start dates such as `2026-02-30` fall back to today instead of silently rolling over to another day.
- **Large-List Guard**: Generating more than `366` days asks for confirmation first and shows an in-progress status.
- **Summary Bullet**: Appends a compact italic summary line showing the generation timestamp, tag, day count, sort order, and start date:
  ```markdown
  - @~/-0-planner/December 5th, 2026
  - @~/-0-planner/December 4th, 2026
  - @~/-0-planner/December 3rd, 2026
  - *Generated on Dec 3, 2026, 7:09 PM · Tag: -0-planner · 3 days (Reverse) · Start: Dec 3, 2026*
  ```

---

## Configuration

| Setting Key | Managed By | Default | Description |
|---|---|---|---|
| `Previous Parameters [Do not Edit!]` | Plugin (`app.setSetting`) | `{"tag":"daily-jots","days":10,"order":"chronological"}` | Stores your last-used tag, day count (clamped to `3650`; invalid/incomplete values fall back to `10`), and sort order as JSON. Start Date always defaults to today. |

> **Note on day counts:** only plain whole numbers are accepted. Values like `0`, `-3`, `1e3`, `10.9`, or text fall back to the default (`10`) rather than being partially parsed.

---

## Development, Testing & Verification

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

---

## License

Licensed under the GNU General Public License v3.0 — see [LICENSE](./LICENSE).
