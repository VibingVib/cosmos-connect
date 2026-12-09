"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApi, type ApiFailure, type Meta } from "@/lib/api";
import { ALERT, axis, BAR, tip } from "@/lib/chart";
import { date, dateTime, num, time } from "@/lib/format";
import { LAND } from "@/lib/world";
import { PictureOfDay } from "./home";
import { Choice, Loading, Panel, Problem, Stamp, type Tone } from "./ui";

function Source<T>({ title, text, state, children, className, tone }: { title: string; text: string; state: { data: T | null; meta: Meta; error: ApiFailure | null; reload: () => void }; children: (d: T) => ReactNode; className?: string; tone?: Tone }) {
  return <Panel tone={tone} className={className}><h2 className="text-2xl sm:text-[1.75rem]">{title}</h2><p className="mb-6 mt-2 text-lg text-muted">{text}</p>{state.data ? <>{children(state.data)}<div className="mt-4"><Stamp meta={state.meta} /></div></> : state.error ? <Problem error={state.error} retry={state.reload} /> : <Loading />}</Panel>;
}

interface Iss { lat: number; lon: number; altitudeKm: number; speedKmh: number; at: string; provider: string; path: [number, number][] }
/** Splits the path where it crosses the edge of the map. */
const track = (path: [number, number][]) => path.map(([lat, lon], i) => `${i === 0 || Math.abs(lon - path[i - 1]![1]) > 180 ? "M" : "L"}${((lon + 180) * 2).toFixed(1)} ${((90 - lat) * 2).toFixed(1)}`).join("");
function IssMap() {
  const state = useApi<Iss>("/space-data/iss", 10_000);
  const [trail, setTrail] = useState<Iss[]>([]);
  useEffect(() => { const d = state.data; if (d) setTrail((t) => (t.at(-1)?.at === d.at ? t : [...t.slice(-60), d])); }, [state.data]);
  return (
    <Source title="International Space Station" text="It circles Earth about every 90 minutes." state={state} tone="black">{(d) => <>
      <svg viewBox="0 0 720 360" className="w-full bg-[#141414]" role="img" aria-label={`The space station is over latitude ${d.lat.toFixed(1)}, longitude ${d.lon.toFixed(1)}`}>
        {[90, 180, 270].map((y) => <line key={y} x2="720" y1={y} y2={y} stroke="#2E2E2E" />)}{[120, 240, 360, 480, 600].map((x) => <line key={x} y2="360" x1={x} x2={x} stroke="#2E2E2E" />)}
        <path d={LAND} fill="#6B6B6B" />{d.path?.length > 0 && <path d={track(d.path)} fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="7 6" />}{trail.map((p) => <circle key={p.at} cx={(p.lon + 180) * 2} cy={(90 - p.lat) * 2} r="3" fill="#FFFFFF" />)}
        <g transform={`translate(${(d.lon + 180) * 2} ${(90 - d.lat) * 2})`}><circle r="10" fill="none" stroke="#FF5A1F" strokeWidth="3" className="ping" /><circle r="10" fill="#FF5A1F" stroke="#fff" strokeWidth="3" /></g>
      </svg>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">{[["Latitude", `${Math.abs(d.lat).toFixed(2)}° ${d.lat < 0 ? "S" : "N"}`], ["Longitude", `${Math.abs(d.lon).toFixed(2)}° ${d.lon < 0 ? "W" : "E"}`], ["Altitude", `${num(d.altitudeKm)} km`], ["Speed", `${num(d.speedKmh)} km/h`]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="whitespace-nowrap text-lg font-extrabold tabular-nums">{v}</dd></div>)}</dl>
      <p className="mt-3 text-sm text-muted">Position at {time(d.at)}, {d.provider === "orbit data" ? "calculated from orbit data. The dashed line is its next trip around Earth." : `from ${d.provider}`}</p></>}</Source>
  );
}

interface Weather { kp: { time: string; kp: number }[]; solarWindKms: number | null; flare: { class: string; time: string } | null; xray: { time: string; flux: number }[]; scales: { radio: number; radiation: number; geomagnetic: number } }
const LEVEL = ["None", "Minor", "Moderate", "Strong", "Severe", "Extreme"];
function SpaceWeather() {
  const state = useApi<Weather>("/space-data/weather", 300_000);
  return (
    <Source title="Space weather" text="Activity on the Sun can disturb satellites and power grids, and light up auroras." state={state} className="lg:col-span-2">{(d) => <>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-5">{[["Solar wind", d.solarWindKms ? `${num(d.solarWindKms)} km/s` : "No reading"], ["X-ray level", d.flare?.class ?? "No reading"], ["Radio blackout", LEVEL[d.scales.radio]], ["Radiation storm", LEVEL[d.scales.radiation]], ["Geomagnetic storm", LEVEL[d.scales.geomagnetic]]].map(([k, v]) => <div key={k} className="border-t border-line pt-3"><dt className="text-sm font-bold text-muted">{k}</dt><dd className="mt-1 text-xl font-extrabold sm:text-2xl">{v}</dd></div>)}</dl>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <figure><figcaption className="mb-3 font-bold">Geomagnetic activity (Kp), last 3 days</figcaption><div className="h-52"><ResponsiveContainer><BarChart data={d.kp} margin={{ left: -26, right: 4 }}><XAxis dataKey="time" {...axis} tickFormatter={(t) => date(t, { weekday: "short" })} interval={7} /><YAxis domain={[0, 9]} ticks={[0, 3, 5, 7, 9]} {...axis} /><Tooltip {...tip} labelFormatter={(t) => dateTime(String(t))} formatter={(v) => [v, "Kp"]} /><Bar dataKey="kp" radius={0}>{d.kp.map((k) => <Cell key={k.time} fill={k.kp >= 5 ? ALERT : BAR} />)}</Bar></BarChart></ResponsiveContainer></div><p className="mt-2 text-sm text-muted">Kp 5 or more is a geomagnetic storm, shown in orange.</p></figure>
        <figure><figcaption className="mb-3 font-bold">X-rays from the Sun, last 6 hours</figcaption><div className="h-52"><ResponsiveContainer><AreaChart data={d.xray} margin={{ left: -14, right: 4 }}><XAxis dataKey="time" {...axis} tickFormatter={(t) => time(t)} minTickGap={50} /><YAxis scale="log" domain={[1e-8, 1e-3]} ticks={[1e-8, 1e-7, 1e-6, 1e-5, 1e-4]} tickFormatter={(v: number) => ({ "-8": "A", "-7": "B", "-6": "C", "-5": "M", "-4": "X" })[String(Math.round(Math.log10(v)))] ?? ""} allowDataOverflow {...axis} /><Tooltip {...tip} labelFormatter={(t) => dateTime(String(t))} formatter={(v) => [`${Number(v).toExponential(1)} W/m²`, "X-rays"]} /><Area dataKey="flux" stroke={BAR} strokeWidth={2} fill={BAR} fillOpacity={0.1} baseValue={1e-8} /></AreaChart></ResponsiveContainer></div><p className="mt-2 text-sm text-muted">Flares run from class A, the weakest, to X, the strongest.</p></figure>
      </div></>}</Source>
  );
}

interface Neo { total: number; perDay: { day: string; count: number }[]; objects: { id: string; name: string; day: string; time: string; hazardous: boolean; minM: number; maxM: number; speedKms: number; lunarDistances: number; link: string }[] }
function Asteroids() {
  const state = useApi<Neo>("/space-data/near-earth-objects");
  const [show, setShow] = useState("near");
  return (
    <Source title="Asteroids passing this week" text="One lunar distance is the average gap between Earth and the Moon, about 384,400 km." state={state} className="lg:col-span-2">{(d) => { const list = d.objects.filter((o) => show === "near" || o.hazardous).slice(0, 10); return <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p><span className="mr-1 font-display text-4xl font-extrabold tracking-[-0.03em]">{d.total}</span> tracked close approaches</p><Choice label="Show" value={show} onChange={setShow} options={[["near", "Closest"], ["hazard", "Potentially hazardous"]]} /></div>
      {list.length ? <div className="overflow-x-auto"><table className="w-full min-w-[36rem] text-left"><thead className="text-sm text-muted"><tr>{["Name", "Date", "Estimated size", "Speed", "Distance"].map((h) => <th key={h} className="pb-2 pr-4 font-bold">{h}</th>)}</tr></thead><tbody>{list.map((o) => <tr key={o.id} className="border-t border-line"><td className="py-2.5 pr-4"><a href={o.link} target="_blank" rel="noreferrer" className="link">{o.name}</a></td><td className="pr-4">{date(o.day, { day: "numeric", month: "short" })}</td><td className="pr-4">{num(o.minM)} to {num(o.maxM)} m</td><td className="pr-4">{num(o.speedKms, 1)} km/s</td><td>{num(o.lunarDistances, 1)} lunar</td></tr>)}</tbody></table></div> : <p className="rounded-xs bg-surface p-5 font-bold">No potentially hazardous asteroids are in this week&apos;s closest approaches.</p>}
      <p className="mt-4 text-sm text-muted">&quot;Potentially hazardous&quot; describes an asteroid&apos;s size and orbit. It doesn&apos;t mean an impact is expected.</p></>; }}</Source>
  );
}
function Exoplanets() {
  const state = useApi<{ confirmed: number }>("/space-data/exoplanets");
  return <Source title="Confirmed exoplanets" text="Planets found around other stars." state={state} tone="grey">{(d) => <><p className="font-display text-[clamp(3.6rem,9vw,7rem)] font-extrabold leading-none tracking-[-0.04em]">{num(d.confirmed)}</p><img src="/images/nasa/exoplanet.jpg" alt="Illustration of the seven TRAPPIST-1 planets" className="mt-7 w-full" /></>}</Source>;
}
export const Live = () => <div className="grid items-stretch gap-x-6 gap-y-16 lg:grid-cols-2"><IssMap /><Exoplanets /><SpaceWeather /><Asteroids /><Panel className="lg:col-span-2"><PictureOfDay /></Panel></div>;
