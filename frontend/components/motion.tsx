"use client";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { restoreCalm, setPaused, useCalm } from "@/lib/calm";

/** Stops the turning planets and other motion, and remembers the choice in this browser. */
export function PauseMotion() {
  const calm = useCalm(), [own, setOwn] = useState(false);
  useEffect(restoreCalm, []);
  useEffect(() => setOwn(document.documentElement.hasAttribute("data-still")), [calm]);
  if (calm && !own) return null;
  return <button type="button" onClick={() => setPaused(!own)} className="inline-flex items-center gap-2 rounded-xs border border-line px-4 py-2 text-sm font-bold transition-colors hover:border-ink">{own ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}{own ? "Play animations" : "Pause animations"}</button>;
}
