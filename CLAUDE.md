# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install       # Install dependencies
npm run dev       # Start dev server at http://localhost:3000 (auto-opens browser)
npm run build     # Build for production into /build directory
```

There are no automated tests configured.

## Architecture

This is a single-page React + TypeScript application — an interactive treasure hunting game built with Vite.

**Entry point**: `index.html` → `src/main.tsx` → `src/App.tsx`

**`src/App.tsx`** contains all game logic:
- 3 treasure chests; one is randomly assigned treasure on init
- Clicking a box reveals its contents: treasure (+$100) or skeleton (-$50)
- Game ends when the treasure is found or all boxes are opened
- Uses Framer Motion for 3D box-flip animations and React state for score/game tracking

**Styling**: Tailwind CSS v4 (configured via `src/index.css`) with design tokens defined in `src/styles/globals.css`. The `@` alias maps to `./src`.

**UI components**: `src/components/ui/` contains Radix UI wrappers. `vite.config.ts` has path aliases for all Radix packages.

**Assets**: PNG images in `src/assets/`, audio files in `src/audios/`, hover cursor in `src/results/`.
