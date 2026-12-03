/**
 * @file daily-jots-generator.js
 * @description Amplenote plugin entry point that prompts for Daily Jot configuration and
 * inserts a formatted bulleted list of `@~/tag/Month Day, Year` references plus a summary bullet.
 */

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
import { LARGE_LIST_CONFIRM_THRESHOLD } from "./lib/constants.js";

/**
 * Asks the user to confirm generating an unusually large list before building/inserting it.
 * Only prompts when `app.prompt` is available; otherwise proceeds without confirmation.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @param {number} numberOfDays - Number of days about to be generated.
 * @returns {Promise<boolean>} - True to proceed, false if the user declined.
 */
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

const plugin = {
    insertText: {
        /**
         * Prompts for tag, start date, day count, and sort order, remembers defaults in
         * Previous Parameters [Do not Edit!], and inserts formatted Daily Jots bullet entries at the cursor.
         *
         * @param {object} app - Amplenote plugin app API object.
         * @returns {Promise<string>} - Empty string after cursor insertion, cancellation, or error handling.
         */
        "List": async function (app) {
            try {
                const today = new Date();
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

                if (!(await confirmLargeList(app, numberOfDays))) {
                    await notifyCancelled(app);
                    return "";
                }

                if (numberOfDays > LARGE_LIST_CONFIRM_THRESHOLD) {
                    app?.context?.setStatus?.(`Generating ${numberOfDays} daily jots…`);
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

export default plugin;
