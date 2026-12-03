---
description: Structured brainstorming workflow that validates ideas before implementation begins. Enforces a hard gate: no code until design is approved.
---

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Pre-Execution Checks

Check if this is creative work: creating features, building components, adding functionality, modifying behavior, or planning anything new (in software or out of it — a talk, a business, a renovation).

If the request is a quick, clear task where everything that matters is already specified (e.g., "make the icon cornflower blue"), do it directly and say what you did — no brainstorming needed.

## Outline

Goal: Find out what the human partner actually wants and why, before anything gets built. Enforce a hard gate: no code, scaffolding, or implementation until design is presented and approved.

Execution steps:

1. **Look Before You Ask.** In an existing project, or when context has been provided (spec, plan, handoff, files, earlier conversation), dig in before your first message. Read what was referred to and keep reading until you can explain how the relevant parts work today and what this change would touch. Never ask what the project or context already answers.

2. **Your First Message.** Move the work forward:
   - If they've already said what they want: echo their request back in your own words (~200 words), add what you found that bears on it, invite corrections, ask one open question about why if not stated.
   - If they haven't: ask one open question, in their own terms, about the biggest unanswered thing. Ask nothing else — not two, not "and also".

3. **Lay Out the Approaches.** Present two to four concrete approaches. For each: what it is, why it fits, what it trades off, what it would cost. Make one your recommendation and say why. Let them pick.

4. **Size the Work.** Once they've picked an approach, write a design doc:
   - Small change: short design — a few lines on context, intent, goals, non-goals, anti-goals, constraints, the approach, what's left to build.
   - Project: full design doc with context, intent/why, goals/non-goals/anti-goals, constraints, approaches, the decided parts of how, what's left to build.
   - Where it goes: `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md` (committed), or a sensible place of their choosing.

5. **Builder Check** (for a project): dispatch a fresh subagent with `builder-check-prompt.md` to review the document before handing it over.

<HARD-GATE>
Nothing gets built until your human partner approves the design doc:
- the short one for a small change, or
- the full one for a project.

Building includes writing product code, scaffolding, installing dependencies, creating projects, and invoking an implementation skill.
Reading and exploring are fine.

Two exceptions:
- If they opted out of the questions, the gate goes with it.
- A spike they said yes to may be built (stays labeled throwaway; keeping its output is a new request through this gate).
</HARD-GATE>

6. **After Approval.** Invoke the writing-plans skill to create the implementation roadmap.

## Red Flags

| Thought | Reality |
|---------|---------|
| "I'll offer a menu of what they might want" | Options steer. Ask them to describe it first. |
| "I'll fill in sensible defaults" | Good. Say them out loud. A default they never heard is one they couldn't reject. |
| "I've answered their questions, so I'll write the doc" | Lay out the approaches first, in a message of their own. |
| "I should explain the process first" | Ask your question. The process shows itself. |
| "They said 'sounds good' to the idea" | Approval covers what you showed them. A design doc you haven't written isn't approved. |
| "The spike works, I'll keep building on it" | Keeping it is a new request. Back through the gate. |

## Visual Companion

Offer a browser tab for mockups, diagrams, and prototypes just-in-time (first time it would help, never upfront):

> "This might be easier if I show you. Want me to open a browser tab with some mockups?"

Mockups, layouts, diagrams go in the browser. Requirements, scope, tradeoffs, and conceptual choices stay in text.

## Completion Report

Report:
- Questions asked and answers received
- Approaches presented and which was selected
- Design doc location and approval status
- Whether the hard gate was passed

## Done When

- [ ] Context explored before asking questions
- [ ] Clarifying questions asked (one at a time)
- [ ] Approaches laid out and selection made
- [ ] Design doc written (short or full)
- [ ] Human partner approved the design doc (hard gate passed)
- [ ] Writing-plans skill invoked (if approved)