import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  BUCKETS,
  PROMOTED_BUCKETS,
  NON_PROMOTED_BUCKETS,
  SKILLS,
  isUserInvoked,
  promotedSkills,
  readRepoFile,
  repoFileExists,
} from "./lib/repo.mjs";
import {
  extractSkillLinks,
  extractSkillLinksByGroup,
  resolveSkillDir,
} from "./lib/markdown.mjs";

const README_BUCKETS = BUCKETS.filter((bucket) =>
  repoFileExists(`skills/${bucket}/README.md`),
);

const INVOCATION_HEADINGS = { "User-invoked": true, "Model-invoked": false };

const groupedByInvocation = (markdown, fromDir) => {
  const groups = extractSkillLinksByGroup(markdown);
  const grouped = new Map();
  for (const [label, userInvoked] of Object.entries(INVOCATION_HEADINGS)) {
    const dirs = [...groups]
      .filter(([name]) => name.includes(label))
      .flatMap(([, links]) => links.map((link) => resolveSkillDir(fromDir, link.href)));
    grouped.set(userInvoked, new Set(dirs));
  }
  return grouped;
};

describe("the top-level README references every promoted skill", () => {
  const readme = readRepoFile("README.md");
  const linked = new Set(
    extractSkillLinks(readme).map((link) => resolveSkillDir("", link.href)),
  );

  test("every promoted skill is linked", () => {
    const missing = promotedSkills()
      .map((skill) => skill.dir)
      .filter((dir) => !linked.has(dir));
    assert.deepEqual(missing, []);
  });

  test("no non-promoted skill is linked", () => {
    const promotedDirs = new Set(promotedSkills().map((skill) => skill.dir));
    assert.deepEqual(
      [...linked].filter((dir) => !promotedDirs.has(dir)),
      [],
    );
  });

  test("every link label matches the skill folder it points at", () => {
    const mismatched = extractSkillLinks(readme).filter(
      (link) => !resolveSkillDir("", link.href).endsWith(`/${link.label}`),
    );
    assert.deepEqual(mismatched.map((link) => link.href), []);
  });

  test("promoted skills sit under the label matching their invocation", () => {
    const grouped = groupedByInvocation(readme, "");
    const misgrouped = promotedSkills().filter(
      (skill) => !grouped.get(isUserInvoked(skill)).has(skill.dir),
    );
    assert.deepEqual(
      misgrouped.map(
        (skill) =>
          `${skill.dir} (${isUserInvoked(skill) ? "user" : "model"}-invoked)`,
      ),
      [],
    );
  });
});

describe("each bucket README lists its own skills", () => {
  for (const bucket of README_BUCKETS) {
    const fromDir = `skills/${bucket}`;
    const readme = readRepoFile(`${fromDir}/README.md`);
    const linked = new Set(
      extractSkillLinks(readme).map((link) => resolveSkillDir(fromDir, link.href)),
    );
    const own = SKILLS.filter((skill) => skill.bucket === bucket);

    test(`${bucket} lists every skill in the bucket`, () => {
      assert.deepEqual(
        own.map((skill) => skill.dir).filter((dir) => !linked.has(dir)),
        [],
      );
    });

    test(`${bucket} links nothing outside the bucket`, () => {
      assert.deepEqual(
        [...linked].filter((dir) => !dir.startsWith(`${fromDir}/`)),
        [],
      );
    });

    if (PROMOTED_BUCKETS.includes(bucket)) {
      test(`${bucket} groups its skills by invocation`, () => {
        const grouped = groupedByInvocation(readme, fromDir);
        const misgrouped = own.filter(
          (skill) => !grouped.get(isUserInvoked(skill)).has(skill.dir),
        );
        assert.deepEqual(
          misgrouped.map(
            (skill) =>
              `${skill.dir} (${isUserInvoked(skill) ? "user" : "model"}-invoked)`,
          ),
          [],
        );
      });
    }
  }
});

test("every promoted bucket has a README", () => {
  const missing = PROMOTED_BUCKETS.filter(
    (bucket) => !repoFileExists(`skills/${bucket}/README.md`),
  );
  assert.deepEqual(missing, []);
});

