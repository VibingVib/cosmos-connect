"use client";
import { useMemo, useState } from "react";
import { useApi } from "@/lib/api";
import { date, dateTime } from "@/lib/format";
import type { Mission } from "@/lib/types";
import { MissionCard, STATUS } from "./MissionCard";
import { Choice, Empty, LinkButton, Loading, PageTitle, Panel, Problem, SaveButton, Stamp } from "./ui";

interface LaunchInfo { id: string; name: string; status: string; time: string; precision: string; provider: string; pad: string; location: string; description: string }
const exact = (p: string) => ["Second", "Minute", "Hour"].includes(p);
function Launches() {
  const { data, meta, error, reload } = useApi<LaunchInfo[]>("/space-data/launches");
  if (!data) return error ? <Problem error={error} retry={reload} /> : <Loading label="Loading launches" />;
  const coming = data.filter((l) => new Date(l.time).getTime() > Date.now() - 36e5 * 3).slice(0, 8);
  return <><ul className="border-b border-line">{coming.map((l) => <li key={l.id} className="grid items-center gap-1 border-t border-line py-5 sm:grid-cols-[11rem_1fr_auto] sm:gap-6"><p className="text-lg font-extrabold">{exact(l.precision) ? dateTime(l.time) : l.precision === "Day" ? date(l.time) : `Around ${date(l.time, { month: "long", year: "numeric" })}`}</p><div><h3 className="text-xl">{l.name}</h3><p className="text-muted">{[l.provider, l.location].filter(Boolean).join(", ")}</p></div><p className="text-sm font-bold sm:text-right">{l.status}</p></li>)}</ul><div className="mt-4"><p className="text-sm text-muted">Times are in your time zone. Launch dates often change.</p><Stamp meta={meta} /></div></>;
}

export function Missions() {
  const { data, error, reload } = useApi<Mission[]>("/missions");
  const [agency, setAgency] = useState("all"), [status, setStatus] = useState("all"), [q, setQ] = useState("");
  const shown = useMemo(() => data?.filter((m) => (agency === "all" || m.agency.includes(agency)) && (status === "all" || m.status === status) && `${m.name} ${m.destination} ${m.summary} ${m.spacecraft}`.toLowerCase().includes(q.trim().toLowerCase())), [data, agency, status, q]);
  const isro = data?.filter((m) => m.agency === "ISRO").sort((a, b) => a.launchDate.localeCompare(b.launchDate));
  return (
    <div className="wrap"><PageTitle title="Missions that went there" text="From the first Moon landing to rovers on Mars today."><LinkButton href="#launches">See upcoming launches</LinkButton></PageTitle>
      <div className="flex flex-wrap items-center gap-3"><Choice label="Agency" value={agency} onChange={setAgency} options={[["all", "All agencies"], ["NASA", "NASA"], ["ISRO", "ISRO"], ["ESA", "ESA"], ["SpaceX", "SpaceX"]]} /><select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="field !w-auto !py-2 text-sm font-bold"><option value="all">Any status</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><input type="search" aria-label="Search missions" placeholder="Search missions" value={q} onChange={(e) => setQ(e.target.value)} className="field !py-2 text-sm font-bold sm:!w-56" /></div>
      <div className="mt-8">{!shown ? error ? <Problem error={error} retry={reload} /> : <Loading label="Loading missions" /> : shown.length ? <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{shown.map((m) => <MissionCard key={m.slug} m={m} />)}</div> : <Empty title="No missions match" text="Try another agency, status or search." />}</div>
      {isro && <section className="tone-black bleed mt-24 py-20 sm:py-24"><h2 className="text-[clamp(1.9rem,4vw,3.25rem)]">India&apos;s journey into space</h2><p className="mt-4 max-w-xl text-xl">From a first satellite in 1975 to the Moon&apos;s south polar region.</p>
        <ol className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">{[{ year: "1969", name: "ISRO is formed", text: "India sets up its national space agency.", slug: "" }, { year: "1975", name: "Aryabhata", text: "India's first satellite reaches orbit.", slug: "" }, ...isro.map((m) => ({ year: m.launchDate.slice(0, 4), name: m.name, text: m.summary, slug: m.slug }))].map((e) => <li key={e.name} className="border-t border-line pt-5"><p className="font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.03em]">{e.year}</p><h3 className="mt-3 text-xl">{e.slug ? <a href={`/missions/${e.slug}`} className="hover:underline">{e.name}</a> : e.name}</h3><p className="mt-1 text-muted">{e.text}</p></li>)}</ol></section>}
      <section id="launches" className="mt-24"><h2 className="mb-8 text-[clamp(1.9rem,4vw,3.25rem)]">Upcoming launches</h2><Launches /></section>
    </div>
  );
}

export function MissionDetail({ slug }: { slug: string }) {
  const { data: m, error, reload } = useApi<Mission>(`/missions/${encodeURIComponent(slug)}`);
  if (!m) return <div className="wrap py-20">{error ? <Problem error={error} retry={reload} /> : <Loading />}</div>;
  return (
    <div className="wrap"><PageTitle title={m.name} text={m.summary} photo={m.image || undefined}><SaveButton kind="mission" refId={m.slug} title={m.name} url={`/missions/${m.slug}`} /><LinkButton href={m.source.url}>Visit {m.source.label}</LinkButton></PageTitle>
      <div className="grid items-start gap-x-14 gap-y-14 lg:grid-cols-[1fr_1.5fr]"><div className="grid gap-12"><Panel><dl>{[["Agency", m.agency], ["Destination", m.destination], ["Launched", date(m.launchDate)], ["Spacecraft", m.spacecraft], ["Status", STATUS[m.status]]].map(([k, v], i) => <div key={k} className={`flex justify-between gap-5 py-2.5 ${i ? "border-t border-line" : ""}`}><dt className="text-muted">{k}</dt><dd className="text-right font-bold">{v}</dd></div>)}</dl><p className="mt-3 text-sm text-muted">Reviewed on 7 December 2026.</p></Panel><Panel><h2 className="text-xl">Objectives</h2><ul className="mt-3 list-disc space-y-1.5 pl-5">{m.objectives.map((o) => <li key={o}>{o}</li>)}</ul></Panel></div>
        <Panel><h2 className="text-xl">Timeline</h2><ol className="ml-1.5 mt-5 space-y-6 border-l border-ink">{m.timeline.map((t) => <li key={t.date + t.text} className="relative pl-6"><span className="absolute -left-[5.5px] top-2 size-2.5 rounded-full bg-ink" /><p className="font-extrabold">{t.date}</p><p className="text-lg">{t.text}</p></li>)}</ol></Panel></div>
    </div>
  );
}
