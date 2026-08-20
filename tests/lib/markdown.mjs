const LINK_PATTERN = /\[([^\]]+)\]\(([^)\s]+)\)/g;

const stripLabelDecoration = (label) => label.replace(/[`*/]/g, "").trim();

/**
 * Every Markdown link in `markdown` whose target is a `SKILL.md` file, in
 * document order. Labels keep their text but lose `**`, backticks and the
 * leading slash of `/skill-name`, so `**[tdd]**` and ``[`/tdd`]`` both read
 * as `tdd`.
 */
export const extractSkillLinks = (markdown) => {
  const links = [];
  for (const [, label, href] of markdown.matchAll(LINK_PATTERN)) {
    if (!href.endsWith("SKILL.md")) continue;
    links.push({ label: stripLabelDecoration(label), href });
  }
  return links;
};

const GROUP_LABEL_PATTERNS = [/^#{1,6}\s+(.+?)\s*$/, /^\*\*(.+?)\*\*\s*$/];

const groupLabel = (line) => {
  for (const pattern of GROUP_LABEL_PATTERNS) {
    const match = line.match(pattern);
    if (match) return match[1];
  }
  return null;
};

/**
 * The `SKILL.md` links of `markdown` bucketed by the label that introduces
 * them. A label is a heading of any level or a line that is nothing but bold
 * text, so `## User-invoked` and `**User-invoked**` group alike. Links above
 * the first label are dropped.
 */
export const extractSkillLinksByGroup = (markdown) => {
  const groups = new Map();
  let current = null;

  for (const line of markdown.split("\n")) {
    const label = groupLabel(line);
    if (label !== null) {
      current = label;
      if (!groups.has(current)) groups.set(current, []);
      continue;
    }
    if (current === null) continue;
    groups.get(current).push(...extractSkillLinks(line));
  }

  return groups;
};

/**
 * The skill directory a `SKILL.md` link points at, relative to the repo root.
 * `fromDir` is the repo-relative directory holding the linking document.
 */
export const resolveSkillDir = (fromDir, href) => {
  const segments = fromDir === "" ? [] : fromDir.split("/");
  for (const segment of href.replace(/\/SKILL\.md$/, "").split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") segments.pop();
    else segments.push(segment);
  }
  return segments.join("/");
};
