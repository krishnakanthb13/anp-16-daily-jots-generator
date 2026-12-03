import {
    CANCEL_MESSAGE,
    INSERT_FALLBACK_MESSAGE,
    PROMPT_INPUTS,
    PROMPT_TITLE,
    SETTINGS_KEY_PREVIOUS_PARAM
} from "../constants.js";
import { parseSavedParams, serializeSavedParams } from "../dateUtils.js";

/**
 * In-memory mirror of the last persisted parameters. `app.setSetting` is not guaranteed to be
 * reflected in `app.settings` before the next invocation (see API reference), so this cache —
 * which survives across invocations in the persistent plugin sandbox — keeps prompt prefill
 * fresh for back-to-back runs.
 *
 * @type {{ tag: string, days: number, order: string } | null}
 */
let cachedParams = null;

/**
 * Clears the in-memory parameters cache. Mirrors a sandbox reload and is used by tests to
 * isolate cases; production code never needs to call it.
 *
 * @returns {void}
 */
export function resetSavedParamsCache() {
    cachedParams = null;
}

/**
 * Loads previously saved parameters from the in-memory cache or the
 * `Previous Parameters [Do not Edit!]` plugin setting.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @returns {{ tag: string, days: number, order: string }}
 */
export function loadSavedParams(app) {
    if (cachedParams) return { ...cachedParams };
    const raw = app?.settings?.[SETTINGS_KEY_PREVIOUS_PARAM];
    return parseSavedParams(raw);
}

/**
 * Persists the user's latest parameters to `Previous Parameters [Do not Edit!]` for future runs
 * and updates the in-memory cache so the next invocation prefills with fresh values.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @param {{ tagSelect: string, numberOfDays: number, sortOrder: string }} params
 * @returns {Promise<void>}
 */
export async function saveParams(app, params) {
    cachedParams = parseSavedParams(
        serializeSavedParams({
            tagSelect: params.tagSelect,
            numberOfDays: params.numberOfDays,
            sortOrder: params.sortOrder
        })
    );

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
 * Resolves to the prompt result array, or `null` strictly when the user cancels. Unavailable
 * or failing prompts reject so callers can distinguish a genuine cancellation from an error.
 *
 * @param {object} app - Amplenote plugin app API object.
 * @param {{ defaultStartDateSeconds: number, savedParams: { tag: string, days: number, order: string } }} config
 * @returns {Promise<Array|null>} - Prompt inputs array or null if cancelled.
 * @throws {Error} - When `app.prompt` is unavailable or the prompt call fails.
 */
export async function promptDailyJotsConfig(app, { defaultStartDateSeconds, savedParams }) {
    if (typeof app?.prompt !== "function") {
        throw new Error("The plugin host did not provide a prompt dialog.");
    }

    return app.prompt(PROMPT_TITLE, {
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
 *
 * Returns `""` on success to prevent double insertion. When the cursor insertion path is
 * unavailable, fails, or reports `false`, notifies the user and returns `null` (instead of
 * returning raw Markdown, which Amplenote would insert as escaped plain text).
 *
 * @param {object} app - Amplenote plugin app API object.
 * @param {string} markdown - Markdown content to insert.
 * @returns {Promise<string|null>} - `""` on successful insertion, otherwise `null`.
 */
export async function insertMarkdownAtCursor(app, markdown) {
    if (typeof app?.context?.replaceSelection === "function") {
        try {
            const replaced = await app.context.replaceSelection(markdown);
            if (replaced !== false) {
                return "";
            }
            console.warn("[DailyJots] replaceSelection returned false; the selection may have been lost.");
        } catch (error) {
            console.warn("[DailyJots] replaceSelection failed:", error);
        }
    }

    await showAlert(app, INSERT_FALLBACK_MESSAGE);
    return null;
}
