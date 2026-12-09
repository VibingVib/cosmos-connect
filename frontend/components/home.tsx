"use client";
import Link from "next/link";
import { useState } from "react";
import { useApi } from "@/lib/api";
import { date, num, plural } from "@/lib/format";
import { useSession } from "@/lib/session";
import { SPACES, type Article, type Mission, type Picture, type Post } from "@/lib/types";
import { ArticleCard } from "./ArticleCard";
import { MissionCard } from "./MissionCard";
import { Choice, LinkButton, Loading, Problem, Stamp } from "./ui";

/** Four live readings under the opening view. One that hasn't loaded shows a dash, never a made-up number. */
export function Readings() {
  const iss = useApi<{ speedKmh: number }>("/space-data/iss", 10_000).data, found = useApi<{ confirmed: number }>("/space-data/exoplanets").data, rocks = useApi<{ total: number }>("/space-data/near-earth-objects").data;
  const next = useApi<{ name: string; time: string }[]>("/space-data/launches").data?.find((l) => new Date(l.time).getTime() > Date.now());
  const items: [string, string | undefined, string][] = [
    ["Space station speed", iss && `${num(iss.speedKmh)} km/h`, "/live"], ["Asteroids passing this week", rocks && num(rocks.total), "/live"],
    ["Planets found beyond the Sun", found && num(found.confirmed), "/live"], [next ? `Next launch: ${next.name.split(" | ")[0]}` : "Next launch", next && date(next.time, { day: "numeric", month: "short" }), "/missions#launches"],
  ].map(([label, value, href]) => [label!, value || undefined, href!]);
  return (
    <section aria-label="Space right now" className="border-y border-line bg-black/60"><ul className="wrap grid grid-cols-2 lg:grid-cols-4">{items.map(([label, value, href], i) => <li key={href + i} className={`border-line ${i % 2 ? "border-l pl-4 sm:pl-6" : "pr-4"} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l lg:pl-6" : ""}`}>
      <Link href={href} className="group flex h-full flex-col-reverse justify-end gap-1 py-5"><span className="text-sm text-muted group-hover:text-ink group-hover:underline">{label}</span><span className="font-display text-[clamp(1.25rem,2.3vw,1.9rem)] font-extrabold leading-tight tracking-[-0.02em] tabular-nums">{value ?? <span aria-label="Not loaded">–</span>}</span></Link></li>)}</ul></section>
  );
}

export function PictureOfDay() {
  const { data: p, meta, error, loading, reload } = useApi<Picture>("/space-data/apod");
  if (loading && !p) return <Loading label="Loading today's picture" className="min-h-80" />;
  if (!p) return error && <Problem error={error} retry={reload} />;
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
      <a href={p.link} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xs bg-surface">
        {p.image ? <img src={p.image} alt={p.title} decoding="async" referrerPolicy="no-referrer" className="max-h-[36rem] w-full object-cover" /> : <p className="p-16 text-center text-muted">Today&apos;s entry is a video. Open it at NASA.</p>}
      </a>
      <div>
        <h2 className="text-[clamp(1.9rem,3.4vw,2.8rem)]">{p.isPictureOfTheDay ? "Today's picture from NASA" : "From NASA's image library"}</h2>
        {!p.isPictureOfTheDay && <p className="mt-3 text-warn">NASA&apos;s Picture of the Day isn&apos;t available right now, so this is another NASA image.</p>}
        <h3 className="mt-6 text-2xl">{p.title}</h3>
        <p className="mt-2 line-clamp-4 text-muted">{p.explanation}</p>
        <p className="mt-4 text-sm text-muted">Credit: {p.credit}, {date(p.date)}</p><Stamp meta={meta} />
        <LinkButton look="quiet" href={p.link} className="mt-5">Read more at NASA</LinkButton>
      </div>
    </div>
  );
}

const SAMPLE = {
  beginner: "Think of a black hole as a place where gravity is so strong that nothing can climb back out, not even light. It isn't a hole. It's a huge amount of matter squeezed into a tiny space.",
  student: "A black hole is a region where the escape velocity is greater than the speed of light. Its boundary is the event horizon. For a black hole that isn't spinning, the radius is r = 2GM/c², or about 3 km for one solar mass.",
  expert: "In general relativity, a black hole is a region causally disconnected from future null infinity, bounded by an event horizon. The Schwarzschild solution covers the static, uncharged case. Kerr adds spin, giving an ergosphere and a smaller horizon.",
};
export function CosmoPreview() {
  const [mode, setMode] = useState<keyof typeof SAMPLE>("beginner");
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div><h2 className="text-[clamp(1.9rem,4vw,3.25rem)]">Ask COSMO anything about space</h2><p className="mt-5 max-w-md text-lg text-muted">Choose how deep the answer goes, and come back to any conversation later.</p><LinkButton href="/cosmo" className="mt-8">Ask COSMO</LinkButton></div>
      <div className="tone-white rounded-xs border border-line p-5 sm:p-8">
        <Choice label="Answer level" value={mode} onChange={setMode} options={[["beginner", "Beginner"], ["student", "Student"], ["expert", "Expert"]]} />
        <p className="mt-7 text-xl font-extrabold">What is a black hole?</p>
        <p className="mt-3 min-h-48 text-lg sm:min-h-40" aria-live="polite">{SAMPLE[mode]}</p>
        <p className="mt-4 border-t border-line pt-4 text-sm text-muted">An example written by our team.</p>
      </div>
    </div>
  );
}

export function FeaturedMissions() {
  const { data, error, loading, reload } = useApi<Mission[]>("/missions");
  if (loading && !data) return <Loading />;
  if (!data) return error && <Problem error={error} retry={reload} />;
  const picks = ["chandrayaan-3", "james-webb", "perseverance"].flatMap((s) => data.find((m) => m.slug === s) ?? []);
  return <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{picks.map((m) => <MissionCard key={m.slug} m={m} />)}</div>;
}

export function LatestNews() {
  const { data, meta, error, loading, reload } = useApi<{ articles: Article[] }>("/space-data/news?page=1");
  if (loading && !data) return <Loading label="Loading news" />;
  if (!data) return error && <Problem error={error} retry={reload} />;
  return <><div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{data.articles.slice(0, 3).map((a) => <ArticleCard key={a.id} a={a} />)}</div><div className="mt-4"><Stamp meta={meta} /></div></>;
}

export function CommunityPreview() {
  const { data } = useApi<Post[]>("/posts");
  const row = "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-line py-5 hover:underline";
  if (data?.length) return <ul className="border-b border-line">{data.slice(0, 5).map((p) => <li key={p.id}><Link href={`/community/${p.id}`} className={row}><span className="text-xl font-extrabold leading-snug">{p.title}</span><span className="text-muted">{SPACES[p.space]}, {plural(p.comments, "comment")}</span></Link></li>)}</ul>;
  return <ul className="border-b border-line">{Object.entries(SPACES).slice(1).map(([slug, name]) => <li key={slug}><Link href={`/community?space=${slug}`} className={`${row} text-xl font-extrabold`}>{name}</Link></li>)}</ul>;
}

export function JoinBanner() {
  const { user } = useSession();
  return <LinkButton size="lg" href={user ? "/dashboard" : "/register"}>{user ? "Go to your dashboard" : "Create a free account"}</LinkButton>;
}
