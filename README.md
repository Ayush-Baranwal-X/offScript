# Off Script

> *Everyone has a script. Someone’s improvising.*

**Off Script** is a warm, real-time multiplayer social deduction word game inspired by Undercover. Players join a shared online room via a 4-letter code or invite link, privately check their secret word, receive a freshly randomized speaking order, and try to spot who doesn't share the same script.

## Features

- **Two Game Modes**
  - **Full Online**: Typed clues in randomized order, live discussion chat with reactions, secret voting (with majority Skip Voting), elimination reveals, Ghost Lounge chat, and Mr. White's last-stand word guess.
  - **Word & Order Only (IRL)**: Use the app solely to distribute secret words and display a freshly shuffled playing order, then play the rest in person.
- **Configurable Roles**: Adjust how many **Undercovers** and **Mr. Whites** are in the room (with smart auto-balance presets).
- **Togglable Timers**: Play with snappy countdown timers across every phase, or toggle **Free Play (Untimed)** to remove all clocks.
- **Togglable House Rules**:
  - Mr. White last-stand word guess on elimination
  - Reveal eliminated player's word
  - Blind Role Identity (Civilians & Undercovers only see their word)
  - Reshuffle playing order every round
  - Protect Mr. White from going first in Round 1
  - Block exact secret word in clues
  - Tie-breaker rule (`No Elimination` vs `Revote Tied`)
  - Anonymous voting & Ghost Lounge chat
- **8 Curated Word Packs + Custom Pairs**: 190+ simple, fun word pairs across Everyday Things, Food & Drinks, Places & Hangouts, Apps & Tech, Music & Movies, Animals & Nature, Sports & Games, and People & Roles.
- **Built-in How to Play**: Complete rules, role descriptions, the *Coffee vs. Tea* example, win conditions, and strategy tips accessible anytime.

## Getting Started

```bash
npm install
npm run dev
```

- Client dev server: `http://localhost:5173`
- Game server: `http://localhost:3001`

### Production Build & Run

```bash
npm run build
npm start
```

### Tests & CI

```bash
npm test
```

GitHub Actions CI runs `npm ci`, `npm test`, and `npm run build` on every push and pull request to `main` via [ci.yml](.github/workflows/ci.yml).

### Deploy on Render

This repository includes a [render.yaml](render.yaml) Blueprint:
- **Build Command**: `npm ci --include=dev && npm run build`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
