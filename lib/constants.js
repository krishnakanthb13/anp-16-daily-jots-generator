export const DEFAULT_TAG = "daily-jots";

export const DEFAULT_DAYS = 10;

export const MAX_DAYS = 3650;

export const SORT_ORDER = {
    CHRONOLOGICAL: "chronological",
    REVERSE: "reverse"
};

export const DEFAULT_SORT_ORDER = SORT_ORDER.CHRONOLOGICAL;

export const SETTINGS_KEY_PREVIOUS_PARAM = "Previous Parameters [Do not Edit!]";

export const PROMPT_TITLE = "Generate Daily Jots List";

export const PROMPT_INPUTS = {
    TAGS_LABEL: "Tag",
    START_DATE_LABEL: "Start Date",
    DAYS_LABEL: "Number of Days",
    DAYS_PLACEHOLDER: "e.g. 10",
    SORT_ORDER_LABEL: "Sort Order",
    SORT_ORDER_OPTIONS: [
        { label: "Chronological (Oldest → Newest)", value: SORT_ORDER.CHRONOLOGICAL },
        { label: "Reverse Chronological (Newest → Oldest)", value: SORT_ORDER.REVERSE }
    ]
};

export const CANCEL_MESSAGE = "Daily Jots generation cancelled.";

export const INSERT_FALLBACK_MESSAGE =
    "Couldn't insert the Daily Jots list at the cursor. Place your cursor inside a note and run the generator again.";

export const LARGE_LIST_CONFIRM_THRESHOLD = 366;

export const DATE_LOCALE = "en-US";

export const MS_PER_SECOND = 1000;

export const EPOCH_SECONDS_THRESHOLD = 1e11;
