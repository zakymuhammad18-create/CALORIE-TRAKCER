import { useState } from 'react';
import { endFast, fastingOf } from '../lib/fasting';
import type { AppApi } from './App';
import { Card } from './components';

export function FastingPage({ api }: { api: AppApi }) {
  const [busy, setBusy] = useState(false);
  const s = fastingOf(api.profile.fasting);
  const finish = async () => {
    setBusy(true);
    try {
      await api.saveProfile({ ...api.profile, fasting: endFast(s) });
      api.notify('Pelacak puasa dinonaktifkan. Riwayat lama tetap disimpan.');
    } catch {
      api.notify('Tidak dapat menyimpan perubahan. Coba lagi.');
    } finally { setBusy(false); }
  };
  return (
    <div className="page">
      <header className="page-head"><h1>Pencatatan puasa</h1></header>
      <Card title="Pelacak sementara nonaktif">
        <p>Timer, target, pola dan rekomendasi puasa dinonaktifkan hingga kajian klinis selesai. Catatan lama tidak dihapus. Kamu masih dapat mencatat makanan dan hidrasi.</p>
        {(s.enabled || s.current) && <button className="btn soft" disabled={busy} onClick={() => void finish()}>Akhiri pencatatan berjalan & nonaktifkan</button>}
        <div className="row wrap"><button className="btn soft" onClick={() => api.go('catat')}>Catat makanan</button><button className="btn soft" onClick={() => api.go('air')}>Catat air</button></div>
        <p className="muted tiny">Riwayat yang disimpan: {s.history.length} catatan.</p>
      </Card>
    </div>
  );
}

export function FastingMini({ api }: { api: AppApi }) {
  return <button className="card mini mini-btn" onClick={() => api.go('puasa')} aria-label="Status pencatatan puasa"><h3>Puasa</h3><p className="muted">Sementara nonaktif</p></button>;
}
