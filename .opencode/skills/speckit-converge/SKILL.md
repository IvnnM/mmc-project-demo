---
name: "Spec Kit: Converge"
description: "Assess the current codebase against the feature's spec, plan, and tasks, then append any remaining unbuilt work as new tasks to tasks.md so implement can complete it."
compatibility: "Requires a Spec Kit project with a .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: ".opencode/commands/speckit.converge.md"
---

# Spec Kit: Converge

This skill gives you the official GitHub Spec Kit **converge** workflow.

## How to run it

1. Read the canonical workflow definition at `../../commands/speckit.converge.md` (that is, `.opencode/commands/speckit.converge.md` from the project root) in full before doing anything else.
2. Treat the user's current request as the workflow's `$ARGUMENTS` value.
3. Follow the workflow exactly, including its pre-execution checks, outline, validation, and completion report.
4. If the OpenCode command file is missing, use `.clinerules/workflows/speckit-converge.md` from the project root instead.