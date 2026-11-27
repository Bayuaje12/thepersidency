import { useRef, useState } from 'react';
import type { SaveMeta } from '../types/game';
import { exportWorldState, importWorldState } from '../utils/saves';

interface Props {
  title: string;
  saves: SaveMeta[];
  mode: 'load' | 'manage';
  onBack: () => void;
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onRefresh: () => void;
}

export function SavesScreen({ title, saves, mode, onBack, onLoad, onDelete, onRename, onRefresh }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  const exportSave = async (id: string) => {
    const world = await exportWorldState(id);
    if (!world) { setMessage('Gagal mengekspor: save tidak ditemukan atau rusak.'); return; }
    const blob = new Blob([JSON.stringify(world, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${world.meta.cityName || 'world'}-${id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Cadangan JSON berhasil diekspor.');
  };

  const importSave = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imported = await importWorldState(parsed);
      if (!imported) {
        setMessage('File tidak valid: struktur world save tidak lengkap atau rusak.');
        return;
      }
      setMessage(`World "${imported.meta.cityName}" berhasil diimpor.`);
      onRefresh();
    } catch {
      setMessage('Gagal mengimpor file JSON.');
    }
  };

  return (
    <main className="screen" style={{ display: 'grid', placeItems: 'center' }}>
      <section className="panel" style={{ width: 'min(920px, 100%)', padding: 24 }}>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.5rem, 4vw, 2.2rem)' }}>{title}</h1>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}>Impor JSON</button>
            <button className="btn btn-secondary" onClick={onBack}>Kembali</button>
          </div>
        </div>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void importSave(f);
          e.currentTarget.value = '';
        }} />
        {message && <p className="field-hint" role="status">{message}</p>}
        {saves.length === 0 ? (
          <p className="muted">Belum ada simpanan. Buat kota baru untuk memulai.</p>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {saves.map((save) => (
              <article key={save.id} className="panel" style={{ padding: 16, background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{save.cityName} <span className="muted">({save.countryName})</span></div>
                    <div className="muted" style={{ fontSize: 14 }}>
                      Pemimpin: {save.playerName} · Era: {save.era} · Populasi: {save.population} · Kas: {save.treasury}
                    </div>
                    <div className="field-hint">Diperbarui: {new Date(save.updatedAt).toLocaleString()}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <button className="btn btn-primary" onClick={() => onLoad(save.id)}>{mode === 'load' ? 'Muat' : 'Buka'}</button>
                    <button className="btn btn-secondary" onClick={() => void exportSave(save.id)}>Ekspor</button>
                    <button className="btn btn-secondary" onClick={() => {
                      const next = window.prompt('Nama kota baru:', save.cityName);
                      if (next && next.trim()) onRename(save.id, next.trim());
                    }}>Ganti Nama</button>
                    <button className="btn btn-secondary" onClick={() => {
                      if (window.confirm(`Hapus simpanan "${save.cityName}"? Tindakan ini tidak dapat dibatalkan.`)) onDelete(save.id);
                    }}>Hapus</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
