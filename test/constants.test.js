import {
    CANCEL_MESSAGE,
    DATE_LOCALE,
    DEFAULT_DAYS,
    DEFAULT_SORT_ORDER,
    DEFAULT_TAG,
    EPOCH_SECONDS_THRESHOLD,
    INSERT_FALLBACK_MESSAGE,
    LARGE_LIST_CONFIRM_THRESHOLD,
    MAX_DAYS,
    MS_PER_SECOND,
    PROMPT_INPUTS,
    PROMPT_TITLE,
    SETTINGS_KEY_PREVIOUS_PARAM,
    SORT_ORDER
} from "../lib/constants.js";

describe("constants — Happy Path", () => {
    it("defines expected default configuration and setting key", () => {
        expect(DEFAULT_TAG).toBe("daily-jots");
        expect(DEFAULT_DAYS).toBe(10);
        expect(MAX_DAYS).toBe(3650);
        expect(MAX_DAYS).toBeGreaterThanOrEqual(DEFAULT_DAYS);
        expect(SETTINGS_KEY_PREVIOUS_PARAM).toBe("Previous Parameters [Do not Edit!]");
        expect(DATE_LOCALE).toBe("en-US");
    });

    it("defines valid sort order constants and prompt metadata", () => {
        expect(SORT_ORDER).toEqual({
            CHRONOLOGICAL: "chronological",
            REVERSE: "reverse"
        });
        expect(DEFAULT_SORT_ORDER).toBe(SORT_ORDER.CHRONOLOGICAL);
        expect(PROMPT_TITLE).toBe("Generate Daily Jots List");
        expect(PROMPT_INPUTS.SORT_ORDER_OPTIONS).toHaveLength(2);
        expect(PROMPT_INPUTS.SORT_ORDER_OPTIONS.map((opt) => opt.value)).toEqual([
            SORT_ORDER.CHRONOLOGICAL,
            SORT_ORDER.REVERSE
        ]);
        expect(typeof CANCEL_MESSAGE).toBe("string");
        expect(CANCEL_MESSAGE.length).toBeGreaterThan(0);
    });

    it("defines the insertion-fallback message and a large-list threshold below MAX_DAYS", () => {
        expect(typeof INSERT_FALLBACK_MESSAGE).toBe("string");
        expect(INSERT_FALLBACK_MESSAGE.length).toBeGreaterThan(0);
        expect(LARGE_LIST_CONFIRM_THRESHOLD).toBeGreaterThan(DEFAULT_DAYS);
        expect(LARGE_LIST_CONFIRM_THRESHOLD).toBeLessThan(MAX_DAYS);
    });

    it("defines time conversion constants accurately", () => {
        expect(MS_PER_SECOND).toBe(1000);
        expect(EPOCH_SECONDS_THRESHOLD).toBe(1e11);
    });
});
