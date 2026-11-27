# THE PRESIDENCY - Development Continuity

## Identity
- **Game**: THE PRESIDENCY
- **Tagline**: Every Decision Shapes History.
- **Developer**: Bayu (Independent Game Developer)
- **Channel**: https://whatsapp.com/channel/0029VbDBvM5DOQIeIJOUIz2a

## Environment
- Android + Termux + OpenCode
- Node v26.13.1, npm 12.2.3, git 2.56.1, gh+vercel CLI installed
- Workspace: `/data/data/com.termux/files/home/persiden`
- No git remote configured yet; no Vercel project linked yet.

## Antislop / Design Read
- **Mode**: DURING (session override, user-selected).
- **Skills loaded**: `.agents/skills/antislop/SKILL.md`, `.agents/skills/antislop-ui/SKILL.md`
- **Design Read**: Reading this as: browser-based 2D isometric nation/city-building simulation for mobile-first players, in a polished tropical-Indonesian civic-builder visual language, dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.
- **Direction source**: Master prompt brand/art direction (smooth detailed 2D isometric, Indonesian tropical environments, premium polished, not pixel art, not flat dashboard, not 3D, not emoji world). No external DESIGN.md; prompt provides sufficient direction for a working draft moving toward deliverable.

## Architecture Decisions
- **Stack**: Vite + React + TypeScript + Phaser 3.
- **Rendering**: Phaser for isometric world/camera/entities; React for UI overlays/menus/panels.
- **Persistence**: IndexedDB for world/save data, LocalStorage for lightweight settings.
- **Deploy target**: Static site on Vercel.
- **Core simulation**: Local browser, deterministic seed-based world gen, simulation clock independent of render FPS.

## Phase Plan (actual repo-based)
### Phase 1 - Foundation (in progress)
- [x] Repo inspection
- [ ] Project scaffold (Vite+React+TS)
- [ ] Git init + .gitignore
- [ ] Main menu shell
- [ ] New world flow (player name required, country/city identity, world settings)
- [ ] Procedural terrain generator (seeded)
- [ ] Isometric Phaser renderer + camera controls
- [ ] Save/settings scaffolding

### Phase 2 - Playable City Builder
- [ ] Construction/place/remove/inspect
- [ ] Roads/buildings/resources/population
- [ ] Basic economy + time controls
- [ ] Save/load/export/import

### Phase 3 - Nation Simulation
- [ ] Government/policies/taxes/elections
- [ ] Education/health/law/security systems

### Phase 4 - Dynamic World
- [ ] Protests/disasters/environment/transport/diplomacy/projects/news

### Phase 5 - Progression & Polish
- [ ] Era progression, tech, animations, audio, tutorial, accessibility, mobile optimization

### Phase 6 - Release
- [ ] Tests, typecheck, lint, production build
- [ ] README/docs, GitHub public repo, Vercel deploy, verification

## Verification Log
- 2026-11-27: Environment inspected. Node/npm/git/gh/vercel present. Repo empty, not a git repo. Scaffold starting.

## Known Constraints / Risks
- Massive scope; implement functional vertical slices, document limitations honestly.
- Android/Termux memory and build constraints; keep assets lightweight/procedural where possible.
- No GitHub/Vercel auth assumed; complete local build/test first, then request auth for publish/deploy.

## Progress Update (2026-11-27)
- Scaffolded Vite+React+TS+Phaser project.
- Implemented main menu, new world flow (player name mandatory), settings, about/credits, save management with export/import/rename/delete.
- Implemented seeded procedural isometric terrain renderer in Phaser with camera drag/zoom.
- Verified: typecheck pass, build pass, vitest pass (2 tests).
- Next: migrate saves to IndexedDB with versioning, add autosave/manual save slots, implement tile selection/build placement foundation, add simulation clock and basic resource/economy loop.

## Progress Update (2026-11-27, Phase 1/2 lanjutan)
- Migrasi save dari LocalStorage ke IndexedDB (`idb`) dengan DB `the-presidency`, schema versioning (`SAVE_SCHEMA_VERSION=2`), migrasi legacy localStorage, validasi/migrasi world state, export/import JSON.
- Autosave 60 detik di GameScreen, simpan manual, multi-slot save list.
- Simulation engine: clock independen FPS via interval per speed (paused/normal/fast/faster), tick hari/musim/tahun, sumber daya (food/wood/stone/ore), populasi dasar, income/expense/treasury, happiness.
- Construction system: mode bangun, pilihan bangunan, validasi terrain/occupied/biaya, placement tile isometrik, hapus bangunan (refund 25%), info/efek bangunan, koneksi ke ekonomi/populasi.
- Tests: worldgen, simulation, buildings/cost/tile validation, save/load/export/import (fake-indexeddb). Typecheck pass, 4 files 10 tests pass, production build pass.
- Next: migrasi simpanan penuh ke slot management lebih kaya, autosave indicator lebih jelas, balancing ekonomi, placement preview/cancellation UX, lebih banyak building types & era gating, IndexedDB quota/error handling UI.

## Progress Update (2026-11-27, Phase 2.5 + Phase 3 foundation)
- Placement: ghost preview hijau/merah, alasan gagal jelas, konfirmasi sebelum placement (tidak mengubah world state sebelum konfirmasi).
- Buildings: level + condition + upgrade cost/effect, maintenance memengaruhi kondisi saat underfunded, bangunan baru Stone/Settlement (storage, well, hunting-camp, fishing-hut, rice-field, livestock-farm, basic-market, workshop), era gating.
- Simulation: balancing produksi/konsumsi/storage cap, pajak, budget/policy cost, employment/education/healthcare/safety, event log dari event nyata.
- Phase 3 foundation: state government/budget/tax/policies/services terhubung ke simulasi; UI kontrol pajak/policy sederhana (nyata, bukan placeholder kosong).
- Tests: 4 files, 13 tests pass. Typecheck pass. Production build pass.
- Batasan: preview scene integration test otomatis belum ada (logic tests ada); government/policy masih fondasi; belum ada upgrade/maintenance UI detail penuh per bangunan; belum publish/deploy.

## Progress Update (2026-11-27, Phase 3 foundation - partial)
- Schema v4: economy (unemployment, avgWage, purchasingPower), government ministries/cabinet/approval/trust/term/election/parties, publicOpinion, budgetHistory.
- Simulation: employment dari jobs vs populasi, efek education/healthcare ke produktivitas/happiness/growth, pajak/budget/policy memengaruhi treasury, approval/trust/protestRisk, budget history tahunan, event protes nyata.
- Buildings: tambah school, clinic (settlement, nyata memengaruhi education/healthcare/jobs).
- UI: panel Pemerintahan Nasional fungsional (pajak, budget, policy, approval/trust/protes, employment/wage/purchasing power, budget history).
- Verifikasi: typecheck PASS, 4 file 14 tests PASS, build PASS.
- Masih parsial/todo: pemilu/partai/parlemen/kabinet/menteri interaktif mendalam, demonstrasi dengan respon pilihan lengkap, staffing detail guru/dokter, riwayat keuangan UI detail, employment per sektor.

## Progress Update (2026-11-27, Phase 3.5 - partial)
- Schema v5: activeProtests, activePolicies, election, parliament, budgetHistory detail fields.
- Protest system: protes aktif dengan penyebab/tuntutan/durasi/eskalasi; respons (negosiasi/pidato/setujui/tolak/reformasi/bantuan/mediator) mengubah trust/approval/happiness/treasury/protestRisk secara nyata.
- Policy system: kebijakan aktif dengan durasi/costPerTick/effects; pencegahan stacking by id; efek diterapkan per tick saat aktif.
- Election: jadwal pemilu, kandidat, kampanye, hasil deterministik berbasis kondisi negara, riwayat pemilu, pergantian/petahana tetap.
- Parliament/Cabinet/Finance: voting RUU sederhana, kabinet/menteri ditampilkan, panel keuangan ringkas + riwayat.
- Tests: politics.test.ts ditambah; total 5 files 17 tests PASS. Typecheck PASS. Build PASS.
- Masih parsial: parlemen/koalisi/reshuffle UI mendalam, kandidat/partai dinamis lengkap, respon protes bercabang lokasi/visual map, laporan keuangan detail penuh.
