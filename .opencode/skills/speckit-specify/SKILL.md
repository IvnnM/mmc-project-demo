---
name: "Spec Kit: Specify"
description: "Create or update the feature specification from a natural language feature description."
compatibility: "Requires a Spec Kit project with a .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: ".opencode/commands/speckit.specify.md"
---

# Spec Kit: Specify

This skill gives you the official GitHub Spec Kit **specify** workflow.

## How to run it

1. Read the canonical workflow definition at `../../commands/speckit.specify.md` (that is, `.opencode/commands/speckit.specify.md` from the project root) in full before doing anything else.
2. Treat the user's current request as the workflow's `$ARGUMENTS` value.
3. Follow the workflow exactly, including its pre-execution checks, outline, validation, and completion report.
4. If the OpenCode command file is missing, use `.clinerules/workflows/speckit-specify.md` from the project root instead.