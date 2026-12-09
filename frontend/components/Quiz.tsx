"use client";
import { useState } from "react";
import { Button } from "./ui";

export interface Question { text: string; options: string[] }
export interface Marked { correct: boolean; answer: number; explanation: string }
/** Shared by course quizzes and COSMO practice quizzes. */
export function Quiz({ questions, results, busy, onSubmit }: { questions: Question[]; results: Marked[] | null; busy?: boolean; onSubmit: (answers: number[]) => void }) {
  const [answers, setAnswers] = useState<number[]>(() => questions.map(() => -1));
  const left = answers.filter((a) => a < 0).length;
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(answers); }} className="space-y-9">
      {questions.map((q, i) => { const r = results?.[i]; return (
        <fieldset key={q.text} disabled={!!results}><legend className="mb-4 text-xl font-extrabold leading-snug">{i + 1}. {q.text}</legend>
          <div className="grid gap-2">{q.options.map((o, j) => <label key={o} className={`flex items-center gap-3 rounded-xs border px-5 py-3 font-bold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-ink ${r?.answer === j ? "border-good bg-good/10 font-extrabold" : r && answers[i] === j ? "border-bad bg-bad/10" : answers[i] === j ? "border-ink bg-surface" : "border-line"} ${results ? "" : "cursor-pointer hover:border-ink"}`}><input type="radio" name={`q${i}`} checked={answers[i] === j} onChange={() => setAnswers(answers.map((a, k) => (k === i ? j : a)))} className="size-5 accent-ink" />{o}</label>)}</div>
          {r && <p className="mt-3 text-muted"><span className={`font-extrabold ${r.correct ? "text-good" : "text-bad"}`}>{r.correct ? "Correct." : "Not quite."}</span> {r.explanation}</p>}
        </fieldset>); })}
      {!results && <Button type="submit" busy={busy} disabled={left > 0}>{left ? `${left} left to answer` : "Check answers"}</Button>}
    </form>
  );
}
