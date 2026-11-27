import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import type { AppSettings, WorldState, SimSpeed, BuildingTypeId } from '../types/game';
import { IsoScene } from '../game/IsoScene';
import { BUILDINGS, BUILDING_LIST, canAfford, canPlaceBuilding, deductCost, getUpgradeCost } from '../game/buildings';
import { getTickMs, simulateTick } from '../game/simulation';
import type { Tile } from '../game/types';

interface Props {
  world: WorldState;
  settings: AppSettings;
  onExit: () => void;
  onSave: (world: WorldState) => Promise<void> | void;
}

function makeBuildingId() { return `b_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`; }

export function GameScreen({ world, settings, onExit, onSave }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<IsoScene | null>(null);
  const worldRef = useRef<WorldState>(world);
  const tileClickRef = useRef<(x: number, y: number, tile: Tile) => void>(() => {});
  const [uiWorld, setUiWorld] = useState<WorldState>(world);
  const [status, setStatus] = useState('Seret untuk menjelajah, scroll/pinch untuk zoom. Pilih bangunan untuk membangun.');
  const [selectedBuild, setSelectedBuildState] = useState<BuildingTypeId | null>(null);
  const [selectedTile, setSelectedTile] = useState<{ x: number; y: number; tile: Tile } | null>(null);
  const [pendingPlacement, setPendingPlacement] = useState<{ x: number; y: number; type: BuildingTypeId } | null>(null);
  const [autosaveMsg, setAutosaveMsg] = useState('');
  const selectedBuildRef = useRef<BuildingTypeId | null>(null);
  const setSelectedBuild = (v: BuildingTypeId | null) => { selectedBuildRef.current = v; setSelectedBuildState(v); setPendingPlacement(null); };

  const syncWorld = (next: WorldState) => {
    worldRef.current = next;
    setUiWorld(next);
    sceneRef.current?.setWorld(next);
  };

  useEffect(() => { worldRef.current = world; setUiWorld(world); sceneRef.current?.setWorld(world); }, [world]);

  useEffect(() => {
    if (!hostRef.current || gameRef.current) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      backgroundColor: '#143b63',
      scale: { mode: Phaser.Scale.RESIZE, width: hostRef.current.clientWidth, height: hostRef.current.clientHeight },
      scene: [],
      antialias: true,
      powerPreference: 'high-performance',
    });
    const scene = new IsoScene();
    sceneRef.current = scene;
    game.scene.add('IsoScene', scene, true, {
      world: worldRef.current,
      onTileClick: (x: number, y: number, tile: Tile) => tileClickRef.current(x, y, tile),
    } as any);
    gameRef.current = game;
    return () => { game.destroy(true); gameRef.current = null; sceneRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { sceneRef.current?.setSelectedBuilding(selectedBuild); }, [selectedBuild]);

  useEffect(() => {
    const ms = getTickMs(uiWorld.sim.speed, settings.lowPerformance);
    if (ms <= 0) return;
    const id = window.setInterval(() => {
      const next = simulateTick(worldRef.current);
      syncWorld(next);
    }, ms);
    return () => window.clearInterval(id);
  }, [uiWorld.sim.speed, settings.lowPerformance]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void (async () => {
        await onSave({ ...worldRef.current, meta: { ...worldRef.current.meta, updatedAt: new Date().toISOString() } });
        setAutosaveMsg(`Autosave ${new Date().toLocaleTimeString()}`);
      })();
    }, 60000);
    return () => window.clearInterval(id);
  }, [onSave]);

  const handleTileClick = (x: number, y: number, tile: Tile) => {
    const current = worldRef.current;
    setSelectedTile({ x, y, tile });
    const existing = current.buildings.find((b) => b.x === x && b.y === y);
    const buildType = selectedBuildRef.current;
    if (buildType) {
      const def = BUILDINGS[buildType];
      const check = canPlaceBuilding(buildType, tile.terrain, !!existing, current.treasury, current.resources, current.era);
      if (!check.ok) { setStatus(`${def.name}: ${check.reason}`); setPendingPlacement(null); return; }
      setPendingPlacement({ x, y, type: buildType });
      setStatus(`${def.name} siap dibangun di (${x},${y}). Konfirmasi untuk menempatkan.`);
      return;
    }
    if (existing) {
      setStatus(`${BUILDINGS[existing.type]?.name ?? existing.type} dipilih. Anda bisa menghapusnya dari panel info.`);
    } else {
      setStatus(`Tile ${x},${y}: ${tile.terrain}${tile.resource ? `, resource ${tile.resource}` : ''}.`);
    }
  };

  const confirmPlacement = () => {
    const p = pendingPlacement;
    if (!p) return;
    const current = worldRef.current;
    const def = BUILDINGS[p.type];
    const existing = current.buildings.find((b) => b.x === p.x && b.y === p.y);
    const tile = sceneRef.current?.getMap().tiles[p.y * (sceneRef.current?.getMap().width ?? 0) + p.x];
    if (!tile) { setStatus('Tile tidak valid.'); setPendingPlacement(null); return; }
    const check = canPlaceBuilding(p.type, tile.terrain, !!existing, current.treasury, current.resources, current.era);
    if (!check.ok) { setStatus(`${def.name}: ${check.reason}`); setPendingPlacement(null); return; }
    const paid = deductCost(def.cost, current.treasury, current.resources);
    const next: WorldState = {
      ...current,
      treasury: paid.treasury,
      resources: paid.resources,
      buildings: [...current.buildings, { id: makeBuildingId(), type: p.type, x: p.x, y: p.y, level: 1, builtAtTick: current.tick, condition: 100 }],
      events: [{ id: `ev_${Date.now()}`, tick: current.tick, day: current.sim.day, year: current.sim.year, type: 'success' as const, title: 'Bangunan selesai', detail: `${def.name} dibangun di (${p.x},${p.y}).` }, ...(current.events || [])].slice(0, 50),
      meta: { ...current.meta, updatedAt: new Date().toISOString(), treasury: paid.treasury },
    };
    syncWorld(next);
    setPendingPlacement(null);
    setStatus(`${def.name} dibangun di (${p.x},${p.y}).`);
  };

  tileClickRef.current = handleTileClick;

  const setSpeed = (speed: SimSpeed) => {
    const next = { ...worldRef.current, sim: { ...worldRef.current.sim, speed } };
    syncWorld(next);
  };

  const saveNow = async () => {
    const next = { ...worldRef.current, meta: { ...worldRef.current.meta, updatedAt: new Date().toISOString() } };
    syncWorld(next);
    await onSave(next);
    setStatus(`Tersimpan pada ${new Date().toLocaleTimeString()}.`);
  };

  const removeSelectedBuilding = () => {
    if (!selectedTile) return;
    const current = worldRef.current;
    const b = current.buildings.find((bb) => bb.x === selectedTile.x && bb.y === selectedTile.y);
    if (!b) return;
    const def = BUILDINGS[b.type];
    const refund = Math.floor((def?.cost.treasury ?? 0) * 0.25);
    const next = {
      ...current,
      treasury: current.treasury + refund,
      buildings: current.buildings.filter((bb) => bb.id !== b.id),
      meta: { ...current.meta, updatedAt: new Date().toISOString(), treasury: current.treasury + refund },
    };
    syncWorld(next);
    setStatus(`${def?.name ?? b.type} dihapus. Refund ${refund}.`);
  };

  const upgradeSelectedBuilding = () => {
    if (!selectedTile) return;
    const current = worldRef.current;
    const idx = current.buildings.findIndex((bb) => bb.x === selectedTile.x && bb.y === selectedTile.y);
    if (idx < 0) return;
    const b = current.buildings[idx];
    const cost = getUpgradeCost(b.type, b.level);
    if (!canAfford(cost, current.treasury, current.resources)) { setStatus('Biaya upgrade tidak cukup.'); return; }
    const paid = deductCost(cost, current.treasury, current.resources);
    const buildings = [...current.buildings];
    buildings[idx] = { ...b, level: b.level + 1 };
    const next = { ...current, treasury: paid.treasury, resources: paid.resources, buildings, meta: { ...current.meta, updatedAt: new Date().toISOString(), treasury: paid.treasury } };
    syncWorld(next);
    setStatus(`${BUILDINGS[b.type].name} ditingkatkan ke level ${b.level + 1}.`);
  };

  const updateGovernment = (patch: Partial<WorldState['government']>) => {
    const current = worldRef.current;
    const next = { ...current, government: { ...current.government, ...patch } };
    next.economy = { ...next.economy, taxRate: next.government.taxRate };
    syncWorld(next);
  };

  const selectedBuildingOnTile = selectedTile ? uiWorld.buildings.find((b) => b.x === selectedTile.x && b.y === selectedTile.y) : null;
  const selectedDef = selectedBuild ? BUILDINGS[selectedBuild] : null;

  return (
    <main className="game-shell" style={{ fontSize: `${settings.uiScale * 100}%` }}>
      <div className="game-hud-top panel">
        <div className="hud-left">
          <div className="hud-title">{uiWorld.city.cityName}</div>
          <div className="hud-sub muted">{uiWorld.country.countryName} · {uiWorld.player.avatar} {uiWorld.player.name} · Hari {uiWorld.sim.day} Musim {uiWorld.sim.season} Tahun {uiWorld.sim.year}</div>
        </div>
        <div className="hud-stats">
          <div className="hud-stat"><span className="muted">Pop</span><strong>{uiWorld.population}</strong></div>
          <div className="hud-stat"><span className="muted">Kas</span><strong>{uiWorld.treasury}</strong></div>
          <div className="hud-stat"><span className="muted">Happy</span><strong>{uiWorld.happiness}%</strong></div>
          <div className="hud-stat"><span className="muted">Food</span><strong>{uiWorld.resources.food}</strong></div>
          <div className="hud-stat"><span className="muted">Wood</span><strong>{uiWorld.resources.wood}</strong></div>
          <div className="hud-stat"><span className="muted">Stone</span><strong>{uiWorld.resources.stone}</strong></div>
        </div>
        <div className="hud-actions">
          <button className="btn btn-secondary" onClick={() => void saveNow()}>Simpan</button>
          <button className="btn btn-secondary" onClick={onExit}>Menu</button>
        </div>
      </div>

      <div className="game-main">
        <div className="game-stage" ref={hostRef} aria-label="Peta dunia isometrik" role="application" />
        <aside className="game-side panel">
          <div className="side-section">
            <div className="side-title">Simulasi</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(['paused', 'normal', 'fast', 'faster'] as SimSpeed[]).map((s) => (
                <button key={s} className={`btn ${uiWorld.sim.speed === s ? 'btn-primary' : 'btn-secondary'}`} style={{ padding: '8px 10px' }} onClick={() => setSpeed(s)}>{s}</button>
              ))}
            </div>
            <div className="field-hint">Income {uiWorld.economy.incomePerTick}/tick · Expense {uiWorld.economy.expensePerTick}/tick</div>
          </div>

          <div className="side-section">
            <div className="side-title">Bangun</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {BUILDING_LIST.map((b) => {
                const affordable = canAfford(b.cost, uiWorld.treasury, uiWorld.resources);
                return (
                  <button key={b.id} className={`btn ${selectedBuild === b.id ? 'btn-primary' : 'btn-secondary'}`} style={{ textAlign: 'left', padding: '10px' }} onClick={() => setSelectedBuild(selectedBuild === b.id ? null : b.id)}>
                    <div style={{ fontWeight: 700 }}>{b.name}</div>
                    <div className="field-hint">{b.cost.treasury} kas · {b.cost.wood} kayu · {b.cost.stone} batu {affordable ? '' : '· kurang'}</div>
                  </button>
                );
              })}
              {selectedBuild && <button className="btn btn-ghost" onClick={() => { setSelectedBuild(null); setPendingPlacement(null); }}>Batal pilih bangunan</button>}
              {pendingPlacement && (
                <div className="panel" style={{ padding: 10, background: 'rgba(255,255,255,0.04)' }}>
                  <div className="field-hint" style={{ marginBottom: 8 }}>Konfirmasi: {BUILDINGS[pendingPlacement.type].name} di ({pendingPlacement.x},{pendingPlacement.y})</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-primary" onClick={confirmPlacement}>Konfirmasi</button>
                    <button className="btn btn-secondary" onClick={() => setPendingPlacement(null)}>Batal</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="side-section">
            <div className="side-title">Info</div>
            {selectedDef && <div className="field-hint"><strong>{selectedDef.name}:</strong> {selectedDef.description}</div>}
            {selectedBuildingOnTile ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div className="field-hint"><strong>{BUILDINGS[selectedBuildingOnTile.type]?.name}</strong> Lv.{selectedBuildingOnTile.level} · Kondisi {selectedBuildingOnTile.condition}%</div>
                <div className="field-hint">Maintenance: {BUILDINGS[selectedBuildingOnTile.type]?.maintenance ?? 0}/tick (base)</div>
                <button className="btn btn-secondary" onClick={upgradeSelectedBuilding}>Upgrade ({getUpgradeCost(selectedBuildingOnTile.type, selectedBuildingOnTile.level).treasury} kas)</button>
                <button className="btn btn-secondary" onClick={removeSelectedBuilding}>Hapus bangunan (refund 25%)</button>
              </div>
            ) : selectedTile ? (
              <div className="field-hint">Tile ({selectedTile.x},{selectedTile.y}) · {selectedTile.tile.terrain}{selectedTile.tile.resource ? ` · ${selectedTile.tile.resource}` : ''}</div>
            ) : (
              <div className="field-hint">Klik tile untuk melihat info atau membangun.</div>
            )}
          </div>

          <div className="side-section">
            <div className="side-title">Pemerintahan Nasional</div>
            <div className="field-hint">Approval {uiWorld.government.leaderApproval}% · Trust {uiWorld.government.publicTrust}% · Protes {uiWorld.publicOpinion.protestRisk}%</div>
            <div className="field">
              <label htmlFor="taxRate">Pajak ({uiWorld.government.taxRate}%)</label>
              <input id="taxRate" type="range" min="0" max="35" value={uiWorld.government.taxRate} onChange={(e) => updateGovernment({ taxRate: Number(e.target.value) })} />
            </div>
            {(['education','healthcare','security','infrastructure'] as const).map((k) => (
              <div className="field" key={k}>
                <label htmlFor={`b-${k}`}>{k} budget ({uiWorld.government.budget[k]})</label>
                <input id={`b-${k}`} type="range" min="0" max="30" value={uiWorld.government.budget[k]} onChange={(e) => updateGovernment({ budget: { ...uiWorld.government.budget, [k]: Number(e.target.value) } })} />
              </div>
            ))}
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={uiWorld.government.policies.foodSubsidy} onChange={(e) => updateGovernment({ policies: { ...uiWorld.government.policies, foodSubsidy: e.target.checked } })} /><span>Subsidi pangan</span></label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={uiWorld.government.policies.publicWorks} onChange={(e) => updateGovernment({ policies: { ...uiWorld.government.policies, publicWorks: e.target.checked } })} /><span>Kerja publik</span></label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={uiWorld.government.policies.freeHealthcare} onChange={(e) => updateGovernment({ policies: { ...uiWorld.government.policies, freeHealthcare: e.target.checked } })} /><span>Kesehatan gratis</span></label>
            <div className="field-hint">Employment {uiWorld.services.employmentRate}% · Unemployment {uiWorld.economy.unemploymentRate}% · Wage {uiWorld.economy.avgWage} · Daya beli {uiWorld.economy.purchasingPower}</div>
            <div className="field-hint">Edu {uiWorld.services.education}% · Health {uiWorld.services.healthcare}% · Safety {uiWorld.services.safety}%</div>
            <div className="field-hint">Budget history: {(uiWorld.budgetHistory || []).slice(-3).map((b) => `Y${b.year}:${b.balance >= 0 ? '+' : ''}${b.balance}`).join(' | ') || 'belum ada'}</div>
          </div>

          <div className="side-section">
            <div className="side-title">Event Log</div>
            <div style={{ display: 'grid', gap: 6, maxHeight: 180, overflow: 'auto' }}>
              {(uiWorld.events || []).length === 0 ? <div className="field-hint">Belum ada event.</div> : (uiWorld.events || []).slice(0, 8).map((ev) => (
                <div key={ev.id} className="field-hint" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 4 }}>
                  <strong>{ev.title}</strong> <span>· T{ev.tick}</span><div>{ev.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <div className="game-hud-bottom panel">
        <div><strong>Status:</strong> <span className="muted">{status}</span></div>
        <div className="muted" style={{ fontSize: '0.85em' }}>{autosaveMsg || 'Autosave setiap 60 detik.'}</div>
      </div>
    </main>
  );
}
