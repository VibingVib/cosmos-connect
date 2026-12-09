import { degreesLat, degreesLong, eciToGeodetic, gstime, propagate, twoline2satrec, type SatRec } from "satellite.js";
import { env } from "../config/env.js";
import { DataCache } from "../models/space.js";
import { ApiError } from "../utils/http.js";

export interface Live<T> { data: T; fetchedAt: string; stale: boolean; source: string }

async function getJson(url: string, timeout = 12_000): Promise<any> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { "User-Agent": "cosmos-connect/1.0", Accept: "application/json" } });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return res.json();
}

const inFlight = new Map<string, Promise<unknown>>();
const retryAfter = new Map<string, number>();

/** Returns a fresh copy within maxAge, otherwise fetches. On failure it returns the last good copy marked stale. */
async function live<T>(key: string, source: string, maxAgeMs: number, load: () => Promise<T>, retryMs = 60_000): Promise<Live<T>> {
  const saved = await DataCache.findOne({ key }).lean();
  const pack = (data: T, at: Date, stale: boolean): Live<T> => ({ data, fetchedAt: at.toISOString(), stale, source });
  if (saved && Date.now() - saved.fetchedAt.getTime() < maxAgeMs) return pack(saved.data as T, saved.fetchedAt, false);
  if ((retryAfter.get(key) ?? 0) > Date.now()) {
    if (saved) return pack(saved.data as T, saved.fetchedAt, true);
    throw new ApiError(503, "SOURCE_UNAVAILABLE", `${source} isn't responding right now.`);
  }
  try {
    let job = inFlight.get(key) as Promise<T> | undefined;
    if (!job) {
      job = load().finally(() => inFlight.delete(key));
      inFlight.set(key, job);
    }
    const data = await job;
    const at = new Date();
    await DataCache.updateOne({ key }, { data, fetchedAt: at }, { upsert: true });
    return pack(data, at, false);
  } catch (error) {
    console.warn(`[space-data] ${key}: ${(error as Error).message}`);
    retryAfter.set(key, Date.now() + Math.min(maxAgeMs, retryMs));
    if (saved) return pack(saved.data as T, saved.fetchedAt, true);
    throw new ApiError(503, "SOURCE_UNAVAILABLE", `${source} isn't responding right now.`);
  }
}

const MIN = 60_000;
const nasa = (path: string, query = "") => `https://api.nasa.gov${path}?api_key=${encodeURIComponent(env.NASA_API_KEY)}${query}`;

export interface Picture { title: string; date: string; explanation: string; image: string; mediaType: string; link: string; credit: string; isPictureOfTheDay: boolean }

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…" };
/** Turns NASA's HTML into plain text. Tags go first, so a decoded "<" can't bring one back. */
export const plain = (html: unknown) => String(html ?? "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "")
  .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => (name ? ENTITIES[name.toLowerCase()] ?? all : String.fromCodePoint(Math.min(0x10ffff, dec ? Number(dec) : parseInt(hex, 16)))))
  .replace(/\s+/g, " ").trim();

/** Reads one entry from NASA's picture service. Originals can be 45,000 pixels wide, so it asks for a smaller copy. */
export function readPicture(d: any): Picture {
  if (!d?.title || !/^\d{4}-\d\d-\d\d$/.test(d.date) || !/^https:\/\/([\w-]+\.)*nasa\.gov\//.test(d.permalink)) throw new Error("science.nasa.gov sent no picture");
  const image = /^https:\/\/([\w-]+\.)*nasa\.gov\//.test(d.hdurl ?? "") ? new URL(d.hdurl) : null;
  if (image?.searchParams.has("w")) { image.searchParams.set("w", String(Math.min(1600, Number(image.searchParams.get("w")) || 1600))); image.searchParams.delete("h"); }
  return {
    title: plain(d.title), date: d.date, explanation: plain(String(d.explanation ?? "").split(/<strong>\s*Tomorrow/i)[0]).replace(/^Explanation:\s*/, ""), mediaType: d.media_type,
    image: image?.href ?? "", link: d.permalink, credit: plain(d.credit || d.copyright) || "NASA", isPictureOfTheDay: true,
  };
}

export async function pictureOfTheDay(): Promise<Live<Picture>> {
  try {
    return await live("apod", "NASA Astronomy Picture of the Day", 60 * MIN, async () => {
      const list = await getJson("https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1&_fields=date,title,permalink,media_type,explanation,credit,copyright,hdurl");
      return readPicture(list?.[0]);
    }, 10 * MIN);
  } catch {
    // A real NASA image, marked so the page never presents it as today's picture.
    return live("apod-fallback", "NASA Image Library", 24 * 60 * MIN, async () => {
      const d = await getJson("https://images-api.nasa.gov/search?q=webb%20nebula&media_type=image&page_size=20");
      const item = d.collection.items.find((i: any) => i.links?.[0]?.href && i.data?.[0]?.description);
      if (!item) throw new Error("no image found");
      const info = item.data[0];
      return {
        title: info.title, date: String(info.date_created).slice(0, 10), explanation: info.description, mediaType: "image",
        image: item.links[0].href, link: `https://images.nasa.gov/details/${encodeURIComponent(info.nasa_id)}`,
        credit: info.secondary_creator ?? info.center ?? "NASA", isPictureOfTheDay: false,
      };
    });
  }
}

export function nearEarthObjects() {
  const start = new Date().toISOString().slice(0, 10);
  const end = new Date(Date.now() + 6 * 86_400_000).toISOString().slice(0, 10);
  return live(`neo:${start}`, "NASA NeoWs", 120 * MIN, async () => {
    const d = await getJson(nasa("/neo/rest/v1/feed", `&start_date=${start}&end_date=${end}`), 20_000);
    const days = Object.keys(d.near_earth_objects).sort();
    const objects = days.flatMap((day) => d.near_earth_objects[day].map((o: any) => {
      const pass = o.close_approach_data[0];
      const size = o.estimated_diameter.meters;
      return {
        id: o.id, name: o.name, day, time: pass?.close_approach_date_full ?? day, hazardous: o.is_potentially_hazardous_asteroid,
        minM: Math.round(size.estimated_diameter_min), maxM: Math.round(size.estimated_diameter_max),
        speedKms: Number(pass?.relative_velocity.kilometers_per_second), lunarDistances: Number(pass?.miss_distance.lunar),
        missKm: Number(pass?.miss_distance.kilometers), link: o.nasa_jpl_url,
      };
    }));
    objects.sort((a: any, b: any) => a.lunarDistances - b.lunarDistances);
    return { total: d.element_count, perDay: days.map((day) => ({ day, count: d.near_earth_objects[day].length })), objects: objects.slice(0, 40) };
  });
}

export interface Iss { lat: number; lon: number; altitudeKm: number; speedKmh: number; at: string; provider: string; path: [lat: number, lon: number][] }

export function locate(orbit: SatRec, when: Date) {
  const state = propagate(orbit, when);
  if (!state || typeof state.position !== "object" || typeof state.velocity !== "object") throw new Error("The orbit could not be calculated");
  const place = eciToGeodetic(state.position, gstime(when)), { x, y, z } = state.velocity;
  return { lat: degreesLat(place.latitude), lon: degreesLong(place.longitude), altitudeKm: place.height, speedKmh: Math.hypot(x, y, z) * 3600 };
}

/** Calculates the position from published orbit data, so the map doesn't wait for a tracking service on every update. */
export async function issPosition(): Promise<Live<Iss>> {
  try {
    const orbit = await live("iss-orbit", "CelesTrak orbit data", 6 * 60 * MIN, async () => {
      const res = await fetch("https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE", { signal: AbortSignal.timeout(10_000), headers: { "User-Agent": "cosmos-connect/1.0" } });
      const lines = (await res.text()).split("\n").map((l) => l.trim()).filter((l) => /^[12] 25544/.test(l));
      if (!res.ok || lines.length !== 2) throw new Error("celestrak.org sent no orbit data");
      return lines as [string, string];
    }, 10 * MIN);
    const record = twoline2satrec(...orbit.data), now = new Date();
    const ageDays = now.getTime() / 86_400_000 + 2440587.5 - record.jdsatepoch;
    if (ageDays > 7) throw new Error("The saved orbit data is too old");
    const path = Array.from({ length: 47 }, (_, i) => { const p = locate(record, new Date(now.getTime() + i * 2 * MIN)); return [p.lat, p.lon] as [number, number]; });
    return { ...orbit, stale: false, data: { ...locate(record, now), at: now.toISOString(), provider: "orbit data", path } };
  } catch (error) {
    console.warn(`[space-data] iss: ${(error as Error).message}. Using a tracking service.`);
    return live("iss", "Where the ISS at?", 5_000, async () => {
      const d = await getJson("https://api.wheretheiss.at/v1/satellites/25544", 10_000);
      return { lat: d.latitude, lon: d.longitude, altitudeKm: d.altitude, speedKmh: d.velocity, at: new Date(d.timestamp * 1000).toISOString(), provider: "wheretheiss.at", path: [] };
    });
  }
}

const flareClass = (flux: number) => {
  const bands: [string, number][] = [["X", 1e-4], ["M", 1e-5], ["C", 1e-6], ["B", 1e-7], ["A", 1e-8]];
  const [letter, base] = bands.find(([, b]) => flux >= b) ?? ["A", 1e-8];
  return `${letter}${(flux / base).toFixed(1)}`;
};

export function spaceWeather() {
  const base = "https://services.swpc.noaa.gov";
  return live("weather", "NOAA Space Weather Prediction Center", 5 * MIN, async () => {
    const [kp, scales, wind, xray] = await Promise.all([
      getJson(`${base}/products/noaa-planetary-k-index.json`), getJson(`${base}/products/noaa-scales.json`),
      getJson(`${base}/products/summary/solar-wind-speed.json`), getJson(`${base}/json/goes/primary/xrays-6-hour.json`),
    ]);
    const utc = (t: string) => (t.endsWith("Z") ? t : `${t.replace(" ", "T")}Z`);
    const long = xray.filter((x: any) => x.energy === "0.1-0.8nm" && x.flux > 0);
    const latest = long.at(-1);
    const now = scales["0"];
    return {
      kp: kp.slice(-24).map((k: any) => ({ time: utc(k.time_tag), kp: Number(k.Kp) })),
      solarWindKms: wind[0]?.proton_speed != null ? Number(wind[0].proton_speed) : null,
      flare: latest ? { class: flareClass(latest.flux), time: latest.time_tag } : null,
      xray: long.filter((_: unknown, i: number) => i % 5 === 0).map((x: any) => ({ time: x.time_tag, flux: x.flux })),
      scales: { radio: Number(now.R.Scale ?? 0), radiation: Number(now.S.Scale ?? 0), geomagnetic: Number(now.G.Scale ?? 0) },
    };
  });
}

export const exoplanetCount = () => live("exoplanets", "NASA Exoplanet Archive", 24 * 60 * MIN, async () => {
  const d = await getJson("https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+count(*)+as+total+from+pscomppars&format=json", 20_000);
  return { confirmed: Number(d[0].total) };
});

export function news(page: number, q?: string) {
  const limit = 12;
  const query = `limit=${limit}&offset=${(page - 1) * limit}${q ? `&search=${encodeURIComponent(q)}` : ""}`;
  return live(`news:${query}`, "Spaceflight News API", 15 * MIN, async () => {
    const d = await getJson(`https://api.spaceflightnewsapi.net/v4/articles/?${query}`, 15_000);
    return {
      total: d.count as number, pages: Math.ceil(d.count / limit),
      articles: d.results.map((a: any) => ({ id: String(a.id), title: a.title, summary: a.summary, url: a.url, image: a.image_url, site: a.news_site, publishedAt: a.published_at })),
    };
  });
}

export const launches = () => live("launches", "Launch Library 2 by The Space Devs", 30 * MIN, async () => {
  const d = await getJson("https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=12&mode=normal", 20_000);
  return d.results.map((l: any) => ({
    id: l.id, name: l.name, status: l.status?.name ?? "Unknown", time: l.net, precision: l.net_precision?.name ?? "", provider: l.launch_service_provider?.name ?? "",
    pad: l.pad?.name ?? "", location: l.pad?.location?.name ?? "", description: l.mission?.description ?? "",
  }));
});

/** Fills the cache at startup so the first visitor doesn't wait for every source. */
export const warmUp = () => Promise.allSettled([issPosition(), pictureOfTheDay(), nearEarthObjects(), spaceWeather(), exoplanetCount(), launches(), news(1)]);
