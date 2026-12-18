// Wzory Danielsa i Gilberta (1979): koszt tlenowy biegu i jaką część maksimum da się utrzymać przez dany czas.

/** Koszt tlenowy przy prędkości v (m/min) */
export const vo2At = (v: number) => -4.6 + 0.182258 * v + 0.000104 * v * v;
const share = (min: number) => 0.8 + 0.1894393 * Math.exp(-0.012778 * min) + 0.2989558 * Math.exp(-0.1932605 * min);

/** Punkty formy z wyniku */
export const vdotOf = (km: number, sec: number) => vo2At((km * 60000) / sec) / share(sec / 60);

/** Tempo (s/km) przy danej części maksimum */
export function paceAt(points: number, pct: number): number {
  const c = -4.6 - points * pct;
  return 60000 / ((-0.182258 + Math.sqrt(0.182258 ** 2 - 4 * 0.000104 * c)) / (2 * 0.000104));
}

/** Czas na 5 km przy danej formie */
export function fiveKFrom(points: number): number {
  let [a, b] = [600, 7200];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (vdotOf(5, m) > points) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

/** Wynik z dowolnego dystansu przeliczony na 5 km */
export const fiveKSec = (km: number, sec: number) => (km === 5 ? sec : fiveKFrom(vdotOf(km, sec)));
