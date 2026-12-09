import { createRequire } from "node:module";
import type * as AstronomyTypes from "astronomy-engine";

// The package's ES module build doesn't say it is one, and Vercel's Node.js can't load it. Its CommonJS build works everywhere.
const require = createRequire(import.meta.url);
const Astronomy: typeof AstronomyTypes = require("astronomy-engine");
type Observer = AstronomyTypes.Observer;
type Body = AstronomyTypes.Body;

const PHASES = ["New Moon", "First quarter", "Full Moon", "Last quarter"];
const phaseName = (a: number) =>
  a < 7 || a > 353 ? "New Moon" : a < 83 ? "Waxing crescent" : a < 97 ? "First quarter" : a < 173 ? "Waxing gibbous"
    : a < 187 ? "Full Moon" : a < 263 ? "Waning gibbous" : a < 277 ? "Last quarter" : "Waning crescent";

/** Usual yearly peak nights. The exact hour and strength change each year. */
const SHOWERS = [
  { name: "Quadrantids", month: 1, day: 3, rate: 110, parent: "asteroid 2003 EH1" },
  { name: "Lyrids", month: 4, day: 22, rate: 18, parent: "Comet Thatcher" },
  { name: "Eta Aquariids", month: 5, day: 6, rate: 50, parent: "Halley's Comet" },
  { name: "Perseids", month: 8, day: 12, rate: 100, parent: "Comet Swift-Tuttle" },
  { name: "Orionids", month: 10, day: 21, rate: 20, parent: "Halley's Comet" },
  { name: "Leonids", month: 11, day: 17, rate: 15, parent: "Comet Tempel-Tuttle" },
  { name: "Geminids", month: 12, day: 14, rate: 150, parent: "asteroid 3200 Phaethon" },
  { name: "Ursids", month: 12, day: 22, rate: 10, parent: "Comet Tuttle" },
];

export interface SkyEvent { type: "eclipse" | "meteor" | "conjunction" | "phase"; title: string; date: string; dateOnly: boolean; detail: string; visibleHere?: boolean; hereText?: string }
const DAY = 86_400_000;

export function moonMonth(year: number, month: number) {
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => {
    const noon = new Date(Date.UTC(year, month - 1, i + 1, 12));
    const angle = Astronomy.MoonPhase(noon);
    return { day: i + 1, angle: Math.round(angle), lit: Math.round(Astronomy.Illumination(Astronomy.Body.Moon, noon).phase_fraction * 100), name: phaseName(angle) };
  });
}

export function upcomingEvents(from: Date, observer?: Observer): SkyEvent[] {
  const events: SkyEvent[] = [];

  let quarter = Astronomy.SearchMoonQuarter(from);
  for (let i = 0; i < 8; i++) {
    events.push({ type: "phase", title: PHASES[quarter.quarter]!, date: quarter.time.date.toISOString(), dateOnly: false, detail: "Calculated time of the exact phase." });
    quarter = Astronomy.NextMoonQuarter(quarter);
  }

  let lunar = Astronomy.SearchLunarEclipse(from);
  for (let i = 0; i < 3; i++) {
    const up = observer ? altitude(Astronomy.Body.Moon, lunar.peak.date, observer) > 0 : undefined;
    events.push({ type: "eclipse", title: `${cap(lunar.kind)} lunar eclipse`, date: lunar.peak.date.toISOString(), dateOnly: false,
      detail: lunar.kind === "penumbral" ? "A faint shading of the Moon that is hard to notice." : "Safe to watch without any protection.", visibleHere: up });
    lunar = Astronomy.NextLunarEclipse(lunar.peak);
  }

  let solar = Astronomy.SearchGlobalSolarEclipse(from);
  for (let i = 0; i < 3; i++) {
    let here: boolean | undefined, hereText: string | undefined;
    if (observer) {
      const local = Astronomy.SearchLocalSolarEclipse(new Date(solar.peak.date.getTime() - DAY), observer);
      here = Math.abs(local.peak.time.date.getTime() - solar.peak.date.getTime()) < DAY / 2 && local.peak.altitude > 0;
      if (here) hereText = `${cap(local.kind)} there, with ${Math.round(local.obscuration * 100)}% of the Sun covered.`;
    }
    events.push({ type: "eclipse", title: `${cap(solar.kind)} solar eclipse`, date: solar.peak.date.toISOString(), dateOnly: false,
      detail: "Never look at the Sun without certified eclipse glasses.", visibleHere: here, hereText });
    solar = Astronomy.NextGlobalSolarEclipse(solar.peak);
  }

  for (const s of SHOWERS) {
    let at = new Date(Date.UTC(from.getUTCFullYear(), s.month - 1, s.day));
    if (at.getTime() < from.getTime() - DAY) at = new Date(Date.UTC(from.getUTCFullYear() + 1, s.month - 1, s.day));
    events.push({ type: "meteor", title: `${s.name} meteor shower`, date: at.toISOString(), dateOnly: true,
      detail: `Up to about ${s.rate} meteors an hour in perfect conditions. Debris from ${s.parent}. The peak can shift by a night.` });
  }
  events.push(...conjunctions(from));
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

function conjunctions(from: Date): SkyEvent[] {
  const { Mercury, Venus, Mars, Jupiter, Saturn } = Astronomy.Body;
  const bodies = [Mercury, Venus, Mars, Jupiter, Saturn];
  const vectors = Array.from({ length: 366 }, (_, d) => {
    const t = new Date(from.getTime() + d * DAY);
    return { t, sun: Astronomy.GeoVector(Astronomy.Body.Sun, t, true), v: bodies.map((b) => Astronomy.GeoVector(b, t, true)) };
  });
  const found: SkyEvent[] = [];
  for (let a = 0; a < bodies.length; a++) for (let b = a + 1; b < bodies.length; b++) {
    const sep = vectors.map((x) => Astronomy.AngleBetween(x.v[a]!, x.v[b]!));
    for (let d = 1; d < sep.length - 1; d++) {
      if (sep[d]! >= 3 || sep[d]! > sep[d - 1]! || sep[d]! >= sep[d + 1]!) continue;
      const fromSun = Astronomy.AngleBetween(vectors[d]!.v[a]!, vectors[d]!.sun);
      if (fromSun < 12) continue; // lost in the Sun's glare
      found.push({ type: "conjunction", title: `${bodies[a]} and ${bodies[b]} close together`, date: vectors[d]!.t.toISOString(), dateOnly: true,
        detail: `About ${sep[d]!.toFixed(1)}° apart, and ${Math.round(fromSun)}° from the Sun.` });
    }
  }
  return found;
}

function altitude(body: Body, date: Date, observer: Observer) {
  const eq = Astronomy.Equator(body, date, observer, true, true);
  return Astronomy.Horizon(date, observer, eq.ra, eq.dec, "normal").altitude;
}

export function tonight(observer: Observer, now: Date) {
  const { Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn } = Astronomy.Body;
  const find = (b: Body, dir: number) => Astronomy.SearchRiseSet(b, observer, dir, now, 1)?.date.toISOString() ?? null;
  return {
    sunset: find(Sun, -1), sunrise: find(Sun, 1),
    bodies: [Moon, Mercury, Venus, Mars, Jupiter, Saturn].map((b) => ({
      name: String(b), rise: find(b, 1), set: find(b, -1), altitude: Math.round(altitude(b, now, observer)),
      magnitude: Number(Astronomy.Illumination(b, now).mag.toFixed(1)),
    })),
  };
}
export const observerAt = (lat: number, lon: number) => new Astronomy.Observer(lat, lon, 0);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
