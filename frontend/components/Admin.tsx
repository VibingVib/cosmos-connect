"use client";
import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, messageOf, useApi } from "@/lib/api";
import { axis, BAR, tip } from "@/lib/chart";
import { ago, date, num } from "@/lib/format";
import { useSession } from "@/lib/session";
import { Button, Choice, Empty, Loading, MembersOnly, PageTitle, Panel, Problem, Tiles } from "./ui";

interface Stats { users: number; posts: number; comments: number; enrollments: number; completed: number; questions: number; openReports: number; activity: { day: string; actions: number }[] }
interface Report { id: string; targetType: string; reason: string; createdAt: string; reporter: string; content: { text: string; author: string } | null }
interface Row { id: string; name: string; username: string; email: string; role: string; suspended: boolean; xp: number; joinedAt: string }

function Overview() {
  const { data: d, error, reload } = useApi<Stats>("/admin/stats", 60_000);
  if (!d) return error ? <Problem error={error} retry={reload} /> : <Loading />;
  return <><Tiles items={[["Members", num(d.users)], ["Posts", num(d.posts)], ["Comments", num(d.comments)], ["Open reports", num(d.openReports)], ["Course enrolments", num(d.enrollments)], ["Courses completed", num(d.completed)], ["Questions to COSMO", num(d.questions)]]} />
    <Panel className="mt-14"><h2 className="text-xl">Learning activity, last 14 days</h2>{d.activity.length ? <div className="mt-4 h-56"><ResponsiveContainer><BarChart data={d.activity} margin={{ left: -22 }}><XAxis dataKey="day" {...axis} tickFormatter={(x) => date(x, { day: "numeric", month: "short" })} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} formatter={(v) => [v, "Actions"]} /><Bar dataKey="actions" fill={BAR} radius={0} maxBarSize={44} /></BarChart></ResponsiveContainer></div> : <p className="mt-3 text-muted">No activity yet.</p>}</Panel></>;
}
function Reports() {
  const { data, error, reload } = useApi<Report[]>("/admin/reports"), { notify } = useSession(), [busy, setBusy] = useState("");
  async function decide(id: string, decision: "removed" | "dismissed") { setBusy(id); try { await api(`/admin/reports/${id}`, { body: { decision } }); notify(decision === "removed" ? "Content removed." : "Report dismissed."); await reload(); } catch (e) { notify(messageOf(e)); } finally { setBusy(""); } }
  if (!data) return error ? <Problem error={error} retry={reload} /> : <Loading />;
  return data.length ? <ul className="space-y-10">{data.map((r) => <li key={r.id}><Panel><p className="text-sm text-muted">@{r.reporter} reported a {r.targetType}, {ago(r.createdAt)}</p><p className="mt-2 font-bold">{r.reason}</p><blockquote className="my-4 whitespace-pre-line border-l border-ink pl-4 text-muted [overflow-wrap:anywhere]">{r.content ? `${r.content.text} (@${r.content.author})` : "This content has already been deleted."}</blockquote><div className="flex gap-3"><Button look="danger" size="sm" disabled={busy === r.id} onClick={() => decide(r.id, "removed")}>Remove content</Button><Button look="quiet" size="sm" disabled={busy === r.id} onClick={() => decide(r.id, "dismissed")}>Dismiss</Button></div></Panel></li>)}</ul> : <Empty title="All clear" text="There are no reports to review." />;
}
function Users() {
  const [page, setPage] = useState(1), { data, meta, error, reload } = useApi<Row[]>(`/admin/users?page=${page}`), { user, notify } = useSession(), [busy, setBusy] = useState("");
  async function change(u: Row, body: object) { setBusy(u.id); try { await api(`/admin/users/${u.id}`, { method: "PATCH", body }); notify(`@${u.username} updated.`); await reload(); } catch (e) { notify(messageOf(e)); } finally { setBusy(""); } }
  if (!data) return error ? <Problem error={error} retry={reload} /> : <Loading />;
  return <Panel><div className="overflow-x-auto"><table className="w-full min-w-[44rem] text-left"><thead className="text-sm text-muted"><tr>{["Member", "Email", "XP", "Joined", "Role", "Access"].map((h) => <th key={h} className="pb-2 pr-4 font-bold">{h}</th>)}</tr></thead><tbody>{data.map((u) => <tr key={u.id} className="border-t border-line"><td className="py-3 pr-4">{u.name}<span className="block text-sm text-muted">@{u.username}</span></td><td className="pr-4">{u.email}</td><td className="pr-4">{num(u.xp)}</td><td className="pr-4">{date(u.joinedAt)}</td><td className="pr-4"><select aria-label={`Role for ${u.username}`} value={u.role} disabled={busy === u.id || u.id === user?.id} onChange={(e) => change(u, { role: e.target.value })} className="rounded-xs border border-muted bg-bg px-2 py-1.5 disabled:opacity-60"><option value="user">User</option><option value="moderator">Moderator</option><option value="admin">Admin</option></select></td><td>{u.id === user?.id ? <span className="text-muted">You</span> : <Button look={u.suspended ? "quiet" : "danger"} size="sm" disabled={busy === u.id} onClick={() => (u.suspended || window.confirm(`Suspend @${u.username}? They'll be signed out.`)) && change(u, { suspended: !u.suspended })}>{u.suspended ? "Restore" : "Suspend"}</Button>}</td></tr>)}</tbody></table></div>{(meta.pages ?? 1) > 1 && <div className="mt-4 flex items-center gap-3"><Button look="quiet" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Back</Button><span className="text-sm text-muted">Page {page} of {meta.pages}</span><Button look="quiet" size="sm" disabled={page >= (meta.pages ?? 1)} onClick={() => setPage(page + 1)}>Next</Button></div>}</Panel>;
}
export function Admin() {
  const { user } = useSession(), [tab, setTab] = useState("overview"), admin = user?.role === "admin";
  return <MembersOnly title="Staff only" text="Sign in with a moderator or admin account."><div className="wrap">{user?.role === "user" ? <div className="py-20"><Empty title="Staff only" text="Your account doesn't have access to this page." /></div> : <><PageTitle title="Mission control" text="Keep the community healthy and see how people are learning." /><div className="mb-6"><Choice label="Section" value={tab} onChange={setTab} options={[["overview", "Overview"], ["reports", "Reports"], ...(admin ? [["users", "Members"] as [string, string]] : [])]} /></div>{tab === "overview" ? <Overview /> : tab === "reports" ? <Reports /> : admin && <Users />}</>}</div></MembersOnly>;
}
