interface Props {
  onBack: () => void;
}

export function AboutScreen({ onBack }: Props) {
  return (
    <main className="screen" style={{ display: 'grid', placeItems: 'center' }}>
      <section className="panel" style={{ width: 'min(760px, 100%)', padding: 24 }}>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 4vw, 2.4rem)' }}>Tentang / About</h1>
          <button className="btn btn-secondary" onClick={onBack}>Kembali</button>
        </div>
        <p className="tag" style={{ marginBottom: 12 }}>THE PRESIDENCY</p>
        <p style={{ fontSize: '1.1rem', marginTop: 0 }}><strong>Every Decision Shapes History.</strong></p>
        <p className="muted">
          THE PRESIDENCY adalah game simulasi pembangunan bangsa dan kota berbasis browser dengan tampilan 2D isometrik.
          Pemain memulai dari Zaman Batu, membangun permukiman, mengelola rakyat, ekonomi, pemerintahan, dan membawa peradaban hingga menjadi negara maju.
        </p>
        <div className="panel" style={{ padding: 16, background: 'rgba(255,255,255,0.03)', margin: '20px 0' }}>
          <div style={{ fontWeight: 800, letterSpacing: '0.04em' }}>DEVELOPED BY BAYU</div>
          <div className="muted">Independent Game Developer</div>
          <div style={{ marginTop: 12 }}>
            <a className="btn btn-primary" href="https://whatsapp.com/channel/0029VbDBvM5DOQIeIJOUIz2a" target="_blank" rel="noopener noreferrer">
              Buka WhatsApp Channel Resmi
            </a>
          </div>
        </div>
        <p className="field-hint">
          Simpanan disimpan di browser/perangkat ini (IndexedDB/LocalStorage). Ekspor cadangan JSON penting karena data browser dapat terhapus.
        </p>
      </section>
    </main>
  );
}
