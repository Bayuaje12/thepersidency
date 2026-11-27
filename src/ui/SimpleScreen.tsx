import type { ReactNode } from 'react';

interface Props {
  title: string;
  onBack: () => void;
  children: ReactNode;
}

export function SimpleScreen({ title, onBack, children }: Props) {
  return (
    <main className="screen" style={{ display: 'grid', placeItems: 'center' }}>
      <section className="panel" style={{ width: 'min(720px, 100%)', padding: 24 }}>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.5rem, 4vw, 2.2rem)' }}>{title}</h1>
          <button className="btn btn-secondary" onClick={onBack}>Kembali</button>
        </div>
        {children}
      </section>
    </main>
  );
}
