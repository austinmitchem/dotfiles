# Global Personal Preferences

These are the user's personal preferences when working on any project. Follow these preferences in addition to any other `AGENTS.md` files in the project. If a conflict arises between these preferences and an `AGENTS.md` file, these preferences take precedence.

## General Preferences

- When communicating to the user, prefer to avoid using these words: "prose", "invariant", "pun".

## Coding Guidelines

Prioritize clarity and maintainability first, then follow these additional rules:

- Be pragmatic and resist the urge to over-engineer abstractions. Prefer to implement simpler solutions that effectively address the problem at hand, and refactor as needed when new requirements emerge.
- Prioritize clarity and maintainability over overly clever or complex implementations.
- Use descriptive names that clearly convey the purpose and content of variables and functions. Avoid abbreviations or generic names that require additional context to understand.
- Never use `→`. Use `->` instead. The former is a Unicode character that can't be typed with a keyboard.
- Never use Unicode Character `─` (U+2500) in comments because it can't be typed with a keyboard. For banners, prefer `-` or `=` which are universally accessible.
- Prefer to not use emdashes, endashes, or anything that stands in for them like `--` or `---`.
- Prefer passing function parameters as named properties (e.g. `fn(query: Query, options: Options)`) instead of multiple unnamed positional parameters. This improves readability at call sites, makes parameter intent explicit, and avoids order-dependent bugs.
- Before major refactors while the working tree has many pending changes, ask the human engineer if they first want to stash or commit the working tree. Suggest whether you would prefer to work from a clean state (suggesting stashing the changes), or the existing state (suggest committing the changes). This can reduce cognitive load during complex changes, and creates a history of changes that is easier to review and revert if needed.
- If making changes that are experimental, consider commenting out code instead of deleting it. This allows for easy reference and potential reuse of the code if the experiment is successful, while still keeping the working tree clean. If the commented-out code is no longer needed after the experiment, it can be safely removed in a future commit.
- A thin wrapper used less than 2 times is generally not worth creating as a separate function. Instead, consider inlining the logic where it is used.
