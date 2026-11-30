// Deklarasi tipe untuk food-search-core.mjs (dipakai test Vitest di src/). Bukan Netlify Function.

export type WebConfidence = 'tinggi' | 'sedang' | 'rendah';

export interface GroundingSource {
  uri: string;
  title: string;
  domain: string | null;
}

export interface SanitizedItem {
  name: string;
  brand: string | null;
  portion_label: string;
  portion_grams: number | null;
  unit: 'g' | 'ml';
  kcal: number;
  p: number;
  c: number;
  f: number;
  source: 'official' | 'estimate';
  source_url: string | null;
  source_name: string | null;
  confidence: WebConfidence;
  note: string;
  grounded: boolean;
}

/** Komponen AI Log yang sudah divalidasi (gizi untuk `grams` gram/ml). */
export interface AiComponent {
  name: string;
  query: string;
  grams: number;
  unit: 'g' | 'ml';
  kcal: number;
  p: number;
  c: number;
  f: number;
  confidence: WebConfidence;
  note?: string;
}

export const MIN_QUERY: number;
export const MAX_QUERY: number;
export const MAX_ITEMS: number;
export const MAX_KCAL: number;
export const ATWATER_ABS_TOL: number;
export const FALLBACK_SCHEMA: Record<string, unknown>;

export function round1(x: number): number;
export function cleanQuery(q: unknown): string | null;
export function toNum(x: unknown): number | null;
export function atwaterDeviation(kcal: number, p: number, c: number, f: number): number;
export function normKey(s: unknown): string;
export function parseModelJson(text: unknown): Record<string, any> | null;
export function extractText(data: unknown): string;
export function hostOf(url: string): string | null;
export function groundingSources(meta: unknown): GroundingSource[];
export function matchSource(url: string, sources: GroundingSource[]): string | null;
export function isNonOfficialDomain(domain: unknown): boolean;
export function sanitizeAiComponents(rawItems: unknown, max?: number): AiComponent[];
export function sanitizeItems(rawItems: unknown, opts?: { grounded?: boolean; sources?: GroundingSource[] }): SanitizedItem[];
export function buildGroundedPrompt(q: string): string;
export function buildFallbackPrompt(q: string): string;
