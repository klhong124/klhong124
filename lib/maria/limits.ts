/**
 * What one visitor can send Maria. The browser shows these limits and
 * `app/api/chat/route.ts` enforces them, so this file stays free of imports.
 */

/** Characters in one question. */
export const MAX_MESSAGE_LENGTH = 800;

/** Questions in one chat. The next one needs a new chat. */
export const MAX_QUESTIONS = 12;

/** Characters in the whole chat, because the browser sends Maria's replies back too. */
export const MAX_HISTORY_LENGTH = 24_000;

/** Questions one visitor can ask, across chats. */
export const RATE_LIMITS = { perMinute: 8, perDay: 60 };
