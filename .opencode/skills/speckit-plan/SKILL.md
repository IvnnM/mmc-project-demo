---
name: "Spec Kit: Plan"
description: "Execute the implementation planning workflow using the plan template to generate design artifacts."
compatibility: "Requires a Spec Kit project with a .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: ".opencode/commands/speckit.plan.md"
---

# Spec Kit: Plan

This skill gives you the official GitHub Spec Kit **plan** workflow.

## How to run it

1. Read the canonical workflow definition at `../../commands/speckit.plan.md` (that is, `.opencode/commands/speckit.plan.md` from the project root) in full before doing anything else.
2. Treat the user's current request as the workflow's `$ARGUMENTS` value.
3. Follow the workflow exactly, including its pre-execution checks, outline, validation, and completion report.
4. If the OpenCode command file is missing, use `.clinerules/workflows/speckit-plan.md` from the project root instead.