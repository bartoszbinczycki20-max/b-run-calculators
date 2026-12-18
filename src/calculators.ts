// Kalkulatory B-RUN: maksymalny ciężar (1RM), tempa treningowe z wyniku i strefy tętna.
// Czyste funkcje bez zależności. Na żywo: https://b-run.app/kalkulatory. Testy: npm test.

import { paceAt, vdotOf } from './vdot.ts';

/* ---------------- 1RM ---------------- */

export type Unit = 'kg' | 'lb';
export const LB = 0.45359237;

/** Wzory na 1RM z ciężaru i liczby powtórzeń. Wszystkie dają dokładnie ciężar przy 1 powtórzeniu */
export const RM_FORMULAS = {
  epley: { name: 'Epley', text: 'ciężar × (1 + powtórzenia / 30)', f: (w: number, r: number) => w * (1 + r / 30) },
  brzycki: { name: 'Brzycki', text: 'ciężar × 36 / (37 − powtórzenia)', f: (w: number, r: number) => (w * 36) / (37 - r) },
  lombardi: { name: 'Lombardi', text: 'ciężar × powtórzenia^0,1', f: (w: number, r: number) => w * r ** 0.1 },
  mayhew: { name: 'Mayhew', text: 'ciężar × 100 / (52,2 + 41,9 × e^(−0,055 × powtórzenia))', f: (w: number, r: number) => (w * 100) / (52.2 + 41.9 * Math.exp(-0.055 * r)) },
  wathan: { name: 'Wathan', text: 'ciężar × 100 / (48,8 + 53,8 × e^(−0,075 × powtórzenia))', f: (w: number, r: number) => (w * 100) / (48.8 + 53.8 * Math.exp(-0.075 * r)) },
} as const;
export type RmFormula = keyof typeof RM_FORMULAS;

/**
 * Tabela RPE (skala z powtórzeniami w zapasie, jak w popularnych tabelach trójboistów):
 * każde pół punktu RPE w dół to pół powtórzenia więcej w zapasie. Indeks = (powtórzenia − 1 + zapas) × 2.
 */
const RPE_STEPS = [100, 97.8, 95.5, 93.9, 92.2, 90.7, 89.2, 87.8, 86.3, 85, 83.7, 82.4, 81.1, 79.9, 78.6, 77.4, 76.2, 75.1, 73.9, 72.3, 70.7, 69.4, 68, 66.7, 65.3, 64];
export const RPE_LEVELS = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5] as const;

/** Procent 1RM dla danej liczby powtórzeń (1–10) i RPE (6,5–10) albo null poza tabelą */
export function rpePct(reps: number, rpe: number): number | null {
  const i = Math.round((reps - 1 + (10 - rpe)) * 2);
  return reps >= 1 && reps <= 10 && rpe >= 6.5 && rpe <= 10 && i >= 0 && i < RPE_STEPS.length ? RPE_STEPS[i] : null;
}

export interface RmResult {
  /** Wynik główny: średnia Epleya i Brzyckiego, a przy zapasie powtórzeń tabela RPE */
  oneRm: number;
  /** Wynik z każdego wzoru (bez zapasu powtórzeń) */
  byFormula: Record<RmFormula, number>;
  /** Do ilu powtórzeń wzory są wiarygodne */
  accurate: boolean;
  /** Powtórzenia „do upadku”, czyli razem z zapasem */
  effReps: number;
}

/**
 * 1RM z serii: ciężar, powtórzenia i ile powtórzeń zostało w zapasie (0 = do upadku).
 * Przy zapasie liczymy jak przy serii do upadku z większą liczbą powtórzeń (tak działa tabela RPE).
 */
export function oneRepMax(weight: number, reps: number, reserve = 0): RmResult | null {
  if (!(weight > 0) || !(reps >= 1) || reps > 30 || reserve < 0 || reserve > 5) return null;
  const eff = reps + reserve;
  const byFormula = Object.fromEntries(Object.entries(RM_FORMULAS).map(([k, v]) => [k, eff === 1 ? weight : v.f(weight, eff)])) as Record<RmFormula, number>;
  const table = rpePct(reps, 10 - reserve);
  const mean = (byFormula.epley + byFormula.brzycki) / 2;
  const oneRm = table && reserve > 0 ? (weight * 100) / table : mean;
  return { oneRm, byFormula, accurate: eff <= 10, effReps: eff };
}

/** Ile powtórzeń da się zrobić z danym procentem 1RM (odwrotność średniej Epleya i Brzyckiego) */
export function repsAtPct(pct: number): number {
  if (pct >= 100) return 1;
  let [a, b] = [1, 40];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    const one = (1 + m / 30 + 36 / (37 - Math.min(m, 36.5))) / 2;
    if (100 / one > pct) a = m;
    else b = m;
  }
  return Math.max(1, Math.round((a + b) / 2));
}

/** Zaokrąglenie do ciężaru, który da się założyć na sztangę (2,5 kg albo 5 lb) */
export const toPlates = (w: number, unit: Unit) => {
  const step = unit === 'kg' ? 2.5 : 5;
  return Math.round(w / step) * step;
};

export const PCT_ROWS = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50] as const;

/** Do czego służy dany zakres (dla amatora, bez żargonu) */
export function pctUse(pct: number): string {
  if (pct >= 90) return 'siła maksymalna';
  if (pct >= 80) return 'siła';
  if (pct >= 67) return 'siła i masa mięśniowa';
  if (pct >= 60) return 'masa mięśniowa, technika';
  return 'rozgrzewka, technika';
}

/* ---------------- Tempa biegowe ---------------- */

export interface PaceZoneCalc {
  id: 'E' | 'M' | 'T' | 'I' | 'R';
  name: string;
  about: string;
  /** s/km: [od, do], przy jednym tempie od = do */
  pace: [number, number];
  /** % tętna maksymalnego */
  hr?: [number, number];
}

/** Czas na dystansie przy danej formie (odwrotność vdotOf) */
export function timeFor(points: number, km: number): number {
  let [a, b] = [km * 120, km * 1200];
  for (let i = 0; i < 50; i++) {
    const m = (a + b) / 2;
    if (vdotOf(km, m) > points) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

/**
 * Tempa treningowe z wyniku według wzorów Danielsa i Gilberta.
 * E: ok. 63–72% VO2max, M: tempo z prognozy na maraton, T: ~88%, I: ~98%, R: tempo z prognozy na milę.
 */
export function trainingPaces(km: number, sec: number): { points: number; zones: PaceZoneCalc[] } | null {
  if (!(km > 0) || !(sec > 0)) return null;
  const pace = sec / km;
  if (pace < 150 || pace > 900) return null; // poza 2:30–15:00 min/km
  const points = vdotOf(km, sec);
  if (points < 20 || points > 90) return null;
  const r = (x: number) => Math.round(x);
  const m = timeFor(points, 42.195) / 42.195;
  const mile = timeFor(points, 1.609344) / 1.609344;
  return {
    points,
    zones: [
      { id: 'E', name: 'Spokojny (easy)', about: 'Większość kilometrów w tygodniu, rozgrzewka, wybiegania. Da się rozmawiać.', pace: [r(paceAt(points, 0.72)), r(paceAt(points, 0.635))], hr: [65, 79] },
      { id: 'M', name: 'Maratoński', about: 'Tempo na start w maratonie. Długie odcinki w drugiej połowie długiego biegu.', pace: [r(m), r(m)], hr: [80, 90] },
      { id: 'T', name: 'Progowy', about: 'Komfortowo ciężko. 20 minut ciągiem albo odcinki 1–2 km z krótką przerwą.', pace: [r(paceAt(points, 0.88)), r(paceAt(points, 0.88))], hr: [88, 92] },
      { id: 'I', name: 'Interwały', about: 'Odcinki 3–5 minut (np. 1000 m) z truchtem tak długim jak odcinek.', pace: [r(paceAt(points, 0.98)), r(paceAt(points, 0.98))], hr: [97, 100] },
      { id: 'R', name: 'Rytmy', about: 'Krótkie, szybkie odcinki 200–400 m z pełnym odpoczynkiem. Szybkość i technika.', pace: [r(mile), r(mile)] },
    ],
  };
}

/** Pięć stref tętna: z tętna maksymalnego albo (z tętnem spoczynkowym) metodą rezerwy tętna */
export function hrZones5(max: number, rest?: number): { zone: number; name: string; from: number; to: number }[] | null {
  if (!(max >= 120 && max <= 230)) return null;
  const okRest = rest && rest >= 30 && rest < max - 40 ? rest : undefined;
  const at = (p: number) => Math.round(okRest ? okRest + (max - okRest) * p : max * p);
  const names = ['Regeneracja', 'Spokojny, tlenowy', 'Tempo', 'Próg', 'Maksymalny'];
  return [0.5, 0.6, 0.7, 0.8, 0.9].map((p, i) => ({ zone: i + 1, name: names[i], from: at(p), to: i === 4 ? max : at(p + 0.1) - 1 }));
}

/** Tętno maksymalne z wieku (wzór Nesa i in., dokładniejszy niż 220 − wiek) */
export const hrMaxFromAge = (age: number) => Math.round(211 - 0.64 * age);
