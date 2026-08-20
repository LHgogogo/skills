import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { parseFrontmatter } from "./frontmatter.mjs";

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export const PROMOTED_BUCKETS = ["engineering", "productivity"];
export const NON_PROMOTED_BUCKETS = [
  "misc",
  "personal",
  "in-progress",
  "deprecated",
];
export const BUCKETS = [...PROMOTED_BUCKETS, ...NON_PROMOTED_BUCKETS];

export const readRepoFile = (relativePath) =>
  readFileSync(join(REPO_ROOT, relativePath), "utf8");

export const repoFileExists = (relativePath) =>
  existsSync(join(REPO_ROOT, relativePath));

export const readRepoJson = (relativePath) =>
  JSON.parse(readRepoFile(relativePath));

const listDirectories = (relativePath) =>
  readdirSync(join(REPO_ROOT, relativePath), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

/**
 * Every skill in the repo, read from disk: its bucket, its frontmatter, and the
 * Codex metadata beside it. `dir` is the repo-relative skill directory, which
 * is also the identity the manifests and READMEs refer to.
 */
export const discoverSkills = () =>
  BUCKETS.flatMap((bucket) =>
    listDirectories(join("skills", bucket)).map((name) => {
      const dir = `skills/${bucket}/${name}`;
      const { frontmatter } = parseFrontmatter(readRepoFile(`${dir}/SKILL.md`));
      const openaiPath = `${dir}/agents/openai.yaml`;
      const openai = repoFileExists(openaiPath)
        ? parseYaml(readRepoFile(openaiPath))
        : null;
      return {
        name,
        bucket,
        dir,
        promoted: PROMOTED_BUCKETS.includes(bucket),
        frontmatter,
        openai,
        openaiPath,
      };
    }),
  );

export const SKILLS = discoverSkills();

export const promotedSkills = () => SKILLS.filter((skill) => skill.promoted);

export const isUserInvoked = (skill) =>
  skill.frontmatter?.["disable-model-invocation"] === true;
