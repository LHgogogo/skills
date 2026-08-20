#!/bin/bash
set -uo pipefail

# A PreToolUse hook: exit 0 to allow the command, exit 2 to block it.
# Anything that stops us from reading the command is treated as a block, not as
# an allow — a guardrail that fails open is not a guardrail.
block() {
  echo "BLOCKED: $1" >&2
  exit 2
}

if ! command -v jq >/dev/null 2>&1; then
  block "git guardrails hook cannot run: jq is not installed. Install jq, or remove the hook from your Claude Code settings."
fi

if ! INPUT=$(cat); then
  block "git guardrails hook could not read the tool input from stdin."
fi

if ! COMMAND=$(jq -er '.tool_input.command' <<<"$INPUT" 2>&1); then
  block "git guardrails hook could not parse .tool_input.command from the hook input: $COMMAND"
fi

DANGEROUS_PATTERNS=(
  "git push"
  "git reset --hard"
  "git clean -fd"
  "git clean -f"
  "git branch -D"
  "git checkout \."
  "git restore \."
  "push --force"
  "reset --hard"
)

for pattern in "${DANGEROUS_PATTERNS[@]}"; do
  grep -qE "$pattern" <<<"$COMMAND"
  status=$?
  if (( status == 0 )); then
    block "'$COMMAND' matches dangerous pattern '$pattern'. The user has prevented you from doing this."
  elif (( status > 1 )); then
    block "git guardrails hook could not match '$COMMAND' against pattern '$pattern' (grep exited $status)."
  fi
done

exit 0
