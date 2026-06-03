const MAX_TITLE_LENGTH = 60;

/**
 * Derive a conversation title from the first user message. Collapses
 * whitespace, strips markdown-ish noise, and truncates on a word boundary.
 */
export function generateTitle(firstMessage: string): string {
  const cleaned = firstMessage
    .replace(/[#*`>_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "New chat";
  if (cleaned.length <= MAX_TITLE_LENGTH) return cleaned;

  const truncated = cleaned.slice(0, MAX_TITLE_LENGTH);
  const lastSpace = truncated.lastIndexOf(" ");
  const base = lastSpace > 30 ? truncated.slice(0, lastSpace) : truncated;
  return `${base.trim()}…`;
}
