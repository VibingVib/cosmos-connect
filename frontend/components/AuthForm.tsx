"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, messageOf } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { User } from "@/lib/types";
import { Button, FormError, Labeled } from "./ui";

/** Only paths on this site are allowed, so a link can't send people elsewhere after signing in. */
const safe = (next: string | null) => (next && /^\/(?![\\/])/.test(next) ? next : null);

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams(), router = useRouter(), { setUser } = useSession();
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const next = safe(params.get("next")), joining = mode === "register";
  const other = `${joining ? "/login" : "/register"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const { data } = await api<User>(`/auth/${mode}`, { body: Object.fromEntries(new FormData(e.currentTarget)) });
      setUser(data);
      router.replace(next ?? (joining ? "/settings?welcome=1" : "/dashboard"));
    } catch (err) { setError(messageOf(err)); setBusy(false); }
  }
  return (
    <div className="flush grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <div className="tone-black relative isolate hidden overflow-hidden lg:block"><Image src="/images/nasa/hubble.jpg" alt="The Hubble Space Telescope above Earth" fill preload sizes="50vw" className="-z-10 object-cover object-[62%_50%] grayscale" /></div>
      <div className="wrap flex max-w-md flex-col justify-center py-14">
        <h1 className="text-[clamp(2.1rem,4vw,3.2rem)]">{joining ? "Start exploring" : "Welcome back"}</h1>
        <p className="mt-3 text-lg text-muted">{joining ? "Save your progress, earn badges and join the community." : "Pick up where you left off."}</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          {joining && <><Labeled label="Name"><input className="field" name="name" autoComplete="name" required minLength={2} maxLength={60} /></Labeled><Labeled label="Username" hint="3 to 20 letters, numbers or underscores"><input className="field" name="username" autoComplete="username" autoCapitalize="none" required pattern="[A-Za-z0-9_]{3,20}" /></Labeled></>}
          <Labeled label="Email"><input className="field" name="email" type="email" autoComplete="email" required /></Labeled>
          <Labeled label="Password" hint={joining ? "At least 8 characters" : undefined}><input className="field" name="password" type="password" autoComplete={joining ? "new-password" : "current-password"} required minLength={joining ? 8 : 1} /></Labeled>
          <FormError text={error} />
          <Button type="submit" size="lg" busy={busy} className="w-full">{joining ? "Create account" : "Sign in"}</Button>
        </form>
        <p className="mt-6 text-muted">{joining ? "Already have an account?" : "New here?"} <Link href={other} className="link">{joining ? "Sign in" : "Create an account"}</Link></p>
      </div>
    </div>
  );
}
