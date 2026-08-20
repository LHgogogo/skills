import { test } from "node:test";
import assert from "node:assert/strict";
import {
  extractSkillLinks,
  extractSkillLinksByGroup,
  resolveSkillDir,
} from "./lib/markdown.mjs";

test("extracts SKILL.md links and strips label decoration", () => {
  const links = extractSkillLinks(
    "- **[tdd](./skills/engineering/tdd/SKILL.md)** — Test-driven development.",
  );

  assert.deepEqual(links, [
    { label: "tdd", href: "./skills/engineering/tdd/SKILL.md" },
  ]);
});

test("reads a slash-prefixed, backticked label as the bare skill name", () => {
  const links = extractSkillLinks(
    "[`/grill-me`](./skills/productivity/grill-me/SKILL.md) - for non-code uses",
  );

  assert.deepEqual(links, [
    { label: "grill-me", href: "./skills/productivity/grill-me/SKILL.md" },
  ]);
});

test("ignores links that do not target a SKILL.md", () => {
  const links = extractSkillLinks(
    [
      "[docs](./docs/engineering/tdd.md)",
      "[newsletter](https://www.aihero.dev)",
      "[tdd](../tdd/SKILL.md)",
    ].join("\n"),
  );

  assert.deepEqual(links.map((link) => link.href), ["../tdd/SKILL.md"]);
});

test("keeps duplicate links in document order", () => {
  const links = extractSkillLinks(
    [
      "[`/grill-me`](./skills/productivity/grill-me/SKILL.md)",
      "same as [`/grill-me`](./skills/productivity/grill-me/SKILL.md)",
    ].join("\n"),
  );

  assert.equal(links.length, 2);
});

test("buckets links under the heading that introduces them", () => {
  const groups = extractSkillLinksByGroup(
    [
      "## User-invoked",
      "- **[ask-matt](./ask-matt/SKILL.md)**",
      "## Model-invoked",
      "- **[tdd](./tdd/SKILL.md)**",
      "- **[research](./research/SKILL.md)**",
    ].join("\n"),
  );

  assert.deepEqual([...groups.keys()], ["User-invoked", "Model-invoked"]);
  assert.deepEqual(
    groups.get("Model-invoked").map((link) => link.label),
    ["tdd", "research"],
  );
});

test("treats a bold-only line as a group label, like the top-level README does", () => {
  const groups = extractSkillLinksByGroup(
    [
      "### Engineering",
      "**User-invoked**",
      "- **[ask-matt](./skills/engineering/ask-matt/SKILL.md)**",
      "**Model-invoked**",
      "- **[tdd](./skills/engineering/tdd/SKILL.md)**",
    ].join("\n"),
  );

  assert.deepEqual(
    [...groups.keys()],
    ["Engineering", "User-invoked", "Model-invoked"],
  );
  assert.deepEqual(
    groups.get("User-invoked").map((link) => link.label),
    ["ask-matt"],
  );
});

test("does not treat a bolded list entry as a group label", () => {
  const groups = extractSkillLinksByGroup(
    ["**Model-invoked**", "- **[tdd](./tdd/SKILL.md)** — Test-first."].join("\n"),
  );

  assert.deepEqual([...groups.keys()], ["Model-invoked"]);
  assert.equal(groups.get("Model-invoked").length, 1);
});

test("drops links that appear before the first label", () => {
  const groups = extractSkillLinksByGroup(
    ["[tdd](./tdd/SKILL.md)", "## Model-invoked", "[teach](./teach/SKILL.md)"].join("\n"),
  );

  assert.deepEqual([...groups.keys()], ["Model-invoked"]);
});

test("resolves a link relative to the linking document's directory", () => {
  assert.equal(
    resolveSkillDir("", "./skills/engineering/tdd/SKILL.md"),
    "skills/engineering/tdd",
  );
  assert.equal(
    resolveSkillDir("skills/engineering", "./tdd/SKILL.md"),
    "skills/engineering/tdd",
  );
  assert.equal(
    resolveSkillDir("skills/engineering", "../productivity/teach/SKILL.md"),
    "skills/productivity/teach",
  );
});
