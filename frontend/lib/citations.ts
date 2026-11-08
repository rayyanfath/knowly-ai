const MARKER_GROUP = /\[(S\d+(?:\s*[,;]\s*S\d+)*)\]/g;

export const CITE_PROTOCOL = "cite:";

/**
 * Turns "[S1][S3]" markers in an answer into markdown links "[S1](cite:S1)" so the
 * renderer can show clickable citation badges. Markers that do not match a real
 * citation attached to the message are removed, never shown.
 */
export function linkifyCitations(markdown: string, validIds: ReadonlySet<string>): string {
  return markdown.replace(MARKER_GROUP, (_match, group: string) =>
    group
      .split(/[,;]/)
      .map((id) => id.trim())
      .filter((id) => validIds.has(id))
      .map((id) => `[${id}](${CITE_PROTOCOL}${id})`)
      .join(""),
  );
}

export function sourceIdFromHref(href: string | undefined): string | null {
  return href && href.startsWith(CITE_PROTOCOL) ? href.slice(CITE_PROTOCOL.length) : null;
}
