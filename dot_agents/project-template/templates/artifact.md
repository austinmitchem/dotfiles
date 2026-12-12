---
title: <Short name for the investigation, not a sentence>
date: YYYY-MM-DD
status: current
topic: <area/subject>
summary: <One or two sentences. What was examined, and the main conclusion.>
related: []
superseded_by: null
---

<!-- Copy to .agents/artifacts/YYYY-MM-DD-short-slug.md and delete these comments. -->
<!-- The frontmatter block must stay the first thing in the file, or formatters reflow it. -->
<!-- This template is just a suggestion. Keep the sections that help. Delete the ones that do not. Add new ones as needed. -->

# Title

Verified against: <branch or `main`> at <short sha>. Scope: <what was examined, and what was deliberately left out>.

Record the code state. Findings go stale, and a reader who knows the sha can tell how much to trust them.

## How it works today

The behaviour as found. Link to the code. This section is often the most reused part of an artifact, so write it for someone who has not read the code.

## Findings

Number the findings so that other documents can cite them. For each one, give the location, what is wrong or surprising, and how it was verified. Say plainly when something was not verified.

## Suggestions

Optional. What could be done about the findings. Keep this separate from the findings themselves, so that a reader can trust the findings without accepting the suggestions.

## Not reproduced

Optional but valuable. Claims that were checked and did not hold. This stops the same false lead being chased again.
