/**
 * jsdom 31 / newer CSSOM serialize transform values differently:
 * zero lengths gain/keep "px" and single-axis translate() may drop the
 * redundant second argument. Compare the CSS meaning instead of the string.
 */
export function normalizeTransform(value: string | null | undefined): string {
  let normalized = String(value ?? "")
    .trim()
    .replace(/^transform:\s*/i, "")
    .replace(/;$/, "")
    .replace(/\s+/g, " ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")");

  // 0px / -0px / -0 are equivalent to 0 in transform functions.
  normalized = normalized.replace(/-?0(?:px)?(?=\s*[,)])/g, "0");

  // CSSOM may collapse translate(0, 0) to translate(0).
  return normalized.replace(/\(([^,()]+)\)/g, (match, body: string) =>
    body.trim().includes(",") ? match : "(" + body.trim() + ", 0)",
  );
}
