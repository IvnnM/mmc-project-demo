---
name: "Spec Kit: Checklist"
description: "Generate a custom checklist for the current feature based on user requirements."
compatibility: "Requires a Spec Kit project with a .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: ".opencode/commands/speckit.checklist.md"
---

# Spec Kit: Checklist

This skill gives you the official GitHub Spec Kit **checklist** workflow.

## How to run it

1. Read the canonical workflow definition at `../../commands/speckit.checklist.md` (that is, `.opencode/commands/speckit.checklist.md` from the project root) in full before doing anything else.
2. Treat the user's current request as the workflow's `$ARGUMENTS` value.
3. Follow the workflow exactly, including its pre-execution checks, outline, validation, and completion report.
4. If the OpenCode command file is missing, use `.clinerules/workflows/speckit-checklist.md` from the project root instead.