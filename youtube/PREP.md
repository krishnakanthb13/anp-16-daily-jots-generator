# YouTube Video Preparation (PREP.md)

This document contains packaging metadata, a Gemini 3.8 Flash TTS Director Prompt, a user-focused walkthrough script, and a separate maintainer codebase walkthrough for the **Daily Jots Generator Plugin** (`v0.0.10`) in Amplenote.

---

## 1. Packaging Metadata

### Title Options
* **Option A (Clear & Direct):** How to Use the Daily Jots Generator Plugin in Amplenote
* **Option B (Benefit-driven):** Plan Weeks Ahead in Seconds with Amplenote's Daily Jots Generator Plugin!

### Thumbnail Plan
- **Background:** Solid Amplenote dark mode background (`#1E1E1E`).
- **Text Formatting:**
  - **"AMPLENOTE PLUGIN:"** uppercase, centered, in vibrant Amplenote blue (`#007AFF`).
  - **"DAILY JOTS GENERATOR"** placed immediately below in stark white, extra-large, bold typography.
- **Visual/Icon:** Official Amplenote logo/icon placed in the bottom-right corner of the thumbnail.

### Description

```text
🗓️ COMPLETE GUIDE TO THE DAILY JOTS GENERATOR PLUGIN FOR AMPLENOTE

A straightforward, fact-based walkthrough of the Daily Jots Generator plugin for Amplenote. Whether you are planning sprints, organizing project logs, or outlining upcoming days under a custom tag, this plugin lets you insert a clean, bulleted list of Daily Jot links—plus a generation summary—right at your cursor in seconds.

In this video, we walk through the configuration dialog, native date picker, remembered defaults, sort order options, large-list safeguards, and the final formatted output inside your notes.

🔗 ESSENTIAL LINKS & RESOURCES
* 1-Click Install in Amplenote: https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY
* Video Walkthrough (YouTube): https://youtu.be/sd8ju49R-us
* GitHub Repository: https://github.com/krishnakanthb13/anp-16-daily-jots-generator
* Try Amplenote (Sign Up): https://www.amplenote.com/signup?ref=7JGSMI4H0
* Explore My Amplenote Plugins: https://krishnakanthb13.github.io/A/
* Alternative Plugins Page: https://public.amplenote.com/Y3dy91/krishna-plugins
* Browse Official Amplenote Plugins: https://www.amplenote.com/plugins
* Support My Work & Development: https://krishnakanthb13.github.io/S/

🕒 VIDEO TIMESTAMPS
0:00 - Introduction & Overview
0:28 - Settings & Remembered Defaults
0:57 - Launching the Generate Daily Jots List Prompt
1:18 - Tag, Start Date, Number of Days & Sort Order
1:54 - Large-List Safeguard & Output Summary Bullet
2:44 - Wrap-Up & Resources

📋 FEATURE BREAKDOWN

GENERATE DAILY JOTS LIST COMMAND
* Slash / Brace Trigger: Invoke the List command directly inside any note to open the configuration dialog.
* Bulleted Daily Jot Output: Inserts one formatted bullet per day with your selected tag and ordinal date format.
* Generation Summary Bullet: Appends a concise italic summary line showing the generation timestamp, tag, day count, sort order, and start date.

CONFIGURATION & REMEMBERED DEFAULTS
* Tag Selection: Pick any tag (defaults to daily-jots) and remembers your last-used tag automatically.
* Native Start Date Picker: Choose any starting day with Amplenote's built-in calendar picker, always defaulting to today.
* Number of Days: Enter any whole number of days from 1 up to 3,650 (invalid or blank entries fall back to 10).
* Sort Order Selector: Switch cleanly between Chronological (Oldest to Newest) and Reverse Chronological (Newest to Oldest).
* Previous Parameters Setting: Automatically saves your Tag, Number of Days, and Sort Order so you don't have to re-enter them on every run.
* Large-List Confirmation: Lists larger than 366 days ask for confirmation first and display an in-progress status message.

#Amplenote #PKM #DailyJots #Productivity #NoteTaking #Planning #OpenSource
```

---

## 2. Gemini 3.8 Flash TTS Director Prompt

Use this complete prompt block directly in **Google AI Studio** (Speech / Audio generation workspace) or via the **Gemini API** using `gemini-3.8-flash-tts` or `gemini-3.8-flash-lite-tts`:

```text
AUDIO PROFILE:
Voice: Professional, friendly software developer and educator.
Accent: Clear, neutral American accent.
Pacing: Calm, articulate, conversational cadence with natural breathing room between sections.

SCENE:
Setting: Quiet recording studio, close-mic screencast narration with clean room tone and zero echo.

DIRECTOR'S NOTES:
Keep delivery conversational and strictly factual without hype or exaggeration.
Respect angle-bracket pause tags naturally (<short pause> for ~0.5 to 1.0 second, <long pause> for ~1.5 to 2.0 seconds).
Spell out acronyms cleanly when spoken, such as U-R-L.
Do not read punctuation, curly braces, or formatting symbols aloud.

TRANSCRIPT:
[warmly] Hello everyone! In this video, we are walking through the Daily Jots Generator plugin for Amplenote. If you use Daily Jots for sprint planning, project logs, or multi-day checklists, typing out dated note links one by one takes unnecessary effort. This plugin, available through the Amplenote Plugin Marketplace, lets you generate a clean, bulleted list of Daily Jot links directly at your cursor from a single dialog.

<long pause>

[clear enunciate] First, let's look at how settings and remembered defaults work. Once the plugin is active, it maintains a single setting called Previous Parameters, Do not Edit. You do not need to edit this setting manually. Every time you generate a list, the plugin automatically remembers your last-used Tag, Number of Days, and Sort Order. The next time you open the prompt, those three fields are already prefilled for you, while the Start Date always resets to today so you are ready to plan right away.

<long pause>

[confident] Now let's run the main feature inside a note. Place your cursor where you want the list to appear, and invoke the List command by typing open brace, Daily Jots Generator, colon, List, close brace, or choosing it from the insert menu. This opens the Generate Daily Jots List dialog with four clear options.

<short pause>

First is the Tag picker. By default it uses daily-jots, or whichever tag you picked last time—for example, a dedicated planner tag. Second is the Start Date field, which uses Amplenote's native calendar date picker and defaults to today's date. Third is Number of Days, where you enter a whole number such as ten, up to three thousand six hundred fifty days. If you leave it blank or enter something invalid like zero or letters, it safely falls back to ten days. Fourth is the Sort Order dropdown, where you can choose either Chronological from oldest to newest, or Reverse Chronological from newest to oldest.

<long pause>

[clear enunciate] Let's see what happens when you submit the dialog. If you request more than three hundred sixty-six days at once, the plugin asks for a quick confirmation and displays a status notice while building the list. When you confirm—or for any standard list—it inserts one bullet per day right at your cursor, formatted with your tag and full readable date. And right at the bottom, it adds a short italic summary bullet showing when the list was generated, the tag used, the number of days, the sort order, and the starting date.

<short pause>

If you click Cancel on the dialog, nothing is inserted and a brief cancellation notice lets you know no changes were made. And if your cursor was not placed inside an active note when running the command, the plugin displays an alert reminding you to place your cursor inside a note and try again.

<long pause>

[warmly] To recap: Daily Jots Generator gives you a single command—List—with a native date picker, remembered Tag, Day Count, and Sort Order defaults, a large-list safeguard, and clean bulleted output with a summary footer. Check out the links in the description for the GitHub repository and more Amplenote plugins. Thanks for watching!
```

---

## 3. Walkthrough Script (Fact-Based & User-Focused)

### Introduction & Overview
- **Goal:** Show how the Daily Jots Generator plugin creates a bulleted list of dated Daily Jot links at the cursor.
- **Spoken Summary:**
  - Introduce the plugin (available in the Amplenote Plugin Marketplace) for sprint planning, project tracking, and multi-day logs.
  - Note that everything runs from one prompt and inserts directly into your current note.

### Settings & Remembered Defaults
- **Setting:** `Previous Parameters [Do not Edit!]`
  - Automatically stores your last-used **Tag**, **Number of Days**, and **Sort Order**.
  - **Start Date** always resets to today so each new run starts fresh.
- **TL;DR:** Set your tag and day count once; future runs remember everything except Start Date (which stays on today).

### Using `{Daily Jots Generator: List}`
1. **Trigger:** Place your cursor inside a note and select `{Daily Jots Generator: List}`.
2. **Prompt Fields (`Generate Daily Jots List`):**
   - **Tag:** Native tag picker (defaults to `daily-jots` or your last-used tag).
   - **Start Date:** Native Amplenote `date` picker (defaults to today).
   - **Number of Days:** Whole number from `1` to `3,650` (blank or invalid inputs fall back to `10`).
   - **Sort Order:** Dropdown with `Chronological (Oldest → Newest)` and `Reverse Chronological (Newest → Oldest)`.
3. **Large-List Guard:** Asking for more than `366` days opens a confirmation prompt and shows an in-progress status message.
4. **Generated Output:**
   - Inserts one bullet per day (`- @~/<tag>/<Month> <Day><ordinal>, <Year>`).
   - Appends a single italic summary bullet (`- *Generated on <timestamp> · Tag: <tag> · <N> days (<Order>) · Start: <date>*`).
5. **Cancellation & Cursor Alerts:**
   - Cancelling shows `"Daily Jots generation cancelled."` without altering the note or saved preferences.
   - Running without an active editor cursor selection shows a clear reminder alert instead of inserting broken text.
- **TL;DR:** One prompt builds chronological or reverse bullet lists with remembered preferences, a large-list safeguard, and a summary footer.

---

## 4. Maintainer / Codebase Walkthrough (Developer Reference)

> *Use this section if producing a separate developer/maintainer video or onboarding walkthrough.*

- **Architecture:**
  - [`daily-jots-generator.js`](../daily-jots-generator.js): Thin entry point exposing `insertText["List"]`, `confirmLargeList()`, `app.context.setStatus()`, and top-level error boundaries.
  - [`lib/constants.js`](../lib/constants.js): Centralized defaults (`DEFAULT_TAG`, `DEFAULT_DAYS`, `MAX_DAYS = 3650`, `LARGE_LIST_CONFIRM_THRESHOLD = 366`, `SETTINGS_KEY_PREVIOUS_PARAM`, prompt metadata).
  - [`lib/dateUtils.js`](../lib/dateUtils.js): Pure utilities—`normalizeTagInput()` (prefix stripping + code-point control/backslash rejection), `normalizeDayCount()` (digits-only + clamping), `parseStartDate()` + `buildLocalDate()` (rejects impossible dates like `2026-02-30` and treats ISO date prefixes as local calendar days), `getSuffix()` (`% 100` teen rule), `generateDates()`, and `formatGenerationSummary()` (escapes `*`).
  - [`lib/api/amplenoteApi.js`](../lib/api/amplenoteApi.js): Side-effect isolation—in-memory `cachedParams` mirror + `app.setSetting` persistence, `promptDailyJotsConfig()` (throws on host errors, returns `null` only on cancel), and `insertMarkdownAtCursor()` (`app.context.replaceSelection` returning `""` on success, or alerting and returning `null` on failure to avoid Amplenote's `\~` / trailing-`\` escaping).
- **Build & Verification:**
  - Bundled via `node esbuild.js 16` into `build/daily-jots-generator.compiled.js` (349 lines).
  - Verified with 4 Jest suites / 43 passing tests (`test/*.test.js`), ESLint, Prettier, `npm audit` (0 vulnerabilities), and `SECURITY.md` (`0` Critical, `0` Warnings).
