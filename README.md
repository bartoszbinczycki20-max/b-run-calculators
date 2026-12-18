# b-run-calculators

Running and strength calculators used by [B-RUN](https://b-run.app), a Polish running coach app. Try them live at [b-run.app/kalkulatory](https://b-run.app/kalkulatory).

Pure TypeScript functions, zero dependencies, tested against published tables.

- **Training paces from a race result** (E, M, T, I, R) using the Daniels & Gilbert (1979) oxygen cost and time-to-exhaustion formulas, the same ones behind VDOT tables.
- **Race time prediction** for any distance from one result.
- **Heart rate zones** (5 zones) from max HR, or with resting HR (heart rate reserve / Karvonen). Max HR from age with the Nes et al. formula (211 − 0.64 × age).
- **One-rep max** (Epley, Brzycki, Lombardi, Mayhew, Wathan), an RPE / reps-in-reserve table, reps at a given % of 1RM and rounding to plates (kg / lb).

## Usage

Node 23.6+ runs the TypeScript sources directly. Bundlers (Vite, Next.js, esbuild) handle them too.

```ts
import { trainingPaces, timeFor, hrZones5, oneRepMax } from 'b-run-calculators';

const paces = trainingPaces(5, 20 * 60);          // 5 km in 20:00
console.log(paces?.points);                        // ≈ 49.8 (VDOT)
console.log(paces?.zones.find((z) => z.id === 'T')?.pace); // threshold pace in s/km

console.log(timeFor(paces!.points, 42.195));       // marathon prediction in seconds
console.log(hrZones5(190, 50));                    // zones with resting HR 50
console.log(oneRepMax(100, 5, 2)?.oneRm);          // 100 kg × 5 with 2 reps in reserve
```

Labels and descriptions returned by the functions are in Polish, because the app is Polish. Numbers are language-independent.

## Tests

```
npm test
```

## Notes

These are estimates for amateur athletes, not medical advice. Formulas and sources are described in the code comments.

---

# Po polsku

Kalkulatory z aplikacji B-RUN: tempa treningowe i prognoza wyniku (wzory Danielsa i Gilberta), strefy tętna, maksymalny ciężar (1RM) z tabelą RPE. Czyste funkcje w TypeScript, bez zależności. Na żywo: [b-run.app/kalkulatory](https://b-run.app/kalkulatory). Licencja MIT.
