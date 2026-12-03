---
name: "Spec Kit: Clarify"
description: "Identify underspecified areas in the current feature spec by asking up to 5 highly targeted clarification questions and encoding answers back into the spec."
compatibility: "Requires a Spec Kit project with a .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: ".opencode/commands/speckit.clarify.md"
---

# Spec Kit: Clarify

This skill gives you the official GitHub Spec Kit **clarify** workflow.

## How to run it

1. Read the canonical workflow definition at `../../commands/speckit.clarify.md` (that is, `.opencode/commands/speckit.clarify.md` from the project root) in full before doing anything else.
2. Treat the user's current request as the workflow's `$ARGUMENTS` value.
3. Follow the workflow exactly, including its pre-execution checks, outline, validation, and completion report.
4. If the OpenCode command file is missing, use `.clinerules/workflows/speckit-clarify.md` from the project root instead.