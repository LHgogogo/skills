import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { SKILLS, isUserInvoked } from "./lib/repo.mjs";

const ALLOWED_KEYS = new Set([
  "name",
  "description",
  "disable-model-invocation",
  "argument-hint",
]);

test("the repo has skills to check", () => {
  assert.ok(SKILLS.length > 0);
});

describe("every SKILL.md frontmatter", () => {
  for (const skill of SKILLS) {
    test(`${skill.dir} declares a name matching its folder`, () => {
      assert.notEqual(skill.frontmatter, null, "missing frontmatter block");
      assert.equal(skill.frontmatter.name, skill.name);
    });

    test(`${skill.dir} has a one-line description`, () => {
      const { description } = skill.frontmatter;
      assert.equal(typeof description, "string");
      assert.ok(description.trim().length > 0, "description is empty");
      assert.ok(!description.includes("\n"), "description spans several lines");
    });

    test(`${skill.dir} uses only known frontmatter keys`, () => {
      const unknown = Object.keys(skill.frontmatter).filter(
        (key) => !ALLOWED_KEYS.has(key),
      );
      assert.deepEqual(unknown, []);
    });

    test(`${skill.dir} declares disable-model-invocation as a boolean, if at all`, () => {
      if (!("disable-model-invocation" in skill.frontmatter)) return;
      assert.equal(
        skill.frontmatter["disable-model-invocation"],
        true,
        "omit the key instead of setting it to false",
      );
    });
  }
});

describe("user-invoked descriptions stay human-facing", () => {
  for (const skill of SKILLS.filter(isUserInvoked)) {
    test(`${skill.dir} description carries no trigger list`, () => {
      assert.doesNotMatch(
        skill.frontmatter.description,
        /use when the (user|model)/i,
      );
    });
  }
});
