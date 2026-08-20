import { parse as parseYaml } from "yaml";

/**
 * Split a Markdown document into its YAML frontmatter and body.
 *
 * Returns `frontmatter: null` when the document has no frontmatter block.
 * Throws when a block is opened but never closed, or when the YAML is not a map.
 */
export const parseFrontmatter = (text) => {
  const normalised = text.replace(/^\uFEFF/, "");
  const lines = normalised.split("\n");

  if (lines[0]?.trimEnd() !== "---") {
    return { frontmatter: null, body: normalised };
  }

  const closing = lines.findIndex(
    (line, index) => index > 0 && line.trimEnd() === "---",
  );
  if (closing === -1) {
    throw new Error("Unterminated frontmatter block");
  }

  const raw = lines.slice(1, closing).join("\n");
  const parsed = raw.trim() === "" ? {} : parseYaml(raw);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Frontmatter must be a YAML map");
  }

  return { frontmatter: parsed, body: lines.slice(closing + 1).join("\n") };
};
