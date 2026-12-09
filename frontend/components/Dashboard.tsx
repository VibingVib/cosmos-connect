"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, messageOf, useApi } from "@/lib/api";
import { axis, BAR, tip } from "@/lib/chart";
import { ago, cap, num, plural } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { User } from "@/lib/types";
import { Badge } from "./Badge";
import { DailyChallenge } from "./DailyChallenge";
import { Button, LinkButton, Loading, MembersOnly, PageTitle, Panel, Problem, Progress, Tiles } from "./ui";

interface Data {
  user: User; courses: { slug: string; title: string; done: number; total: number; completedAt: string | null }[]; recommended: { slug: string; title: string; level: string; summary: string; reason: string }[];
  recent: { label: string; xp: number; at: string }[]; xpByDay: { day: string; xp: number }[]; bookmarks: { id: string; kind: string; title: string; url: string }[]; badges: { key: string; name: string; description: string; icon: string; earnedAt: string | null }[];
}
interface Collection { _id: string; name: string; bookmarks: { _id: string; title: string; url: string }[] }
const Out = ({ url, children }: { url: string; children: React.ReactNode }) => url.startsWith("/") ? <Link href={url} className="hover:underline">{children}</Link> : <a href={url} target="_blank" rel="noreferrer" className="hover:underline">{children}</a>;

function week(days: Data["xpByDay"]) {
  const map = new Map(days.map((d) => [d.day, d.xp]));
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5); return { label: d.toLocaleDateString("en-GB", { weekday: "short" }), xp: map.get(d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })) ?? 0 }; });
}

function Saved({ items }: { items: Data["bookmarks"] }) {
  const { data, reload } = useApi<Collection[]>("/collections"), { notify } = useSession();
  const [busy, setBusy] = useState(false);
  const run = async (job: Promise<unknown>) => { setBusy(true); try { await job; await reload(); } catch (e) { notify(messageOf(e)); } finally { setBusy(false); } };
  function create(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const form = e.currentTarget; void run(api("/collections", { body: { name: new FormData(form).get("name") } })).then(() => form.reset()); }
  return (
    <Panel><h2 className="text-xl">Saved</h2>
      {!items.length ? <p className="mt-3 text-muted">Save planets, missions and articles, and they&apos;ll appear here.</p> : (
        <ul className="mt-3 divide-y divide-line">{items.map((b) => <li key={b.id} className="flex items-center justify-between gap-3 py-2.5"><span className="min-w-0 truncate"><Out url={b.url}>{b.title}</Out></span>
          {!!data?.length && <select aria-label={`Add ${b.title} to a collection`} value="" disabled={busy} onChange={(e) => run(api(`/collections/${e.target.value}/items`, { body: { bookmark: b.id } }))} className="rounded-xs border border-muted bg-bg px-2 py-1 text-sm text-muted"><option value="">Collect</option>{data.map((c) => <option key={c._id} value={c._id}>{c.bookmarks.some((x) => x._id === b.id) ? `Remove from ${c.name}` : c.name}</option>)}</select>}</li>)}</ul>
      )}
      <h3 className="mt-6 text-lg">Collections</h3>
      {data?.map((c) => <div key={c._id} className="mt-3 rounded-xs bg-surface p-4"><div className="flex items-center justify-between"><p className="font-bold">{c.name}</p><button type="button" disabled={busy} aria-label={`Delete collection ${c.name}`} onClick={() => window.confirm(`Delete the collection "${c.name}"? Your saved items stay.`) && run(api(`/collections/${c._id}`, { method: "DELETE" }))} className="rounded p-1 text-muted hover:text-bad"><Trash2 size={16} /></button></div>{c.bookmarks.length ? <ul className="mt-1 text-sm text-muted">{c.bookmarks.map((b) => <li key={b._id} className="truncate py-0.5"><Out url={b.url}>{b.title}</Out></li>)}</ul> : <p className="text-sm text-muted">Nothing here yet.</p>}</div>)}
      <form onSubmit={create} className="mt-3 flex gap-2"><input name="name" required maxLength={80} aria-label="New collection name" placeholder="New collection" className="field !py-1.5" /><Button type="submit" look="quiet" size="sm" disabled={busy}>Create</Button></form>
    </Panel>
  );
}

function Content() {
  const { user } = useSession();
  // XP in the path reloads the page's data whenever a reward changes the total.
  const { data, error, reload } = useApi<Data>(`/users/me/dashboard?xp=${user?.xp ?? 0}`);
  if (!data) return error ? <div className="wrap py-20"><Problem error={error} retry={reload} /></div> : <Loading />;
  const open = data.courses.find((c) => !c.completedAt), next = open ?? data.recommended[0];
  return (
    <div className="wrap"><PageTitle title={`Hello, ${data.user.name.split(" ")[0]}`} text={open ? `You're partway through ${open.title}.` : "Choose a course and earn your next badge."}>{next && <LinkButton href={`/academy/${next.slug}`}>{open ? "Continue learning" : "Start a course"}</LinkButton>}</PageTitle>
      <Tiles items={[["Total XP", num(data.user.xp)], ["Current streak", plural(data.user.streak, "day")], ["Courses completed", num(data.courses.filter((c) => c.completedAt).length)], ["Badges", `${data.badges.filter((b) => b.earnedAt).length} of ${data.badges.length}`]]} />
      <div className="mt-16 grid items-start gap-x-14 gap-y-14 lg:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-14">
          <Panel><h2 className="text-xl">Your courses</h2>{data.courses.length ? <ul className="mt-4 space-y-5">{data.courses.map((c) => <li key={c.slug}><Link href={`/academy/${c.slug}`} className="mb-2 flex justify-between gap-4 hover:underline"><span className="font-bold">{c.title}</span><span className="shrink-0 text-sm text-muted">{c.completedAt ? "Completed" : `${c.done} of ${c.total} lessons`}</span></Link><Progress value={(c.done / Math.max(1, c.total)) * 100} label={`${c.title} progress`} /></li>)}</ul> : <p className="mt-3 text-muted">You haven&apos;t started a course yet.</p>}</Panel>
          <Panel><h2 className="text-xl">Recommended for you</h2><ul className="mt-2 divide-y divide-line">{data.recommended.map((c) => <li key={c.slug} className="py-4"><Link href={`/academy/${c.slug}`} className="text-lg font-bold hover:underline">{c.title}</Link><p className="text-muted">{c.summary}</p><p className="mt-1 text-sm font-bold">{c.reason}. {cap(c.level)}.</p></li>)}</ul>{!data.recommended.length && <p className="mt-3 text-muted">You&apos;ve started every course.</p>}</Panel>
          <Panel><h2 className="text-xl">XP this week</h2><div className="mt-4 h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={week(data.xpByDay)} margin={{ left: -22, right: 4 }}><XAxis dataKey="label" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} formatter={(v) => [`${v} XP`, "Earned"]} /><Bar dataKey="xp" fill={BAR} radius={0} maxBarSize={44} /></BarChart></ResponsiveContainer></div></Panel>
          <Panel><h2 className="text-xl">Recent activity</h2>{data.recent.length ? <ul className="mt-2 divide-y divide-line">{data.recent.map((a) => <li key={`${a.label}${a.at}`} className="flex justify-between gap-4 py-2.5"><span>{a.label}<span className="block text-sm text-muted">{ago(a.at)}</span></span>{a.xp > 0 && <span className="shrink-0 font-extrabold">+{a.xp} XP</span>}</li>)}</ul> : <p className="mt-3 text-muted">Finish a lesson to see it here.</p>}</Panel>
        </div>
        <div className="grid gap-12"><DailyChallenge /><Panel><h2 className="text-xl">Badges</h2><ul className="mt-4 space-y-4">{data.badges.map((b) => <Badge key={b.key} name={b.name} description={b.description} icon={b.icon} earned={!!b.earnedAt} />)}</ul></Panel><Saved items={data.bookmarks} /></div>
      </div>
    </div>
  );
}
export const Dashboard = () => <MembersOnly title="Your dashboard is waiting" text="Create a free account to track courses, streaks and badges."><Content /></MembersOnly>;
