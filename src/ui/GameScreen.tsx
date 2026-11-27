import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import type { AppSettings, WorldState, SimSpeed, BuildingTypeId } from '../types/game';
import { IsoScene } from '../game/IsoScene';
import { BUILDINGS, BUILDING_LIST, canAfford, deductCost } from '../game/buildings';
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
  const [autosaveMsg, setAutosaveMsg] = useState('');
  const selectedBuildRef = useRef<BuildingTypeId | null>(null);
  const setSelectedBuild = (v: BuildingTypeId | null) => { selectedBuildRef.current = v; setSelectedBuildState(v); };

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
      if (existing) { setStatus(`Tile sudah terisi oleh ${BUILDINGS[existing.type]?.name ?? existing.type}.`); return; }
      if (!def.allowedTerrain.includes(tile.terrain)) { setStatus(`${def.name} tidak bisa dibangun di terrain ${tile.terrain}.`); return; }
      if (!canAfford(def.cost, current.treasury, current.resources)) { setStatus(`Biaya tidak cukup untuk ${def.name}.`); return; }
      const paid = deductCost(def.cost, current.treasury, current.resources);
      const next: WorldState = {
        ...current,
        treasury: paid.treasury,
        resources: paid.resources,
        buildings: [...current.buildings, { id: makeBuildingId(), type: buildType, x, y, level: 1, builtAtTick: current.tick }],
        meta: { ...current.meta, updatedAt: new Date().toISOString(), treasury: paid.treasury },
      };
      syncWorld(next);
      setStatus(`${def.name} dibangun di (${x},${y}).`);
      return;
    }
    if (existing) {
      setStatus(`${BUILDINGS[existing.type]?.name ?? existing.type} dipilih. Anda bisa menghapusnya dari panel info.`);
    } else {
      setStatus(`Tile ${x},${y}: ${tile.terrain}${tile.resource ? `, resource ${tile.resource}` : ''}.`);
    }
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
              {selectedBuild && <button className="btn btn-ghost" onClick={() => setSelectedBuild(null)}>Batal pilih bangunan</button>}
            </div>
          </div>

          <div className="side-section">
            <div className="side-title">Info</div>
            {selectedDef && <div className="field-hint"><strong>{selectedDef.name}:</strong> {selectedDef.description}</div>}
            {selectedBuildingOnTile ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div className="field-hint"><strong>{BUILDINGS[selectedBuildingOnTile.type]?.name}</strong> di ({selectedBuildingOnTile.x},{selectedBuildingOnTile.y})</div>
                <button className="btn btn-secondary" onClick={removeSelectedBuilding}>Hapus bangunan (refund 25%)</button>
              </div>
            ) : selectedTile ? (
              <div className="field-hint">Tile ({selectedTile.x},{selectedTile.y}) · {selectedTile.tile.terrain}{selectedTile.tile.resource ? ` · ${selectedTile.tile.resource}` : ''}</div>
            ) : (
              <div className="field-hint">Klik tile untuk melihat info atau membangun.</div>
            )}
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
