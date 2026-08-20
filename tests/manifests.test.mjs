import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { SKILLS, promotedSkills, readRepoJson, repoFileExists } from "./lib/repo.mjs";

const plugin = readRepoJson(".claude-plugin/plugin.json");
const marketplace = readRepoJson(".claude-plugin/marketplace.json");
const pkg = readRepoJson("package.json");

describe("the Claude plugin ships exactly the promoted set", () => {
  const listed = plugin.skills.map((entry) => entry.replace(/^\.\//, ""));

  test("every promoted skill is listed", () => {
    const missing = promotedSkills()
      .map((skill) => skill.dir)
      .filter((dir) => !listed.includes(dir));
    assert.deepEqual(missing, []);
  });

  test("no non-promoted skill is listed", () => {
    const promotedDirs = new Set(promotedSkills().map((skill) => skill.dir));
    assert.deepEqual(
      listed.filter((dir) => !promotedDirs.has(dir)),
      [],
    );
  });

  test("no entry is listed twice", () => {
    assert.equal(new Set(listed).size, listed.length);
  });

  test("every listed path resolves to a SKILL.md on disk", () => {
    const broken = listed.filter((dir) => !repoFileExists(`${dir}/SKILL.md`));
    assert.deepEqual(broken, []);
  });
});

describe("the marketplace points at this one plugin", () => {
  test("it lists exactly the mattpocock-skills plugin", () => {
    assert.equal(marketplace.plugins.length, 1);
    assert.equal(marketplace.plugins[0].name, plugin.name);
  });

  test("its source resolves inside the repo", () => {
    const source = marketplace.plugins[0].source.replace(/^\.\/?/, "");
    assert.ok(
      source === "" || repoFileExists(source),
      `source ${marketplace.plugins[0].source} not found`,
    );
  });
});

describe("the plugin version tracks the release version", () => {
  const parse = (version) => {
    const match = version.match(/^(\d+)\.(\d+)\.(\d+)$/);
    assert.ok(match, `${version} is not a plain semver version`);
    return match.slice(1).map(Number);
  };

  test("both versions are plain semver", () => {
    parse(plugin.version);
    parse(pkg.version);
  });

  test("the plugin is never behind package.json", () => {
    const [pluginParts, pkgParts] = [parse(plugin.version), parse(pkg.version)];
    const ahead = pluginParts.findIndex((part, index) => part !== pkgParts[index]);
    assert.ok(
      ahead === -1 || pluginParts[ahead] > pkgParts[ahead],
      `plugin ${plugin.version} is behind package.json ${pkg.version}`,
    );
  });
});

test("skill folder names are unique across buckets", () => {
  const names = SKILLS.map((skill) => skill.name);
  const duplicates = names.filter((name, index) => names.indexOf(name) !== index);
  assert.deepEqual(duplicates, []);
});
