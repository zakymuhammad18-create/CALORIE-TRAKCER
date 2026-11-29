/**
 * Mesin target energi.
 *
 * BMR: Mifflin-St Jeor (1990). TDEE = BMR x faktor aktivitas.
 * Target dihitung dari LAJU perubahan berat per minggu (1 kg jaringan ±7.700 kkal),
 * bukan angka tetap, sehingga orang bertubuh besar dan kecil mendapat target yang
 * proporsional. Ini ESTIMASI populasi, bukan pengukuran.
 *
 * Beda dari NOURISH: mode Ekstrem untuk diet dan mode Agresif untuk bulking boleh
 * dipilih (NOURISH mengunci defisit 750 kkal). Sebagai gantinya, target ekstrem
 * selalu disertai peringatan dan tidak pernah turun di bawah lantai mutlak.
 */

export type Sex = 'pria' | 'wanita';
export type Activity = 'sedentari' | 'ringan' | 'sedang' | 'berat' | 'sangat_berat';
export type GoalType = 'diet' | 'jaga' | 'bulking';
export type DietLevel = 'ringan' | 'sedang' | 'agresif' | 'ekstrem';
export type BulkLevel = 'lean' | 'standar' | 'agresif';
export type Persona = 'kantoran' | 'lapangan' | 'pelajar' | 'guru' | 'bos' | 'lainnya';

export interface Profile {
  name: string;
  sex: Sex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  persona: Persona;
  goal: GoalType;
  dietLevel: DietLevel;
  bulkLevel: BulkLevel;
  targetWeightKg: number | null;
  /** Override target air (ml). null = otomatis. */
  waterTargetMl: number | null;
  /** Override target kalori harian (kkal). null = dihitung otomatis dari tujuan. */
  customKcal?: number | null;
  /** Preferensi rekomendasi. */
  prefer: 'semua' | 'beli' | 'masak';
  halalOnly: boolean;
  /** Puasa intermittent (opsional). */
  fasting?: FastingSettings;
}

export interface FastingSession {
  start: string; // ISO
  end: string | null; // ISO, null = sedang berlangsung
  targetHours: number;
}

export interface FastingSettings {
  enabled: boolean;
  /** Lama puasa yang direncanakan, jam (boleh desimal, mis. 36 atau 16.5). */
  fastHours: number;
  /** Lama jendela makan, menit (boleh < 60). */
  eatMinutes: number;
  /** Jam mulai jendela makan harian "HH:MM" (untuk pola harian <= 24 jam). */
  eatStart: string;
  /** Puasa yang sedang berjalan / riwayat (maks. 60). */
  current: FastingSession | null;
  history: FastingSession[];
}

export const FASTING_PRESETS: { id: string; label: string; fastHours: number; eatMinutes: number; hint: string }[] = [
  { id: '12:12', label: '12:12', fastHours: 12, eatMinutes: 720, hint: 'Pemula, puasa semalam' },
  { id: '14:10', label: '14:10', fastHours: 14, eatMinutes: 600, hint: 'Ringan' },
  { id: '16:8', label: '16:8', fastHours: 16, eatMinutes: 480, hint: 'Paling populer' },
  { id: '18:6', label: '18:6', fastHours: 18, eatMinutes: 360, hint: 'Menengah' },
  { id: '20:4', label: '20:4 (Warrior)', fastHours: 20, eatMinutes: 240, hint: 'Lanjutan' },
  { id: 'omad', label: 'OMAD 23:1', fastHours: 23, eatMinutes: 60, hint: 'Sekali makan sehari' },
  { id: '36', label: '36 jam', fastHours: 36, eatMinutes: 45, hint: 'Puasa panjang' },
  { id: '48', label: '48 jam', fastHours: 48, eatMinutes: 45, hint: 'Puasa panjang' },
  { id: '72', label: '72 jam', fastHours: 72, eatMinutes: 60, hint: 'Hanya dengan pengawasan' },
];

export const DEFAULT_FASTING: FastingSettings = { enabled: false, fastHours: 16, eatMinutes: 480, eatStart: '12:00', current: null, history: [] };

export const ACTIVITY: Record<Activity, { factor: number; label: string; hint: string }> = {
  sedentari: { factor: 1.2, label: 'Sangat jarang bergerak', hint: 'Kerja duduk seharian, hampir tidak olahraga.' },
  ringan: { factor: 1.375, label: 'Aktivitas ringan', hint: 'Karyawan kantoran/pelajar, jalan kaki sesekali, olahraga 1–3x/minggu.' },
  sedang: { factor: 1.55, label: 'Aktivitas sedang', hint: 'Guru/sales yang banyak berdiri & berjalan, atau olahraga 3–5x/minggu.' },
  berat: { factor: 1.725, label: 'Aktivitas berat', hint: 'Pekerja lapangan, kurir, atau latihan keras 6–7x/minggu.' },
  sangat_berat: { factor: 1.9, label: 'Sangat berat', hint: 'Buruh angkut/konstruksi, atlet, atau latihan 2x sehari.' },
};

export const PERSONA: Record<Persona, { label: string; hint: string; activity: Activity }> = {
  kantoran: { label: 'Karyawan kantoran', hint: 'Makan di kantin, food court, warteg dekat kantor, atau pesan online.', activity: 'ringan' },
  lapangan: { label: 'Pekerja lapangan', hint: 'Butuh energi besar, makan praktis: nasi bungkus, warteg, padang.', activity: 'berat' },
  pelajar: { label: 'Pelajar / mahasiswa', hint: 'Kantin, kaki lima, dan pilihan hemat.', activity: 'ringan' },
  guru: { label: 'Guru / dosen', hint: 'Kantin sekolah, bekal dari rumah, warung sekitar.', activity: 'sedang' },
  bos: { label: 'Pengusaha / eksekutif', hint: 'Restoran, mall, jamuan bisnis.', activity: 'sedentari' },
  lainnya: { label: 'Lainnya', hint: 'Campuran semua pilihan.', activity: 'ringan' },
};

export const DIET_LEVELS: Record<DietLevel, { label: string; kgPerWeek: number; note: string }> = {
  ringan: { label: 'Ringan', kgPerWeek: 0.25, note: 'Paling mudah dijaga, otot terjaga.' },
  sedang: { label: 'Sedang', kgPerWeek: 0.5, note: 'Pilihan umum yang seimbang.' },
  agresif: { label: 'Agresif', kgPerWeek: 0.75, note: 'Butuh disiplin & protein tinggi.' },
  ekstrem: { label: 'Ekstrem', kgPerWeek: 1.0, note: 'Jangka pendek saja (≤ 4–6 minggu). Risiko kehilangan otot, lelah, dan kekurangan gizi.' },
};

export const BULK_LEVELS: Record<BulkLevel, { label: string; kgPerWeek: number; note: string }> = {
  lean: { label: 'Lean bulk', kgPerWeek: 0.25, note: 'Naik pelan, lemak minimal.' },
  standar: { label: 'Standar', kgPerWeek: 0.4, note: 'Seimbang untuk kebanyakan orang.' },
  agresif: { label: 'Agresif / dirty bulk', kgPerWeek: 0.75, note: 'Naik cepat, lemak ikut bertambah.' },
};

export const KCAL_PER_KG = 7700;
/** Lantai mutlak: target tidak pernah lebih rendah dari ini, apa pun modenya. */
export const ABSOLUTE_FLOOR: Record<Sex, number> = { pria: 1500, wanita: 1200 };
export const MIN_AGE = 13;
export const ADULT_AGE = 18;

export function validateProfile(p: Pick<Profile, 'ageYears' | 'heightCm' | 'weightKg'>): string | null {
  if (!(p.ageYears >= MIN_AGE && p.ageYears <= 90)) return `Usia harus ${MIN_AGE}–90 tahun.`;
  if (!(p.heightCm >= 120 && p.heightCm <= 230)) return 'Tinggi badan harus 120–230 cm.';
  if (!(p.weightKg >= 30 && p.weightKg <= 250)) return 'Berat badan harus 30–250 kg.';
  return null;
}

export function bmr(p: Pick<Profile, 'sex' | 'ageYears' | 'heightCm' | 'weightKg'>): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.ageYears;
  return base + (p.sex === 'pria' ? 5 : -161);
}

export function tdee(p: Pick<Profile, 'sex' | 'ageYears' | 'heightCm' | 'weightKg' | 'activity'>): number {
  return bmr(p) * ACTIVITY[p.activity].factor;
}

export function bmi(p: Pick<Profile, 'heightCm' | 'weightKg'>): number {
  const m = p.heightCm / 100;
  return p.weightKg / (m * m);
}

export function bmiCategory(v: number): string {
  // Batas Asia-Pasifik (WHO 2000) yang lazim dipakai di Indonesia.
  if (v < 18.5) return 'Berat badan kurang';
  if (v < 23) return 'Normal';
  if (v < 25) return 'Berlebih';
  if (v < 30) return 'Obesitas I';
  return 'Obesitas II';
}

export interface Plan {
  bmr: number;
  tdee: number;
  targetKcal: number;
  /** true bila target kalori diatur manual. */
  custom: boolean;
  /** negatif = defisit, positif = surplus */
  deltaKcal: number;
  requestedDeltaKcal: number;
  kgPerWeek: number;
  proteinG: number;
  fatG: number;
  carbG: number;
  waterMl: number;
  floored: boolean;
  belowBmr: boolean;
  weeksToTarget: number | null;
  warnings: string[];
}

const round = (x: number, step = 1) => Math.round(x / step) * step;

/** Kecepatan yang diminta setelah aturan usia diterapkan. */
function effectiveRate(p: Profile): { kgPerWeek: number; warnings: string[] } {
  const warnings: string[] = [];
  if (p.goal === 'jaga') return { kgPerWeek: 0, warnings };
  if (p.goal === 'diet') {
    let rate = DIET_LEVELS[p.dietLevel].kgPerWeek;
    if (p.ageYears < ADULT_AGE && rate > 0.25) {
      rate = 0.25;
      warnings.push('Usia di bawah 18 tahun: defisit dibatasi ke mode Ringan karena tubuh masih bertumbuh. Konsultasikan ke dokter/ahli gizi.');
    }
    if (bmi(p) < 18.5) warnings.push('BMI kamu sudah di bawah normal. Menurunkan berat lagi tidak disarankan.');
    return { kgPerWeek: -rate, warnings };
  }
  let rate = BULK_LEVELS[p.bulkLevel].kgPerWeek;
  if (p.ageYears < ADULT_AGE && rate > 0.4) rate = 0.4;
  return { kgPerWeek: rate, warnings };
}

export function computePlan(p: Profile): Plan {
  const b = bmr(p);
  const t = tdee(p);
  const { kgPerWeek, warnings } = effectiveRate(p);
  const requested = (kgPerWeek * KCAL_PER_KG) / 7;
  let target = t + requested;
  let floored = false;
  const floor = ABSOLUTE_FLOOR[p.sex];
  if (target < floor) {
    target = floor;
    floored = true;
    warnings.push(`Target dinaikkan ke ${floor} kkal, batas bawah aplikasi untuk ${p.sex}. Di bawah itu sulit memenuhi kebutuhan gizi dasar.`);
  }
  const belowBmr = target < b;
  if (p.goal === 'diet' && p.dietLevel === 'ekstrem') {
    warnings.push('Mode Ekstrem: gunakan maksimal 4–6 minggu, prioritaskan protein dan latihan beban, lalu kembali ke mode Sedang. Hindari bila hamil, menyusui, punya penyakit kronis, atau riwayat gangguan makan.');
  }
  if (belowBmr) warnings.push('Target berada di bawah BMR (energi istirahatmu). Wajar untuk jangka pendek, tapi pantau rasa lelah, pusing, dan kualitas tidur.');
  if (p.goal === 'bulking' && p.bulkLevel === 'agresif') warnings.push('Surplus besar: sebagian kenaikan berat akan berupa lemak. Lakukan latihan beban rutin agar surplus jadi otot.');

  target = round(target, 10);
  let custom = false;
  if (p.customKcal && Number.isFinite(p.customKcal)) {
    target = round(Math.min(8000, Math.max(500, p.customKcal)), 10);
    custom = true;
    warnings.length = 0;
    if (target < floor) warnings.push(`Target manual ${target} kkal di bawah batas aman umum (${floor} kkal untuk ${p.sex}). Lakukan hanya jangka pendek dan sebaiknya dengan pengawasan tenaga kesehatan.`);
    if (target < b) warnings.push('Target manual berada di bawah BMR (energi istirahatmu). Pantau rasa lelah, pusing, dan kualitas tidur.');
  }
  const delta = target - round(t, 10);

  // Protein: per kg berat. Untuk BMI >= 30 pakai berat badan pada BMI 25 agar tidak berlebihan.
  const h = p.heightCm / 100;
  const refWeight = bmi(p) >= 30 ? 25 * h * h : p.weightKg;
  const proteinPerKg = p.goal === 'diet' ? (p.dietLevel === 'agresif' || p.dietLevel === 'ekstrem' ? 2.2 : 1.8) : p.goal === 'bulking' ? 1.8 : 1.4;
  const proteinG = round(refWeight * proteinPerKg);
  // Lemak: 25% energi, minimal 0,6 g/kg.
  const fatG = round(Math.max((target * 0.25) / 9, 0.6 * refWeight));
  const carbG = Math.max(0, round((target - proteinG * 4 - fatG * 9) / 4));

  const activityBonus = { sedentari: 0, ringan: 250, sedang: 500, berat: 750, sangat_berat: 1000 }[p.activity];
  const autoWater = round(Math.min(5000, Math.max(1500, p.weightKg * 30 + activityBonus)), 50);

  let weeksToTarget: number | null = null;
  if (p.targetWeightKg && kgPerWeek !== 0) {
    const realRate = (delta * 7) / KCAL_PER_KG;
    const diff = p.targetWeightKg - p.weightKg;
    if (realRate !== 0 && Math.sign(diff) === Math.sign(realRate)) weeksToTarget = Math.ceil(Math.abs(diff / realRate));
  }

  return {
    bmr: round(b),
    tdee: round(t),
    targetKcal: target,
    deltaKcal: delta,
    requestedDeltaKcal: round(requested),
    kgPerWeek: round((delta * 7) / KCAL_PER_KG, 0.01),
    proteinG,
    fatG,
    carbG,
    waterMl: p.waterTargetMl ?? autoWater,
    floored: custom ? false : floored,
    belowBmr: target < b,
    custom,
    weeksToTarget,
    warnings,
  };
}

export const DEFAULT_PROFILE: Profile = {
  name: '',
  sex: 'pria',
  ageYears: 25,
  heightCm: 170,
  weightKg: 70,
  activity: 'ringan',
  persona: 'kantoran',
  goal: 'diet',
  dietLevel: 'sedang',
  bulkLevel: 'standar',
  targetWeightKg: null,
  waterTargetMl: null,
  customKcal: null,
  prefer: 'semua',
  halalOnly: false,
};
