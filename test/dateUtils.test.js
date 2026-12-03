import { DEFAULT_DAYS, DEFAULT_TAG, MAX_DAYS, SORT_ORDER } from "../lib/constants.js";
import {
    formatGenerationSummary,
    generateDates,
    getSuffix,
    normalizeDayCount,
    normalizeTagInput,
    parseDailyJotInputs,
    parseSavedParams,
    parseStartDate,
    serializeSavedParams,
    toUnixSeconds
} from "../lib/dateUtils.js";

describe("dateUtils — Happy Path", () => {
    it("converts Date to Unix seconds with toUnixSeconds", () => {
        const date = new Date(2026, 11, 3, 12, 0, 0);
        expect(toUnixSeconds(date)).toBe(Math.floor(date.getTime() / 1000));
    });

    it("returns proper ordinal suffixes across 1..31", () => {
        expect(getSuffix(1)).toBe("st");
        expect(getSuffix(2)).toBe("nd");
        expect(getSuffix(3)).toBe("rd");
        expect(getSuffix(4)).toBe("th");
        expect(getSuffix(11)).toBe("th");
        expect(getSuffix(12)).toBe("th");
        expect(getSuffix(13)).toBe("th");
        expect(getSuffix(21)).toBe("st");
        expect(getSuffix(22)).toBe("nd");
        expect(getSuffix(23)).toBe("rd");
        expect(getSuffix(31)).toBe("st");
    });

    it("uses the last two digits for the teen exception beyond 31", () => {
        expect(getSuffix(101)).toBe("st");
        expect(getSuffix(111)).toBe("th");
        expect(getSuffix(112)).toBe("th");
        expect(getSuffix(113)).toBe("th");
        expect(getSuffix(121)).toBe("st");
    });

    it("generates chronological bullet entries across month/year boundaries", () => {
        const start = new Date(2026, 11, 30); // Dec 30, 2026
        expect(generateDates(start, 3, "daily-jots", true)).toEqual([
            "- @~/daily-jots/December 30th, 2026",
            "- @~/daily-jots/December 31st, 2026",
            "- @~/daily-jots/January 1st, 2027"
        ]);
    });

    it("generates reverse-chronological bullet entries when chronoOrder is false", () => {
        const start = new Date(2026, 11, 3);
        expect(generateDates(start, 3, "-0-planner", false)).toEqual([
            "- @~/-0-planner/December 5th, 2026",
            "- @~/-0-planner/December 4th, 2026",
            "- @~/-0-planner/December 3rd, 2026"
        ]);
    });

    it("formats a concise italic summary bullet with singular and plural day labels", () => {
        const now = new Date(2026, 11, 3, 19, 9);
        const single = formatGenerationSummary({
            generatedAt: now,
            tagSelect: "daily-jots",
            numberOfDays: 1,
            startDate: now,
            sortOrder: SORT_ORDER.CHRONOLOGICAL
        });
        expect(single).toContain("- *Generated on ");
        expect(single).toContain("Tag: daily-jots");
        expect(single).toContain("1 day (Chronological)");
        expect(single).toContain("Start: Dec 3, 2026*");

        const multi = formatGenerationSummary({
            generatedAt: now,
            tagSelect: "-0-planner",
            numberOfDays: 3,
            startDate: now,
            sortOrder: SORT_ORDER.REVERSE
        });
        expect(multi).toContain("3 days (Reverse)");
    });

    it("serializes and parses saved parameters roundtrip", () => {
        const serialized = serializeSavedParams({
            tagSelect: "-0-planner",
            numberOfDays: 14,
            sortOrder: SORT_ORDER.REVERSE
        });
        expect(parseSavedParams(serialized)).toEqual({
            tag: "-0-planner",
            days: 14,
            order: SORT_ORDER.REVERSE
        });
    });
});

describe("dateUtils — Edge Cases", () => {
    it("normalizes array, comma-separated string, whitespace, and empty tag inputs", () => {
        expect(normalizeTagInput(["work", "other"])).toBe("work");
        expect(normalizeTagInput("  personal , extra ")).toBe("personal");
        expect(normalizeTagInput("   ")).toBe(DEFAULT_TAG);
        expect(normalizeTagInput([])).toBe(DEFAULT_TAG);
        expect(normalizeTagInput(null)).toBe(DEFAULT_TAG);
    });

    it("strips tag prefixes/slashes and rejects control characters", () => {
        expect(normalizeTagInput("#daily-jots")).toBe("daily-jots");
        expect(normalizeTagInput("@~/work")).toBe("work");
        expect(normalizeTagInput("/work/")).toBe("work");
        expect(normalizeTagInput("work\n- injected")).toBe(DEFAULT_TAG);
        expect(normalizeTagInput("work\ttab")).toBe(DEFAULT_TAG);
        expect(normalizeTagInput("back\\slash")).toBe(DEFAULT_TAG);
    });

    it("never emits tag-controlled newlines or a double @~/ prefix in generated bullets", () => {
        const lines = generateDates(new Date(2026, 11, 3), 2, "work\n- evil", true);
        expect(lines).toEqual([
            "- @~/daily-jots/December 3rd, 2026",
            "- @~/daily-jots/December 4th, 2026"
        ]);
        const prefixed = generateDates(new Date(2026, 11, 3), 1, "@~/work", true);
        expect(prefixed).toEqual(["- @~/work/December 3rd, 2026"]);
    });

    it("escapes asterisks in the summary tag so italics stay intact", () => {
        const summary = formatGenerationSummary({
            generatedAt: new Date(2026, 11, 3, 19, 9),
            tagSelect: "my*tag*",
            numberOfDays: 1,
            startDate: new Date(2026, 11, 3),
            sortOrder: SORT_ORDER.CHRONOLOGICAL
        });
        expect(summary).toContain("Tag: my\\*tag\\*");
        expect(summary.endsWith("*")).toBe(true);
    });

    it("normalizes day counts strictly and rejects malformed numeric strings", () => {
        expect(normalizeDayCount("5")).toBe(5);
        expect(normalizeDayCount("  7 ")).toBe(7);
        expect(normalizeDayCount(3)).toBe(3);
        expect(normalizeDayCount("0")).toBe(DEFAULT_DAYS);
        expect(normalizeDayCount("-3")).toBe(DEFAULT_DAYS);
        expect(normalizeDayCount("1e3")).toBe(DEFAULT_DAYS);
        expect(normalizeDayCount("10.9")).toBe(DEFAULT_DAYS);
        expect(normalizeDayCount("abc")).toBe(DEFAULT_DAYS);
        expect(normalizeDayCount("")).toBe(DEFAULT_DAYS);
        expect(normalizeDayCount("9999999")).toBe(MAX_DAYS);
    });

    it("rejects impossible calendar dates instead of rolling them over", () => {
        const fallback = new Date(2026, 11, 3);
        expect(parseStartDate("2026-02-30", fallback)).toBe(fallback);
        expect(parseStartDate("2026-13-01", fallback)).toBe(fallback);
        expect(parseStartDate("2026-00-10", fallback)).toBe(fallback);
        expect(parseStartDate("2026-12-03", fallback).getDate()).toBe(3);
    });

    it("parses the date portion of an ISO datetime as a local calendar day", () => {
        const fallback = new Date(2026, 0, 1);
        const parsed = parseStartDate("2026-12-03T00:00:00.000Z", fallback);
        expect(parsed.getFullYear()).toBe(2026);
        expect(parsed.getMonth()).toBe(11);
        expect(parsed.getDate()).toBe(3);
        expect(parsed.getHours()).toBe(0);

        const withOffset = parseStartDate("2026-12-03T23:30:00-05:00", fallback);
        expect(withOffset.getDate()).toBe(3);
    });

    it("parses Date, epoch seconds, epoch ms, numeric string, YYYY-MM-DD, and invalid inputs", () => {
        const fallback = new Date(2026, 11, 3);
        const sample = new Date(2026, 5, 15);
        const seconds = Math.floor(sample.getTime() / 1000);

        expect(parseStartDate(null, fallback)).toBe(fallback);
        expect(parseStartDate("", fallback)).toBe(fallback);
        expect(parseStartDate("   ", fallback)).toBe(fallback);
        expect(parseStartDate(new Date("invalid"), fallback)).toBe(fallback);
        expect(parseStartDate(sample, fallback)).toBe(sample);
        expect(parseStartDate(seconds, fallback).getTime()).toBe(seconds * 1000);
        expect(parseStartDate(sample.getTime(), fallback).getTime()).toBe(sample.getTime());
        expect(parseStartDate(String(seconds), fallback).getTime()).toBe(seconds * 1000);

        const ymd = parseStartDate("2026-12-03", fallback);
        expect(ymd.getFullYear()).toBe(2026);
        expect(ymd.getMonth()).toBe(11);
        expect(ymd.getDate()).toBe(3);

        expect(parseStartDate("not-a-date", fallback)).toBe(fallback);
    });

    it("handles non-array result and invalid fallback in parseDailyJotInputs", () => {
        const fallback = new Date(2026, 11, 3);
        const parsedNull = parseDailyJotInputs(null, fallback);
        expect(parsedNull).toEqual({
            tagSelect: DEFAULT_TAG,
            startDate: fallback,
            numberOfDays: DEFAULT_DAYS,
            sortOrder: SORT_ORDER.CHRONOLOGICAL,
            chronoOrder: true
        });

        const parsedInvalidFallback = parseDailyJotInputs([], "bad-date");
        expect(parsedInvalidFallback.startDate).toBeInstanceOf(Date);
        expect(Number.isNaN(parsedInvalidFallback.startDate.getTime())).toBe(false);
    });

    it("returns empty array in generateDates for invalid startDate or non-positive days", () => {
        const valid = new Date(2026, 11, 3);
        expect(generateDates(null, 5, "daily-jots", true)).toEqual([]);
        expect(generateDates(new Date("invalid"), 5, "daily-jots", true)).toEqual([]);
        expect(generateDates(valid, 0, "daily-jots", true)).toEqual([]);
        expect(generateDates(valid, -3, "daily-jots", true)).toEqual([]);
        expect(generateDates(valid, Number.NaN, "daily-jots", true)).toEqual([]);
    });
});

describe("dateUtils — Error Handling & Security", () => {
    it("falls back to safe defaults when Previous Parameters JSON is malformed or non-object", () => {
        const expected = {
            tag: DEFAULT_TAG,
            days: DEFAULT_DAYS,
            order: SORT_ORDER.CHRONOLOGICAL
        };
        expect(parseSavedParams(undefined)).toEqual(expected);
        expect(parseSavedParams("{broken-json")).toEqual(expected);
        expect(parseSavedParams("null")).toEqual(expected);
        expect(parseSavedParams('"just a string"')).toEqual(expected);
        expect(parseSavedParams(JSON.stringify({ tag: " ", days: -5, order: "unknown" }))).toEqual(expected);
    });

    it("clamps oversized day counts to MAX_DAYS across parsers and generator", () => {
        const today = new Date(2026, 11, 3);
        expect(parseSavedParams(JSON.stringify({ days: 9999999 })).days).toBe(MAX_DAYS);
        expect(parseDailyJotInputs(["daily-jots", today, "9999999", "chronological"], today).numberOfDays).toBe(
            MAX_DAYS
        );
        expect(generateDates(today, 9999999, "daily-jots", true)).toHaveLength(MAX_DAYS);
    });
});

describe("dateUtils — Regression", () => {
    it("prefixes every generated entry with '- ' so Amplenote renders clean bullets without trailing backslashes", () => {
        const today = new Date(2026, 11, 3);
        const lines = generateDates(today, 2, "-0-planner", true);
        for (const line of lines) {
            expect(line.startsWith("- @~/")).toBe(true);
            expect(line.endsWith("\\")).toBe(false);
            expect(line.includes("\\~")).toBe(false);
        }
    });
});
