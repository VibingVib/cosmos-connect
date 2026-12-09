"use client";
import { useState } from "react";
import { api, messageOf, useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Reward } from "@/lib/types";
import { Loading, Panel, Problem } from "./ui";

export function DailyChallenge() {
  const { data, error, reload } = useApi<{ text: string; options: string[]; xp: number; done: boolean }>("/quizzes/daily");
  const { celebrate, notify } = useSession();
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<{ correct: boolean; answer: number; explanation: string } | null>(null);
  async function answer(i: number) {
    setPicked(i);
    try {
      const { data: r } = await api<{ correct: boolean; answer: number; explanation: string; reward: Reward }>("/quizzes/daily", { body: { answer: i } });
      setResult(r); celebrate(r.reward);
    } catch (e) { notify(messageOf(e)); setPicked(null); void reload(); }
  }
  return (
    <Panel tone="grey"><h2 className="text-2xl">Daily challenge</h2>
      {!data ? error ? <div className="mt-4"><Problem error={error} retry={reload} /></div> : <Loading className="py-8" /> : data.done && !result ? <p className="mt-3 text-lg font-bold">Done for today. A new question arrives at midnight.</p> : <>
        <p className="mt-3 text-lg font-extrabold leading-snug">{data.text}</p>
        <div className="mt-4 grid gap-2">{data.options.map((o, i) => <button key={o} type="button" disabled={picked !== null} onClick={() => answer(i)} className={`rounded-xs border px-4 py-2.5 text-left font-bold transition-colors ${result?.answer === i ? "border-good bg-good font-extrabold text-white" : result && picked === i ? "border-bad bg-bad text-white" : "border-line bg-white enabled:hover:border-ink"}`}>{o}</button>)}</div>
        <p className="mt-4 font-bold" aria-live="polite">{result ? `${result.correct ? "Correct." : "Not this time."} ${result.explanation}` : `One try. A correct answer earns ${data.xp} XP.`}</p>
      </>}
    </Panel>
  );
}
