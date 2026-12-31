import type { AppApi } from './App';
import { Card } from './components';

export function Recs({ api }: { api: AppApi }) {
  return <div className="page">
    <header className="page-head"><h1>Rekomendasi menu</h1></header>
    <Card title="Sementara nonaktif">
      <p>Rekomendasi otomatis menunggu kajian keselamatan, alergi dan sumber data. Pencarian makanan dan pencatatan manual tetap tersedia.</p>
      <button className="btn primary" onClick={() => api.go('catat')}>Catat makanan</button>
    </Card>
  </div>;
}
