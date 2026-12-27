import { type FormEvent, useState } from 'react';
import { supabase } from '../data/supabase';
import { uid } from '../lib/date';

export interface Session {
  mode: 'cloud' | 'local';
  userId: string;
  email: string;
}

type Mode = 'masuk' | 'daftar' | 'lupa';

export function DeviceButton({ openDevice }: { openDevice: () => void }) {
  return (
    <div className="device-entry">
      <button className="btn soft block" type="button" onClick={openDevice}>Catat tanpa masuk</button>
      <p className="muted tiny">Gunakan perangkat pribadi. Siapa pun yang membuka browser ini bisa melihat catatan lokal. Data tidak disinkronkan dan bisa hilang jika data situs dihapus.</p>
    </div>
  );
}

export function Auth({ onLocal, openDevice }: { openDevice: () => void; onLocal: (s: Session) => void }) {
  const [mode, setMode] = useState<Mode>('masuk');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!supabase) {
      // Mode lokal: akun = nama/email di perangkat ini, tanpa kata sandi.
      const key = email.trim().toLowerCase();
      if (!key) return setMsg({ kind: 'err', text: 'Isi nama atau email.' });
      let id = localStorage.getItem(`takaran/local-id/${key}`);
      if (!id) {
        id = uid();
        localStorage.setItem(`takaran/local-id/${key}`, id);
      }
      onLocal({ mode: 'local', userId: id, email: key });
      return;
    }
    setBusy(true);
    try {
      if (mode === 'masuk') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === 'daftar') {
        if (password.length < 8) throw new Error('Kata sandi minimal 8 karakter.');
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setMsg({ kind: 'ok', text: 'Cek email kamu untuk konfirmasi akun, lalu masuk.' });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) throw error;
        setMsg({ kind: 'ok', text: 'Tautan atur ulang kata sandi sudah dikirim ke email.' });
      }
    } catch (err) {
      const m = (err as Error).message;
      setMsg({ kind: 'err', text: /invalid login/i.test(m) ? 'Email atau kata sandi salah.' : m });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-hero">
        <div className="brand big">takaran<span>.</span></div>
        <h1 className="script">Catat makanan,<br />kenali polamu.</h1>
        <p className="muted">Cari makanan, sesuaikan porsi, lalu lihat ringkasan kalori, makro, dan air putih harianmu.</p>
      </div>
      <form className="card auth-card" onSubmit={submit}>
        {supabase ? (
          <>
            <div className="seg">
              <button type="button" className={mode === 'masuk' ? 'on' : ''} onClick={() => setMode('masuk')}>Masuk</button>
              <button type="button" className={mode === 'daftar' ? 'on' : ''} onClick={() => setMode('daftar')}>Daftar</button>
            </div>
            <label>Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            {mode !== 'lupa' && (
              <label>Kata sandi
                <input type="password" required minLength={mode === 'daftar' ? 8 : 1} autoComplete={mode === 'daftar' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
            )}
            <button className="btn primary" disabled={busy}>{busy ? 'Memproses…' : mode === 'masuk' ? 'Masuk' : mode === 'daftar' ? 'Buat akun' : 'Kirim tautan'}</button>
            {mode === 'masuk' && <button type="button" className="link" onClick={() => setMode('lupa')}>Lupa kata sandi?</button>}
            {mode === 'lupa' && <button type="button" className="link" onClick={() => setMode('masuk')}>Kembali ke masuk</button>}
          </>
        ) : (
          <>
            <h2>Masuk (mode lokal)</h2>
            <p className="muted small">Server akun belum dikonfigurasi, jadi data disimpan di perangkat ini saja. Isi nama atau email untuk memisahkan data tiap orang.</p>
            <label>Nama atau email<input required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <button className="btn primary">Mulai</button>
          </>
        )}
        {mode === 'masuk' && !busy && <DeviceButton openDevice={openDevice} />}
        {msg && <p className={msg.kind === 'ok' ? 'ok' : 'err'}>{msg.text}</p>}
      </form>
    </div>
  );
}
