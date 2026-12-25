/** Maria's Markdown as a sentence a screen reader can announce, without the symbols and addresses. */
export function toPlainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:[-*+]|#{1,6})\s+/gm, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/(^|\W)[*_](\S(?:.*?\S)?)[*_](?=\W|$)/gm, "$1$2")
    .replace(/\s*\n\s*/g, " ")
    .trim();
}
