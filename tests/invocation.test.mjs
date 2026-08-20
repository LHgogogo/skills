import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { SKILLS, isUserInvoked, repoFileExists } from "./lib/repo.mjs";

describe("every skill carries Codex metadata beside its SKILL.md", () => {
  for (const skill of SKILLS) {
    test(`${skill.openaiPath} exists and names the skill for the picker`, () => {
      assert.ok(repoFileExists(skill.openaiPath), "missing agents/openai.yaml");
      const { interface: ui } = skill.openai ?? {};
      assert.equal(typeof ui?.display_name, "string");
      assert.ok(ui.display_name.trim().length > 0);
      assert.equal(typeof ui?.short_description, "string");
      assert.ok(ui.short_description.trim().length > 0);
    });
  }
});

describe("invocation is the same in both harnesses", () => {
  for (const skill of SKILLS) {
    test(`${skill.dir} agrees on who can reach it`, () => {
      const implicit = skill.openai?.policy?.allow_implicit_invocation;

      if (isUserInvoked(skill)) {
        assert.equal(
          implicit,
          false,
          "user-invoked skills need policy.allow_implicit_invocation: false",
        );
        return;
      }

      assert.equal(
        implicit,
        undefined,
        "model-invoked skills must omit the policy block",
      );
    });
  }
});

test("both invocation kinds are represented, so the checks above have teeth", () => {
  assert.ok(SKILLS.some(isUserInvoked));
  assert.ok(SKILLS.some((skill) => !isUserInvoked(skill)));
});
