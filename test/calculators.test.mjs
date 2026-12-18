// Tests: values from published tables, limits and edge cases. Run: npm test
const { oneRepMax, rpePct, repsAtPct, toPlates, trainingPaces, hrZones5, timeFor, RPE_LEVELS, vdotOf, fiveKFrom, fiveKSec } = await import('../src/index.ts');

let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('BŁĄD:', msg); } };
const near = (a, b, tol, msg) => ok(Math.abs(a - b) <= tol, `${msg}: ${a} zamiast ~${b}`);

// 1RM: przykłady ze wzorów
const r = oneRepMax(100, 5);
near(r.byFormula.epley, 116.67, 0.01, 'Epley 100×5');
near(r.byFormula.brzycki, 112.5, 0.01, 'Brzycki 100×5');
near(r.oneRm, 114.58, 0.01, 'średnia 100×5');
ok(oneRepMax(100, 1).oneRm === 100, '1 powtórzenie = ciężar');
ok(oneRepMax(100, 12).accurate === false, 'powyżej 10 powtórzeń ostrzeżenie');
ok(oneRepMax(0, 5) === null && oneRepMax(100, 0) === null && oneRepMax(100, 31) === null, 'złe dane = null');
// Zapas powtórzeń: 100 × 5 przy RPE 8 (2 w zapasie) = 100 / 81,1%
near(oneRepMax(100, 5, 2).oneRm, 123.3, 0.1, 'RPE 8');
// Tabela RPE: wiersze z popularnej tabeli
const ROW5 = [86.3, 85, 83.7, 82.4, 81.1, 79.9, 78.6, 77.4];
RPE_LEVELS.forEach((x, i) => ok(rpePct(5, x) === ROW5[i], `RPE tabela 5 powt. RPE ${x}`));
ok(rpePct(10, 6.5) === 64 && rpePct(1, 10) === 100, 'rogi tabeli RPE');
ok(rpePct(11, 10) === null, 'poza tabelą');
// Procent → powtórzenia rośnie, gdy procent spada
let last = 0;
for (const p of [100, 95, 90, 85, 80, 75, 70, 65, 60]) { const n = repsAtPct(p); ok(n >= last, `powtórzenia przy ${p}%`); last = n; }
ok(repsAtPct(100) === 1 && repsAtPct(80) >= 6 && repsAtPct(80) <= 9, 'ok. 8 powtórzeń przy 80%');
ok(toPlates(101.2, 'kg') === 100 && toPlates(101.3, 'kg') === 102.5 && toPlates(226, 'lb') === 225, 'zaokrąglenie do talerzy');

// Tempa: forma 50 (5 km w 19:57) według tabel Danielsa: M ~4:31, T ~4:15, I ~3:55, R ~3:42 na km
const t = trainingPaces(5, 19 * 60 + 57);
near(t.points, 50, 0.3, 'punkty formy');
const z = Object.fromEntries(t.zones.map((x) => [x.id, x.pace]));
near(z.M[0], 271, 5, 'tempo M');
near(z.T[0], 255, 5, 'tempo T');
near(z.I[0], 235, 5, 'tempo I');
near(z.R[0], 222, 6, 'tempo R');
ok(z.E[0] > z.M[0] && z.E[1] > z.E[0], 'spokojny wolniej niż M');
near(timeFor(t.points, 42.195), 3 * 3600 + 10 * 60 + 49, 90, 'prognoza maraton (3:10:49)');
ok(trainingPaces(5, 60) === null && trainingPaces(0, 100) === null, 'złe wyniki = null');

// Strefy tętna
const h = hrZones5(190);
ok(h.length === 5 && h[0].from === 95 && h[4].to === 190, 'strefy z maksimum');
const k = hrZones5(190, 50);
ok(k[1].from === 134, `Karvonen: strefa 2 od 134, jest ${k[1].from}`);
ok(h.every((x, i) => !i || x.from === h[i - 1].to + 1), 'strefy bez dziur');
ok(hrZones5(100) === null, 'złe maksimum');

// VDOT: 5 km w 20:00 to ok. 49,8 punktu (tabele Danielsa), przeliczenie w obie strony
near(vdotOf(5, 1200), 49.8, 0.3, 'VDOT 5 km 20:00');
near(fiveKFrom(vdotOf(5, 1200)), 1200, 1, '5 km tam i z powrotem');
near(fiveKSec(10, 41 * 60 + 21), 1200, 15, '10 km 41:21 to ok. 20:00 na 5 km');

console.log(bad ? `${bad} błędów` : 'Kalkulatory działają.');
process.exit(bad ? 1 : 0);
