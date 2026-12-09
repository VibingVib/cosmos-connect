"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Flag, Heart, MessageCircle } from "lucide-react";
import { api, messageOf, useApi } from "@/lib/api";
import { ago, plural } from "@/lib/format";
import { useSession } from "@/lib/session";
import { SPACES, type Author, type Post, type Reward } from "@/lib/types";
import { Button, Choice, Empty, FormError, Labeled, LinkButton, Loading, PageTitle, Panel, Problem, SaveButton } from "./ui";

const By = ({ a }: { a: Author }) => (a.username ? <Link href={`/u/${a.username}`} className="font-extrabold text-ink hover:underline">{a.name}</Link> : <span>{a.name}</span>);

function PostForm({ initial, space, onDone, onCancel }: { initial?: Post; space?: string; onDone: (id: string) => void; onCancel: () => void }) {
  const { celebrate } = useSession(), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    try { const { data } = await api<{ id: string; reward?: Reward }>(initial ? `/posts/${initial.id}` : "/posts", { method: initial ? "PATCH" : "POST", body: Object.fromEntries(new FormData(e.currentTarget)) }); if (data.reward) celebrate(data.reward); onDone(data.id); } catch (err) { setError(messageOf(err)); setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-4"><Labeled label="Title"><input name="title" required minLength={4} maxLength={140} defaultValue={initial?.title} className="field" autoFocus /></Labeled><Labeled label="Space"><select name="space" defaultValue={initial?.space ?? space ?? "general"} className="field">{Object.entries(SPACES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Labeled><Labeled label="What's on your mind?"><textarea name="body" required minLength={4} maxLength={5000} rows={5} defaultValue={initial?.body} className="field" /></Labeled><FormError text={error} /><div className="flex gap-3"><Button type="submit" busy={busy}>{initial ? "Save changes" : "Post"}</Button><Button look="plain" onClick={onCancel}>Cancel</Button></div></form>;
}

function Like({ post }: { post: Post }) {
  const { user, notify } = useSession(), [state, setState] = useState({ liked: post.liked, likes: post.likes }), [busy, setBusy] = useState(false);
  async function toggle() { if (!user) return notify("Sign in to like posts."); setBusy(true); try { setState((await api<typeof state>(`/posts/${post.id}/like`, { method: "POST" })).data); } catch (e) { notify(messageOf(e)); } finally { setBusy(false); } }
  return <Button look="plain" size="sm" onClick={toggle} disabled={busy} aria-pressed={state.liked} aria-label={`${state.liked ? "Unlike" : "Like"}, ${plural(state.likes, "like")}`}><Heart size={17} fill={state.liked ? "currentColor" : "none"} className={state.liked ? "text-bad" : ""} />{state.likes}</Button>;
}

export function Community() {
  const params = useSearchParams(), router = useRouter(), { user, ready } = useSession(), asked = params.get("space") ?? "";
  const space = asked in SPACES ? asked : "";
  const [feed, setFeed] = useState<"all" | "following">("all"), [page, setPage] = useState(1), [q, setQ] = useState(""), [writing, setWriting] = useState(false);
  const shownFeed = user ? feed : "all";
  const query = new URLSearchParams({ page: String(page), feed: shownFeed, ...(space && { space }), ...(q && { q }) });
  const { data, meta, error, reload } = useApi<Post[]>(ready ? `/posts?${query}${user ? `&u=${user.id}` : ""}` : null);
  const go = (s: string) => { setPage(1); router.replace(s ? `/community?space=${s}` : "/community", { scroll: false }); };
  return (
    <div className="wrap"><PageTitle title="Talk space with us" text="Ask questions, share what you've seen and meet other explorers.">{user ? <Button onClick={() => setWriting(true)}>Start a discussion</Button> : <LinkButton href="/register?next=/community">Join the conversation</LinkButton>}</PageTitle>
      <div className="grid items-start gap-8 lg:grid-cols-[15rem_1fr] lg:gap-14">
        <nav aria-label="Spaces" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:px-0">{[["", "Everything"], ...Object.entries(SPACES)].map(([k, v]) => <button key={k} type="button" aria-current={space === k ? "true" : undefined} onClick={() => go(k!)} className={`whitespace-nowrap rounded-xs px-4 py-2.5 text-left font-bold transition-colors ${space === k ? "bg-ink text-bg" : "hover:bg-surface"}`}>{v}</button>)}</nav>
        <div className="min-w-0 space-y-4">{writing && user && <Panel><PostForm space={space} onCancel={() => setWriting(false)} onDone={(id) => router.push(`/community/${id}`)} /></Panel>}
          <div className="flex flex-wrap items-center justify-between gap-3">{user ? <Choice label="Feed" value={feed} onChange={(f) => { setFeed(f); setPage(1); }} options={[["all", "All posts"], ["following", "People I follow"]]} /> : <span />}<form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setQ(String(new FormData(e.currentTarget).get("q")).trim()); }}><input type="search" name="q" aria-label="Search posts" placeholder="Search posts" maxLength={80} className="field !py-2 text-sm" /><Button type="submit" look="quiet" size="sm">Search</Button></form></div>
          {!data ? error ? <Problem error={error} retry={reload} /> : <Loading label="Loading posts" /> : !data.length ? <Empty title={q ? "No posts match" : shownFeed === "following" ? "Nothing here yet" : "Be the first to post"} text={q ? "Try a different word." : shownFeed === "following" ? "Follow people from their profiles to see their posts here." : "Ask a question or share something you've learned."}>{user && !q && shownFeed === "all" && !writing && <Button onClick={() => setWriting(true)}>Start a discussion</Button>}</Empty> : data.map((p) => (
            <article key={p.id} className="border-t border-line pb-2 pt-6"><p className="text-sm text-muted"><By a={p.author} /> in {SPACES[p.space]}, {ago(p.createdAt)}</p><h2 className="mt-2 text-2xl"><Link href={`/community/${p.id}`} className="hover:underline">{p.title}</Link></h2><p className="mt-2 line-clamp-3 whitespace-pre-line text-muted [overflow-wrap:anywhere]">{p.body}</p><div className="-ml-4 mt-3 flex items-center"><Like key={`${p.likes}${p.liked}`} post={p} /><LinkButton look="plain" size="sm" href={`/community/${p.id}`}><MessageCircle size={17} />{plural(p.comments, "comment")}</LinkButton></div></article>))}
          {(meta.pages ?? 1) > 1 && <div className="flex items-center justify-center gap-4"><Button look="quiet" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</Button><span className="text-sm text-muted">Page {page} of {meta.pages}</span><Button look="quiet" size="sm" disabled={page >= (meta.pages ?? 1)} onClick={() => setPage(page + 1)}>Older</Button></div>}
        </div></div></div>
  );
}

interface Reply { id: string; parent: string | null; body: string | null; author: Author | null; createdAt: string; mine: boolean }
export function Discussion({ id }: { id: string }) {
  const { user, ready, notify } = useSession(), router = useRouter(), staff = user?.role === "admin" || user?.role === "moderator";
  const { data: p, error, reload } = useApi<Post & { thread: Reply[] }>(ready ? `/posts/${encodeURIComponent(id)}?u=${user?.id ?? ""}` : null);
  const [editing, setEditing] = useState(false), [replyTo, setReplyTo] = useState<string | null>(null), [reporting, setReporting] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const run = async (job: () => Promise<unknown>, after: () => unknown = reload) => { setBusy(true); try { await job(); await after(); } catch (e) { notify(messageOf(e)); } finally { setBusy(false); } };
  const reportForm = (targetType: "post" | "comment", targetId: string) => <form className="mt-3 space-y-3 rounded-xs bg-surface p-5" onSubmit={(e) => { e.preventDefault(); const reason = String(new FormData(e.currentTarget).get("reason")).trim(); void run(() => api("/reports", { body: { targetType, targetId, reason } }), () => { setReporting(null); notify("Thanks. A moderator will take a look."); }); }}><Labeled label={`What's wrong with this ${targetType}?`}><input name="reason" required minLength={4} maxLength={500} className="field" autoFocus /></Labeled><div className="flex gap-2"><Button type="submit" size="sm" busy={busy}>Send report</Button><Button look="plain" size="sm" onClick={() => setReporting(null)}>Cancel</Button></div></form>;
  if (!p) return <div className="wrap py-20">{error ? <Problem error={error} retry={error.status === 404 ? undefined : reload} /> : <Loading />}</div>;
  const replyForm = (parent: string | null) => <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, body = new FormData(form).get("body"); void run(() => api("/comments", { body: { post: p.id, parent, body } }), async () => { form.reset(); setReplyTo(null); await reload(); }); }}><textarea name="body" required maxLength={2000} rows={3} aria-label={parent ? "Your reply" : "Your comment"} placeholder={parent ? "Write a reply" : "Add a comment"} className="field" autoFocus={!!parent} /><div className="flex gap-2"><Button type="submit" size="sm" busy={busy}>{parent ? "Reply" : "Comment"}</Button>{parent && <Button look="plain" size="sm" onClick={() => setReplyTo(null)}>Cancel</Button>}</div></form>;
  const comment = (c: Reply) => <div><p className="text-sm text-muted">{c.author ? <By a={c.author} /> : "Removed"}, {ago(c.createdAt)}</p><p className={`mt-1 whitespace-pre-line [overflow-wrap:anywhere] ${c.body === null ? "italic text-muted" : ""}`}>{c.body ?? "This comment was removed by a moderator."}</p>{user && c.body !== null && <div className="-ml-4 mt-1 flex"><Button look="plain" size="sm" onClick={() => setReplyTo(c.id)}>Reply</Button>{(c.mine || staff) && <Button look="plain" size="sm" disabled={busy} onClick={() => window.confirm("Delete this comment and its replies?") && run(() => api(`/comments/${c.id}`, { method: "DELETE" }))}>Delete</Button>}{!c.mine && <Button look="plain" size="sm" onClick={() => setReporting(c.id)}>Report</Button>}</div>}{replyTo === c.id && replyForm(c.id)}{reporting === c.id && reportForm("comment", c.id)}</div>;
  return (
    <div className="wrap max-w-3xl py-10"><Link href="/community" className="link">Back to community</Link>
      <article className="mt-6">{editing ? <Panel><PostForm initial={p} onCancel={() => setEditing(false)} onDone={() => { setEditing(false); void reload(); }} /></Panel> : <><h1 className="text-[clamp(1.8rem,4vw,3rem)] [overflow-wrap:anywhere]">{p.title}</h1><p className="mt-3 text-muted"><By a={p.author} /> in {SPACES[p.space]}, {ago(p.createdAt)}{p.edited && ", edited"}</p><p className="mt-6 whitespace-pre-line text-lg leading-relaxed [overflow-wrap:anywhere]">{p.body}</p></>}
        <div className="-ml-4 mt-5 flex flex-wrap items-center border-b border-line pb-5"><Like key={`${p.likes}${p.liked}`} post={p} /><SaveButton kind="post" refId={p.id} title={p.title} url={`/community/${p.id}`} />{p.mine && <Button look="plain" size="sm" onClick={() => setEditing(true)}>Edit</Button>}{(p.mine || staff) && <Button look="plain" size="sm" disabled={busy} onClick={() => window.confirm("Delete this post and its comments? This can't be undone.") && run(() => api(`/posts/${p.id}`, { method: "DELETE" }), () => router.push("/community"))}>Delete</Button>}{user && !p.mine && <Button look="plain" size="sm" onClick={() => setReporting(p.id)}><Flag size={15} />Report</Button>}</div>{reporting === p.id && reportForm("post", p.id)}</article>
      <section className="mt-8"><h2 className="text-2xl">{plural(p.comments, "comment")}</h2>{user ? replyForm(null) : <p className="mt-3 text-muted"><Link href={`/login?next=/community/${p.id}`} className="link">Sign in</Link> to join in.</p>}<ul className="mt-8 space-y-7">{p.thread.filter((c) => !c.parent).map((c) => <li key={c.id}>{comment(c)}<ul className="mt-5 space-y-5 border-l border-muted pl-5 empty:hidden">{p.thread.filter((r) => r.parent === c.id).map((r) => <li key={r.id}>{comment(r)}</li>)}</ul></li>)}</ul></section>
    </div>
  );
}
