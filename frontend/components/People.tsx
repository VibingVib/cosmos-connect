"use client";
import Link from "next/link";
import { useState } from "react";
import { api, messageOf, useApi } from "@/lib/api";
import { date, num, plural } from "@/lib/format";
import { useSession } from "@/lib/session";
import { INTERESTS, SPACES, type User } from "@/lib/types";
import { Badge } from "./Badge";
import { DailyChallenge } from "./DailyChallenge";
import { Button, Empty, LinkButton, Loading, PageTitle, Panel, Problem } from "./ui";

interface Profile extends User { followers: number; following: number; isFollowing: boolean; badges: { name: string; icon: string; description: string }[]; posts: { id: string; title: string; space: string; createdAt: string; comments: number }[] }
export function ProfilePage({ username }: { username: string }) {
  const { user, ready, notify } = useSession(), [busy, setBusy] = useState(false);
  const { data: p, error, reload } = useApi<Profile>(ready ? `/users/${encodeURIComponent(username)}?u=${user?.id ?? ""}` : null);
  if (!p) return <div className="wrap py-20">{error ? <Problem error={error} /> : <Loading />}</div>;
  async function follow() { if (!user) return notify("Sign in to follow people."); setBusy(true); try { await api(`/follows/${p!.id}`, { method: "POST" }); await reload(); } catch (e) { notify(messageOf(e)); } finally { setBusy(false); } }
  return (
    <div className="wrap"><PageTitle title={p.name} text={p.bio || undefined}>{user?.id === p.id ? <LinkButton look="quiet" href="/settings">Edit profile</LinkButton> : <Button look={p.isFollowing ? "quiet" : "primary"} busy={busy} onClick={follow}>{p.isFollowing ? "Following" : "Follow"}</Button>}</PageTitle>
      <p className="text-lg font-bold">@{p.username}, joined {date(p.joinedAt, { month: "long", year: "numeric" })}. {plural(p.followers, "follower")}, {num(p.following)} following. {num(p.xp)} XP.</p>{p.interests.length > 0 && <p className="mt-2 text-muted">Interested in {p.interests.map((i) => INTERESTS[i]?.toLowerCase()).join(", ")}.</p>}
      <div className="mt-12 grid items-start gap-x-14 gap-y-14 lg:grid-cols-[1.5fr_1fr]"><Panel><h2 className="text-xl">Posts</h2>{p.posts.length ? <ul className="mt-2 divide-y divide-line">{p.posts.map((x) => <li key={x.id} className="py-3"><Link href={`/community/${x.id}`} className="text-lg font-bold hover:underline">{x.title}</Link><p className="text-sm text-muted">{SPACES[x.space]}, {date(x.createdAt)}, {plural(x.comments, "comment")}</p></li>)}</ul> : <p className="mt-3 text-muted">No posts yet.</p>}</Panel><Panel><h2 className="text-xl">Badges</h2>{p.badges.length ? <ul className="mt-4 space-y-4">{p.badges.map((b) => <Badge key={b.name} name={b.name} icon={b.icon} description={b.description} earned />)}</ul> : <p className="mt-3 text-muted">No badges yet.</p>}</Panel></div></div>
  );
}

export function Leaderboard() {
  const { user } = useSession(), board = useApi<{ rank: number; name: string; username: string; xp: number; streak: number }[]>("/users/leaderboard"), badges = useApi<{ key: string; name: string; description: string; icon: string }[]>("/achievements");
  return (
    <div className="grid items-start gap-x-14 gap-y-14 lg:grid-cols-[1.6fr_1fr]"><Panel><h2 className="mb-4 text-2xl">Top explorers</h2>{!board.data ? board.error ? <Problem error={board.error} retry={board.reload} /> : <Loading /> : board.data.length ? <table className="w-full text-left"><thead className="text-sm text-muted"><tr><th className="w-14 pb-2 font-bold">Rank</th><th className="pb-2 font-bold">Explorer</th><th className="pb-2 text-right font-bold">Streak</th><th className="pb-2 text-right font-bold">XP</th></tr></thead><tbody>{board.data.map((r) => <tr key={r.username} className={`border-t border-line ${r.username === user?.username ? "bg-raised" : ""}`}><td className="py-3 pl-1"><span className={`grid size-9 place-items-center rounded-full font-extrabold ${r.rank === 1 ? "bg-ink text-bg" : r.rank < 4 ? "border-2 border-ink" : ""}`}>{r.rank}</span></td><td><Link href={`/u/${r.username}`} className="text-lg font-extrabold hover:underline">{r.name}</Link></td><td className="text-right text-muted">{plural(r.streak, "day")}</td><td className="pr-2 text-right text-lg font-extrabold">{num(r.xp)}</td></tr>)}</tbody></table> : <Empty title="The top spot is open" text="Finish a lesson to be the first on the board."><LinkButton href="/academy">Start learning</LinkButton></Empty>}</Panel>
      <div className="grid gap-12">{user && <DailyChallenge />}<Panel><h2 className="text-xl">How to earn XP</h2><dl className="mt-3">{[["Finish a lesson", 20], ["Pass a course quiz", 50], ["Complete a course", 100], ["Solve the daily challenge", 15], ["First post of the day", 5]].map(([k, v]) => <div key={k} className="flex justify-between border-t border-line py-2.5 font-bold"><dt>{k}</dt><dd className="font-extrabold">+{v} XP</dd></div>)}</dl></Panel>{badges.data && <Panel><h2 className="text-xl">Badges to collect</h2><ul className="mt-4 space-y-4">{badges.data.map((b) => <Badge key={b.key} name={b.name} icon={b.icon} description={b.description} earned />)}</ul></Panel>}</div></div>
  );
}
