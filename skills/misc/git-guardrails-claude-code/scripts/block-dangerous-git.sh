#!/bin/bash

# Fail closed: if this hook can't inspect the command, it blocks rather than
# letting an unchecked command through.

INPUT=$(cat)

if ! command -v jq >/dev/null 2>&1; then
  echo "BLOCKED: git guardrails need jq to inspect the command, and jq is not installed. Install jq (or remove the hook) before running git commands." >&2
  exit 2
fi

if ! COMMAND=$(printf '%s' "$INPUT" | jq -er '.tool_input.command'); then
  echo "BLOCKED: git guardrails could not read a command from the hook payload, so nothing was checked." >&2
  exit 2
fi

# Collapse newlines, tabs and repeated spaces so `git   push` and
# `git\n  push` match the same patterns as `git push`.
NORMALIZED=$(printf '%s' "$COMMAND" | tr '\n\t' '  ' | tr -s ' ')

DANGEROUS_PATTERNS=(
  "git .*push"
  "git .*reset --hard"
  "git .*clean -[a-zA-Z]*f"
  "git .*branch -D"
  "git .*checkout \."
  "git .*restore \."
  "push --force"
  "reset --hard"
)

for pattern in "${DANGEROUS_PATTERNS[@]}"; do
  if printf '%s' "$NORMALIZED" | grep -qE "$pattern"; then
    echo "BLOCKED: '$COMMAND' matches dangerous pattern '$pattern'. The user has prevented you from doing this." >&2
    exit 2
  fi
done

exit 0
