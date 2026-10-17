---
{
  "slug": "terminal-theme-state",
  "title": "A terminal theme is a state problem",
  "date": "2026-10-17",
  "topic": "Developer tools",
  "summary": "Follow app, light, and dark sound like three colors. In a running terminal, they are three policies for resolving and updating state.",
  "source": "https://github.com/esengine/DeepSeek-Reasonix/pull/7210",
  "sourceLabel": "DeepSeek-Reasonix · PR #7210"
}
---

An embedded terminal does not necessarily share the rendering lifecycle of the application around it. Updating the surrounding UI's colors may leave an already-open terminal using its old palette.

DeepSeek-Reasonix PR #7210 addresses that gap with a persisted terminal theme preference, terminal-specific palettes, Appearance controls, and live updates to existing xterm sessions. It is a useful example of a visual feature whose main complexity is state propagation.

## Separate preference from resolved appearance

The terminal preference has three modes: Follow app, Light, and Dark. Follow app is a policy, not a third palette. It means the terminal derives its appearance from the application's resolved theme.

The following pseudocode illustrates that distinction. It is explanatory code, not an excerpt from the PR:

```text
if terminalPreference is "follow-app":
    terminalAppearance = resolvedApplicationTheme
else:
    terminalAppearance = terminalPreference
```

Persisting the preference instead of only the resulting color keeps the user's intent intact. If the app changes from light to dark later, a terminal in Follow app mode should continue following it. A terminal explicitly set to Light should stay light.

## Update sessions that already exist

There are two moments to handle: creating a terminal and changing its appearance while it is running. A correct initial palette addresses only the first.

The PR updates existing xterm sessions when the terminal preference, application theme, or system theme changes. The engineering requirement is to resolve the current policy and apply the resulting palette to the existing instance, rather than assuming that the surrounding UI update will recreate it.

This distinction applies beyond terminals. Editors, charts, and other embedded renderers can keep their own state outside the normal component styling path.

## A compact regression matrix

The feature crosses several independent dimensions. A useful set of checks asks:

- Does an explicit Light or Dark choice survive a settings reload?
- Does Follow app respond when the app's resolved appearance changes?
- Does an already-running terminal receive the new palette?
- Are explicit terminal preferences preserved when the app changes?

These questions are a general testing model for this kind of feature. The PR's recorded checks include configuration tests, focused desktop settings tests, terminal-theme regression tests, type checking, and a frontend build. It also records manual switching between Follow app, Light, and Dark on Windows 11.

## Keep appearance out of model behavior

The change is limited to desktop configuration and terminal rendering. It does not modify provider-visible prompts, memory prefixes, output styles, or skill indexes.

That boundary is helpful in an AI application: a UI preference should be evaluated as a UI preference. Giving it a clear persistence and update path makes that separation easier to maintain.

## Source

- [Merged terminal-theme feature and validation record](https://github.com/esengine/DeepSeek-Reasonix/pull/7210)
- [DeepSeek-Reasonix project](https://github.com/esengine/DeepSeek-Reasonix)
