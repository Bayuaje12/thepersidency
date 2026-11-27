# THE PRESIDENCY

**Every Decision Shapes History.**

Browser-based 2D isometric nation and city-building simulation game (early foundation build).

Developed by Bayu (Independent Game Developer).  
WhatsApp Channel: https://whatsapp.com/channel/0029VbDBvM5DOQIeIJOUIz2a

## Current Status (Verified)

This repository currently contains a **Phase 1 foundation slice**, not the full game described in the master prompt.

Verified locally:
- `node ./node_modules/typescript/bin/tsc -b --pretty false` passes
- `node ./node_modules/vite/bin/vite.js build` passes
- `node ./node_modules/vitest/vitest.mjs run` passes (2 tests)

Implemented foundation:
- Vite + React + TypeScript + Phaser 3 scaffold
- Main menu (New Game, Continue disabled when no save, Load, Save Management, Settings, About/Credits)
- New World flow with required player name, separate country/city identity, world settings, seed
- Local save metadata/state in LocalStorage (foundation), export/import JSON, rename/delete with confirmation
- Settings (language, UI scale, reduced motion, low performance flags)
- Procedural seeded isometric terrain map rendered in Phaser
- Basic camera drag + wheel zoom
- Mobile-first responsive UI shell

Not yet implemented (planned):
- Full city-building placement/upgrade/economy loops
- Living population/agents, government, politics, protests, disasters, diplomacy
- Era progression systems, tech tree, national projects
- Transport, environment, health/education/law/security depth
- IndexedDB world storage, save versioning/migration, autosave
- PWA/offline packaging, audio, tutorials, accessibility pass
- Full test suite and CI, GitHub public publish, Vercel deployment

## Development (Termux / Android)

```bash
npm install
npm run dev
# or direct binaries if shebang env differs:
node ./node_modules/vite/bin/vite.js --host 0.0.0.0 --port 5173
node ./node_modules/typescript/bin/tsc -b --pretty false
node ./node_modules/vite/bin/vite.js build
node ./node_modules/vitest/vitest.mjs run
```

## Project Structure

- `src/ui/` - React UI screens and overlays
- `src/game/` - Phaser scene, world generation, simulation logic
- `src/utils/` - settings/save utilities
- `src/types/` - shared types
- `DEVELOPMENT.md` - continuity log and phase plan

## Save Data

Saves are currently stored in browser LocalStorage for this foundation slice. Browser data can be cleared; use Export JSON for backups. Migration to IndexedDB is planned. No account/login required.