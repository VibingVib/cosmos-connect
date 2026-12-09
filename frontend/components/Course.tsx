"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { api, messageOf, useApi } from "@/lib/api";
import { cap } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { Reward } from "@/lib/types";
import { Quiz, type Marked, type Question } from "./Quiz";
import { Button, LinkButton, Loading, PageTitle, Panel, Problem, SignInPrompt } from "./ui";

interface Lesson { id: string; title: string; minutes: number; body: string[]; keyIdea: string; source: { label: string; url: string } }
interface Data { slug: string; title: string; level: string; summary: string; lessons: Lesson[]; quiz: { id: string; passMark: number; questions: Question[] } | null; enrollment: { completedLessons: string[]; completedAt: string | null; certificateId: string | null } | null; bestScore: number | null }

export function Course({ slug }: { slug: string }) {
  const { user, ready, notify, celebrate } = useSession();
  const { data, error, reload } = useApi<Data>(ready ? `/courses/${slug}?for=${user?.id ?? "guest"}` : null);
  const [step, setStep] = useState(0), [busy, setBusy] = useState(false), [round, setRound] = useState(0);
  const [result, setResult] = useState<{ score: number; passed: boolean; passMark: number; results: Marked[] } | null>(null);
  const placed = useRef(false), top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!data || placed.current) return;
    placed.current = true;
    const first = data.lessons.findIndex((l) => !data.enrollment?.completedLessons.includes(l.id));
    setStep(first < 0 ? data.lessons.length : first);
  }, [data]);
  if (!data) return <div className="wrap py-20">{error ? <Problem error={error} retry={reload} /> : <Loading label="Loading course" className="" />}</div>;
  const done = new Set(data.enrollment?.completedLessons), lesson = data.lessons[step], certificate = data.enrollment?.certificateId;
  const go = (i: number) => { setStep(i); top.current?.scrollIntoView({ block: "start" }); };
  async function complete(l: Lesson) {
    if (!user) return go(step + 1);
    setBusy(true);
    try { const { data: r } = await api<Reward>(`/lessons/${l.id}/complete`, { method: "POST" }); celebrate(r); await reload(); go(step + 1); } catch (e) { notify(messageOf(e)); } finally { setBusy(false); }
  }
  async function submit(answers: number[]) {
    setBusy(true);
    try { const { data: r } = await api<{ score: number; passed: boolean; passMark: number; results: Marked[]; reward: Reward }>(`/quizzes/${data!.quiz!.id}/attempts`, { body: { answers } }); setResult(r); celebrate(r.reward); await reload(); top.current?.scrollIntoView({ block: "start" }); } catch (e) { notify(messageOf(e)); } finally { setBusy(false); }
  }
  return (
    <div className="wrap"><PageTitle title={data.title} text={data.summary}>{certificate ? <LinkButton href={`/certificates/${certificate}`}>View certificate</LinkButton> : null}</PageTitle>
      <div ref={top} className="grid scroll-mt-24 items-start gap-10 lg:grid-cols-[18rem_1fr] lg:gap-16">
        <nav aria-label="Course contents" className="lg:sticky lg:top-24"><p className="mb-3 font-bold text-muted">{cap(data.level)} course</p>
          <ol className="space-y-1">{[...data.lessons.map((l) => ({ title: l.title, note: `${l.minutes} min`, ok: done.has(l.id) })), { title: "Course quiz", note: data.bestScore === null ? `${data.quiz?.questions.length} questions` : `Best score ${data.bestScore}%`, ok: (data.bestScore ?? 0) >= (data.quiz?.passMark ?? 70) }].map((s, i) => (
            <li key={s.title}><button type="button" aria-current={i === step ? "step" : undefined} onClick={() => go(i)} className={`flex w-full items-center gap-3 rounded-xs px-3 py-3 text-left font-bold leading-snug transition-colors ${i === step ? "bg-raised" : "hover:bg-surface"}`}><span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${s.ok ? "bg-ink text-bg" : i === step ? "border-2 border-ink" : "border border-muted"}`}>{s.ok ? <Check size={18} strokeWidth={3} aria-label="Done" /> : i + 1}</span><span>{s.title}<span className="block text-sm font-medium text-muted">{s.note}</span></span></button></li>))}</ol></nav>
        <Panel>
          {lesson ? <article className="max-w-[65ch]"><h2 className="text-[clamp(1.7rem,3vw,2.4rem)]">{lesson.title}</h2><div className="mt-6 space-y-5 text-lg leading-relaxed">{lesson.body.map((p) => <p key={p}>{p}</p>)}</div>
            <p className="mt-9 border-y-2 border-ink py-6 text-xl font-extrabold leading-snug">{lesson.keyIdea}</p>
            <p className="mt-6 text-muted">Read more: <a href={lesson.source.url} target="_blank" rel="noreferrer" className="link">{lesson.source.label}</a></p>
            <div className="mt-8 flex flex-wrap items-center gap-4"><Button busy={busy} onClick={() => (done.has(lesson.id) ? go(step + 1) : complete(lesson))}>{done.has(lesson.id) || !user ? "Next" : "Finish lesson"}</Button>{!user && <p className="text-sm text-muted"><Link href={`/register?next=/academy/${slug}`} className="link">Join free</Link> to save your progress.</p>}</div>
          </article> : !user ? <SignInPrompt title="Ready for the quiz?" text="Sign in so we can save your score and award your certificate." /> : data.quiz && <div className="max-w-[65ch]"><h2 className="text-[clamp(1.7rem,3vw,2.4rem)]">Course quiz</h2>
            {result ? <div className={`mb-9 mt-5 rounded-xs p-6 ${result.passed ? "tone-black" : "tone-grey"}`} role="status"><p className="font-display text-6xl font-extrabold tracking-[-0.03em]">{result.score}%</p><p className="mt-1">{result.passed ? (certificate ? "You passed and completed the course." : "You passed. Finish the remaining lessons to earn your certificate.") : `You need ${result.passMark}% to pass. Review the answers below and try again.`}</p><div className="mt-4 flex flex-wrap gap-3">{certificate && <LinkButton size="sm" href={`/certificates/${certificate}`}>View certificate</LinkButton>}<Button look="quiet" size="sm" onClick={() => { setResult(null); setRound(round + 1); }}>Try again</Button></div></div> : <p className="mb-8 mt-3 text-muted">Score {data.quiz.passMark}% or more to pass. You can try as often as you like.</p>}
            <Quiz key={round} questions={data.quiz.questions} results={result?.results ?? null} busy={busy} onSubmit={submit} /></div>}
        </Panel>
      </div>
    </div>
  );
}
