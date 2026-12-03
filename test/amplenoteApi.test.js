import { jest } from "@jest/globals";
import {
    CANCEL_MESSAGE,
    DEFAULT_DAYS,
    DEFAULT_TAG,
    PROMPT_TITLE,
    SETTINGS_KEY_PREVIOUS_PARAM,
    SORT_ORDER
} from "../lib/constants.js";
import {
    insertMarkdownAtCursor,
    loadSavedParams,
    notifyCancelled,
    promptDailyJotsConfig,
    saveParams,
    showAlert
} from "../lib/api/amplenoteApi.js";

function createMockApp(overrides = {}) {
    const settings = {};
    return {
        settings,
        setSetting: jest.fn(async (key, val) => {
            settings[key] = String(val);
        }),
        prompt: jest.fn().mockResolvedValue(["-0-planner", 1796299200, "5", SORT_ORDER.REVERSE]),
        alert: jest.fn().mockResolvedValue(undefined),
        context: {
            replaceSelection: jest.fn().mockResolvedValue(true)
        },
        ...overrides
    };
}

describe("amplenoteApi — Happy Path", () => {
    it("loads and saves Previous Parameters [Do not Edit!] via app.settings and app.setSetting", async () => {
        const app = createMockApp();
        expect(loadSavedParams(app)).toEqual({
            tag: DEFAULT_TAG,
            days: DEFAULT_DAYS,
            order: SORT_ORDER.CHRONOLOGICAL
        });

        await saveParams(app, {
            tagSelect: "-0-planner",
            numberOfDays: 7,
            sortOrder: SORT_ORDER.REVERSE
        });

        expect(app.setSetting).toHaveBeenCalledWith(
            SETTINGS_KEY_PREVIOUS_PARAM,
            JSON.stringify({ tag: "-0-planner", days: 7, order: SORT_ORDER.REVERSE })
        );
        expect(loadSavedParams(app)).toEqual({
            tag: "-0-planner",
            days: 7,
            order: SORT_ORDER.REVERSE
        });
    });

    it("opens revamped prompt with native date picker, tag, days, and sort order select", async () => {
        const app = createMockApp();
        const savedParams = { tag: "-0-planner", days: 12, order: SORT_ORDER.REVERSE };

        const result = await promptDailyJotsConfig(app, {
            defaultStartDateSeconds: 1796299200,
            savedParams
        });

        expect(result).toEqual(["-0-planner", 1796299200, "5", SORT_ORDER.REVERSE]);
        expect(app.prompt).toHaveBeenCalledWith(PROMPT_TITLE, {
            inputs: [
                { label: "Tag", type: "tags", limit: 1, value: "-0-planner" },
                { label: "Start Date", type: "date", value: 1796299200 },
                { label: "Number of Days", type: "string", placeholder: "e.g. 10", value: "12" },
                expect.objectContaining({
                    label: "Sort Order",
                    type: "select",
                    value: SORT_ORDER.REVERSE
                })
            ]
        });
    });

    it("displays cancellation and generic alerts safely", async () => {
        const app = createMockApp();
        await notifyCancelled(app);
        expect(app.alert).toHaveBeenCalledWith(CANCEL_MESSAGE);

        await showAlert(app, "Custom message");
        expect(app.alert).toHaveBeenCalledWith("Custom message");
    });

    it("inserts markdown via replaceSelection and returns empty string on truthy or undefined result", async () => {
        const appTrue = createMockApp();
        expect(await insertMarkdownAtCursor(appTrue, "- @~/daily-jots/December 3rd, 2026")).toBe("");
        expect(appTrue.context.replaceSelection).toHaveBeenCalledWith("- @~/daily-jots/December 3rd, 2026");

        const appUndefined = createMockApp({
            context: { replaceSelection: jest.fn().mockResolvedValue(undefined) }
        });
        expect(await insertMarkdownAtCursor(appUndefined, "- item")).toBe("");
    });
});

describe("amplenoteApi — Edge Cases", () => {
    it("falls back to returning markdown when replaceSelection returns false or is unavailable", async () => {
        const appFalse = createMockApp({
            context: { replaceSelection: jest.fn().mockResolvedValue(false) }
        });
        expect(await insertMarkdownAtCursor(appFalse, "- item")).toBe("- item");

        const appNoCtx = createMockApp({ context: undefined });
        expect(await insertMarkdownAtCursor(appNoCtx, "- item")).toBe("- item");
    });

    it("handles missing app methods gracefully without throwing", async () => {
        await expect(saveParams(null, { tagSelect: "a", numberOfDays: 1, sortOrder: "chronological" })).resolves.toBeUndefined();
        await expect(showAlert({}, "hello")).resolves.toBeUndefined();
        expect(loadSavedParams(null)).toEqual({
            tag: DEFAULT_TAG,
            days: DEFAULT_DAYS,
            order: SORT_ORDER.CHRONOLOGICAL
        });
    });
});

describe("amplenoteApi — Error Handling", () => {
    it("logs and returns null if app.prompt is unavailable or throws", async () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        try {
            expect(
                await promptDailyJotsConfig({}, { defaultStartDateSeconds: 1000, savedParams: { tag: "t", days: 1, order: "chronological" } })
            ).toBeNull();

            const failingApp = createMockApp({
                prompt: jest.fn().mockRejectedValue(new Error("Prompt crashed"))
            });
            expect(
                await promptDailyJotsConfig(failingApp, {
                    defaultStartDateSeconds: 1000,
                    savedParams: { tag: "t", days: 1, order: "chronological" }
                })
            ).toBeNull();
            expect(errorSpy).toHaveBeenCalled();
        } finally {
            errorSpy.mockRestore();
        }
    });

    it("logs errors without crashing when setSetting or alert rejects", async () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        try {
            const app = createMockApp({
                setSetting: jest.fn().mockRejectedValue(new Error("Quota exceeded")),
                alert: jest.fn().mockRejectedValue(new Error("Alert blocked"))
            });

            await expect(
                saveParams(app, { tagSelect: "daily-jots", numberOfDays: 10, sortOrder: SORT_ORDER.CHRONOLOGICAL })
            ).resolves.toBeUndefined();
            await expect(notifyCancelled(app)).resolves.toBeUndefined();
            expect(errorSpy).toHaveBeenCalledTimes(2);
        } finally {
            errorSpy.mockRestore();
        }
    });

    it("logs a warning and falls back to returning markdown when replaceSelection throws", async () => {
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        try {
            const app = createMockApp({
                context: {
                    replaceSelection: jest.fn().mockRejectedValue(new Error("Selection lost"))
                }
            });
            const result = await insertMarkdownAtCursor(app, "- @~/daily-jots/December 3rd, 2026");
            expect(result).toBe("- @~/daily-jots/December 3rd, 2026");
            expect(warnSpy).toHaveBeenCalled();
        } finally {
            warnSpy.mockRestore();
        }
    });
});
