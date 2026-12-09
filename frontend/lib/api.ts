"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiFailure extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export interface Meta { fetchedAt?: string; stale?: boolean; source?: string; page?: number; pages?: number; total?: number; unread?: number; remaining?: number; articlesAvailable?: boolean }

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<{ data: T; meta: Meta }> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method: options.method ?? (options.body === undefined ? "GET" : "POST"), credentials: "same-origin",
      headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiFailure(0, "OFFLINE", "We can't reach Cosmos Connect. Check your connection and try again.");
  }
  const body = await res.json().catch(() => null);
  if (!body) throw new ApiFailure(res.status, "NO_API", "The Cosmos Connect server isn't responding. Please try again shortly.");
  if (!body.success) throw new ApiFailure(res.status, body.error.code, body.error.message);
  return { data: body.data, meta: body.meta ?? {} };
}

export const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

/** Loads a path, keeps old data on screen while refreshing, and ignores answers that arrive out of order. */
export function useApi<T>(path: string | null, refreshMs?: number) {
  const [state, setState] = useState<{ data: T | null; meta: Meta; error: ApiFailure | null; loading: boolean }>({ data: null, meta: {}, error: null, loading: path !== null });
  const turn = useRef(0);
  const reload = useCallback(async () => {
    if (path === null) return;
    const mine = ++turn.current;
    setState((s) => ({ ...s, loading: true }));
    try {
      const { data, meta } = await api<T>(path);
      if (mine === turn.current) setState({ data, meta, error: null, loading: false });
    } catch (e) {
      if (mine === turn.current) setState((s) => ({ ...s, error: e as ApiFailure, loading: false }));
    }
  }, [path]);
  useEffect(() => {
    void reload();
    if (!refreshMs) return () => { turn.current++; };
    const timer = setInterval(() => { if (!document.hidden) void reload(); }, refreshMs);
    return () => { turn.current++; clearInterval(timer); };
  }, [reload, refreshMs]);
  const setData = useCallback((fn: (d: T) => T) => setState((s) => (s.data === null ? s : { ...s, data: fn(s.data) })), []);
  return { ...state, reload, setData };
}
