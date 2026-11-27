import { useMemo, useState } from 'react';
import type { WorldState } from '../types/game';
import { defaultEconomy, defaultGovernment, defaultPublicOpinion, defaultResources, defaultServices, defaultSim, SAVE_SCHEMA_VERSION } from '../utils/world';

interface Props {
  onCancel: () => void;
  onCreate: (world: WorldState) => void;
}

function makeId() {
  return `save_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function makeSeed() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

export function NewGameFlow({ onCancel, onCreate }: Props) {
  const [playerName, setPlayerName] = useState('');
  const [avatar, setAvatar] = useState('🧭');
  const [countryName, setCountryName] = useState('Nusantara');
  const [capitalCity, setCapitalCity] = useState('Ibu Kota Baru');
  const [currency, setCurrency] = useState('NAD');
  const [motto, setMotto] = useState('Bersatu, Tumbuh, Berdaulat');
  const [flag1, setFlag1] = useState('#c0392b');
  const [flag2, setFlag2] = useState('#f4efe3');
  const [flag3, setFlag3] = useState('#1f6b4a');
  const [cityName, setCityName] = useState('Pelangi');
  const [startLocation, setStartLocation] = useState<WorldState['city']['startLocation']>('river');
  const [mapSize, setMapSize] = useState<WorldState['settings']['mapSize']>('medium');
  const [terrain, setTerrain] = useState<WorldState['settings']['terrain']>('balanced');
  const [resources, setResources] = useState<WorldState['settings']['resources']>('normal');
  const [difficulty, setDifficulty] = useState<WorldState['settings']['difficulty']>('balanced');
  const [seed, setSeed] = useState(makeSeed());
  const [error, setError] = useState('');

  const canCreate = useMemo(() => playerName.trim().length > 0, [playerName]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) {
      setError('Nama pemain wajib diisi sebelum membuat dunia.');
      return;
    }
    setError('');
    const now = new Date().toISOString();
    const world: WorldState = {
      meta: {
        id: makeId(),
        version: SAVE_SCHEMA_VERSION,
        createdAt: now,
        updatedAt: now,
        playerName: playerName.trim(),
        countryName: countryName.trim() || 'Negara Baru',
        cityName: cityName.trim() || 'Kota Baru',
        era: 'stone-age',
        population: 12,
        treasury: 120,
      },
      player: {
        name: playerName.trim(),
        avatar,
        title: 'Pemimpin Permukiman',
      },
      country: {
        countryName: countryName.trim() || 'Negara Baru',
        capitalCity: capitalCity.trim() || 'Ibu Kota',
        currency: currency.trim() || 'NAD',
        flagColors: [flag1, flag2, flag3],
        motto: motto.trim(),
      },
      city: {
        cityName: cityName.trim() || 'Kota Baru',
        startLocation,
      },
      settings: { mapSize, terrain, resources, difficulty, seed: seed.trim() || makeSeed() },
      era: 'stone-age',
      tick: 0,
      treasury: 120,
      population: 12,
      happiness: 68,
      resources: defaultResources(),
      economy: defaultEconomy(),
      sim: defaultSim(),
      buildings: [],
      events: [],
      government: defaultGovernment(),
      services: defaultServices(),
      budgetHistory: [],
      publicOpinion: defaultPublicOpinion(),
    };
    onCreate(world);
  };

  return (
    <main className="screen" style={{ display: 'grid', placeItems: 'center' }}>
      <section className="panel" style={{ width: 'min(980px, 100%)', padding: 24 }}>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
          <div>
            <p className="tag" style={{ marginBottom: 8 }}>Dunia Baru</p>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.7rem, 4vw, 2.6rem)' }}>Buat Kota Baru</h1>
            <p className="muted" style={{ margin: '8px 0 0' }}>Atur identitas pemimpin, negara, kota, dan pengaturan dunia sebelum peradaban dimulai.</p>
          </div>
          <button className="btn btn-secondary" type="button" onClick={onCancel}>Kembali</button>
        </div>

        <form onSubmit={submit} style={{ display: 'grid', gap: 20, marginTop: 20 }}>
          <section>
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Identitas Pemimpin</h2>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <div className="field">
                <label htmlFor="playerName">Nama Pemain (wajib)</label>
                <input id="playerName" value={playerName} onChange={(e) => setPlayerName(e.target.value)} placeholder="Masukkan nama Anda" required />
                <span className="field-hint">Nama ini akan muncul di laporan, berita, pidato, dan arsip pemerintahan.</span>
              </div>
              <div className="field">
                <label htmlFor="avatar">Avatar Pemimpin</label>
                <select id="avatar" value={avatar} onChange={(e) => setAvatar(e.target.value)}>
                  <option value="🧭">🧭 Penjelajah</option>
                  <option value="🪵">🪵 Tetua</option>
                  <option value="🌾">🌾 Pemimpin Rakyat</option>
                  <option value="⚖️">⚖️ Negarawan</option>
                </select>
              </div>
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Identitas Negara</h2>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <div className="field"><label htmlFor="countryName">Nama Negara</label><input id="countryName" value={countryName} onChange={(e) => setCountryName(e.target.value)} /></div>
              <div className="field"><label htmlFor="capitalCity">Ibu Kota</label><input id="capitalCity" value={capitalCity} onChange={(e) => setCapitalCity(e.target.value)} /></div>
              <div className="field"><label htmlFor="currency">Mata Uang</label><input id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)} /></div>
              <div className="field"><label htmlFor="motto">Motto / Identitas Nasional</label><input id="motto" value={motto} onChange={(e) => setMotto(e.target.value)} /></div>
            </div>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', marginTop: 12 }}>
              <div className="field"><label htmlFor="flag1">Warna Bendera 1</label><input id="flag1" type="color" value={flag1} onChange={(e) => setFlag1(e.target.value)} /></div>
              <div className="field"><label htmlFor="flag2">Warna Bendera 2</label><input id="flag2" type="color" value={flag2} onChange={(e) => setFlag2(e.target.value)} /></div>
              <div className="field"><label htmlFor="flag3">Warna Bendera 3</label><input id="flag3" type="color" value={flag3} onChange={(e) => setFlag3(e.target.value)} /></div>
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Identitas Kota & Lingkungan Awal</h2>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <div className="field"><label htmlFor="cityName">Nama Kota Pertama</label><input id="cityName" value={cityName} onChange={(e) => setCityName(e.target.value)} /></div>
              <div className="field">
                <label htmlFor="startLocation">Lokasi Awal</label>
                <select id="startLocation" value={startLocation} onChange={(e) => setStartLocation(e.target.value as WorldState['city']['startLocation'])}>
                  <option value="coast">Pesisir</option>
                  <option value="river">Sungai</option>
                  <option value="highland">Dataran Tinggi</option>
                  <option value="plains">Dataran</option>
                  <option value="island">Pulau</option>
                </select>
              </div>
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Pengaturan Dunia</h2>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
              <div className="field">
                <label htmlFor="mapSize">Ukuran Peta</label>
                <select id="mapSize" value={mapSize} onChange={(e) => setMapSize(e.target.value as WorldState['settings']['mapSize'])}>
                  <option value="small">Kecil</option><option value="medium">Sedang</option><option value="large">Besar</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="terrain">Terrain</label>
                <select id="terrain" value={terrain} onChange={(e) => setTerrain(e.target.value as WorldState['settings']['terrain'])}>
                  <option value="balanced">Seimbang</option><option value="archipelago">Kepulauan</option><option value="continental">Benua</option><option value="mountainous">Pegunungan</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="resources">Sumber Daya</label>
                <select id="resources" value={resources} onChange={(e) => setResources(e.target.value as WorldState['settings']['resources'])}>
                  <option value="scarce">Langka</option><option value="normal">Normal</option><option value="abundant">Melimpah</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="difficulty">Kesulitan</label>
                <select id="difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as WorldState['settings']['difficulty'])}>
                  <option value="relaxed">Santai</option><option value="balanced">Seimbang</option><option value="challenging">Menantang</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="seed">Seed Dunia</label>
                <input id="seed" value={seed} onChange={(e) => setSeed(e.target.value)} />
                <button type="button" className="btn btn-ghost" style={{ padding: '8px 0', justifySelf: 'start' }} onClick={() => setSeed(makeSeed())}>Acak seed</button>
              </div>
            </div>
          </section>

          {error && <p className="field-error" role="alert">{error}</p>}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>Batal</button>
            <button type="submit" className="btn btn-primary" disabled={!canCreate}>Mulai Peradaban</button>
          </div>
        </form>
      </section>
    </main>
  );
}
