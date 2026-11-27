import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import type { AppSettings, WorldState, SimSpeed, BuildingTypeId } from '../types/game';
import { IsoScene } from '../game/IsoScene';
import { BUILDINGS, BUILDING_LIST, canAfford, canPlaceBuilding, deductCost, getUpgradeCost } from '../game/buildings';
import { getTickMs, simulateTick } from '../game/simulation';
import { enactPolicy, respondToProtest } from '../game/politics';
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
  const [govPanel, setGovPanel] = useState<'gov' | 'protest' | 'policy' | 'election' | 'parliament' | 'finance'>('gov');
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

  const handleProtestResponse = (id: string, response: any) => {
    syncWorld(respondToProtest(worldRef.current, id, response));
  };

  const handleEnactPolicy = (id: string) => {
    const templates: Record<string, any> = {
      subsidy: { id: 'pol-subsidy', name: 'Subsidi Pangan', costPerTick: 1, duration: 20, ticksLeft: 20, effects: { happiness: 0.2, protestRisk: -0.2 } },
      reformEdu: { id: 'pol-edu', name: 'Reformasi Pendidikan', costPerTick: 1.2, duration: 30, ticksLeft: 30, effects: { education: 0.3, approval: 0.05 } },
      reformHealth: { id: 'pol-health', name: 'Reformasi Kesehatan', costPerTick: 1.2, duration: 30, ticksLeft: 30, effects: { healthcare: 0.3, happiness: 0.1 } },
      infra: { id: 'pol-infra', name: 'Pembangunan Infrastruktur', costPerTick: 1.5, duration: 25, ticksLeft: 25, effects: { income: 0.2, approval: 0.05 } },
      antiCorruption: { id: 'pol-corrupt', name: 'Pemberantasan Korupsi', costPerTick: 0.8, duration: 25, ticksLeft: 25, effects: { trust: 0.2, protestRisk: -0.1 } },
    };
    const p = templates[id];
    if (p) syncWorld(enactPolicy(worldRef.current, p));
  };

  const handleCampaign = () => {
    const current = worldRef.current;
    if (current.treasury < 10) { setStatus('Dana kampanye tidak cukup.'); return; }
    const next = structuredClone(current);
    next.treasury -= 10;
    const c = next.government.election.candidates.find((x) => x.name.includes('Petahana'));
    if (c) { c.campaign += 1; c.popularity = Math.min(100, c.popularity + 2); }
    next.events = [{ id: `ev_${Date.now()}`, tick: next.tick, day: next.sim.day, year: next.sim.year, type: 'politics' as const, title: 'Kampanye', detail: 'Kampanye dilakukan. Popularitas petahana meningkat.' }, ...(next.events || [])].slice(0, 50);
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
            <div className="side-title">Pemerintahan & Politik</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {([['gov','Gov'],['protest','Protes'],['policy','Kebijakan'],['election','Pemilu'],['parliament','Parlemen'],['finance','Keuangan']] as const).map(([k,l]) => (
                <button key={k} className={`btn ${govPanel===k?'btn-primary':'btn-secondary'}`} style={{ padding: '6px 8px', fontSize: 12 }} onClick={() => setGovPanel(k)}>{l}</button>
              ))}
            </div>
            <div className="field-hint">Approval {uiWorld.government.leaderApproval}% · Trust {uiWorld.government.publicTrust}% · Protes {uiWorld.publicOpinion.protestRisk}%</div>

            {govPanel === 'gov' && <>
              <div className="field"><label htmlFor="taxRate">Pajak ({uiWorld.government.taxRate}%)</label><input id="taxRate" type="range" min="0" max="35" value={uiWorld.government.taxRate} onChange={(e) => updateGovernment({ taxRate: Number(e.target.value) })} /></div>
              {(['education','healthcare','security','infrastructure'] as const).map((k) => (
                <div className="field" key={k}><label htmlFor={`b-${k}`}>{k} budget ({uiWorld.government.budget[k]})</label><input id={`b-${k}`} type="range" min="0" max="30" value={uiWorld.government.budget[k]} onChange={(e) => updateGovernment({ budget: { ...uiWorld.government.budget, [k]: Number(e.target.value) } })} /></div>
              ))}
              <div className="field-hint">Employment {uiWorld.services.employmentRate}% · Unemployment {uiWorld.economy.unemploymentRate}% · Wage {uiWorld.economy.avgWage}</div>
              {uiWorld.government.ministries.map((m) => <div key={m.id} className="field-hint">{m.name}: {m.minister} (perf {m.performance}%)</div>)}
            </>}

            {govPanel === 'protest' && <div style={{ display:'grid', gap:8 }}>
              {(uiWorld.government.activeProtests || []).length === 0 ? <div className="field-hint">Tidak ada demonstrasi aktif.</div> : uiWorld.government.activeProtests.map((p) => (
                <div key={p.id} className="panel" style={{ padding:8, background:'rgba(255,255,255,0.03)' }}>
                  <div className="field-hint"><strong>{p.cause}</strong> · {p.status} · eskalasi {p.escalation}</div>
                  <div className="field-hint">Tuntutan: {p.demand} · massa {p.protesters} · durasi {p.duration}</div>
                  {p.status === 'active' && <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginTop:6 }}>
                    {([['negotiate','Negosiasi'],['speech','Pidato'],['accept','Setujui'],['reject','Tolak'],['reform','Reformasi'],['aid','Bantuan'],['mediator','Mediator']] as const).map(([r,l]) => (
                      <button key={r} className="btn btn-secondary" style={{ padding:'6px 8px', fontSize:12 }} onClick={() => handleProtestResponse(p.id, r)}>{l}</button>
                    ))}
                  </div>}
                </div>
              ))}
            </div>}

            {govPanel === 'policy' && <div style={{ display:'grid', gap:8 }}>
              {([['subsidy','Subsidi Pangan'],['reformEdu','Reformasi Pendidikan'],['reformHealth','Reformasi Kesehatan'],['infra','Pembangunan Infrastruktur'],['antiCorruption','Pemberantasan Korupsi']] as const).map(([id,name]) => (
                <button key={id} className="btn btn-secondary" style={{ textAlign:'left' }} onClick={() => handleEnactPolicy(id)}>{name}</button>
              ))}
              <div className="field-hint">Aktif: {(uiWorld.government.activePolicies||[]).map(p => `${p.name}(${p.ticksLeft})`).join(', ') || 'tidak ada'}</div>
            </div>}

            {govPanel === 'election' && <div style={{ display:'grid', gap:8 }}>
              <div className="field-hint">Tahun {uiWorld.sim.year} · Pemilu berikutnya: {uiWorld.government.election.nextElectionYear} · Masa jabatan {uiWorld.government.election.termYear}/{uiWorld.government.election.termLimitYears}</div>
              {uiWorld.government.election.candidates.map(c => <div key={c.id} className="field-hint">{c.name} · popularitas {Math.round(c.popularity)} · kampanye {c.campaign}</div>)}
              <button className="btn btn-secondary" onClick={handleCampaign}>Kampanye (-10 kas)</button>
              <div className="field-hint">Hasil terakhir: {uiWorld.government.election.lastResult}</div>
              {(uiWorld.government.election.history||[]).slice(0,3).map((h,i)=><div key={i} className="field-hint">Y{h.year}: {h.winner}</div>)}
            </div>}

            {govPanel === 'parliament' && <div style={{ display:'grid', gap:8 }}>
              <div className="field-hint">Kursi: {uiWorld.government.parliament.seats} · RUU pending: {uiWorld.government.parliament.bills.filter(b=>b.status==='pending').length}</div>
              {uiWorld.government.parliament.bills.map((b) => (
                <div key={b.id} className="panel" style={{ padding:8, background:'rgba(255,255,255,0.03)' }}>
                  <div className="field-hint"><strong>{b.name}</strong> · {b.status} · dukungan {b.support}%</div>
                  {b.status === 'pending' && <div style={{ display:'flex', gap:6, marginTop:6 }}>
                    <button className="btn btn-secondary" style={{ padding:'6px 8px', fontSize:12 }} onClick={() => {
                      const next = structuredClone(worldRef.current);
                      const bill = next.government.parliament.bills.find(x=>x.id===b.id);
                      if (bill) { bill.status = bill.support >= 50 ? 'passed' : 'rejected'; if (bill.status==='passed') { next.government.budget.infrastructure += 2; next.publicOpinion.trust = Math.min(100, next.publicOpinion.trust+2); } }
                      syncWorld(next);
                    }}>Voting</button>
                  </div>}
                </div>
              ))}
              <div className="field-hint">Kabinet: {uiWorld.government.ministries.map(m=>m.minister).join(', ')}</div>
            </div>}

            {govPanel === 'finance' && <div style={{ display:'grid', gap:8 }}>
              <div className="field-hint">Income {uiWorld.economy.incomePerTick}/tick · Expense {uiWorld.economy.expensePerTick}/tick · Net {(uiWorld.economy.incomePerTick-uiWorld.economy.expensePerTick).toFixed(2)}</div>
              <div className="field-hint">Treasury {uiWorld.treasury} · Tax {uiWorld.government.taxRate}%</div>
              <div className="field-hint">Budget: Edu {uiWorld.government.budget.education}, Health {uiWorld.government.budget.healthcare}, Sec {uiWorld.government.budget.security}, Infra {uiWorld.government.budget.infrastructure}</div>
              <div className="field-hint">Riwayat:</div>
              {(uiWorld.budgetHistory||[]).slice(-5).map((h,i)=><div key={i} className="field-hint">Y{h.year}: +{h.income} / -{h.expense} = {h.balance}</div>)}
              {!(uiWorld.budgetHistory||[]).length && <div className="field-hint">Belum ada riwayat tahunan.</div>}
            </div>}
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
