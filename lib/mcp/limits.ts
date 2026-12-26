/**
 * What one visitor can send through the Contact MCP. Leaving a message is
 * rarer than asking Maria a question, so the caps are tighter.
 */

/** Confirmed messages one visitor can send. */
export const CONTACT_MCP_RATE_LIMITS = { perMinute: 3, perDay: 8 };

/** MCP requests of any kind, including tools/list, from one visitor. */
export const CONTACT_MCP_REQUEST_LIMITS = { perMinute: 30, perDay: 200 };
