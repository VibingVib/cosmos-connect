"use client";
import { useSyncExternalStore } from "react";

/** True when motion should stop: the device asks for less motion, or the visitor paused it in the footer. */
const KEY = "cosmos-still", QUERY = "(prefers-reduced-motion: reduce)", EVENT = "cosmos-still";
const paused = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export const isCalm = () => document.documentElement.hasAttribute("data-still") || matchMedia(QUERY).matches;
export const restoreCalm = () => { document.documentElement.toggleAttribute("data-still", paused()); window.dispatchEvent(new Event(EVENT)); };
export function setPaused(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* private windows may refuse storage */ }
  document.documentElement.toggleAttribute("data-still", on);
  window.dispatchEvent(new Event(EVENT));
}
export function onCalm(run: () => void) {
  const media = matchMedia(QUERY);
  media.addEventListener("change", run); window.addEventListener(EVENT, run);
  return () => { media.removeEventListener("change", run); window.removeEventListener(EVENT, run); };
}
export const useCalm = () => useSyncExternalStore(onCalm, isCalm, () => false);
