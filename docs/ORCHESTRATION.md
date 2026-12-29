Agent Orchestration Plan

Dhairya Pratap Solanki · 29 December 2026 · Draft

Purpose

This document fixes how the agents build the app: who does what, in what order, and when work counts as done. The product itself is defined separately in docs/SPEC.md.

Targets: one installable web app (PWA) for Android, iOS and laptops, built with free tools. Proposed launch is 12 January 2027. Quality comes before the date.

Hierarchy

You approve and decide. The orchestrator plans and delegates. Seven specialists do the work and report only to the orchestrator.

• Think: griller, design, UI/UX

• Build: frontend, backend

• Verify: user bot, bug fixer

Roles

Agent	Job	Produces	Must not

Orchestrator	Plan, delegate, accept, commit	docs/TASKS.md	Write app code

Griller	Challenge the idea and cut scope	docs/SPEC.md	Write app code

Design	Visual identity, motion, tone	docs/DESIGN.md, design tokens	Use unlicensed assets

UI/UX	Flows, layouts, accessibility	docs/FLOWS.md	Add a sign-up wall before first value

Frontend	Build the screens and PWA	App code	Stray from design or flows

Backend	Data, login, APIs	Server code, database rules	Commit secrets

User bot	Test like an impatient first-time user	tests/, docs/FEEDBACK.md	Edit app code

Bug fixer	Find root causes and fix	Fixes with regression tests	Delete or weaken tests

Workflow and gates

Stage	Who	Gate to pass

1\. Grill	Griller	You approve the spec

2\. Shape	Design, then UI/UX	You pick a design direction and approve the flows

3\. Plan	Orchestrator	Every task is small and has a done check

4\. Build	Backend, frontend	Build and tests pass for each task

5\. Verify	User bot, bug fixer	No crash, data-loss or security bugs open

6\. Real users	You and 10 testers	They finish the core action without help

7\. Launch	You	Release checklist complete

Handoffs

Agents run one at a time to save free quota. They share knowledge through files in the repository, not chat history. Every brief from the orchestrator uses this shape:

Task:

Read these files:

Change only:

Done when:

Report back: files changed, checks run, open problems

Working rules

1\.  One task, one commit. A push needs your approval.

2\.  After two failed fixes of the same bug, stop and ask you.

3\.  The spec is frozen once approved. New ideas go to a “Later” list in docs/TASKS.md.

4\.  docs/TASKS.md stays current, so a new session or model can resume.

5\.  No real user data or API keys go into free AI tools.

Model routing

Situation	Use

Default	NVIDIA hosted models

Rate limited	OpenRouter free models, then Gemini free tier

Hard bug or design problem	Google Antigravity

Offline small fix	Ollama with qwen3.5:4b

Free limits change often, so check them before a long session. Switching models never changes the rules or gates.

Definition of done

\[ ] Works on desktop Chrome, Android and iPhone Safari

\[ ] Loading, empty, error and offline states handled

\[ ] Readable contrast, touch targets of 44px or more, reduced motion respected

\[ ] Database row-level security on every table, if a database is used

\[ ] Privacy policy, plus delete and report options for user content

\[ ] Tested on at least one real Android phone and one real iPhone

Timeline

Dates	Milestone

30–31 December	Spec, design and flows approved

1–7 January	Build

8–11 January	User testing and fixes

12 January	Launch

If a date slips, cut features before cutting checks.

