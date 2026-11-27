import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import type { AppSettings, WorldState } from '../types/game';
import { IsoScene } from '../game/IsoScene';

interface Props {
  world: WorldState;
  settings: AppSettings;
  onExit: () => void;
  onSave: (world: WorldState) => void;
}

export function GameScreen({ world, settings, onExit, onSave }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [status, setStatus] = useState('Dunia dimuat. Seret untuk menjelajah, scroll/pinch untuk zoom.');
  const [localWorld, setLocalWorld] = useState(world);

  useEffect(() => {
    setLocalWorld(world);
  }, [world]);

  useEffect(() => {
    if (!hostRef.current || gameRef.current) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      backgroundColor: '#143b63',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: hostRef.current.clientWidth,
        height: hostRef.current.clientHeight,
      },
      scene: [],
      antialias: true,
      powerPreference: 'high-performance',
    });
    game.scene.add('IsoScene', IsoScene, true, { world });
    gameRef.current = game;
    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, [world]);

  const saveNow = () => {
    const next: WorldState = {
      ...localWorld,
      meta: { ...localWorld.meta, updatedAt: new Date().toISOString() },
    };
    setLocalWorld(next);
    onSave(next);
    setStatus(`Tersimpan pada ${new Date().toLocaleTimeString()}.`);
  };

  return (
    <main className="game-shell" style={{ fontSize: `${settings.uiScale * 100}%` }}>
      <div className="game-hud-top panel">
        <div className="hud-left">
          <div className="hud-title">{localWorld.city.cityName}</div>
          <div className="hud-sub muted">{localWorld.country.countryName} · {localWorld.player.avatar} {localWorld.player.name}</div>
        </div>
        <div className="hud-stats">
          <div className="hud-stat"><span className="muted">Populasi</span><strong>{localWorld.population}</strong></div>
          <div className="hud-stat"><span className="muted">Kas</span><strong>{localWorld.treasury}</strong></div>
          <div className="hud-stat"><span className="muted">Kebahagiaan</span><strong>{localWorld.happiness}%</strong></div>
          <div className="hud-stat"><span className="muted">Era</span><strong>{localWorld.era}</strong></div>
        </div>
        <div className="hud-actions">
          <button className="btn btn-secondary" onClick={saveNow}>Simpan</button>
          <button className="btn btn-secondary" onClick={onExit}>Menu</button>
        </div>
      </div>

      <div className="game-stage" ref={hostRef} aria-label="Peta dunia isometrik" role="application" />

      <div className="game-hud-bottom panel">
        <div>
          <strong>Status:</strong> <span className="muted">{status}</span>
        </div>
        <div className="muted" style={{ fontSize: '0.85em' }}>
          Kontrol: seret untuk geser peta · scroll untuk zoom · fondasi Phase 1 (dunia prosedural, identitas, simpan/muat).
        </div>
      </div>
    </main>
  );
}
