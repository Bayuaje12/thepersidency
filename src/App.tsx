import { useEffect, useState } from 'react';
import type { AppSettings, SaveMeta, Screen, WorldState } from './types/game';
import { loadSettings, saveSettings } from './utils/settings';
import { deleteSave, getLastSaveId, loadSaveMeta, loadWorldState, renameSave, saveWorldState } from './utils/saves';
import { MainMenu } from './ui/MainMenu';
import { NewGameFlow } from './ui/NewGameFlow';
import { SimpleScreen } from './ui/SimpleScreen';
import { SavesScreen } from './ui/SavesScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { AboutScreen } from './ui/AboutScreen';
import { GameScreen } from './ui/GameScreen';

export function App() {
  const [screen, setScreen] = useState<Screen>('main-menu');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [hasSave, setHasSave] = useState(false);
  const [currentWorld, setCurrentWorld] = useState<WorldState | null>(null);
  const [ready, setReady] = useState(false);

  const refreshSaves = async () => {
    const list = await loadSaveMeta();
    setSaves(list);
    setHasSave(list.length > 0);
  };

  useEffect(() => {
    void (async () => {
      await refreshSaves();
      setReady(true);
    })();
  }, []);

  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const startWorld = async (world: WorldState) => {
    await saveWorldState(world);
    await refreshSaves();
    setCurrentWorld(world);
    setScreen('game');
  };

  const continueGame = async () => {
    const id = await getLastSaveId();
    if (!id) return;
    const world = await loadWorldState(id);
    if (world) {
      setCurrentWorld(world);
      setScreen('game');
    }
  };

  const loadGame = async (id: string) => {
    const world = await loadWorldState(id);
    if (world) {
      setCurrentWorld(world);
      setScreen('game');
      await refreshSaves();
    }
  };

  const handleDelete = async (id: string) => {
    await deleteSave(id);
    await refreshSaves();
    if (currentWorld?.meta.id === id) setCurrentWorld(null);
  };

  const handleRename = async (id: string, name: string) => {
    await renameSave(id, name);
    await refreshSaves();
    if (currentWorld?.meta.id === id) {
      const updated = await loadWorldState(id);
      if (updated) setCurrentWorld(updated);
    }
  };

  if (!ready) {
    return <div className="app-shell"><main className="screen" style={{ display: 'grid', placeItems: 'center' }}><div className="panel" style={{ padding: 24 }}>Memuat THE PRESIDENCY...</div></main></div>;
  }

  return (
    <div className="app-shell">
      {screen === 'main-menu' && (
        <MainMenu
          hasSave={hasSave}
          onNewGame={() => setScreen('new-game')}
          onContinue={() => void continueGame()}
          onLoad={() => setScreen('load')}
          onSaves={() => setScreen('saves')}
          onSettings={() => setScreen('settings')}
          onAbout={() => setScreen('about')}
        />
      )}
      {screen === 'new-game' && (
        <NewGameFlow
          onCancel={() => setScreen('main-menu')}
          onCreate={(world) => void startWorld(world)}
        />
      )}
      {screen === 'load' && (
        <SavesScreen
          title="Muat Dunia / Load World"
          saves={saves}
          onBack={() => setScreen('main-menu')}
          onLoad={(id) => void loadGame(id)}
          onDelete={(id) => void handleDelete(id)}
          onRename={(id, name) => void handleRename(id, name)}
          onRefresh={() => void refreshSaves()}
          mode="load"
        />
      )}
      {screen === 'saves' && (
        <SavesScreen
          title="Manajemen Simpanan / Save Management"
          saves={saves}
          onBack={() => setScreen('main-menu')}
          onLoad={(id) => void loadGame(id)}
          onDelete={(id) => void handleDelete(id)}
          onRename={(id, name) => void handleRename(id, name)}
          onRefresh={() => void refreshSaves()}
          mode="manage"
        />
      )}
      {screen === 'settings' && (
        <SettingsScreen settings={settings} onBack={() => setScreen('main-menu')} onChange={updateSettings} />
      )}
      {screen === 'about' && <AboutScreen onBack={() => setScreen('main-menu')} />}
      {screen === 'continue' && (
        <SimpleScreen title="Continue" onBack={() => setScreen('main-menu')}>
          <p className="muted">Gunakan tombol Lanjutkan di menu utama.</p>
        </SimpleScreen>
      )}
      {screen === 'game' && currentWorld && (
        <GameScreen
          world={currentWorld}
          settings={settings}
          onExit={() => { void refreshSaves(); setScreen('main-menu'); }}
          onSave={async (world) => { await saveWorldState(world); await refreshSaves(); setCurrentWorld(world); }}
        />
      )}
    </div>
  );
}
