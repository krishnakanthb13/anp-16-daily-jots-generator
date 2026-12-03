(() => {
// anp-16-daily-jots-generator/lib/constants.js
var DEFAULT_TAG = "daily-jots";
var DEFAULT_DAYS = 10;
var MAX_DAYS = 3650;
var SORT_ORDER = {
  CHRONOLOGICAL: "chronological",
  REVERSE: "reverse"
};
var DEFAULT_SORT_ORDER = SORT_ORDER.CHRONOLOGICAL;
var SETTINGS_KEY_PREVIOUS_PARAM = "Previous Parameters [Do not Edit!]";
var PROMPT_TITLE = "Generate Daily Jots List";
var PROMPT_INPUTS = {
  TAGS_LABEL: "Tag",
  START_DATE_LABEL: "Start Date",
  DAYS_LABEL: "Number of Days",
  DAYS_PLACEHOLDER: "e.g. 10",
  SORT_ORDER_LABEL: "Sort Order",
  SORT_ORDER_OPTIONS: [
    { label: "Chronological (Oldest \u2192 Newest)", value: SORT_ORDER.CHRONOLOGICAL },
    { label: "Reverse Chronological (Newest \u2192 Oldest)", value: SORT_ORDER.REVERSE }
  ]
};
var CANCEL_MESSAGE = "Daily Jots generation cancelled.";
var INSERT_FALLBACK_MESSAGE = "Couldn't insert the Daily Jots list at the cursor. Place your cursor inside a note and run the generator again.";
var LARGE_LIST_CONFIRM_THRESHOLD = 366;
var DATE_LOCALE = "en-US";
var MS_PER_SECOND = 1e3;
var EPOCH_SECONDS_THRESHOLD = 1e11;

// anp-16-daily-jots-generator/lib/dateUtils.js
function toUnixSeconds(date) {
  return Math.floor(date.getTime() / MS_PER_SECOND);
}
function getSuffix(day) {
  const lastTwo = day % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return "th";
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}
function hasUnsafeTagChars(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 31 || code === 127 || code === 92) return true;
  }
  return false;
}
function normalizeTagInput(tagInput) {
  const raw = Array.isArray(tagInput) ? tagInput[0] : tagInput;
  if (raw == null) return DEFAULT_TAG;
  const first = String(raw).split(",")[0].trim().replace(/^#/, "").replace(/^@~\//, "").replace(/^\/+|\/+$/g, "").trim();
  if (!first || hasUnsafeTagChars(first)) {
    return DEFAULT_TAG;
  }
  return first;
}
function epochToDate(epochValue, fallbackDate) {
  const ms = epochValue < EPOCH_SECONDS_THRESHOLD ? epochValue * MS_PER_SECOND : epochValue;
  const parsed = new Date(ms);
  return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed;
}
function buildLocalDate(year, month, day) {
  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime()) || parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return null;
  }
  return parsed;
}
function normalizeDayCount(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) && value > 0 ? Math.min(value, MAX_DAYS) : DEFAULT_DAYS;
  }
  const trimmed = String(value ?? "").trim();
  if (!/^\d+$/.test(trimmed)) return DEFAULT_DAYS;
  const parsed = parseInt(trimmed, 10);
  return parsed > 0 ? Math.min(parsed, MAX_DAYS) : DEFAULT_DAYS;
}
function parseStartDate(startDateInput, fallbackDate) {
  if (startDateInput == null || startDateInput === "") {
    return fallbackDate;
  }
  if (startDateInput instanceof Date) {
    return Number.isNaN(startDateInput.getTime()) ? fallbackDate : startDateInput;
  }
  if (typeof startDateInput === "number") {
    return epochToDate(startDateInput, fallbackDate);
  }
  const trimmedInput = String(startDateInput).trim();
  if (!trimmedInput) return fallbackDate;
  if (/^\d{9,14}$/.test(trimmedInput)) {
    return epochToDate(Number(trimmedInput), fallbackDate);
  }
  const datePartMatch = trimmedInput.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (datePartMatch) {
    const [, yearStr, monthStr, dayStr] = datePartMatch;
    const parsed2 = buildLocalDate(parseInt(yearStr, 10), parseInt(monthStr, 10), parseInt(dayStr, 10));
    if (parsed2) return parsed2;
    return fallbackDate;
  }
  const parsed = new Date(trimmedInput);
  return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed;
}
function parseSavedParams(rawSetting) {
  const defaults = {
    tag: DEFAULT_TAG,
    days: DEFAULT_DAYS,
    order: DEFAULT_SORT_ORDER
  };
  if (!rawSetting || typeof rawSetting !== "string") {
    return defaults;
  }
  try {
    const parsed = JSON.parse(rawSetting);
    if (!parsed || typeof parsed !== "object") return defaults;
    return {
      tag: normalizeTagInput(parsed.tag),
      days: normalizeDayCount(parsed.days),
      order: parsed.order === SORT_ORDER.REVERSE ? SORT_ORDER.REVERSE : SORT_ORDER.CHRONOLOGICAL
    };
  } catch {
    return defaults;
  }
}
function serializeSavedParams({ tagSelect, numberOfDays, sortOrder }) {
  return JSON.stringify({
    tag: tagSelect,
    days: numberOfDays,
    order: sortOrder
  });
}
function parseDailyJotInputs(result, fallbackDate) {
  const safeFallback = fallbackDate instanceof Date && !Number.isNaN(fallbackDate.getTime()) ? fallbackDate : /* @__PURE__ */ new Date();
  const [tagInput, startDateInput, numberDays, sortOrderInput] = Array.isArray(result) ? result : [];
  const sortOrder = sortOrderInput === SORT_ORDER.REVERSE ? SORT_ORDER.REVERSE : SORT_ORDER.CHRONOLOGICAL;
  return {
    tagSelect: normalizeTagInput(tagInput),
    startDate: parseStartDate(startDateInput, safeFallback),
    numberOfDays: normalizeDayCount(numberDays),
    sortOrder,
    chronoOrder: sortOrder === SORT_ORDER.CHRONOLOGICAL
  };
}
function generateDates(startDate, days, tagSelect, chronoOrder) {
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
    return [];
  }
  const dayCount = Number.isFinite(days) && days > 0 ? Math.min(Math.floor(days), MAX_DAYS) : 0;
  if (dayCount === 0) {
    return [];
  }
  const safeTag = normalizeTagInput(tagSelect);
  const monthFormatter = new Intl.DateTimeFormat(DATE_LOCALE, { month: "long" });
  const dates = [];
  for (let i = 0; i < dayCount; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    const day = date.getDate();
    const suffix = getSuffix(day);
    const monthName = monthFormatter.format(date);
    const formattedDate = `- @~/${safeTag}/${monthName} ${day}${suffix}, ${date.getFullYear()}`;
    dates.push(formattedDate);
  }
  return chronoOrder ? dates : dates.reverse();
}
function formatGenerationSummary({ generatedAt, tagSelect, numberOfDays, startDate, sortOrder }) {
  const timestamp = generatedAt.toLocaleString(DATE_LOCALE, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
  const startLabel = startDate.toLocaleDateString(DATE_LOCALE, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
  const orderLabel = sortOrder === SORT_ORDER.REVERSE ? "Reverse" : "Chronological";
  const daysLabel = numberOfDays === 1 ? "1 day" : `${numberOfDays} days`;
  const safeTag = normalizeTagInput(tagSelect).replace(/\*/g, "\\*");
  return `- *Generated on ${timestamp} \xB7 Tag: ${safeTag} \xB7 ${daysLabel} (${orderLabel}) \xB7 Start: ${startLabel}*`;
}

// anp-16-daily-jots-generator/lib/api/amplenoteApi.js
var cachedParams = null;
function loadSavedParams(app) {
  if (cachedParams) return { ...cachedParams };
  const raw = app?.settings?.[SETTINGS_KEY_PREVIOUS_PARAM];
  return parseSavedParams(raw);
}
async function saveParams(app, params) {
  cachedParams = parseSavedParams(
    serializeSavedParams({
      tagSelect: params.tagSelect,
      numberOfDays: params.numberOfDays,
      sortOrder: params.sortOrder
    })
  );
  if (typeof app?.setSetting !== "function") return;
  try {
    await app.setSetting(SETTINGS_KEY_PREVIOUS_PARAM, serializeSavedParams(params));
  } catch (error) {
    console.error("[DailyJots] Failed to persist Previous Parameters setting:", error);
  }
}
async function promptDailyJotsConfig(app, { defaultStartDateSeconds, savedParams }) {
  if (typeof app?.prompt !== "function") {
    throw new Error("The plugin host did not provide a prompt dialog.");
  }
  return app.prompt(PROMPT_TITLE, {
    inputs: [
      {
        label: PROMPT_INPUTS.TAGS_LABEL,
        type: "tags",
        limit: 1,
        value: savedParams.tag
      },
      {
        label: PROMPT_INPUTS.START_DATE_LABEL,
        type: "date",
        value: defaultStartDateSeconds
      },
      {
        label: PROMPT_INPUTS.DAYS_LABEL,
        type: "string",
        placeholder: PROMPT_INPUTS.DAYS_PLACEHOLDER,
        value: String(savedParams.days)
      },
      {
        label: PROMPT_INPUTS.SORT_ORDER_LABEL,
        type: "select",
        value: savedParams.order,
        options: PROMPT_INPUTS.SORT_ORDER_OPTIONS
      }
    ]
  });
}
async function showAlert(app, message) {
  if (typeof app?.alert !== "function") return;
  try {
    await app.alert(message);
  } catch (error) {
    console.error("[DailyJots] Failed to show alert:", error);
  }
}
function notifyCancelled(app) {
  return showAlert(app, CANCEL_MESSAGE);
}
async function insertMarkdownAtCursor(app, markdown) {
  if (typeof app?.context?.replaceSelection === "function") {
    try {
      const replaced = await app.context.replaceSelection(markdown);
      if (replaced !== false) {
        return "";
      }
      console.warn("[DailyJots] replaceSelection returned false; the selection may have been lost.");
    } catch (error) {
      console.warn("[DailyJots] replaceSelection failed:", error);
    }
  }
  await showAlert(app, INSERT_FALLBACK_MESSAGE);
  return null;
}

// anp-16-daily-jots-generator/daily-jots-generator.js
async function confirmLargeList(app, numberOfDays) {
  if (numberOfDays <= LARGE_LIST_CONFIRM_THRESHOLD) return true;
  if (typeof app?.prompt !== "function") return true;
  try {
    const answer = await app.prompt(
      `This will generate ${numberOfDays} daily jot bullets. Continue?`,
      {
        inputs: [{ label: "Generate this many days?", type: "checkbox", value: true }]
      }
    );
    return Array.isArray(answer) ? answer[0] !== false : answer !== false;
  } catch (error) {
    console.warn("[DailyJots] Large-list confirmation failed; proceeding:", error);
    return true;
  }
}
var plugin = {
  insertText: {
    /**
     * Prompts for tag, start date, day count, and sort order, remembers defaults in
     * Previous Parameters [Do not Edit!], and inserts formatted Daily Jots bullet entries at the cursor.
     *
     * @param {object} app - Amplenote plugin app API object.
     * @returns {Promise<string>} - Empty string after cursor insertion, cancellation, or error handling.
     */
    "List": async function(app) {
      try {
        const today = /* @__PURE__ */ new Date();
        const savedParams = loadSavedParams(app);
        let result;
        try {
          result = await promptDailyJotsConfig(app, {
            defaultStartDateSeconds: toUnixSeconds(today),
            savedParams
          });
        } catch (error) {
          console.error("[DailyJots] Failed to open configuration prompt:", error);
          await showAlert(app, `Couldn't open the Daily Jots dialog: ${error?.message || error}`);
          return "";
        }
        if (!result) {
          await notifyCancelled(app);
          return "";
        }
        const { tagSelect, startDate, numberOfDays, sortOrder, chronoOrder } = parseDailyJotInputs(result, today);
        if (!await confirmLargeList(app, numberOfDays)) {
          await notifyCancelled(app);
          return "";
        }
        if (numberOfDays > LARGE_LIST_CONFIRM_THRESHOLD) {
          app?.context?.setStatus?.(`Generating ${numberOfDays} daily jots\u2026`);
        }
        const dates = generateDates(startDate, numberOfDays, tagSelect, chronoOrder);
        const summaryBullet = formatGenerationSummary({
          generatedAt: today,
          tagSelect,
          numberOfDays,
          startDate,
          sortOrder
        });
        const insertionResult = await insertMarkdownAtCursor(app, [...dates, summaryBullet].join("\n"));
        await saveParams(app, { tagSelect, numberOfDays, sortOrder });
        return insertionResult ?? "";
      } catch (error) {
        console.error("[DailyJots] Failed to generate Daily Jots list:", error);
        await showAlert(app, `Failed to generate Daily Jots list: ${error?.message || error}`);
        return "";
      }
    }
  }
};
var daily_jots_generator_default = plugin;


return daily_jots_generator_default;
})()