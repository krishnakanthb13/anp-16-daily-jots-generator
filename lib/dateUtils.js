import {
    DATE_LOCALE,
    DEFAULT_DAYS,
    DEFAULT_SORT_ORDER,
    DEFAULT_TAG,
    EPOCH_SECONDS_THRESHOLD,
    MAX_DAYS,
    MS_PER_SECOND,
    SORT_ORDER
} from "./constants.js";

/**
 * Converts a Date object to Unix epoch seconds for Amplenote `type: "date"` prompt inputs.
 *
 * @param {Date} date - The date to convert.
 * @returns {number} - Unix timestamp in seconds.
 */
export function toUnixSeconds(date) {
    return Math.floor(date.getTime() / MS_PER_SECOND);
}

/**
 * Determines the appropriate ordinal suffix for a day of the month.
 *
 * @param {number} day - The day of the month.
 * @returns {string} - The ordinal suffix ('st', 'nd', 'rd', or 'th').
 */
export function getSuffix(day) {
    const lastTwo = day % 100;
    if (lastTwo >= 11 && lastTwo <= 13) return "th";
    switch (day % 10) {
        case 1: return "st";
        case 2: return "nd";
        case 3: return "rd";
        default: return "th";
    }
}

/**
 * Reports whether a string contains an ASCII control character or a backslash.
 * Such characters can break out of the generated Markdown bullet or corrupt the
 * `@~/...` tag reference, so tags containing them are rejected.
 *
 * @param {string} value - Candidate tag text.
 * @returns {boolean} - True when the value contains a disallowed character.
 */
function hasUnsafeTagChars(value) {
    for (let i = 0; i < value.length; i++) {
        const code = value.charCodeAt(i);
        if (code <= 0x1f || code === 0x7f || code === 0x5c) return true;
    }
    return false;
}

/**
 * Normalizes a `type: "tags"` prompt value (string or array) into a single tag string.
 *
 * Strips a leading `#` or `@~/` prefix, surrounding slashes, and rejects values that
 * contain control characters (including newlines) or backslashes so a tag cannot break
 * out of the generated Markdown bullet or corrupt the `@~/...` tag reference.
 *
 * @param {string|string[]|null|undefined} tagInput - Raw tag input from prompt.
 * @returns {string} - Normalized tag name or DEFAULT_TAG.
 */
export function normalizeTagInput(tagInput) {
    const raw = Array.isArray(tagInput) ? tagInput[0] : tagInput;
    if (raw == null) return DEFAULT_TAG;

    const first = String(raw)
        .split(",")[0]
        .trim()
        .replace(/^#/, "")
        .replace(/^@~\//, "")
        .replace(/^\/+|\/+$/g, "")
        .trim();

    if (!first || hasUnsafeTagChars(first)) {
        return DEFAULT_TAG;
    }
    return first;
}

/**
 * Converts a Unix epoch value (in seconds or milliseconds) into a Date instance.
 *
 * @param {number} epochValue - Unix timestamp in seconds (< EPOCH_SECONDS_THRESHOLD) or milliseconds.
 * @param {Date} fallbackDate - Fallback date when conversion produces an invalid Date.
 * @returns {Date}
 */
function epochToDate(epochValue, fallbackDate) {
    const ms = epochValue < EPOCH_SECONDS_THRESHOLD ? epochValue * MS_PER_SECOND : epochValue;
    const parsed = new Date(ms);
    return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed;
}

/**
 * Builds a local-midnight Date from year/month/day components, rejecting impossible
 * calendar dates (e.g. 2026-02-30) instead of letting the Date constructor roll them over.
 *
 * @param {number} year - Four-digit year.
 * @param {number} month - 1-based month.
 * @param {number} day - Day of month.
 * @returns {Date|null} - The Date, or null when the components are out of range.
 */
function buildLocalDate(year, month, day) {
    const parsed = new Date(year, month - 1, day);
    if (
        Number.isNaN(parsed.getTime()) ||
        parsed.getFullYear() !== year ||
        parsed.getMonth() !== month - 1 ||
        parsed.getDate() !== day
    ) {
        return null;
    }
    return parsed;
}

/**
 * Normalizes a day-count input into an integer within `1..MAX_DAYS`.
 * Accepts only plain digit strings or integers; anything else falls back to DEFAULT_DAYS.
 *
 * @param {string|number|null|undefined} value - Raw day-count input.
 * @returns {number} - A positive integer day count.
 */
export function normalizeDayCount(value) {
    if (typeof value === "number") {
        return Number.isInteger(value) && value > 0 ? Math.min(value, MAX_DAYS) : DEFAULT_DAYS;
    }
    const trimmed = String(value ?? "").trim();
    if (!/^\d+$/.test(trimmed)) return DEFAULT_DAYS;
    const parsed = parseInt(trimmed, 10);
    return parsed > 0 ? Math.min(parsed, MAX_DAYS) : DEFAULT_DAYS;
}

/**
 * Parses an Amplenote `type: "date"` prompt value (seconds, ms, Date, or date string) into a Date.
 *
 * Calendar-date strings (`YYYY-MM-DD`, and the date portion of ISO datetime strings) are
 * interpreted as local calendar days so a UTC-based `Z`/offset suffix cannot shift the
 * generated range by a day in negative-offset timezones. Out-of-range calendar dates fall
 * back rather than silently rolling over.
 *
 * @param {number|string|Date|null|undefined} startDateInput - Raw date value from prompt.
 * @param {Date} fallbackDate - Fallback date when input is empty or invalid.
 * @returns {Date} - Parsed Date instance.
 */
export function parseStartDate(startDateInput, fallbackDate) {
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
        const parsed = buildLocalDate(parseInt(yearStr, 10), parseInt(monthStr, 10), parseInt(dayStr, 10));
        if (parsed) return parsed;

        // A YYYY-MM-DD-shaped string with an impossible calendar date is treated as invalid
        // rather than being re-parsed by the lenient generic fallback below.
        return fallbackDate;
    }

    const parsed = new Date(trimmedInput);
    return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed;
}

/**
 * Parses a stored `Previous Parameters [Do not Edit!]` setting JSON string into prompt defaults.
 *
 * @param {string|undefined|null} rawSetting - Raw string from app.settings["Previous Parameters [Do not Edit!]"].
 * @returns {{ tag: string, days: number, order: string }}
 */
export function parseSavedParams(rawSetting) {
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

/**
 * Serializes user parameters for storage in `Previous Parameters [Do not Edit!]`.
 *
 * @param {{ tagSelect: string, numberOfDays: number, sortOrder: string }} params
 * @returns {string}
 */
export function serializeSavedParams({ tagSelect, numberOfDays, sortOrder }) {
    return JSON.stringify({
        tag: tagSelect,
        days: numberOfDays,
        order: sortOrder
    });
}

/**
 * Parses raw prompt result values into normalized configuration options.
 *
 * @param {Array} result - The array returned by app.prompt.
 * @param {Date} fallbackDate - Fallback start date when none is supplied.
 * @returns {{ tagSelect: string, startDate: Date, numberOfDays: number, sortOrder: string, chronoOrder: boolean }}
 */
export function parseDailyJotInputs(result, fallbackDate) {
    const safeFallback = fallbackDate instanceof Date && !Number.isNaN(fallbackDate.getTime())
        ? fallbackDate
        : new Date();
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

/**
 * Generates a list of formatted daily jot bullet entries starting from a specified date.
 *
 * @param {Date} startDate - The starting date for date generation.
 * @param {number} days - Number of days to generate from startDate (clamped to MAX_DAYS).
 * @param {string} tagSelect - Tag prefix used for each daily jot link.
 * @param {boolean} chronoOrder - Whether to keep ascending order (false reverses the list).
 * @returns {string[]} - An array of formatted daily jot bullet strings.
 */
export function generateDates(startDate, days, tagSelect, chronoOrder) {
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

/**
 * Formats a concise summary bullet describing the generated Daily Jots list.
 *
 * @param {object} details
 * @param {Date} details.generatedAt - Timestamp when generation ran.
 * @param {string} details.tagSelect - Selected tag name.
 * @param {number} details.numberOfDays - Number of generated days.
 * @param {Date} details.startDate - Starting date used for generation.
 * @param {string} details.sortOrder - Sort order identifier ("chronological" or "reverse").
 * @returns {string} - Markdown bullet summary line.
 */
export function formatGenerationSummary({ generatedAt, tagSelect, numberOfDays, startDate, sortOrder }) {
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
    // Neutralize asterisks so a tag cannot prematurely close the italic summary wrapper.
    const safeTag = normalizeTagInput(tagSelect).replace(/\*/g, "\\*");

    return `- *Generated on ${timestamp} · Tag: ${safeTag} · ${daysLabel} (${orderLabel}) · Start: ${startLabel}*`;
}
