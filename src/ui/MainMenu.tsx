interface Props {
  hasSave: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onLoad: () => void;
  onSaves: () => void;
  onSettings: () => void;
  onAbout: () => void;
}

export function MainMenu({ hasSave, onNewGame, onContinue, onLoad, onSaves, onSettings, onAbout }: Props) {
  return (
    <main className="screen menu-screen">
      <div className="menu-bg" aria-hidden="true">
        <div className="menu-hills" />
        <div className="menu-grid" />
      </div>
      <section className="menu-layout">
        <div className="menu-hero">
          <p className="tag">Simulasi Bangsa & Kota Isometrik 2D</p>
          <h1 className="menu-title">THE PRESIDENCY</h1>
          <p className="menu-tagline">Every Decision Shapes History.</p>
          <p className="menu-lead">
            Bangun peradaban dari Zaman Batu, kelola kota dan pemerintahan, lalu bentuk masa depan bangsa melalui setiap keputusan.
          </p>
          <div className="menu-credit panel">
            <div>
              <div className="menu-credit-label">DEVELOPED BY BAYU</div>
              <div className="muted">Independent Game Developer</div>
            </div>
            <a className="btn btn-secondary" href="https://whatsapp.com/channel/0029VbDBvM5DOQIeIJOUIz2a" target="_blank" rel="noopener noreferrer">
              WhatsApp Channel
            </a>
          </div>
        </div>

        <nav className="panel menu-nav" aria-label="Menu utama">
          <button className="btn btn-primary menu-btn" onClick={onNewGame}>Buat Kota Baru / New Game</button>
          <button className="btn btn-secondary menu-btn" onClick={onContinue} disabled={!hasSave}>
            Lanjutkan / Continue
          </button>
          {!hasSave && <p className="field-hint" style={{ margin: '0 0 8px' }}>Belum ada simpanan. Mulai kota baru untuk bermain.</p>}
          <button className="btn btn-secondary menu-btn" onClick={onLoad}>Muat Dunia / Load World</button>
          <button className="btn btn-secondary menu-btn" onClick={onSaves}>Manajemen Simpanan / Save Management</button>
          <button className="btn btn-secondary menu-btn" onClick={onSettings}>Pengaturan / Settings</button>
          <button className="btn btn-ghost menu-btn" onClick={onAbout}>Tentang / About & Credits</button>
        </nav>
      </section>
    </main>
  );
}
