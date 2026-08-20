import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { SKILLS, isUserInvoked, promotedSkills, readRepoFile } from "./lib/repo.mjs";

const ROUTER = "ask-matt";
const router = readRepoFile(`skills/engineering/${ROUTER}/SKILL.md`);

/** Slash commands the harness owns, which the router may name without a skill behind them. */
const HARNESS_COMMANDS = new Set(["compact", "clear"]);

const routedNames = () => [
  ...new Set([...router.matchAll(/`\/([a-z0-9-]+)`/g)].map(([, name]) => name)),
];

describe("the router maps the skills the human types", () => {
  const shouldRoute = promotedSkills().filter(
    (skill) => isUserInvoked(skill) && skill.name !== ROUTER,
  );

  test("it names every promoted user-invoked skill", () => {
    const routed = new Set(routedNames());
    assert.deepEqual(
      shouldRoute.map((skill) => skill.name).filter((name) => !routed.has(name)),
      [],
    );
  });

  test("there is something to route to", () => {
    assert.ok(shouldRoute.length > 0);
  });
});

test("the router never routes to a skill that no longer exists", () => {
  const known = new Set(SKILLS.map((skill) => skill.name));
  assert.deepEqual(
    routedNames().filter(
      (name) => !known.has(name) && !HARNESS_COMMANDS.has(name),
    ),
    [],
  );
});

test("the router never routes to a non-promoted skill", () => {
  const nonPromoted = new Set(
    SKILLS.filter((skill) => !skill.promoted).map((skill) => skill.name),
  );
  assert.deepEqual(
    routedNames().filter((name) => nonPromoted.has(name)),
    [],
  );
});
