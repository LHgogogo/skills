---
"mattpocock-skills": patch
---

Harden two scripts and the release workflow. **`git-guardrails-claude-code`**'s hook now fails closed — a missing `jq` or an unreadable hook payload blocks instead of silently allowing the command — and normalises whitespace so `git   push` and `git -C dir push` match the same patterns as `git push`. **`wizard`**'s `write_env` creates `.env` with owner-only permissions and keeps it out of git (appending to `.gitignore`, warning if it's already tracked) before writing secrets to it. The release workflow pins `changesets/action` to a commit SHA.
