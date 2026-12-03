---
name: "Spec Kit: Analyze"
description: "Perform a non-destructive cross-artifact consistency and quality analysis across spec.md, plan.md, and tasks.md after task generation."
compatibility: "Requires a Spec Kit project with a .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: ".opencode/commands/speckit.analyze.md"
---

# Spec Kit: Analyze

This skill gives you the official GitHub Spec Kit **analyze** workflow.

## How to run it

1. Read the canonical workflow definition at `../../commands/speckit.analyze.md` (that is, `.opencode/commands/speckit.analyze.md` from the project root) in full before doing anything else.
2. Treat the user's current request as the workflow's `$ARGUMENTS` value.
3. Follow the workflow exactly, including its pre-execution checks, outline, validation, and completion report.
4. If the OpenCode command file is missing, use `.clinerules/workflows/speckit-analyze.md` from the project root instead.