import { jest } from "@jest/globals";
import plugin from "../daily-jots-generator.js";
import {
    CANCEL_MESSAGE,
    INSERT_FALLBACK_MESSAGE,
    LARGE_LIST_CONFIRM_THRESHOLD,
    SETTINGS_KEY_PREVIOUS_PARAM,
    SORT_ORDER
} from "../lib/constants.js";
import { resetSavedParamsCache } from "../lib/api/amplenoteApi.js";

function createMockApp(overrides = {}) {
    const settings = {};
    return {
        settings,
        setSetting: jest.fn(async (key, val) => {
            settings[key] = String(val);
        }),
        prompt: jest.fn().mockResolvedValue(["-0-planner", "2026-12-03", "3", SORT_ORDER.REVERSE]),
        alert: jest.fn().mockResolvedValue(undefined),
        context: {
            replaceSelection: jest.fn().mockResolvedValue(true)
        },
        ...overrides
    };
}

beforeEach(() => {
    resetSavedParamsCache();
});

describe("daily-jots-generator — Happy Path", () => {
    it("generates bullet entries plus summary bullet, inserts via replaceSelection, and persists Previous Parameters", async () => {
        const app = createMockApp();
        const result = await plugin.insertText["List"](app);

        expect(result).toBe("");
        expect(app.context.replaceSelection).toHaveBeenCalledTimes(1);

        const inserted = app.context.replaceSelection.mock.calls[0][0];
        const lines = inserted.split("\n");
        expect(lines).toHaveLength(4);
        expect(lines.slice(0, 3)).toEqual([
            "- @~/-0-planner/December 5th, 2026",
            "- @~/-0-planner/December 4th, 2026",
            "- @~/-0-planner/December 3rd, 2026"
        ]);
        expect(lines[3]).toMatch(/^- \*Generated on .+ · Tag: -0-planner · 3 days \(Reverse\) · Start: Dec 3, 2026\*$/);

        expect(app.setSetting).toHaveBeenCalledWith(
            SETTINGS_KEY_PREVIOUS_PARAM,
            JSON.stringify({ tag: "-0-planner", days: 3, order: SORT_ORDER.REVERSE })
        );
    });

    it("pre-fills subsequent prompt runs using saved Previous Parameters [Do not Edit!]", async () => {
        const app = createMockApp({
            settings: {
                [SETTINGS_KEY_PREVIOUS_PARAM]: JSON.stringify({
                    tag: "-0-planner",
                    days: 15,
                    order: SORT_ORDER.REVERSE
                })
            }
        });

        await plugin.insertText["List"](app);
        const promptCall = app.prompt.mock.calls[0][1];
        expect(promptCall.inputs[0].value).toBe("-0-planner");
        expect(promptCall.inputs[2].value).toBe("15");
        expect(promptCall.inputs[3].value).toBe(SORT_ORDER.REVERSE);
    });

    it("prefills the next run from the in-memory cache even if app.settings is stale", async () => {
        const app = createMockApp();
        app.setSetting = jest.fn().mockResolvedValue(undefined); // settings snapshot never updates

        await plugin.insertText["List"](app);
        await plugin.insertText["List"](app);

        const secondPrompt = app.prompt.mock.calls[1][1];
        expect(secondPrompt.inputs[0].value).toBe("-0-planner");
        expect(secondPrompt.inputs[2].value).toBe("3");
        expect(secondPrompt.inputs[3].value).toBe(SORT_ORDER.REVERSE);
    });
});

describe("daily-jots-generator — Edge Cases", () => {
    it("alerts user and returns empty string without persisting settings when prompt is cancelled", async () => {
        const app = createMockApp({
            prompt: jest.fn().mockResolvedValue(null)
        });

        const result = await plugin.insertText["List"](app);
        expect(result).toBe("");
        expect(app.alert).toHaveBeenCalledWith(CANCEL_MESSAGE);
        expect(app.setSetting).not.toHaveBeenCalled();
        expect(app.context.replaceSelection).not.toHaveBeenCalled();
    });

    it("reports a prompt failure (not a cancellation) when the prompt rejects", async () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        try {
            const app = createMockApp({
                prompt: jest.fn().mockRejectedValue(new Error("Host broke"))
            });

            const result = await plugin.insertText["List"](app);
            expect(result).toBe("");
            expect(app.alert).toHaveBeenCalledWith(expect.stringContaining("Couldn't open the Daily Jots dialog"));
            expect(app.alert).not.toHaveBeenCalledWith(CANCEL_MESSAGE);
            expect(app.context.replaceSelection).not.toHaveBeenCalled();
            expect(errorSpy).toHaveBeenCalled();
        } finally {
            errorSpy.mockRestore();
        }
    });

    it("alerts and returns empty string when cursor insertion is unavailable", async () => {
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        try {
            const app = createMockApp({
                prompt: jest.fn().mockResolvedValue(["daily-jots", "2026-12-03", "2", SORT_ORDER.CHRONOLOGICAL]),
                context: { replaceSelection: jest.fn().mockResolvedValue(false) }
            });

            const result = await plugin.insertText["List"](app);
            expect(result).toBe("");
            expect(app.alert).toHaveBeenCalledWith(INSERT_FALLBACK_MESSAGE);
            // Settings are still persisted so the user's choices are remembered.
            expect(app.setSetting).toHaveBeenCalled();
        } finally {
            warnSpy.mockRestore();
        }
    });

    it("confirms before generating an unusually large list and aborts when declined", async () => {
        const app = createMockApp();
        app.prompt = jest
            .fn()
            .mockResolvedValueOnce(["daily-jots", "2026-12-03", String(LARGE_LIST_CONFIRM_THRESHOLD + 1), SORT_ORDER.CHRONOLOGICAL])
            .mockResolvedValueOnce([false]);

        const result = await plugin.insertText["List"](app);
        expect(result).toBe("");
        expect(app.context.replaceSelection).not.toHaveBeenCalled();
        expect(app.alert).toHaveBeenCalledWith(CANCEL_MESSAGE);
        expect(app.prompt).toHaveBeenCalledTimes(2);
    });

    it("sets a status and proceeds when a large list is confirmed", async () => {
        const setStatus = jest.fn();
        const app = createMockApp({
            prompt: jest
                .fn()
                .mockResolvedValueOnce(["daily-jots", "2026-12-03", String(LARGE_LIST_CONFIRM_THRESHOLD + 1), SORT_ORDER.CHRONOLOGICAL])
                .mockResolvedValueOnce([true]),
            context: { replaceSelection: jest.fn().mockResolvedValue(true), setStatus }
        });

        await plugin.insertText["List"](app);
        expect(setStatus).toHaveBeenCalledWith(expect.stringContaining("daily jots"));
        expect(app.context.replaceSelection).toHaveBeenCalledTimes(1);
    });
});

describe("daily-jots-generator — Error Handling", () => {
    it("catches unexpected errors inside List handler, alerts user, and returns empty string", async () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        try {
            const brokenApp = {
                get settings() {
                    throw new Error("Settings store corrupted");
                },
                alert: jest.fn().mockResolvedValue(undefined)
            };

            const result = await plugin.insertText["List"](brokenApp);
            expect(result).toBe("");
            expect(brokenApp.alert).toHaveBeenCalledWith(
                expect.stringContaining("Failed to generate Daily Jots list: Settings store corrupted")
            );
            expect(errorSpy).toHaveBeenCalled();
        } finally {
            errorSpy.mockRestore();
        }
    });
});
