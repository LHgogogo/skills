---
"mattpocock-skills": patch
---

Make the bundled scripts fail loudly instead of swallowing errors. The **`git-guardrails-claude-code`** hook now fails closed — a missing `jq`, unreadable stdin, or hook input without `.tool_input.command` blocks with a reason instead of exiting 0 and letting every dangerous git command through. The **`wizard`** template no longer rewrites `.env` when it couldn't read it (which truncated the file), surfaces the actual `gh` error when a secret or variable can't be set, and stops rather than accepting a stream of empty answers when nobody is at the keyboard — as does **`diagnosing-bugs`**' `hitl-loop.template.sh`, which also re-asks instead of reporting empty captures.
