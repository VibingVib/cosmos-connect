"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useApi } from "@/lib/api";
import { num } from "@/lib/format";
import { AU_KM, C, covered, CRITICAL, G, launch, LAUNCH_WORLDS, lightPath, LY_KM, PC_KM, SUN_KG, type LaunchWorld } from "@/lib/physics";
import type { SpaceObject } from "@/lib/types";
import { Button, Choice, Labeled, Loading, Panel, Problem } from "../ui";

function Slider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void }) {
  return <label className="block"><span className="mb-2 flex justify-between gap-3"><span className="font-bold">{label}</span><span className="font-extrabold">{num(value, 2)} {unit}</span></span><input type="range" className="w-full" aria-valuetext={`${num(value, 2)} ${unit}`} {...{ min, max, step, value }} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}
const Layout = ({ view, title, text, note, children }: { view: ReactNode; title: string; text: string; note: string; children: ReactNode }) => (
  <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[1.55fr_1fr]"><div className="overflow-hidden rounded-xs bg-black">{view}</div><Panel className="space-y-6"><div><h2 className="text-2xl">{title}</h2><p className="mt-3 text-lg text-muted">{text}</p></div>{children}<p className="border-t border-line pt-4 text-sm text-muted">{note}</p></Panel></div>
);
const Facts = ({ rows }: { rows: [string, string][] }) => <dl>{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-t border-line py-2"><dt className="text-muted">{k}</dt><dd className="text-right font-bold">{v}</dd></div>)}</dl>;

function Launch() {
  const [world, setWorld] = useState<LaunchWorld>("earth"), [altitude, setAltitude] = useState(400), [speed, setSpeed] = useState(7.67), [run, setRun] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null), w = LAUNCH_WORLDS[world], r = launch(world, altitude, speed);
  const top = Math.ceil((launch(world, 100, 1).escape / 1000) * 1.1 * 10) / 10;
  useEffect(() => {
    const g = canvas.current?.getContext("2d"); if (!g) return;
    const W = 800, H = 560, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, orbit = launch(world, altitude, speed);
    const reach = orbit.kind === "escape" ? orbit.r * 6 : Math.max(orbit.r, Math.min(orbit.high, orbit.r * 8)), scale = 235 / reach;
    const cx = W / 2, cy = orbit.kind === "ellipse" ? H / 2 - Math.min(130, ((orbit.high - orbit.r) * scale) / 2) * Math.sign(orbit.high - orbit.r - 1) : H / 2;
    let x = 0, y = orbit.r, vx = speed * 1000, vy = 0, frame = 0, stopped = false; const trail: [number, number][] = [[x, y]];
    const base = 2 * Math.PI * Math.sqrt(orbit.r ** 3 / w.mu), dt = base / 2400;
    const step = () => { const ax = (p: number, q: number) => -w.mu / (p * p + q * q) ** 1.5; let k = ax(x, y); vx += (k * x * dt) / 2; vy += (k * y * dt) / 2; x += vx * dt; y += vy * dt; k = ax(x, y); vx += (k * x * dt) / 2; vy += (k * y * dt) / 2; const d = Math.hypot(x, y); if (d <= w.radius || d > reach * 9) stopped = true; };
    const draw = () => {
      g.clearRect(0, 0, W, H); g.fillStyle = w.color; g.beginPath(); g.arc(cx, cy, w.radius * scale, 0, 7); g.fill();
      g.strokeStyle = "#FFFFFF"; g.lineWidth = 3; g.beginPath(); trail.forEach(([a, b], i) => (i ? g.lineTo(cx + a * scale, cy - b * scale) : g.moveTo(cx + a * scale, cy - b * scale))); g.stroke();
      g.fillStyle = stopped && orbit.kind === "crash" ? "#FF5A5A" : "#FF5A1F"; g.beginPath(); g.arc(cx + x * scale, cy - y * scale, 10, 0, 7); g.fill();
    };
    const tick = () => { for (let i = 0; i < 8 && !stopped; i++) step(); trail.push([x, y]); if (trail.length > 2600) trail.shift(); draw(); if (!stopped) frame = requestAnimationFrame(tick); };
    if (calm) { for (let i = 0; i < 20000 && !stopped; i++) { step(); if (i % 8 === 0) trail.push([x, y]); } draw(); } else { draw(); frame = requestAnimationFrame(tick); }
    return () => cancelAnimationFrame(frame);
  }, [world, altitude, speed, run, w]);
  const km = (m: number) => `${num((m - w.radius) / 1000)} km`;
  const outcome = { escape: "It escapes and never comes back.", crash: "Too slow. It falls to the surface.", circle: "A circular orbit.", ellipse: "A stretched orbit, called an ellipse." }[r.kind];
  return (
    <Layout title="Launch a satellite" text="Choose how fast to go sideways. Too slow and you fall. Too fast and you leave for good." note="Uses Newton's law of gravity. It ignores air, other bodies and the planet's spin." view={<canvas ref={canvas} width={800} height={560} className="max-h-[62vh] w-full object-contain" role="img" aria-label={`Orbit simulation. ${outcome}`} />}>
      <Choice label="World" value={world} onChange={(v) => { setWorld(v); setSpeed(Math.round(launch(v, altitude, 1).circular / 10) / 100); }} options={(Object.keys(LAUNCH_WORLDS) as LaunchWorld[]).map((k) => [k, LAUNCH_WORLDS[k].name])} />
      <Slider label="Launch speed" value={speed} min={0.1} max={top} step={0.01} unit="km/s" onChange={setSpeed} /><Slider label="Starting height" value={altitude} min={100} max={5000} step={50} unit="km" onChange={setAltitude} />
      <p className="border-l-4 border-ink pl-4 text-lg font-extrabold leading-snug" role="status">{outcome}</p>
      <Facts rows={[["Speed for a circular orbit", `${num(r.circular / 1000, 2)} km/s`], ["Escape speed from here", `${num(r.escape / 1000, 2)} km/s`], ...(r.kind === "circle" || r.kind === "ellipse" ? [["Lowest and highest", `${km(r.low)}, ${km(r.high)}`], ["Time for one orbit", `${num(r.period / 60)} min`]] as [string, string][] : [])]} />
      <Button look="quiet" onClick={() => setRun(run + 1)}>Launch again</Button>
    </Layout>
  );
}

function BlackHole() {
  const [power, setPower] = useState(1), [aim, setAim] = useState(3.2);
  const mass = 10 ** power, rs = (2 * G * mass * SUN_KG) / C ** 2, s = 30;
  const beams = useMemo(() => [-7, -5.8, -4.8, -3.9, -3.2, -2.4, -1.4, 1.4, 2.4, 3.2, 3.9, 4.8, 5.8, 7].map((b) => ({ b, ...lightPath(b) })), []);
  const mine = useMemo(() => lightPath(aim), [aim]);
  const d = (p: [number, number][]) => `M${p.map(([x, y]) => `${(x * s).toFixed(1)} ${(-y * s).toFixed(1)}`).join("L")}`;
  const size = rs < 1000 ? `${num(rs, 1)} m` : rs < 1e9 ? `${num(rs / 1000, 1)} km` : `${num(rs / 1000 / AU_KM, 2)} AU`;
  return (
    <Layout title="Bend light with a black hole" text="Aim a beam of light. Pass too close and it never gets out." note="Solves the path of light in general relativity for a black hole that isn't spinning. Real ones spin, which shifts these paths." view={
      <svg viewBox="-400 -280 800 560" className="max-h-[62vh] w-full" role="img" aria-label={`A beam of light ${mine.captured ? "falls into" : "bends around"} a black hole`}>{beams.map((l) => <path key={l.b} d={d(l.points)} fill="none" stroke={l.captured ? "#4A4A4A" : "#8A8A8A"} strokeWidth="1.8" />)}<circle r={1.5 * s} fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="7 7" /><circle r={s} fill="#000" stroke="#FFFFFF" strokeWidth="3" /><path d={d(mine.points)} fill="none" stroke="#FF5A1F" strokeWidth="5" strokeLinecap="round" /><text x="0" y={1.5 * s + 24} textAnchor="middle" fill="#FFFFFF" fontSize="17" fontWeight="700">Light can circle here</text></svg>}>
      <Slider label="Aim of your beam" value={aim} min={0.4} max={7} step={0.02} unit="radii off centre" onChange={setAim} />
      <p className="border-l-4 border-ink pl-4 text-lg font-extrabold leading-snug" role="status">{mine.captured ? "Captured. The light falls in." : aim < CRITICAL + 0.12 ? "A very close call. The light swings right around." : "The light bends, then escapes."}</p>
      <label className="block"><span className="mb-2 flex justify-between"><span className="font-bold">Mass of the black hole</span><span className="font-extrabold">{num(mass, 1)} Suns</span></span><input type="range" className="w-full" min={0.5} max={10} step={0.1} value={power} aria-valuetext={`${num(mass)} solar masses`} onChange={(e) => setPower(Number(e.target.value))} /></label>
      <Facts rows={[["Event horizon radius", size], ["Light is captured within", `${CRITICAL.toFixed(2)} radii`]]} /><p className="text-muted">A heavier black hole is bigger, but light bends in the same pattern.</p>
    </Layout>
  );
}

function Eclipse() {
  const [kind, setKind] = useState<"solar" | "lunar">("solar"), [pos, setPos] = useState(0), [off, setOff] = useState(0), [dist, setDist] = useState(363);
  const sun = 0.2666, moon = (Math.asin(1737.4 / (dist * 1000)) * 180) / Math.PI;
  const x = pos, y = off, d = Math.hypot(x, y), scale = kind === "solar" ? 560 : 190;
  const parallax = (Math.asin(6378 / (dist * 1000)) * 180) / Math.PI, umbra = 1.02 * (parallax + 0.0024 - sun), penumbra = 1.02 * (parallax + 0.0024 + sun);
  const hidden = covered(sun, moon, d), inUmbra = covered(moon, umbra, d);
  const result = kind === "solar" ? (hidden === 0 ? "No eclipse. The Moon misses the Sun." : d <= moon - sun ? "Total eclipse. The Sun's faint corona appears." : d <= sun - moon ? "Annular eclipse. The Moon is too far away to cover the Sun." : `Partial eclipse. ${num(hidden * 100)}% of the Sun is covered.`)
    : inUmbra >= 1 ? "Total eclipse. Sunlight bent through Earth's air turns the Moon red." : inUmbra > 0 ? `Partial eclipse. ${num(inUmbra * 100)}% of the Moon is in Earth's dark shadow.` : d < penumbra + moon ? "Penumbral eclipse. The Moon dims slightly." : "No eclipse. The Moon misses Earth's shadow.";
  const total = kind === "solar" && d <= moon - sun;
  return (
    <Layout title={kind === "solar" ? "Solar eclipse" : "Lunar eclipse"} text={kind === "solar" ? "The Moon passes between the Sun and Earth." : "Earth passes between the Sun and the Moon."} note="Sizes in the sky are true to life. The Moon's path is simplified, and the Sun's distance is fixed at its average. Never look at the real Sun without certified eclipse glasses." view={
      <svg viewBox="-400 -280 800 560" className="max-h-[62vh] w-full" role="img" aria-label={result}>
        <defs><radialGradient id="corona"><stop offset="0.45" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#cfe3ff" stopOpacity="0" /></radialGradient><clipPath id="moon"><circle cx={x * scale} cy={-y * scale} r={moon * scale} /></clipPath></defs>
        {kind === "solar" ? <><rect x="-400" y="-280" width="800" height="560" fill={`rgb(${[44, 171, 255].map((c) => Math.round(c * (1 - hidden) ** 0.45)).join()})`} />{total && <circle r={sun * scale * 2} fill="url(#corona)" />}<circle r={sun * scale} fill="#FFD84D" /><circle cx={x * scale} cy={-y * scale} r={moon * scale} fill="#050505" /></>
          : <><circle r={penumbra * scale} fill="#1C1C1C" stroke="#8A8A8A" strokeWidth="2" strokeDasharray="7 7" /><circle r={umbra * scale} fill="#2B1512" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="7 7" /><text y={-umbra * scale - 10} textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="700">Earth&apos;s shadow</text><circle cx={x * scale} cy={-y * scale} r={moon * scale} fill={d < penumbra ? "#c9c5bb" : "#E5E1D8"} /><g clipPath="url(#moon)"><circle r={umbra * scale} fill="#C23A12" opacity=".94" /></g></>}
      </svg>}>
      <Choice label="Eclipse type" value={kind} onChange={(k) => { setKind(k); setPos(0); setOff(0); }} options={[["solar", "Solar"], ["lunar", "Lunar"]]} />
      <label className="block"><span className="mb-2 block font-bold">Move the Moon along its path</span><input type="range" className="w-full" min={kind === "solar" ? -0.65 : -1.8} max={kind === "solar" ? 0.65 : 1.8} step={0.005} value={pos} onChange={(e) => setPos(Number(e.target.value))} /></label>
      <Slider label="Tilt of the path" value={off} min={0} max={kind === "solar" ? 0.6 : 1.4} step={0.01} unit="degrees" onChange={setOff} /><Slider label="Distance to the Moon" value={dist} min={357} max={406} step={1} unit="thousand km" onChange={setDist} />
      <p className="border-l-4 border-ink pl-4 text-lg font-extrabold leading-snug" role="status">{result}</p><p className="text-muted">The Moon&apos;s orbit is tilted by about 5°. That is why we don&apos;t see an eclipse every month.</p>
    </Layout>
  );
}

function Weight() {
  const { data, error, reload } = useApi<SpaceObject[]>("/celestial-objects"), [kg, setKg] = useState("60");
  if (!data) return error ? <Problem error={error} retry={reload} /> : <Loading />;
  const mass = Math.min(1000, Math.max(0, Number(kg) || 0)), worlds = data.filter((o) => o.gravity && ["planet", "moon", "dwarf planet"].includes(o.kind)).sort((a, b) => b.gravity! - a.gravity!), max = worlds[0]!.gravity!;
  return <Panel><div className="grid gap-8 lg:grid-cols-[1fr_1.8fr]"><div><h2 className="text-2xl">Your weight on other worlds</h2><p className="mb-6 mt-2 text-muted">Your mass never changes. The pull of gravity does.</p><Labeled label="What a scale shows on Earth (kg)"><input type="number" inputMode="decimal" min="1" max="1000" value={kg} onChange={(e) => setKg(e.target.value)} className="field text-xl" /></Labeled><p className="mt-5 text-sm text-muted">The giant planets have no solid surface, so their values are for the cloud tops.</p></div>
    <ul className="space-y-3">{worlds.map((o) => <li key={o.slug} className="grid grid-cols-[6.5rem_1fr_5rem] items-center gap-3"><span className="font-bold">{o.name}</span><span className="h-5 bg-surface"><span className="block h-full bg-ink transition-[width]" style={{ width: `${(o.gravity! / max) * 100}%` }} /></span><span className="text-right font-extrabold">{num((mass * o.gravity!) / 9.81, 1)} kg</span></li>)}</ul></div></Panel>;
}

const UNITS = { km: ["Kilometres", 1], au: ["Astronomical units", AU_KM], ly: ["Light-years", LY_KM], pc: ["Parsecs", PC_KM] } as const;
const PLACES: [string, number][] = [["The Moon", 384_400], ["The Sun", AU_KM], ["Neptune, from the Sun", 30.07 * AU_KM], ["Proxima Centauri", 4.246 * LY_KM], ["Centre of the Milky Way", 26_000 * LY_KM], ["Andromeda Galaxy", 2.5e6 * LY_KM]];
const big = (n: number) => (n === 0 ? "0" : n >= 1e15 || n < 0.001 ? n.toExponential(3).replace(/e\+?(-?\d+)/, " × 10^$1") : num(n, n < 1 ? 6 : n < 1000 ? 4 : 0));
function span(seconds: number) { for (const [name, s] of [["billion years", 3.15576e16], ["million years", 3.15576e13], ["years", 3.15576e7], ["days", 86400], ["hours", 3600], ["minutes", 60]] as const) if (seconds >= s) return `${num(seconds / s, 1)} ${name}`; return `${num(seconds, 2)} seconds`; }
function Distance() {
  const [value, setValue] = useState("4.246"), [unit, setUnit] = useState<keyof typeof UNITS>("ly"), km = Math.max(0, Number(value) || 0) * UNITS[unit][1];
  return <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-2"><Panel><h2 className="text-2xl">Convert a distance</h2><p className="mb-6 mt-2 text-muted">Type a number, or pick somewhere to go.</p><div className="grid grid-cols-[1fr_1.2fr] gap-3"><Labeled label="Distance"><input type="number" min="0" step="any" value={value} onChange={(e) => setValue(e.target.value)} className="field" /></Labeled><Labeled label="Unit"><select value={unit} onChange={(e) => setUnit(e.target.value as keyof typeof UNITS)} className="field">{Object.entries(UNITS).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}</select></Labeled></div>
    <div className="mb-6 mt-4 flex flex-wrap gap-2">{PLACES.map(([name, d]) => <Button key={name} look="quiet" size="sm" onClick={() => { const u = d > LY_KM ? "ly" : d >= AU_KM ? "au" : "km"; setUnit(u); setValue(String(Number((d / UNITS[u][1]).toPrecision(6)))); }}>{name}</Button>)}</div><Facts rows={Object.entries(UNITS).map(([, [n, f]]) => [n, big(km / f)])} /></Panel>
    <Panel><h2 className="text-2xl">How long would it take?</h2><p className="mb-6 mt-2 text-muted">Travelling in a straight line without stopping.</p><Facts rows={[["At the speed of light", span((km * 1000) / C)], ["Voyager 1, at 17 km/s", span(km / 17)], ["Space station speed, 7.66 km/s", span(km / 7.66)], ["Passenger jet, at 900 km/h", span((km / 900) * 3600)]]} /><p className="mt-4 text-sm text-muted">These times ignore the expansion of space, which matters for very distant galaxies.</p></Panel></div>;
}

const SIMS = { launch: ["Orbits", Launch], "black-hole": ["Black hole", BlackHole], eclipse: ["Eclipses", Eclipse], weight: ["Weight", Weight], distance: ["Distance", Distance] } as const;
export function Lab() {
  const asked = useSearchParams().get("sim") ?? "", router = useRouter(), sim = (asked in SIMS ? asked : "launch") as keyof typeof SIMS, Sim = SIMS[sim][1];
  return <><div className="mb-6"><Choice label="Simulation" value={sim} onChange={(s) => router.replace(`/lab?sim=${s}`, { scroll: false })} options={(Object.keys(SIMS) as (keyof typeof SIMS)[]).map((k) => [k, SIMS[k][0]])} /></div><Sim /></>;
}
