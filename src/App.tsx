import { useMemo, useState } from 'react';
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
  const [saves, setSaves] = useState<SaveMeta[]>(() => loadSaveMeta());
  const [currentWorld, setCurrentWorld] = useState<WorldState | null>(null);

  const lastSaveId = useMemo(() => getLastSaveId(), [saves]);
  const hasSave = saves.length > 0;

  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const refreshSaves = () => setSaves(loadSaveMeta());

  const startWorld = (world: WorldState) => {
    saveWorldState(world);
    refreshSaves();
    setCurrentWorld(world);
    setScreen('game');
  };

  const continueGame = () => {
    const id = getLastSaveId();
    if (!id) return;
    const world = loadWorldState(id);
    if (world) {
      setCurrentWorld(world);
      setScreen('game');
    }
  };

  const loadGame = (id: string) => {
    const world = loadWorldState(id);
    if (world) {
      setCurrentWorld(world);
      setScreen('game');
      refreshSaves();
    }
  };

  const handleDelete = (id: string) => {
    deleteSave(id);
    refreshSaves();
    if (currentWorld?.meta.id === id) setCurrentWorld(null);
  };

  const handleRename = (id: string, name: string) => {
    renameSave(id, name);
    refreshSaves();
    if (currentWorld?.meta.id === id) {
      const updated = loadWorldState(id);
      if (updated) setCurrentWorld(updated);
    }
  };

  return (
    <div className="app-shell">
      {screen === 'main-menu' && (
        <MainMenu
          hasSave={hasSave}
          onNewGame={() => setScreen('new-game')}
          onContinue={continueGame}
          onLoad={() => setScreen('load')}
          onSaves={() => setScreen('saves')}
          onSettings={() => setScreen('settings')}
          onAbout={() => setScreen('about')}
        />
      )}
      {screen === 'new-game' && (
        <NewGameFlow
          onCancel={() => setScreen('main-menu')}
          onCreate={startWorld}
        />
      )}
      {screen === 'load' && (
        <SavesScreen
          title="Muat Dunia / Load World"
          saves={saves}
          onBack={() => setScreen('main-menu')}
          onLoad={loadGame}
          onDelete={handleDelete}
          onRename={handleRename}
          mode="load"
        />
      )}
      {screen === 'saves' && (
        <SavesScreen
          title="Manajemen Simpanan / Save Management"
          saves={saves}
          onBack={() => setScreen('main-menu')}
          onLoad={loadGame}
          onDelete={handleDelete}
          onRename={handleRename}
          mode="manage"
        />
      )}
      {screen === 'settings' && (
        <SettingsScreen
          settings={settings}
          onBack={() => setScreen('main-menu')}
          onChange={updateSettings}
        />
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
          onExit={() => {
            refreshSaves();
            setScreen('main-menu');
          }}
          onSave={(world) => {
            saveWorldState(world);
            refreshSaves();
            setCurrentWorld(world);
          }}
        />
      )}
    </div>
  );
}
