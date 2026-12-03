---
description: Discover and install agent skills from the open skills ecosystem at skills.sh.
---

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Pre-Execution Checks

Check if the Skills CLI (`npx skills` or `skills`) is available in the environment.

## Outline

Goal: Help users discover and install agent skills from the open agent skills ecosystem (skills.sh).

Execution steps:

1. **Understand what the user needs.** Identify:
   - The domain (e.g., React, testing, design, deployment, brainstorming)
   - The specific task
   - Whether a skill likely exists for this need

2. **Search for skills.** Run one of:
   - `skills find [query]` - Search for skills by keyword
   - `skills find [query] --owner <owner>` - Search within a GitHub owner

3. **Verify quality** before recommending:
   - Install count — Prefer skills with 1K+ installs
   - Source reputation — Official sources (vercel-labs, anthropics, microsoft) are more trustworthy
   - GitHub stars — Check the source repository

4. **Present options** to the user with:
   - Skill name and what it does
   - Install count and source
   - Install command
   - Link to skills.sh

5. **Install the skill** if the user wants to proceed:
   - `skills add <package> -g -y` - Install globally
   - `skills add <package>` - Install for current project

## Common Skill Categories

| Category        | Example Queries                          |
|-----------------|------------------------------------------|
| Web Development | react, nextjs, typescript, css, tailwind |
| Testing         | testing, jest, playwright, e2e           |
| DevOps          | deploy, docker, kubernetes, ci-cd        |
| Documentation   | docs, readme, changelog, api-docs        |
| Code Quality    | review, lint, refactor, best-practices   |
| Design          | ui, ux, design-system, accessibility     |
| Productivity    | workflow, automation, git                |

## Completion Report

Report what skills were found and/or installed, including:
- Skill name and source
- Install count (if known)
- Install command used
- Whether installation succeeded

## Done When

- User has been presented with relevant skill options
- User has had the opportunity to install a skill of their choice