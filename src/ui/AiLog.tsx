import { useEffect, useMemo, useState } from 'react';
import { type LogEntry, MEAL_SLOTS, type MealSlot, slotForHour } from '../data/types';
import { aiItemToFood, type AiResult, estimateWithAi, imageToPayload, matchDatabase } from '../lib/ai';
import { uid } from '../lib/date';
import { addN, type Food, fmt, type Nutrients, withAiBuffer, ZERO } from '../lib/foods';
import type { AppApi } from './App';

type Source = 'ai' | 'db';

const EXAMPLES = ['nasi padang: nasi, rendang, sayur nangka, sambal ijo', 'ayam geprek level 3 + nasi + es teh manis', '2 gorengan bakwan dan kopi susu gula aren'];

export function AiPanel({ api, onPick, initialText = '', autoRun = false }: { api: AppApi; onPick: (f: Food) => void; initialText?: string; autoRun?: boolean }) {
  const [text, setText] = useState(initialText);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<AiResult | null>(null);
  const [src, setSrc] = useState<Record<number, Source>>({});
  const [skip, setSkip] = useState<Record<number, boolean>>({});
  const [slot, setSlot] = useState<MealSlot>(slotForHour(new Date().getHours()));

  useEffect(() => {
    if (!file) return setPreview(null);
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const rows = useMemo(
    () => (res?.items ?? []).map((it, i) => ({ it, i, food: aiItemToFood(it, i), match: matchDatabase(api.index, it) })),
    [res, api.index],
  );
  const chosen = (r: (typeof rows)[number]): Nutrients => (src[r.i] === 'db' && r.match ? r.match.n : withAiBuffer(r.it));
  const total = rows.filter((r) => !skip[r.i]).reduce((t, r) => addN(t, chosen(r)), ZERO);

  useEffect(() => {
    if (autoRun && initialText.trim()) void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run() {
    setBusy(true);
    setErr(null);
    setRes(null);
    setSrc({});
    setSkip({});
    try {
      const image = file ? await imageToPayload(file) : undefined;
      const r = await estimateWithAi({ text: text.trim() || undefined, image });
      if (!r.items.length) setErr(r.summary || 'AI tidak menemukan makanan. Coba foto lebih dekat atau tulis menunya.');
      setRes(r);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logAll() {
    const now = new Date().toISOString();
    const list = rows.filter((r) => !skip[r.i]);
    for (const r of list) {
      const useDb = src[r.i] === 'db' && r.match;
      const n = chosen(r);
      const e: LogEntry = {
        id: uid(), date: api.date, slot,
        foodId: useDb ? r.match!.food.id : r.food.id,
        name: useDb ? r.match!.food.n : r.it.name,
        merchant: null,
        amount: r.it.grams,
        basis: r.it.unit,
        portionLabel: `${Math.round(r.it.grams)} ${r.it.unit} (perkiraan AI)`,
        extras: {},
        kcal: Math.round(n.kcal * 10) / 10, p: Math.round(n.p * 10) / 10, c: Math.round(n.c * 10) / 10, f: Math.round(n.f * 10) / 10,
        conf: useDb ? r.match!.food.conf : 'AI',
        isDrink: r.it.unit === 'ml',
        createdAt: now,
      };
      await api.saveLog(e);
      if (!useDb) api.shareFood({ ...r.food, cat: 'Dari pengguna (AI)' }, 'ai');
    }
    api.notify(`${list.length} item · ${Math.round(total.kcal)} kkal tercatat di ${MEAL_SLOTS.find((s) => s.id === slot)?.label}`);
    setRes(null);
    setText('');
    setFile(null);
  }

  return (
    <div className="ai-panel">
      <div className="card ai-input">
        <h3>✨ Hitung kalori dengan AI</h3>
        <p className="muted small">Foto piringmu atau tulis apa yang kamu makan. AI memecahnya per komponen (nasi, lauk, sambal, minuman) lengkap dengan perkiraan gram, kalori, dan makro. Semua angka bisa kamu ubah sebelum dicatat.</p>
        <label className="ai-photo">
          {preview ? <img src={preview} alt="Foto makanan" /> : <span>📷 Ambil / pilih foto makanan</span>}
          <input type="file" accept="image/*" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        {file && <button className="link small" onClick={() => setFile(null)}>Hapus foto</button>}
        <textarea rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="mis. nasi uduk, telur balado, orek tempe, kerupuk. Sebut jumlah bila tahu: 2 centong, porsi besar…" />
        <div className="chips">
          {EXAMPLES.map((x) => <button key={x} className="chip" onClick={() => setText(x)}>{x}</button>)}
        </div>
        <button className="btn primary" disabled={busy || (!text.trim() && !file)} onClick={run}>{busy ? 'AI sedang menghitung…' : 'Hitung dengan AI'}</button>
        <p className="muted tiny">Foto & teks dikirim ke Google Gemini untuk dianalisis. Jangan sertakan info pribadi.</p>
        {err && <p className="err">{err}</p>}
      </div>

      {rows.length > 0 && (
        <div className="card ai-result">
          {res?.summary && <p className="muted small">{res.summary}</p>}
          <ul className="ai-items">
            {rows.map((r) => {
              const n = chosen(r);
              return (
                <li key={r.i} className={skip[r.i] ? 'off' : ''}>
                  <div className="ai-item-head">
                    <label className="check">
                      <input type="checkbox" checked={!skip[r.i]} onChange={(e) => setSkip({ ...skip, [r.i]: !e.target.checked })} />
                      <b>{r.it.name}</b>
                    </label>
                    <span className="ai-kcal"><b>{Math.round(n.kcal)}</b> kkal</span>
                  </div>
                  <small className="muted">
                    ±{Math.round(r.it.grams)} {r.it.unit} · P {fmt(n.p)} · K {fmt(n.c)} · L {fmt(n.f)} g · keyakinan {r.it.confidence}
                  </small>
                  {r.it.note && <small className="muted tiny">{r.it.note}</small>}
                  <div className="ai-actions">
                    {r.match && (
                      <div className="seg small">
                        <button className={src[r.i] !== 'db' ? 'on' : ''} onClick={() => setSrc({ ...src, [r.i]: 'ai' })}>Angka AI</button>
                        <button className={src[r.i] === 'db' ? 'on' : ''} onClick={() => setSrc({ ...src, [r.i]: 'db' })} title={r.match.food.n}>
                          Database: {r.match.food.n} ({Math.round(r.match.n.kcal)})
                        </button>
                      </div>
                    )}
                    <button className="link small" onClick={() => onPick(src[r.i] === 'db' && r.match ? r.match.food : r.food)}>Ubah porsi & catat satu</button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="muted tiny">Angka AI sudah termasuk buffer pengaman (+75–100 kkal untuk porsi makan, +25% untuk camilan) agar target tidak kebablasan.</p>
          <div className="ai-total">
            <div><b>{Math.round(total.kcal)} kkal</b> <small className="muted">P {fmt(total.p, 0)} · K {fmt(total.c, 0)} · L {fmt(total.f, 0)} g</small></div>
            <select value={slot} onChange={(e) => setSlot(e.target.value as MealSlot)}>
              {MEAL_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button className="btn primary" disabled={!rows.some((r) => !skip[r.i])} onClick={logAll}>Catat semua</button>
          </div>
        </div>
      )}
    </div>
  );
}
