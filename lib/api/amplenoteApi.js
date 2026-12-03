import {
    CANCEL_MESSAGE,
    PROMPT_INPUTS,
    PROMPT_TITLE,
    SETTINGS_KEY_PREVIOUS_PARAM
} from "../constants.js";
import { parseSavedParams, serializeSavedParams } from "../dateUtils.js";

/**
 * Loads previously saved parameters from the `Previous Parameters [Do not Edit!]` plugin setting.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @returns {{ tag: string, days: number, order: string }}
 */
export function loadSavedParams(app) {
    const raw = app?.settings?.[SETTINGS_KEY_PREVIOUS_PARAM];
    return parseSavedParams(raw);
}

/**
 * Persists the user's latest parameters to `Previous Parameters [Do not Edit!]` for future runs.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @param {{ tagSelect: string, numberOfDays: number, sortOrder: string }} params
 * @returns {Promise<void>}
 */
export async function saveParams(app, params) {
    if (typeof app?.setSetting !== "function") return;
    try {
        await app.setSetting(SETTINGS_KEY_PREVIOUS_PARAM, serializeSavedParams(params));
    } catch (error) {
        console.error("[DailyJots] Failed to persist Previous Parameters setting:", error);
    }
}

/**
 * Prompts the user to configure Daily Jots list generation options.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @param {{ defaultStartDateSeconds: number, savedParams: { tag: string, days: number, order: string } }} config
 * @returns {Promise<Array|null>} - Prompt inputs array or null if cancelled/unavailable.
 */
export async function promptDailyJotsConfig(app, { defaultStartDateSeconds, savedParams }) {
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

/**
 * Safely displays an Amplenote alert message when app.alert is available.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @param {string} message - Alert message text.
 * @returns {Promise<void>}
 */
export async function showAlert(app, message) {
    if (typeof app?.alert !== "function") return;
    try {
        await app.alert(message);
    } catch (error) {
        console.error("[DailyJots] Failed to show alert:", error);
    }
}

/**
 * Displays a cancellation notice to the user.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @returns {Promise<void>}
 */
export function notifyCancelled(app) {
    return showAlert(app, CANCEL_MESSAGE);
}

/**
 * Inserts markdown content at the current cursor/selection via app.context.replaceSelection
 * so Amplenote parses it as Markdown instead of escaping syntax characters with backslashes.
 * Returns "" on success to prevent double insertion, or falls back to returning markdown.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @param {string} markdown - Markdown content to insert.
 * @returns {Promise<string>} - Empty string when replaced via replaceSelection, or markdown fallback.
 */
export async function insertMarkdownAtCursor(app, markdown) {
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
