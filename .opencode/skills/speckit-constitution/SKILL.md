---
name: "Spec Kit: Constitution"
description: "Create or update the project constitution from interactive or provided principle inputs."
compatibility: "Requires a Spec Kit project with a .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: ".opencode/commands/speckit.constitution.md"
---

# Spec Kit: Constitution

This skill gives you the official GitHub Spec Kit **constitution** workflow.

## How to run it

1. Read the canonical workflow definition at `../../commands/speckit.constitution.md` (that is, `.opencode/commands/speckit.constitution.md` from the project root) in full before doing anything else.
2. Treat the user's current request as the workflow's `$ARGUMENTS` value.
3. Follow the workflow exactly, including its pre-execution checks, outline, validation, and completion report.
4. If the OpenCode command file is missing, use `.clinerules/workflows/speckit-constitution.md` from the project root instead.