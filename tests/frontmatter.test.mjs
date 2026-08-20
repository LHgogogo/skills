import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFrontmatter } from "./lib/frontmatter.mjs";

test("reads a key/value frontmatter block and returns the body after it", () => {
  const { frontmatter, body } = parseFrontmatter(
    ["---", "name: tdd", "description: Test-first work.", "---", "", "# TDD", ""].join("\n"),
  );

  assert.deepEqual(frontmatter, { name: "tdd", description: "Test-first work." });
  assert.equal(body, "\n# TDD\n");
});

test("keeps booleans as booleans", () => {
  const { frontmatter } = parseFrontmatter(
    ["---", "name: ask-matt", "disable-model-invocation: true", "---", "# Ask"].join("\n"),
  );

  assert.equal(frontmatter["disable-model-invocation"], true);
});

test("preserves colons and em dashes inside a quoted description", () => {
  const { frontmatter } = parseFrontmatter(
    ["---", 'description: "Two axes: standards — and spec"', "---"].join("\n"),
  );

  assert.equal(frontmatter.description, "Two axes: standards — and spec");
});

test("reports no frontmatter when the document does not open with a fence", () => {
  const { frontmatter, body } = parseFrontmatter("# Just a heading\n");

  assert.equal(frontmatter, null);
  assert.equal(body, "# Just a heading\n");
});

test("treats a --- inside the body as body, not as the closing fence", () => {
  const { frontmatter, body } = parseFrontmatter(
    ["---", "name: teach", "---", "# Teach", "", "---", "footnote", ""].join("\n"),
  );

  assert.deepEqual(frontmatter, { name: "teach" });
  assert.match(body, /footnote/);
});

test("tolerates a leading byte order mark", () => {
  const { frontmatter } = parseFrontmatter("\uFEFF---\nname: teach\n---\n");

  assert.deepEqual(frontmatter, { name: "teach" });
});

test("throws when the frontmatter block is never closed", () => {
  assert.throws(
    () => parseFrontmatter("---\nname: broken\n\n# Broken\n"),
    /Unterminated frontmatter/,
  );
});

test("throws when the frontmatter is not a map", () => {
  assert.throws(
    () => parseFrontmatter("---\n- one\n- two\n---\n"),
    /must be a YAML map/,
  );
});

test("reads an empty frontmatter block as an empty map", () => {
  const { frontmatter } = parseFrontmatter("---\n---\n# Body");

  assert.deepEqual(frontmatter, {});
});
