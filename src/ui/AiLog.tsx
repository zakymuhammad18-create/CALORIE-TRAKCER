import { useEffect, useMemo, useState, useRef } from 'react';
import { type LogEntry, MEAL_SLOTS, type MealSlot, slotForHour } from '../data/types';
import { aiItemToFood, type AiItem, type AiResult, estimateWithAi, imageToPayload, matchDatabase } from '../lib/ai';
import { uid } from '../lib/date';
import { addN, type Food, fmt, type Nutrients, ZERO } from '../lib/foods';
import type { LogApi } from './LogFood';

type Source = 'ai' | 'db';

const EXAMPLES = ['nasi padang: nasi, rendang, sayur nangka, sambal ijo', 'ayam geprek level 3 + nasi + es teh manis', '2 gorengan bakwan dan kopi susu gula aren'];

export function AiPanel({ api, onPick, onLabel, initialText = '', autoRun = false }: { api: LogApi; onLabel: (item: AiItem) => void; onPick: (f: Food) => void; initialText?: string; autoRun?: boolean }) {
  const [mode, setMode] = useState<'label' | 'meal'>('meal');
  const started = useRef(false);
  const [saving, setSaving] = useState(false);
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

  const ids = useMemo(() => res?.items.map(() => uid()) ?? [], [res]);
  const rows = useMemo(
    () => (res?.items ?? []).map((it, i) => ({ it, i, food: aiItemToFood(it, i), match: matchDatabase(api.index, it) })),
    [res, api.index],
  );
  const chosen = (r: (typeof rows)[number]): Nutrients => (src[r.i] === 'db' && r.match ? r.match.n : r.it);
  const total = rows.filter((r) => !skip[r.i]).reduce((t, r) => addN(t, chosen(r)), ZERO);

  useEffect(() => {
    if (autoRun && initialText.trim() && !started.current) { started.current = true; void run(); }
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
      const r = await estimateWithAi({ mode, text: mode === 'meal' ? text.trim() || undefined : undefined, image });
      if (mode === 'label') {
        if (!r.items[0] || r.mode !== 'label') throw new Error('Periksa label atau isi secara manual.');
        onLabel(r.items[0]);
        return;
      }
      if (!r.items.length) setErr(r.summary || 'AI tidak menemukan makanan. Coba foto lebih dekat atau tulis menunya.');
      setRes(r);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logAll() {
    if (saving || busy) return;
    setSaving(true);
    setErr(null);
    const now = new Date().toISOString();
    const list = rows.filter((r) => !skip[r.i]);
    let saved = 0;
    try {
      for (const r of list) {
        const useDb = src[r.i] === 'db' && r.match;
        const n = chosen(r);
        const e: LogEntry = {
          id: ids[r.i]!, date: api.date, slot,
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
        saved++;
        setSkip(previous => ({ ...previous, [r.i]: true }));
      }
      api.notify(`${list.length} item · ${Math.round(total.kcal)} kkal tercatat di ${MEAL_SLOTS.find((s) => s.id === slot)?.label}`);
      setRes(null);
      setText('');
      setFile(null);
    } catch {
      setErr(`Tersimpan ${saved} dari ${list.length} item. Periksa catatan sebelum mencoba lagi.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ai-panel">
      <div className="card ai-input">
        <div className="seg" aria-label="Jenis foto">
          {(['meal', 'label'] as const).map(value => (
            <button key={value} disabled={busy || saving} aria-pressed={value === mode}
              className={value === mode ? 'on' : ''} onClick={() => {
                if (value !== mode) { setMode(value); setRes(null); setErr(null); setFile(null); }
              }}>{value === 'meal' ? 'Hidangan' : 'Label gizi'}</button>
          ))}
        </div>
        <p className="muted small">{mode === 'label'
          ? 'Foto nama produk, takaran saji, energi, dan ketiga makro. Periksa hasil bacaan sebelum mencatat.'
          : 'Foto hidangan atau tulis isi piringmu. Periksa taksiran porsi dan pilih komponen yang kamu makan.'}</p>
        <label className="ai-photo">
          {preview ? <img src={preview} alt="Foto makanan" /> : <span>📷 Ambil / pilih foto makanan</span>}
          <input key={mode + String(!!file)} type="file" accept="image/*" disabled={busy || saving} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setRes(null); }} />
        </label>
        {file && <button disabled={busy || saving} className="link small" onClick={() => { setFile(null); setRes(null); }}>Hapus foto</button>}
        {mode === 'meal' && <>
        <textarea disabled={busy || saving} rows={3} maxLength={600} value={text} onChange={(e) => { setText(e.target.value); setRes(null); }}
          placeholder="mis. nasi uduk, telur balado, orek tempe, kerupuk. Sebut jumlah bila tahu: 2 centong, porsi besar…" />
        <div className="chips">
          {EXAMPLES.map((x) => <button key={x} disabled={busy || saving} className="chip" onClick={() => { setText(x); setRes(null); }}>{x}</button>)}
        </div>
        </>}
        <button className="btn primary" disabled={saving || busy || (!file && (mode === 'label' || !text.trim()))} onClick={run}>{busy ? 'Menganalisis…' : mode === 'label' ? 'Baca label' : 'Hitung dengan AI'}</button>
        <p className="muted tiny">Foto & teks dikirim ke Google Gemini untuk dianalisis. Jangan sertakan info pribadi.</p>
        {err && <p className="err">{err}</p>}
      </div>

      {rows.length > 0 && (
        <div className="card ai-result">
          {res?.summary && <p className="muted small">{res.summary}</p>}
          <fieldset disabled={saving} style={{ padding: 0, margin: 0, border: 0, minWidth: 0 }}>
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
          </fieldset>
          <p className="muted tiny">Estimasi tanpa tambahan kalori. Angka bisa berbeda sesuai porsi, minyak, dan resep. Catatan tidak dipublikasikan.</p>
          <div className="ai-total">
            <div><b>{Math.round(total.kcal)} kkal</b> <small className="muted">P {fmt(total.p, 0)} · K {fmt(total.c, 0)} · L {fmt(total.f, 0)} g</small></div>
            <select value={slot} onChange={(e) => setSlot(e.target.value as MealSlot)}>
              {MEAL_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button className="btn primary" disabled={saving || !rows.some((r) => !skip[r.i])} onClick={logAll}>{saving ? 'Menyimpan…' : 'Catat semua'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
