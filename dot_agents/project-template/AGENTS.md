# Project Personal Preferences

These are the user's personal preferences for working on this project. Follow them in addition to the project's root `AGENTS.md`.

## Working history in `.agents/`

`.agents/` holds the working history for agent sessions on this repository: investigations, decisions, plans, and the tooling that maintains them. The full conventions are in `.agents/README.md`.

- Before non-trivial work on an existing area, read `.agents/INDEX.md`. It lists every document with a one-line summary. Open a document only when its row is relevant.
- Do not read documents in the "Not current" list at the bottom of the index, unless the task is about history.
- Write plans to `.agents/plans`. Write lengthy output that is useful to reference later, for example a report for a substantial investigation, to `.agents/artifacts`.
- Record a choice between alternatives, with its rationale, in `.agents/decisions`.
- Start each of these from the matching file in `.agents/templates`, and name it `YYYY-MM-DD-short-slug.md`. Keep the frontmatter block as the first thing in the file. Everything besides the frontmatter is a suggestion.
- After you create one of these documents, or change the status of one, run `node .agents/scripts/agents-index.mjs`.
- Link only to files that exist. The index generator fails on any link that does not resolve. Write a path that a plan intends to create as inline code, not as a link.
- When a script written during a session may be worth running again, put it in `.agents/scripts` rather than leaving it in a scratchpad. A single `.mjs` file run with `node` is the normal case.
- In a worktree, `.agents/` may be absent. Find the main checkout with `git worktree list` and use its `.agents/`.

## Project notes

<!-- Add project-specific conventions below. -->
