import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import {
  PROMOTED_BUCKETS,
  REPO_ROOT,
  SKILLS,
  promotedSkills,
  readRepoFile,
  repoFileExists,
} from "./lib/repo.mjs";

const docsPagesOnDisk = () =>
  PROMOTED_BUCKETS.flatMap((bucket) =>
    readdirSync(join(REPO_ROOT, "docs", bucket))
      .filter((entry) => entry.endsWith(".md"))
      .map((entry) => `docs/${bucket}/${entry}`),
  );

describe("the docs tree mirrors the promoted buckets", () => {
  test("every promoted skill has a docs page in its bucket's folder", () => {
    const missing = promotedSkills()
      .map((skill) => `docs/${skill.bucket}/${skill.name}.md`)
      .filter((path) => !repoFileExists(path));
    assert.deepEqual(missing, []);
  });

  test("no docs page is left behind by a rename or bucket move", () => {
    const expected = new Set(
      promotedSkills().map((skill) => `docs/${skill.bucket}/${skill.name}.md`),
    );
    assert.deepEqual(
      docsPagesOnDisk().filter((path) => !expected.has(path)),
      [],
    );
  });

  test("non-promoted skills have no docs page anywhere", () => {
    const pages = new Set(docsPagesOnDisk().map((path) => path.split("/").pop()));
    const leaked = SKILLS.filter(
      (skill) => !skill.promoted && pages.has(`${skill.name}.md`),
    );
    assert.deepEqual(leaked.map((skill) => skill.dir), []);
  });
});

describe("every docs page keeps the fixed frame", () => {
  for (const skill of promotedSkills()) {
    const path = `docs/${skill.bucket}/${skill.name}.md`;
    const page = repoFileExists(path) ? readRepoFile(path) : "";

    test(`${path} has no H1 — the slug is the title`, () => {
      assert.doesNotMatch(page, /^# /m);
    });

    test(`${path} quickstart names this skill`, () => {
      assert.ok(
        page.includes(`npx skills add mattpocock/skills --skill=${skill.name}`),
        "missing or misnamed add command",
      );
      assert.ok(
        page.includes(`npx skills update ${skill.name}`),
        "missing or misnamed update command",
      );
    });

    test(`${path} source link points at the skill's bucket and folder`, () => {
      assert.ok(
        page.includes(
          `https://github.com/mattpocock/skills/tree/main/${skill.dir}`,
        ),
        "missing or stale source link",
      );
    });

    test(`${path} carries the required sections`, () => {
      for (const heading of [
        "## What it does",
        "## When to reach for it",
        "## Where it fits",
      ]) {
        assert.ok(page.includes(heading), `missing ${heading}`);
      }
    });

    test(`${path} links to the ask-matt router`, () => {
      assert.ok(
        page.includes("https://aihero.dev/skills-ask-matt") ||
          skill.name === "ask-matt",
        "missing link to the router",
      );
    });

    test(`${path} uses absolute links only`, () => {
      const relative = [...page.matchAll(/\]\(([^)\s]+)\)/g)]
        .map(([, href]) => href)
        .filter((href) => !/^(https?:\/\/|#|mailto:)/.test(href));
      assert.deepEqual(relative, []);
    });
  }
});
