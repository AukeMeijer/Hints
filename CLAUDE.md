# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

CODEWOORD is a Dutch classroom guessing game ("Het Raadspel") for two teams. A player sits with their back to the screen, sees nothing, and asks yes/no questions while the class sees the word. Built as a single-page vanilla web app (no framework, no bundler, no npm).

## Running

```bash
python3 -m http.server 8080
```

Open http://localhost:8080. No build step — the browser loads the files directly.

## Architecture

Four files, no dependencies:

- **`index.html`** — Five `<section class="screen">` elements (start, ready, game, result, end) toggled by adding/removing the `.active` class. A persistent `<header class="scoreboard">` shown via `body.playing`.
- **`script.js`** — Single IIFE. Manages screen transitions, timer (setInterval-based countdown synced to a CSS transition on the timer bar), scoring, keyboard shortcuts (space/enter = advance, P = pass), and Web Audio API sound effects (no audio files). Words are fetched from `woorden.txt` at game start and Fisher-Yates shuffled.
- **`style.css`** — Neon game-show theme. Team colors via CSS custom properties (`--team-a: #00e5ff`, `--team-b: #ff2d78`). Responsive down to 600px.
- **`woorden.txt`** — First line `timer=N` sets seconds per turn; remaining lines are one word each. The number of rounds = floor(word count / 2).

## Conventions

- UI language is Dutch.
- No build tools, linting, or tests are configured.
- All interactivity is keyboard-driven (space bar progresses through screens) with button click fallbacks — keep this pattern.
