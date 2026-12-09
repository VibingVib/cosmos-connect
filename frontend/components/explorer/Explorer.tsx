"use client";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { Pause, Play, X } from "lucide-react";
import { useApi } from "@/lib/api";
import { num } from "@/lib/format";
import type { SpaceObject } from "@/lib/types";
import { Button, Choice, Loading, Problem, SaveButton } from "../ui";
import type { Level } from "./Scene";

const Scene = dynamic(() => import("./Scene"), { ssr: false, loading: () => <Loading label="Preparing the universe" className="h-full" /> });

/** The 3D view needs WebGL 2. Some older devices, and browsers with graphics turned off, don't have it. */
function has3d() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch { return false; }
}
/** Swaps in the list if the 3D view fails after it has started, so the facts stay available. */
class SceneGuard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const LEVELS: Record<Level, { name: string; text: string; scale: string }> = {
  earth: { name: "Earth", text: "Our planet is 12,742 km wide. Light crosses the gap to the Moon in about 1.3 seconds.", scale: "The Moon is drawn closer than it really is. The true gap is about 30 Earths wide." },
  solar: { name: "Solar System", text: "Choose a planet to fly to it. Sunlight takes about four hours to reach Neptune.", scale: "Sizes, distances and starting positions are illustrative. Orbit times are in true proportion." },
  galaxy: { name: "Milky Way", text: "Our galaxy is about 100,000 light-years wide and holds at least 100 billion stars.", scale: "An illustration. Each dot stands for millions of stars." },
  universe: { name: "Observable Universe", text: "We can see about 46 billion light-years in every direction. Galaxies gather in a vast web.", scale: "An illustration of the cosmic web, not a map of real galaxies." },
};
const PHOTO: Record<string, [string, string]> = { andromeda: ["/images/nasa/andromeda.jpg", "NASA/JPL-Caltech"], "sagittarius-a": ["/images/nasa/black-hole.jpg", "Artist's concept, NASA/JPL-Caltech"], m87: ["/images/nasa/black-hole.jpg", "Artist's concept, NASA/JPL-Caltech"], "milky-way": ["/images/nasa/stars.jpg", "Infrared view, NASA/JPL-Caltech"] };
const KINDS: [string, string][] = [["star", "Star"], ["planet", "Planets"], ["dwarf planet", "Dwarf planets"], ["moon", "Moons"], ["asteroid", "Asteroids"], ["galaxy", "Galaxies"], ["black hole", "Black holes"], ["nebula", "Nebulae"]];

const period = (d: number) => (d < 730 ? `${num(d, 1)} days` : `${num(d / 365.25, 1)} years`);
const rows = (o: SpaceObject): [string, string][] => [
  ["Radius", o.radiusKm ? `${num(o.radiusKm, 2)} km` : ""], ["Distance from Sun", o.distanceAu ? `${num(o.distanceAu, 2)} AU` : ""], [o.kind === "moon" ? "Orbits in" : "Year", o.orbitDays ? period(o.orbitDays) : ""],
  ["Rotation", o.dayHours ? `${Math.abs(o.dayHours) > 72 ? `${num(Math.abs(o.dayHours) / 24, 1)} days` : `${num(Math.abs(o.dayHours), 1)} hours`}${o.dayHours < 0 ? ", backwards" : ""}` : ""],
  ["Gravity", o.gravity ? `${num(o.gravity, 2)} m/s²` : ""], ["Temperature", o.tempC != null ? `${num(o.tempC)}°C` : ""], ["Known moons", o.moons ?? ""],
];

function Compare({ a, b }: { a: SpaceObject; b: SpaceObject }) {
  const [big, small] = (a.radiusKm ?? 0) >= (b.radiusKm ?? 0) ? [a, b] : [b, a];
  const ratio = (small.radiusKm ?? 1) / (big.radiusKm ?? 1), ra = rows(a), rb = rows(b);
  return (
    <>
      <svg viewBox="0 0 300 130" className="my-4 w-full" role="img" aria-label={`${big.name} is ${num(1 / ratio, 1)} times wider than ${small.name}`}><circle cx="75" cy="62" r="58" fill={big.color} /><circle cx="215" cy="62" r={Math.max(0.6, 58 * ratio)} fill={small.color} /></svg>
      <p className="text-sm text-muted">True relative size. {big.name} is {num(1 / ratio, 1)} times wider than {small.name}.</p>
      <table className="mt-4 w-full"><thead><tr className="text-left text-lg text-neon"><th className="sr-only">Property</th><th className="pb-2">{a.name}</th><th className="pb-2">{b.name}</th></tr></thead>
        <tbody>{ra.map(([k, v], i) => (v || rb[i]![1]) && <tr key={k} className="border-t border-line align-top"><th scope="row" className="sr-only">{k}</th><td className="py-2 pr-3"><span className="block text-sm text-muted">{k}</span>{v || "Not listed"}</td><td className="py-2"><span className="block text-sm text-muted">&nbsp;</span>{rb[i]![1] || "Not listed"}</td></tr>)}</tbody></table>
    </>
  );
}

/** Every object as a plain list, for devices that can't show the 3D view. */
const ObjectList = ({ objects, current, onSelect }: { objects: SpaceObject[]; current?: string; onSelect: (slug: string) => void }) => (
  <div className="p-5 sm:p-8 lg:h-full lg:overflow-y-auto">
    <h2 className="text-3xl">Every object, without 3D</h2><p className="mt-3 max-w-xl text-lg text-muted">This browser can&apos;t show the 3D view. Choose an object to read its facts and compare it with others.</p>
    <div className={`mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2 ${current ? "lg:mr-[26rem]" : "lg:grid-cols-4"}`}>{KINDS.map(([kind, name]) => <section key={kind}><h3 className="border-t-2 border-ink pt-3 text-lg">{name}</h3><ul className="mt-2">{objects.filter((o) => o.kind === kind).map((o) => <li key={o.slug}><button type="button" aria-pressed={o.slug === current} onClick={() => onSelect(o.slug)} className={`flex w-full items-center gap-3 border-b border-line py-2.5 text-left font-bold hover:underline ${o.slug === current ? "text-neon" : "text-muted hover:text-ink"}`}><span aria-hidden="true" className="size-4 shrink-0 rounded-full" style={{ background: o.color }} />{o.name}</button></li>)}</ul></section>)}</div>
  </div>
);

export function Explorer() {
  const params = useSearchParams(), router = useRouter();
  const { data: objects, error, reload } = useApi<SpaceObject[]>("/celestial-objects");
  const slug = params.get("object");
  const [level, setLevel] = useState<Level>("solar");
  const [speed, setSpeed] = useState(1);
  const [other, setOther] = useState("");
  const [flat, setFlat] = useState(false);
  const selected = useMemo(() => objects?.find((o) => o.slug === slug) ?? null, [objects, slug]);
  useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setSpeed(0); setFlat(!has3d()); }, []);
  useEffect(() => { setOther(""); if (selected) setLevel(selected.slug === "milky-way" ? "galaxy" : "solar"); }, [selected]);
  const select = (s: string) => router.replace(s ? `/explore?object=${s}` : "/explore", { scroll: false });
  if (error && !objects) return <div className="wrap py-20"><Problem error={error} retry={reload} /></div>;
  if (!objects) return <Loading label="Loading the solar system" className="h-[70vh]" />;
  const photo = selected && PHOTO[selected.slug], compare = objects.find((o) => o.slug === other), info = LEVELS[level];

  return (
    <div className="flush tone-black relative flex flex-col lg:block lg:h-[calc(100dvh-4rem)] lg:overflow-hidden">
      <h1 className="sr-only">Universe explorer</h1>
      {flat ? <ObjectList objects={objects} current={selected?.slug} onSelect={select} /> : <>
      <div className="relative h-[62svh] lg:absolute lg:inset-0 lg:h-auto"><SceneGuard onFail={() => setFlat(true)}><Scene level={level} objects={objects} selected={selected} speed={speed} onSelect={select} /></SceneGuard></div>

      <div className="order-first flex flex-wrap items-center gap-3 p-4 lg:absolute lg:left-0 lg:top-0 lg:z-10 lg:p-5">
        <Choice label="Scale" value={level} onChange={(l) => { select(""); setLevel(l); }} options={(Object.keys(LEVELS) as Level[]).map((l) => [l, LEVELS[l].name])} />
        <label className="w-full sm:w-56"><span className="sr-only">Find an object</span>
          <select value={selected?.slug ?? ""} onChange={(e) => select(e.target.value)} className="field !py-2 text-sm font-bold"><option value="">Find an object</option>{KINDS.map(([kind, name]) => <optgroup key={kind} label={name}>{objects.filter((o) => o.kind === kind).map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</optgroup>)}</select></label>
      </div>

      <div className="p-4 lg:pointer-events-none lg:absolute lg:bottom-5 lg:left-5 lg:z-10 lg:max-w-sm lg:rounded-xs lg:bg-bg/80 lg:p-6">
        {!selected && <><h2 className="text-3xl">{info.name}</h2><p className="mt-3 text-lg">{info.text}</p></>}
        <p className="mt-2 text-sm text-muted">{info.scale}</p>
        <div className="pointer-events-auto mt-4 flex items-center gap-3">
          <Button look="quiet" size="sm" onClick={() => setSpeed(speed ? 0 : 1)}>{speed ? <Pause size={15} /> : <Play size={15} />}{speed ? "Pause" : "Play"}</Button>
          {level === "solar" && <label className="flex items-center gap-2 text-sm text-muted">Speed<input type="range" min="0" max="6" step="0.5" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} /></label>}
        </div>
      </div>
      </>}

      {selected && (
        <aside aria-label={`About ${selected.name}`} className="tone-neon border-neon lg:absolute lg:bottom-5 lg:right-5 lg:top-5 lg:z-10 lg:w-[25rem] lg:overflow-y-auto lg:rounded-xs lg:border-2">
          <div className="bg-neon p-6 text-black"><div className="flex items-start justify-between gap-3"><h2 className="text-[2.3rem]">{selected.name}</h2><button type="button" aria-label="Close and zoom out" onClick={() => select("")} className="rounded-xs bg-black p-2 text-neon hover:bg-raised focus-visible:outline-black"><X size={20} strokeWidth={2.6} /></button></div><p className="mt-3 text-lg font-bold leading-snug">{selected.summary}</p></div>
          <div className="p-6">
            {photo && <figure className="mb-5"><img src={photo[0]} alt="" className="aspect-video w-full object-cover" /><figcaption className="mt-1.5 text-xs text-muted">{photo[1]}</figcaption></figure>}
            {compare ? <Compare a={selected} b={compare} /> : <dl>{rows(selected).filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right text-lg font-extrabold text-neon">{v}</dd></div>)}</dl>}
            {!compare && <ul className="mt-6 list-disc space-y-2.5 pl-5 leading-snug marker:text-neon">{selected.facts.map((f) => <li key={f}>{f}</li>)}</ul>}
            {selected.radiusKm && <label className="mt-7 block"><span className="mb-1.5 block font-bold text-neon">Compare with</span><select value={other} onChange={(e) => setOther(e.target.value)} className="field !border-neon"><option value="">Choose another world</option>{objects.filter((o) => o.radiusKm && o.slug !== selected.slug).map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select></label>}
            <div className="mt-5 flex items-center justify-between gap-4"><SaveButton key={selected.slug} look="primary" kind="object" refId={selected.slug} title={selected.name} url={`/explore?object=${selected.slug}`} />{selected.radiusKm && !selected.texture && selected.kind !== "star" && <span className="text-xs text-muted">Shown without a surface map</span>}</div>
          </div>
        </aside>
      )}
    </div>
  );
}
