import { useEffect, useState } from 'react';
import { dailyWindow, durationH, endFast, fastingOf, fastStatus, fmtDur, startFast, streak } from '../lib/fasting';
import { FASTING_PRESETS, type FastingSettings } from '../lib/metabolic';
import type { AppApi } from './App';
import { Card, Ring } from './components';
import { ChronoInstrument } from './QuantumInstruments';

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const fmtTime = (iso: string) => new Date(iso).toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function FastingPage({ api }: { api: AppApi }) {
  const now = useNow();
  const s = fastingOf(api.profile.fasting);
  const st = fastStatus({ ...s, enabled: true }, now);
  const [fastH, setFastH] = useState(String(s.fastHours));
  const [eatM, setEatM] = useState(String(s.eatMinutes));
  const [startAt, setStartAt] = useState<string | null>(null);
  const save = (next: FastingSettings) => api.saveProfile({ ...api.profile, fasting: next });
  const win = dailyWindow(s);
  const long = s.fastHours >= 36;

  const applyPattern = (fastHours: number, eatMinutes: number) => {
    setFastH(String(fastHours)); setEatM(String(eatMinutes));
    void save({ ...s, enabled: true, fastHours, eatMinutes, current: s.current ? { ...s.current, targetHours: fastHours } : null });
  };

  const customValid = (() => {
    const h = Number(fastH.replace(',', '.'));
    const m = Math.round(Number(eatM.replace(',', '.')));
    return h >= 1 && h <= 168 && m >= 0 && m <= 1440 ? { h, m } : null;
  })();

  return (
    <div className="page">
      <header className="page-head">
        <h1>Puasa (Intermittent Fasting)</h1>
        <p className="muted">Atur lama puasa dan jendela makan sendiri, dari 12:12 sampai puasa 36–72 jam dengan jendela makan di bawah 1 jam.</p>
      </header>

      <div className="grid-home">
        <Card title={st.phase === 'puasa' ? 'Sedang puasa' : st.phase === 'makan' ? 'Jendela makan' : 'Siap puasa'} icon="⏳" className="kcal-card">
          <div className="kcal-wrap">
            <Ring value={st.phase === 'siap' ? 0 : st.progress} max={1} color={st.phase === 'makan' ? '#fbbf24' : 'url(#ringGrad)'}>
              {st.phase === 'puasa' ? (
                <><b className="ring-num fast-num">{fmtDur(st.elapsedMs)}</b><span className="muted small">dari {s.current?.targetHours} jam</span></>
              ) : st.phase === 'makan' ? (
                <><b className="ring-num fast-num">{fmtDur(st.remainingMs)}</b><span className="muted small">sisa waktu makan</span></>
              ) : (
                <><b className="ring-num fast-num">{s.fastHours}j</b><span className="muted small">target puasa</span></>
              )}
            </Ring>
            <dl className="kcal-stats">
              <div><dt>⏱️ Pola</dt><dd>{s.fastHours} jam puasa · {s.eatMinutes >= 60 ? `${+(s.eatMinutes / 60).toFixed(2)} jam` : `${s.eatMinutes} menit`} makan</dd></div>
              {st.phase === 'puasa' && s.current && <>
                <div><dt>▶️ Mulai</dt><dd>{fmtTime(s.current.start)}</dd></div>
                <div><dt>🏁 Selesai</dt><dd>{fmtTime(new Date(Date.parse(s.current.start) + s.current.targetHours * 3_600_000).toISOString())}</dd></div>
                <div><dt>{st.targetReached ? '✅ Target tercapai' : '⌛ Sisa'}</dt><dd className={st.targetReached ? 'pos' : ''}>{st.targetReached ? `+${fmtDur(st.elapsedMs - s.current.targetHours * 3_600_000)}` : fmtDur(st.remainingMs)}</dd></div>
              </>}
              {win && <div><dt>🍽️ Jadwal makan harian</dt><dd>{win.start}–{win.end}</dd></div>}
              <div><dt>🔥 Beruntun</dt><dd>{streak(s)} kali</dd></div>
            </dl>
          </div>
          {st.phase === 'puasa' && <p className="small">🧠 {st.stage}</p>}
          <div className="row wrap">
            {st.phase === 'puasa' ? (
              <button className="btn primary" onClick={() => { void save(endFast(s)); api.notify(st.targetReached ? 'Puasa selesai, target tercapai! Jendela makan dimulai.' : 'Puasa diakhiri lebih awal. Tidak apa-apa.'); }}>
                {st.targetReached ? '🍽️ Buka puasa' : '⏹️ Akhiri puasa'}
              </button>
            ) : (
              <button className="btn primary" onClick={() => { void save(startFast(s, startAt ? new Date(startAt) : new Date())); setStartAt(null); api.notify(`Puasa ${s.fastHours} jam dimulai`); }}>▶️ Mulai puasa {startAt ? '(waktu dipilih)' : 'sekarang'}</button>
            )}
            {st.phase !== 'puasa' && (
              startAt === null
                ? <button className="btn ghost" onClick={() => setStartAt(toLocalInput(new Date()))}>🕒 Mulai dari jam makan terakhir</button>
                : <label className="inline">Makan terakhir<input type="datetime-local" value={startAt} max={toLocalInput(new Date())} onChange={(e) => setStartAt(e.target.value)} /></label>
            )}
            {st.phase === 'puasa' && s.current && (
              <label className="inline">Ubah waktu mulai<input type="datetime-local" value={toLocalInput(new Date(s.current.start))} max={toLocalInput(new Date())}
                onChange={(e) => { if (e.target.value && s.current) void save({ ...s, current: { ...s.current, start: new Date(e.target.value).toISOString() } }); }} /></label>
            )}
          </div>
        </Card>

        <Card title="Pilih pola puasa" icon="📅">
          <div className="choice-grid fast-presets">
            {FASTING_PRESETS.map((x) => (
              <button type="button" key={x.id} className={`choice ${s.fastHours === x.fastHours && s.eatMinutes === x.eatMinutes ? 'on' : ''} ${x.fastHours >= 36 ? 'danger' : ''}`} onClick={() => applyPattern(x.fastHours, x.eatMinutes)}>
                <b>{x.label}</b><small>{x.hint}</small>
              </button>
            ))}
          </div>
          <div className="field-label">Atur sendiri</div>
          <form className="grid2" onSubmit={(e) => { e.preventDefault(); if (customValid) { applyPattern(customValid.h, customValid.m); api.notify('Pola puasa disimpan'); } }}>
            <label>Lama puasa (jam)<input type="number" inputMode="decimal" min={1} max={168} step={0.5} value={fastH} onChange={(e) => setFastH(e.target.value)} /></label>
            <label>Jendela makan (menit)<input type="number" inputMode="numeric" min={0} max={1440} step={5} value={eatM} onChange={(e) => setEatM(e.target.value)} /></label>
            <div className="chips span2">
              {[24, 36, 42, 48, 60, 72].map((h) => <button type="button" key={h} className={fastH === String(h) ? 'on' : ''} onClick={() => setFastH(String(h))}>{h} jam</button>)}
              {[30, 45, 60, 90].map((m) => <button type="button" key={`m${m}`} className={eatM === String(m) ? 'on' : ''} onClick={() => setEatM(String(m))}>makan {m} mnt</button>)}
            </div>
            {(customValid?.h ?? 0) + (customValid?.m ?? 0) / 60 <= 24 && (
              <label className="span2">Jendela makan mulai jam (untuk pola harian)
                <input type="time" value={s.eatStart} onChange={(e) => void save({ ...s, eatStart: e.target.value || '12:00' })} />
              </label>
            )}
            <button className="btn soft span2" disabled={!customValid}>Simpan pola {customValid ? `${customValid.h} jam : ${customValid.m} menit` : ''}</button>
          </form>
          {long && (
            <p className="warn small">⚠️ Puasa {s.fastHours} jam termasuk puasa panjang. Tetap minum air, tambahkan elektrolit (garam, kalium, magnesium), hentikan bila pusing berat, jantung berdebar, atau lemas. Jangan dilakukan bila hamil/menyusui, punya diabetes (terutama dengan insulin), riwayat gangguan makan, atau penyakit kronis tanpa izin dokter.</p>
          )}
        </Card>
      </div>

      <Card title="Selama puasa" icon="💧">
        <p className="small">Boleh: air putih, air mineral berkarbonasi tawar, kopi hitam dan teh tawar tanpa gula. Air tetap dicatat di menu Hidrasi.</p>
        <p className="small">Saat jendela makan pendek (≤ 1 jam), penuhi target kalori dan protein harianmu dalam 1–2 kali makan. Mulai dengan porsi kecil setelah puasa panjang (sup, telur, buah), baru makanan besar.</p>
        <div className="row wrap">
          <button className="btn soft" onClick={() => api.go('air')}>💧 Catat air</button>
          <button className="btn soft" onClick={() => api.go('catat')}>🍽️ Catat makanan</button>
        </div>
      </Card>

      <Card title="Riwayat puasa" icon="📜">
        {s.history.length === 0 ? <p className="muted small">Belum ada riwayat. Mulai puasa pertamamu di atas.</p> : (
          <ul className="fast-history">
            {s.history.slice(0, 20).map((x) => {
              const h = durationH(x);
              const ok = h + 1e-9 >= x.targetHours;
              return (
                <li key={x.start}>
                  <span>{ok ? '✅' : '⏹️'} {fmtTime(x.start)}</span>
                  <b>{fmtDur(h * 3_600_000)}</b>
                  <small className="muted">target {x.targetHours} jam</small>
                </li>
              );
            })}
          </ul>
        )}
        {s.history.length > 0 && <button className="link tiny" onClick={() => void save({ ...s, history: [] })}>Hapus riwayat</button>}
      </Card>
      <p className="muted tiny">Fase tubuh hanya perkiraan umum dan berbeda tiap orang. Aplikasi ini bukan pengganti saran tenaga kesehatan.</p>
    </div>
  );
}

/** Kartu ringkas di Beranda (berdampingan dengan kartu Air). */
export function FastingMini({ api }: { api: AppApi }) {
  const now = useNow(30_000);
  const s = fastingOf(api.profile.fasting);
  const st = fastStatus(s, now);
  const pattern = `${s.fastHours}:${s.eatMinutes >= 60 ? +(s.eatMinutes / 60).toFixed(1) : `${s.eatMinutes}m`}`;
  const target = s.current?.targetHours ?? s.fastHours;
  return (
    <button className="card mini mini-btn" onClick={() => api.go('puasa')} aria-label="Buka halaman puasa">
      <h3>Puasa {s.enabled ? pattern : ''}</h3>
      <ChronoInstrument progress={st.phase === 'siap' ? 0 : st.progress} phase={st.phase} />
      {st.phase === 'puasa' ? (
        <>
          <div className="big">{fmtDur(st.elapsedMs)} <small>/ {target} j</small></div>
          <div className="bar"><div style={{ width: `${st.progress * 100}%`, background: 'linear-gradient(90deg,#c084fc,#ff6fa8)' }} /></div>
          <p className="phase">{st.targetReached ? 'Target tercapai, boleh buka' : `Sisa ${fmtDur(st.remainingMs)}`}</p>
        </>
      ) : st.phase === 'makan' ? (
        <>
          <div className="big">{fmtDur(st.remainingMs)}</div>
          <div className="bar"><div style={{ width: `${(1 - st.progress) * 100}%`, background: '#fbbf24' }} /></div>
          <p className="phase warn">Jendela makan</p>
        </>
      ) : (
        <>
          <div className="big">{s.enabled ? 'Siap' : 'Mati'}</div>
          <div className="bar"><div style={{ width: 0 }} /></div>
          <p className="phase muted">Ketuk untuk {s.enabled ? 'mulai puasa' : 'atur puasa'}</p>
        </>
      )}
    </button>
  );
}
