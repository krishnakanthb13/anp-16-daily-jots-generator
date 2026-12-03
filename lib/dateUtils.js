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
    if (day >= 11 && day <= 13) return "th";
    switch (day % 10) {
        case 1: return "st";
        case 2: return "nd";
        case 3: return "rd";
        default: return "th";
    }
}

/**
 * Normalizes a `type: "tags"` prompt value (string or array) into a single tag string.
 *
 * @param {string|string[]|null|undefined} tagInput - Raw tag input from prompt.
 * @returns {string} - Normalized tag name or DEFAULT_TAG.
 */
export function normalizeTagInput(tagInput) {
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
 * Parses an Amplenote `type: "date"` prompt value (seconds, ms, Date, or date string) into a Date.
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

    const ymdMatch = trimmedInput.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (ymdMatch) {
        const [, yearStr, monthStr, dayStr] = ymdMatch;
        const parsed = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, parseInt(dayStr, 10));
        return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed;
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

    return `- *Generated on ${timestamp} · Tag: ${tagSelect} · ${daysLabel} (${orderLabel}) · Start: ${startLabel}*`;
}
