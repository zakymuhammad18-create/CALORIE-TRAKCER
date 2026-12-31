/** R1.1: neutral tracking until clinical review. Existing profile preferences remain data, not advice.
 * BMR and TDEE are pure formula helpers; never surface a prescription through computePlan.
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

/** Legacy settings remain readable, but no new fasting patterns are offered. */
export const FASTING_PRESETS: { id: string; label: string; fastHours: number; eatMinutes: number; hint: string }[] = [];
export const DEFAULT_FASTING: FastingSettings = { enabled: false, fastHours: 0, eatMinutes: 0, eatStart: '00:00', current: null, history: [] };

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

// Legacy goal and intensity enums are retained for data compatibility; no intensity is prescribed.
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
  /** Always true until a reviewed clinical policy is approved and implemented. */
  trackingOnly: boolean;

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

/**
 * Fail closed for every profile, including saved overrides, invalid values and minors.
 * Numeric fields are zero sentinels for legacy type compatibility. They must never render as
 * nutrition targets, denominators, budgets or health advice while trackingOnly is true.
 * No changes are made to profile or its historical data.
 */
export function computePlan(_p: Profile): Plan {
  return {
    trackingOnly: true,
    bmr: 0, tdee: 0, targetKcal: 0, custom: false, deltaKcal: 0,
    requestedDeltaKcal: 0, kgPerWeek: 0, proteinG: 0, fatG: 0, carbG: 0,
    waterMl: 0, floored: false, belowBmr: false, weeksToTarget: null,
    warnings: ['Target otomatis dan rekomendasi dinonaktifkan sementara untuk kajian keselamatan. Catatan makanan dan hidrasi tetap tersedia.'],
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
  goal: 'jaga',
  dietLevel: 'sedang',
  bulkLevel: 'standar',
  targetWeightKg: null,
  waterTargetMl: null,
  customKcal: null,
  prefer: 'semua',
  halalOnly: false,
};
