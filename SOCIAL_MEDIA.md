# Social Media Release Drafts: Daily Jots Generator

## Released: Daily Jots Generator v0.0.10 (2026-12-03)

### LinkedIn

Excited to share Daily Jots Generator v0.0.10 for Amplenote!

If you plan across future days, run recurring project logs, or organize daily notes under custom tags, generating dated note references one by one gets repetitive fast. Daily Jots Generator lets you insert a clean, bulleted schedule of Daily Jot links at your cursor in seconds.

What's new in v0.0.10:

1. Revamped Native Prompt UX:
Pick your Start Date using Amplenote's native date picker (always defaulting to today), choose your Tag, enter the Number of Days, and pick Chronological or Reverse Chronological order from a clear Sort Order dropdown.

2. Remembers Your Defaults Automatically:
Your last-used Tag, Number of Days, and Sort Order are saved in Previous Parameters [Do not Edit!] (with an in-memory cache for back-to-back runs), so you never have to re-enter your setup every time.

3. Clean Bulleted Output + Summary Line:
Inserts clean Markdown bullets directly at your cursor without backslash escaping, and appends a short italic summary line showing the generation timestamp, tag, day count, sort order, and start date.

4. Hardened & Tested:
Includes tag sanitization, impossible-date rejection (like 2026-02-30), strict whole-number validation capped at 3,650 days, a confirmation guard above 366 days, and 43 passing Jest tests.

1-Click Install in Amplenote:
https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY

Watch the full video walkthrough:
https://youtu.be/sd8ju49R-us

Explore the open-source code, documentation, and compiled plugin bundle on GitHub:
https://github.com/krishnakanthb13/anp-16-daily-jots-generator

#OpenSource #Dev #Update #Amplenote #Productivity #PKM #JavaScript

---

### Twitter / X

Daily Jots Generator v0.0.10 for @amplenote! 🗓️
Date picker, saved defaults & clean bulleted links.

Install: https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY
Video: https://youtu.be/sd8ju49R-us
Code: https://github.com/krishnakanthb13/anp-16-daily-jots-generator

---

### Bluesky

Daily Jots Generator v0.0.10 for Amplenote 🗓️

• Native date picker & sort order
• Saved defaults + summary bullet

Install: https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY
Video: https://youtu.be/sd8ju49R-us
Code: https://github.com/krishnakanthb13/anp-16-daily-jots-generator

---

### Mastodon

Daily Jots Generator v0.0.10 for #Amplenote is out! 🗓️🚀

Insert clean, bulleted Daily Jot lists at your cursor:
• Native date picker & Sort Order selector
• Remembers Tag, Days & Order + summary bullet + 43 Jest tests

Install: https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY
Video: https://youtu.be/sd8ju49R-us
Code: https://github.com/krishnakanthb13/anp-16-daily-jots-generator

#PKM #Productivity #OpenSource #JavaScript

---

### Reddit

**Suggested Subreddits:** `r/Amplenote`, `r/NoteTaking`, `r/PKM`, `r/Productivity`, `r/javascript`, `r/webdev`, `r/programming`, `r/SideProject`  
**Suggested Title:** [Plugin Release] Daily Jots Generator v0.0.10 for Amplenote: Native date picker, remembered preferences, clean bulleted output & 43 Jest tests

Hey everyone!

I just released **v0.0.10** of **Daily Jots Generator** (`anp-16-daily-jots-generator`), an open-source Amplenote plugin that inserts a customizable, bulleted list of Daily Jot note references right at your cursor along with a compact generation summary.

### What It Does
Invoke `{Daily Jots Generator: List}` inside any note to open a single prompt where you configure:
- **Tag:** Pick any tag (remembers your last choice, defaulting to `daily-jots`).
- **Start Date:** Native Amplenote date picker (always defaults to today).
- **Number of Days:** Enter how many days to generate (`1`–`3650`, with a confirmation prompt above `366` days).
- **Sort Order:** `Chronological (Oldest → Newest)` or `Reverse Chronological (Newest → Oldest)`.

It inserts output like:
```markdown
- @~/-0-planner/December 5th, 2026
- @~/-0-planner/December 4th, 2026
- @~/-0-planner/December 3rd, 2026
- *Generated on Dec 3, 2026, 7:09 PM · Tag: -0-planner · 3 days (Reverse) · Start: Dec 3, 2026*
```

### What Changed Under the Hood in v0.0.10
- **Clean Markdown Insertion:** Returning multi-line `@~/...` strings directly from `insertText` causes Amplenote to escape `~` as `\~` and add trailing `\` hard breaks. Prefixing entries as `- ` bullets and inserting via `app.context.replaceSelection` (alerting loudly instead of returning escaped Markdown if selection context is unavailable) fixes that cleanly.
- **Persistent Preferences Without Stale Dates:** Saves `{ tag, days, order }` in `app.settings["Previous Parameters [Do not Edit!]"]` with an in-memory mirror so back-to-back runs prefill immediately, while Start Date always resets to today.
- **Input Hardening & Testing:** Modularized into `lib/constants.js`, `lib/dateUtils.js`, and `lib/api/amplenoteApi.js`, with tag sanitization, impossible calendar date rejection (`2026-02-30` → fallback), strict integer day-count validation, and **43 passing Jest tests** across 4 suites.

Install the plugin directly in Amplenote:
https://www.amplenote.com/plugins/vLQj5decWRQdYLNgMaqikYCY

Watch the video walkthrough:
https://youtu.be/sd8ju49R-us

Check out the full code, documentation, security audit (`0` Critical / `0` Warnings), and GPL v3 release on GitHub:
https://github.com/krishnakanthb13/anp-16-daily-jots-generator

Feedback and suggestions are always welcome!
