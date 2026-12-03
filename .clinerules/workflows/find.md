---
description: Discover and install agent skills from the skills.sh ecosystem to extend capabilities for a specific task or domain.
handoffs:
  - label: Clarify Requirements
    agent: speckit-clarify
    prompt: Clarify what capability or domain the user needs a skill for
    send: true
  - label: Create Specification
    agent: speckit-specify
    prompt: Create a spec for the capability the found skill will provide
    send: true
---

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Pre-Execution Checks

**Check for extension hooks (before find)**:
- Check if `.specify/extensions.yml` exists in the project root.
- If it exists, read it and look for entries under the `hooks.before_find` key
- If the YAML cannot be parsed or is invalid, do not skip silently: tell the user that `.specify/extensions.yml` could not be read (include the parser error) and that no hooks were checked, including any mandatory (`optional: false`) hooks registered there, then continue normally
- Filter out hooks where `enabled` is explicitly `false`. Treat hooks without an `enabled` field as enabled by default.
- For each remaining hook, do **not** attempt to interpret or evaluate hook `condition` expressions:
  - If the hook has no `condition` field, or it is null/empty, treat the hook as executable
  - If the hook defines a non-empty `condition`, skip the hook and leave condition evaluation to the HookExecutor implementation
- When constructing slash commands from hook command names, replace dots (`.`) with hyphens (`-`). For example, `speckit.git.commit` → `/speckit-git-commit`.
- For each executable hook, output the following based on its `optional` flag:
  - **Optional hook** (`optional: true`):
    ```
    ## Extension Hooks

    **Optional Pre-Hook**: {extension}
    Command: `/{command}`
    Description: {description}

    Prompt: {prompt}
    To execute: `/{command}`
    ```
  - **Mandatory hook** (`optional: false`):
    ```
    ## Extension Hooks

    **Automatic Pre-Hook**: {extension}
    Executing: `/{command}`
    EXECUTE_COMMAND: {command}
    ```
    After emitting the block above you MUST actually invoke the hook and wait for it to finish before continuing. Run it the same way you would run the command yourself in this agent/session (the invocation may differ from the literal `{command}` id shown above, e.g. a skills-mode agent runs it as `/skill:speckit-...` or `$speckit-...`). Emitting the block alone does not run the hook.
- If no hooks are registered or `.specify/extensions.yml` does not exist, skip silently

## Goal

Help the user discover and install an agent skill from the open agent skills ecosystem (skills.sh) that matches a capability they need. This workflow is used when the user asks "how do I do X", "find a skill for X", "is there a skill that can...", or expresses interest in extending agent capabilities with specialized knowledge, workflows, or tools.

## Execution Steps

### 1. Understand What They Need

Identify from the user input:

1. **The domain** (e.g., React, testing, design, deployment, documentation)
2. **The specific task** (e.g., writing tests, creating animations, reviewing PRs, generating changelogs)
3. **Whether this is a common enough task** that a skill likely exists

If the user input is empty or the need is unclear, ask one open question about the biggest thing their request leaves unsettled before searching.

### 2. Check the Leaderboard First

Before running a CLI search, check the [skills.sh leaderboard](https://skills.sh/) to see if a well-known skill already exists for the domain. The leaderboard ranks skills by total installs, surfacing the most popular and battle-tested options.

### 3. Search for Skills

If the leaderboard does not cover the user's need, run the find command:

```bash
npx skills find [query] [--owner <owner>]
```

Use specific keywords (e.g., "react testing" is better than just "testing"). Try alternative terms if the first search returns no results.

### 4. Verify Quality Before Recommending

Do **not** recommend a skill based solely on search results. Always verify:

1. **Install count** — Prefer skills with 1K+ installs. Be cautious with anything under 100.
2. **Source reputation** — Official sources (`vercel-labs`, `anthropics`, `microsoft`, `ComposioHQ`) are more trustworthy than unknown authors.
3. **GitHub stars** — Check the source repository. A skill from a repo with <100 stars should be treated with skepticism.

### 5. Present Options to the User

When relevant skills are found, present them with:

1. The skill name and what it does
2. The install count and source
3. The install command they can run (`npx skills add <owner/repo@skill>`)
4. A link to learn more at https://skills.sh/

Example format:

```
I found a skill that might help! The "<skill-name>" skill provides <description>.
(<install-count> installs)

To install it:
npx skills add <owner/repo@skill>

Learn more: https://skills.sh/<owner>/<repo>/<skill>
```

### 6. Offer to Install

If the user wants to proceed, you can install the skill for them:

```bash
npx skills add <owner/repo@skill> -g -y
```

The `-g` flag installs globally (user-level) and `-y` skips confirmation prompts.

### 7. When No Skills Are Found

If no relevant skills exist:

1. Acknowledge that no existing skill was found
2. Offer to help with the task directly using your general capabilities
3. Suggest the user could create their own skill with `npx skills init`

## Mandatory Post-Execution Hooks

**You MUST complete this section before reporting completion to the user.**

Check if `.specify/extensions.yml` exists in the project root.
- If it does not exist, or no hooks are registered under `hooks.after_find`, skip to the Completion Report.
- If it exists, read it and look for entries under the `hooks.after_find` key.
- If the YAML cannot be parsed or is invalid, do not skip silently: tell the user that `.specify/extensions.yml` could not be read (include the parser error) and that no hooks were checked, including any mandatory (`optional: false`) hooks registered there, then continue to the Completion Report.
- Filter out hooks where `enabled` is explicitly `false`. Treat hooks without an `enabled` field as enabled by default.
- For each remaining hook, do **not** attempt to interpret or evaluate hook `condition` expressions:
  - If the hook has no `condition` field, or it is null/empty, treat the hook as executable
  - If the hook defines a non-empty `condition`, skip the hook and leave condition evaluation to the HookExecutor implementation
- When constructing slash commands from hook command names, replace dots (`.`) with hyphens (`-`). For example, `speckit.git.commit` → `/speckit-git-commit`.
- For each executable hook, output the following based on its `optional` flag:
  - **Mandatory hook** (`optional: false`) — **You MUST emit `EXECUTE_COMMAND:` for each mandatory hook**:
    ```
    ## Extension Hooks

    **Automatic Hook**: {extension}
    Executing: `/{command}`
    EXECUTE_COMMAND: {command}
    ```
    After emitting the block above you MUST actually invoke the hook and wait for it to finish before continuing. Run it the same way you would run the command yourself in this agent/session (the invocation may differ from the literal `{command}` id shown above, e.g. a skills-mode agent runs it as `/skill:speckit-...` or `$speckit-...`). Emitting the block alone does not run the hook.
  - **Optional hook** (`optional: true`):
    ```
    ## Extension Hooks

    **Optional Hook**: {extension}
    Command: `/{command}`
    Description: {description}

    Prompt: {prompt}
    To execute: `/{command}`
    ```
- If no hooks are registered or `.specify/extensions.yml` does not exist, skip silently

## Completion Report

Report completion to the user with:
- Whether any matching skills were found
- The skill name, install count, source, and install command for each recommended skill
- Whether the user chose to install a skill (and which one)
- Suggested next steps (e.g., `/speckit-specify` to create a spec for the capability the skill will provide)

## Done When

- [ ] User's needed domain and task identified
- [ ] Leaderboard checked for existing skills in the domain
- [ ] `npx skills find` run if leaderboard did not cover the need
- [ ] Any found skills verified for install count, source reputation, and GitHub stars
- [ ] Options presented to the user with install commands and links
- [ ] Extension hooks dispatched or skipped according to the rules in Mandatory Post-Execution Hooks above
- [ ] Completion reported to user