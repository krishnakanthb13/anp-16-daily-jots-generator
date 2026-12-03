import {
    formatGenerationSummary,
    generateDates,
    parseDailyJotInputs,
    toUnixSeconds
} from "./lib/dateUtils.js";
import {
    insertMarkdownAtCursor,
    loadSavedParams,
    notifyCancelled,
    promptDailyJotsConfig,
    saveParams,
    showAlert
} from "./lib/api/amplenoteApi.js";

const plugin = {
    insertText: {
        /**
         * Prompts for tag, start date, day count, and sort order, remembers defaults in
         * Previous Parameters [Do not Edit!], and inserts formatted Daily Jots bullet entries at the cursor.
         */
        "List": async function (app) {
            try {
                const today = new Date();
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

export default plugin;
