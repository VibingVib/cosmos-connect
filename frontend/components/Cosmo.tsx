"use client";
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Send, Trash2 } from "lucide-react";
import { api, messageOf, useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Quiz, type Marked } from "./Quiz";
import { Button, Choice, FormError, Loading, MembersOnly } from "./ui";

type Mode = "beginner" | "student" | "expert";
interface Chat { id: string; title: string; mode: Mode }
interface Msg { id: string; role: "user" | "assistant"; content: string }
type PracticeQuestion = { text: string; options: string[]; answer: number; explanation: string };
const MODES: [Mode, string][] = [["beginner", "Beginner"], ["student", "Student"], ["expert", "Expert"]];
const IDEAS = ["Why is the night sky dark?", "How do we know the universe is expanding?", "What did Chandrayaan-3 discover?", "What happens inside a neutron star?"];

/** Shows simple Markdown as React text, so nothing in an answer can run as HTML. */
const inline = (t: string): ReactNode[] => t.split(/(\*\*[^*]+\*\*|`[^`]+`|(?<![\w*])\*[^*\s](?:[^*]*[^*\s])?\*(?![\w*]))/g).map((p, i) => p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <code key={i} className="rounded bg-bg px-1 py-0.5 text-[0.92em]">{p.slice(1, -1)}</code> : /^\*[^*]+\*$/.test(p) ? <em key={i}>{p.slice(1, -1)}</em> : <Fragment key={i}>{p}</Fragment>);
function Answer({ text }: { text: string }) {
  return <div className="space-y-3">{text.split(/\n{2,}/).map((block, i) => {
    const lines = block.split("\n").filter((l) => l.trim());
    if (lines.length && lines.every((l) => /^\s*([-*•]|\d+[.)])\s/.test(l))) { const L = /^\s*\d/.test(lines[0]!) ? "ol" : "ul"; return <L key={i} className={`space-y-1.5 pl-5 ${L === "ol" ? "list-decimal" : "list-disc"}`}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ""))}</li>)}</L>; }
    return <div key={i}>{lines.map((l, j) => /^#{1,4}\s/.test(l) ? <p key={j} className="text-lg font-extrabold">{inline(l.replace(/^#+\s/, ""))}</p> : <p key={j} className={/^\s*([-*•])\s/.test(l) ? "pl-4" : ""}>{inline(l.replace(/^\s*[-*]\s/, "• "))}</p>)}</div>;
  })}</div>;
}

function Practice({ ready, mode, onUsed }: { ready: boolean; mode: Mode; onUsed: () => void }) {
  const [quiz, setQuiz] = useState<{ topic: string; questions: PracticeQuestion[] } | null>(null), [results, setResults] = useState<Marked[] | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function make(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const topic = new FormData(e.currentTarget).get("topic"); setBusy(true); setError("");
    try { setQuiz((await api<{ topic: string; questions: PracticeQuestion[] }>("/cosmo-ai/quiz", { body: { topic, level: mode } })).data); setResults(null); onUsed(); } catch (err) { setError(messageOf(err)); } finally { setBusy(false); }
  }
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 overflow-y-auto p-5 sm:p-8"><div><h2 className="text-2xl">Make a practice quiz</h2><p className="mt-1 text-muted">COSMO writes five questions on any space topic. AI can make mistakes, and these don&apos;t earn XP.</p></div>
      <form onSubmit={make} className="flex gap-2"><input name="topic" required minLength={2} maxLength={100} aria-label="Quiz topic" placeholder="Neutron stars" className="field" /><Button type="submit" busy={busy} disabled={!ready}>Create quiz</Button></form><FormError text={error} />
      {quiz && <><h3 className="text-xl">{quiz.topic}{results && `: ${results.filter((r) => r.correct).length} of ${results.length} correct`}</h3><Quiz key={quiz.questions[0]!.text} questions={quiz.questions} results={results} onSubmit={(a) => setResults(quiz.questions.map((q, i) => ({ correct: q.answer === a[i], answer: q.answer, explanation: q.explanation })))} /></>}
    </div>
  );
}

function Room() {
  const { notify } = useSession();
  const status = useApi<{ ready: boolean; remaining: number }>("/cosmo-ai/status"), chats = useApi<Chat[]>("/cosmo-ai/conversations");
  const [tab, setTab] = useState<"chat" | "quiz">("chat"), [current, setCurrent] = useState<string | null>(null), [messages, setMessages] = useState<Msg[]>([]);
  const [mode, setMode] = useState<Mode>("beginner"), [text, setText] = useState(""), [pending, setPending] = useState(""), [error, setError] = useState(""), [opening, setOpening] = useState(false);
  const end = useRef<HTMLDivElement>(null), wanted = useRef<string | null>(null);
  const ready = status.data?.ready ?? false;
  useEffect(() => { if (messages.length || pending) end.current?.scrollIntoView({ block: "nearest" }); }, [messages, pending]);
  const open = useCallback(async (id: string) => {
    wanted.current = id; setTab("chat"); setCurrent(id); setMessages([]); setError(""); setOpening(true);
    try { const { data } = await api<Chat & { messages: Msg[] }>(`/cosmo-ai/conversations/${id}`); if (wanted.current === id) { setMessages(data.messages); setMode(data.mode); } } catch (e) { if (wanted.current === id) setError(messageOf(e)); } finally { if (wanted.current === id) setOpening(false); }
  }, []);
  const fresh = () => { wanted.current = null; setTab("chat"); setCurrent(null); setMessages([]); setError(""); setOpening(false); };
  async function ask(question: string) {
    const content = question.trim();
    if (!content || pending) return;
    setPending(content); setText(""); setError("");
    let id = current;
    try {
      if (!id) { id = (await api<Chat>("/cosmo-ai/conversations", { body: { mode } })).data.id; wanted.current = id; setCurrent(id); }
      const { data } = await api<{ messages: Msg[] }>(`/cosmo-ai/conversations/${id}/messages`, { body: { content, mode } });
      if (wanted.current === id) setMessages((m) => [...m, ...data.messages]);
    } catch (e) { if (wanted.current === id) { setError(messageOf(e)); setText(content); } } finally { setPending(""); void chats.reload(); void status.reload(); }
  }
  async function remove(c: Chat) {
    if (!window.confirm(`Delete "${c.title}"? This can't be undone.`)) return;
    try { await api(`/cosmo-ai/conversations/${c.id}`, { method: "DELETE" }); if (current === c.id) fresh(); await chats.reload(); } catch (e) { notify(messageOf(e)); }
  }
  return (
    <div className="flush grid h-[calc(100dvh-4rem)] grid-rows-[auto_1fr] lg:grid-cols-[17rem_1fr] lg:grid-rows-1">
      <aside className="flex gap-3 overflow-x-auto tone-grey border-line p-3 max-lg:border-b lg:border-r lg:flex-col lg:overflow-y-auto lg:p-5">
        <Button size="sm" onClick={fresh} disabled={!!pending} className="shrink-0"><Plus size={16} />New chat</Button><Button look={tab === "quiz" ? "quiet" : "plain"} size="sm" onClick={() => setTab("quiz")} className="shrink-0">Practice quiz</Button>
        <ul className="flex gap-1 lg:flex-col">{chats.data?.map((c) => <li key={c.id} className={`group flex shrink-0 items-center rounded-xs font-bold ${c.id === current && tab === "chat" ? "bg-raised" : "hover:bg-surface"}`}><button type="button" disabled={!!pending} onClick={() => open(c.id)} className="max-w-44 flex-1 truncate px-4 py-2 text-left text-sm lg:max-w-none">{c.title}</button><button type="button" aria-label={`Delete ${c.title}`} onClick={() => remove(c)} disabled={!!pending} className="p-2 text-muted hover:text-bad"><Trash2 size={15} /></button></li>)}</ul>
      </aside>
      <section className="flex min-h-0 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3"><h1 className="text-xl">COSMO AI</h1><Choice label="Answer level" value={mode} onChange={setMode} options={MODES} /></div>
        {status.data && !ready && <p role="status" className="border-b border-line bg-surface px-5 py-3 font-bold">COSMO isn&apos;t connected yet. Add an AI key to backend/.env, then restart the backend.</p>}
        {tab === "quiz" ? <Practice ready={ready} mode={mode} onUsed={status.reload} /> : <>
          <div className="min-h-0 flex-1 overflow-y-auto" aria-live="polite"><div className="mx-auto max-w-3xl space-y-5 p-5 sm:p-8">
            {opening ? <Loading /> : !messages.length && !pending && <div className="sm:pt-[4vh]"><h2 className="text-[clamp(2rem,4.4vw,3.2rem)]">What are you curious about?</h2><p className="mt-3 text-lg text-muted">Ask about planets, stars, black holes or space missions.</p><div className="mt-8 border-b border-line sm:mt-10">{IDEAS.map((q) => <button key={q} type="button" disabled={!ready} onClick={() => ask(q)} className="block w-full border-t border-line py-4 text-left text-lg font-bold leading-snug enabled:hover:underline disabled:text-muted sm:text-xl">{q}</button>)}</div></div>}
            {messages.map((m) => m.role === "user" ? <p key={m.id} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-xs bg-ink px-5 py-3 font-bold text-bg">{m.content}</p> : <div key={m.id} className="max-w-[92%] rounded-xs bg-surface px-6 py-5 leading-relaxed"><Answer text={m.content} /></div>)}
            {pending && <><p className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-xs bg-ink px-5 py-3 font-bold text-bg">{pending}</p><Loading label="COSMO is thinking" className="!justify-start" /></>}
            <FormError text={error} /><div ref={end} />
          </div></div>
          <form onSubmit={(e) => { e.preventDefault(); void ask(text); }} className="mx-auto w-full max-w-3xl px-5 pb-4 sm:px-8"><div className="flex items-end gap-2"><textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text); } }} rows={1} maxLength={2000} disabled={!ready} aria-label="Your question" placeholder="Ask COSMO a question" className="field max-h-40 [field-sizing:content]" /><Button type="submit" aria-label="Send" disabled={!ready || !text.trim() || !!pending} className="!px-3.5 !py-3"><Send size={18} /></Button></div>
            <p className="mt-2 text-sm text-muted">COSMO can make mistakes, so check important facts.{status.data && ready && ` ${status.data.remaining} questions left today.`}</p></form></>}
      </section>
    </div>
  );
}
export const Cosmo = () => <MembersOnly title="Meet COSMO" text="Sign in to ask questions and keep your conversations."><Room /></MembersOnly>;
