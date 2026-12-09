"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { api } from "./api";
import { useCalm } from "./calm";
import type { Reward, User } from "./types";

interface Session { user: User | null; ready: boolean; setUser: (u: User | null) => void; refresh: () => Promise<void>; notify: (text: string) => void; celebrate: (r: Reward) => void }
const Context = createContext<Session | null>(null);
export function useSession() {
  const s = useContext(Context);
  if (!s) throw new Error("useSession needs SessionProvider");
  return s;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const calm = useCalm();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const refresh = useCallback(async () => {
    try { setUser((await api<User | null>("/auth/me")).data); } catch { /* pages show their own connection errors */ } finally { setReady(true); }
  }, []);
  const notify = useCallback((text: string) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), text });
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);
  const celebrate = useCallback((r: Reward) => {
    if (!r.xp && !r.badges.length) return;
    notify([r.xp ? `+${r.xp} XP` : "", r.badges.length ? `New badge: ${r.badges.join(", ")}` : ""].filter(Boolean).join(". "));
    void refresh();
  }, [notify, refresh]);
  useEffect(() => { void refresh(); return () => clearTimeout(timer.current); }, [refresh]);
  const value = useMemo(() => ({ user, ready, setUser, refresh, notify, celebrate }), [user, ready, refresh, notify, celebrate]);
  return (
    <Context.Provider value={value}><MotionConfig reducedMotion={calm ? "always" : "user"}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex justify-center">
        <AnimatePresence>
          {toast && (
            <motion.p key={toast.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="tone-black rounded-xs border border-line px-6 py-4 text-center font-bold">{toast.text}</motion.p>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig></Context.Provider>
  );
}
