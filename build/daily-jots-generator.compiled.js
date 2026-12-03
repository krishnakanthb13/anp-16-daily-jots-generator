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
var DATE_LOCALE = "en-US";
var MS_PER_SECOND = 1e3;
var EPOCH_SECONDS_THRESHOLD = 1e11;

// anp-16-daily-jots-generator/lib/dateUtils.js
function toUnixSeconds(date) {
  return Math.floor(date.getTime() / MS_PER_SECOND);
}
function getSuffix(day) {
  if (day >= 11 && day <= 13) return "th";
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
function normalizeTagInput(tagInput) {
  if (Array.isArray(tagInput)) {
    const first = String(tagInput[0] || "").trim();
    return first || DEFAULT_TAG;
  }
  if (typeof tagInput === "string") {
    const first = tagInput.split(",")[0].trim();
    return first || DEFAULT_TAG;
  }
  return DEFAULT_TAG;
}
function epochToDate(epochValue, fallbackDate) {
  const ms = epochValue < EPOCH_SECONDS_THRESHOLD ? epochValue * MS_PER_SECOND : epochValue;
  const parsed = new Date(ms);
  return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed;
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
  const ymdMatch = trimmedInput.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymdMatch) {
    const [, yearStr, monthStr, dayStr] = ymdMatch;
    const parsed2 = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, parseInt(dayStr, 10));
    return Number.isNaN(parsed2.getTime()) ? fallbackDate : parsed2;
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
    const daysNum = parseInt(parsed.days, 10);
    return {
      tag: typeof parsed.tag === "string" && parsed.tag.trim() ? parsed.tag.trim() : DEFAULT_TAG,
      days: Number.isFinite(daysNum) && daysNum > 0 ? Math.min(daysNum, MAX_DAYS) : DEFAULT_DAYS,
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
  const parsedDays = parseInt(numberDays, 10);
  const sortOrder = sortOrderInput === SORT_ORDER.REVERSE ? SORT_ORDER.REVERSE : SORT_ORDER.CHRONOLOGICAL;
  return {
    tagSelect: normalizeTagInput(tagInput),
    startDate: parseStartDate(startDateInput, safeFallback),
    numberOfDays: Number.isFinite(parsedDays) && parsedDays > 0 ? Math.min(parsedDays, MAX_DAYS) : DEFAULT_DAYS,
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
  const monthFormatter = new Intl.DateTimeFormat(DATE_LOCALE, { month: "long" });
  const dates = [];
  for (let i = 0; i < dayCount; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    const day = date.getDate();
    const suffix = getSuffix(day);
    const monthName = monthFormatter.format(date);
    const formattedDate = `- @~/${tagSelect}/${monthName} ${day}${suffix}, ${date.getFullYear()}`;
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
  return `- *Generated on ${timestamp} \xB7 Tag: ${tagSelect} \xB7 ${daysLabel} (${orderLabel}) \xB7 Start: ${startLabel}*`;
}

// anp-16-daily-jots-generator/lib/api/amplenoteApi.js
function loadSavedParams(app) {
  const raw = app?.settings?.[SETTINGS_KEY_PREVIOUS_PARAM];
  return parseSavedParams(raw);
}
async function saveParams(app, params) {
  if (typeof app?.setSetting !== "function") return;
  try {
    await app.setSetting(SETTINGS_KEY_PREVIOUS_PARAM, serializeSavedParams(params));
  } catch (error) {
    console.error("[DailyJots] Failed to persist Previous Parameters setting:", error);
  }
}
async function promptDailyJotsConfig(app, { defaultStartDateSeconds, savedParams }) {
  if (typeof app?.prompt !== "function") {
    console.error("[DailyJots] app.prompt is unavailable.");
    return null;
  }
  try {
    return await app.prompt(PROMPT_TITLE, {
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
  } catch (error) {
    console.error("[DailyJots] Failed to open configuration prompt:", error);
    return null;
  }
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
    } catch (error) {
      console.warn("[DailyJots] replaceSelection failed, falling back to string return:", error);
    }
  }
  return markdown;
}

// anp-16-daily-jots-generator/daily-jots-generator.js
var plugin = {
  insertText: {
    /**
     * Prompts for tag, start date, day count, and sort order, remembers defaults in
     * Previous Parameters [Do not Edit!], and inserts formatted Daily Jots bullet entries at the cursor.
     */
    "List": async function(app) {
      try {
        const today = /* @__PURE__ */ new Date();
        const savedParams = loadSavedParams(app);
        const result = await promptDailyJotsConfig(app, {
          defaultStartDateSeconds: toUnixSeconds(today),
          savedParams
        });
        if (!result) {
          await notifyCancelled(app);
          return "";
        }
        const { tagSelect, startDate, numberOfDays, sortOrder, chronoOrder } = parseDailyJotInputs(result, today);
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
        return insertionResult;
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