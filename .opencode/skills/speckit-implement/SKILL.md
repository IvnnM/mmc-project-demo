---
name: "Spec Kit: Implement"
description: "Execute the implementation plan by processing and executing all tasks defined in tasks.md"
compatibility: "Requires a Spec Kit project with a .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: ".opencode/commands/speckit.implement.md"
---

# Spec Kit: Implement

This skill gives you the official GitHub Spec Kit **implement** workflow.

## How to run it

1. Read the canonical workflow definition at `../../commands/speckit.implement.md` (that is, `.opencode/commands/speckit.implement.md` from the project root) in full before doing anything else.
2. Treat the user's current request as the workflow's `$ARGUMENTS` value.
3. Follow the workflow exactly, including its pre-execution checks, outline, validation, and completion report.
4. If the OpenCode command file is missing, use `.clinerules/workflows/speckit-implement.md` from the project root instead.