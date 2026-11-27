import type { AppSettings } from '../types/game';

interface Props {
  settings: AppSettings;
  onBack: () => void;
  onChange: (settings: AppSettings) => void;
}

export function SettingsScreen({ settings, onBack, onChange }: Props) {
  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <main className="screen" style={{ display: 'grid', placeItems: 'center' }}>
      <section className="panel" style={{ width: 'min(760px, 100%)', padding: 24 }}>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 4vw, 2.3rem)' }}>Pengaturan / Settings</h1>
          <button className="btn btn-secondary" onClick={onBack}>Kembali</button>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <div className="field">
            <label htmlFor="language">Bahasa / Language</label>
            <select id="language" value={settings.language} onChange={(e) => update('language', e.target.value as AppSettings['language'])}>
              <option value="id">Bahasa Indonesia</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="uiScale">Skala UI / UI Scale ({Math.round(settings.uiScale * 100)}%)</label>
            <input id="uiScale" type="range" min="0.9" max="1.15" step="0.05" value={settings.uiScale}
              onChange={(e) => update('uiScale', Number(e.target.value))} />
          </div>

          <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input type="checkbox" checked={settings.reducedMotion} onChange={(e) => update('reducedMotion', e.target.checked)} />
            <span>Kurangi animasi / Reduced motion</span>
          </label>

          <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input type="checkbox" checked={settings.lowPerformance} onChange={(e) => update('lowPerformance', e.target.checked)} />
            <span>Mode performa rendah / Low performance mode</span>
          </label>

          <p className="field-hint" style={{ margin: 0 }}>
            Pengaturan disimpan lokal di perangkat ini. Mode performa rendah akan digunakan untuk mengurangi beban simulasi/render saat fitur game aktif.
          </p>
        </div>
      </section>
    </main>
  );
}
