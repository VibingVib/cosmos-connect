"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, messageOf } from "@/lib/api";
import { useSession } from "@/lib/session";
import { INTERESTS, type User } from "@/lib/types";
import { Button, FormError, Labeled, MembersOnly, PageTitle } from "./ui";

function Form({ user, welcome }: { user: User; welcome: boolean }) {
  const { setUser, notify } = useSession(), router = useRouter();
  const [interests, setInterests] = useState(user.interests), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    try {
      const { data } = await api<User>("/users/me", { method: "PATCH", body: { name: f.get("name"), bio: f.get("bio"), level: f.get("level"), interests } });
      setUser(data); notify("Your settings are saved.");
      if (welcome) router.push("/dashboard");
    } catch (err) { setError(messageOf(err)); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="max-w-xl space-y-8 pb-10">
      <fieldset><legend className="mb-4 text-xl font-extrabold">What interests you?</legend><div className="flex flex-wrap gap-2">
        {Object.entries(INTERESTS).map(([key, name]) => { const on = interests.includes(key); return <button key={key} type="button" aria-pressed={on} onClick={() => setInterests((all) => (all.includes(key) ? all.filter((i) => i !== key) : [...all, key]))} className={`rounded-xs border px-4 py-2.5 font-bold transition-colors ${on ? "border-ink bg-ink text-bg" : "border-muted hover:border-ink"}`}>{name}</button>; })}
      </div></fieldset>
      <Labeled label="How much astronomy do you know?"><select name="level" defaultValue={user.level} className="field"><option value="beginner">I&apos;m just starting</option><option value="intermediate">I know the basics</option><option value="advanced">I&apos;m ready for the maths</option></select></Labeled>
      <Labeled label="Name"><input name="name" className="field" defaultValue={user.name} required minLength={2} maxLength={60} /></Labeled>
      <Labeled label="About you" hint="Shown on your public profile"><textarea name="bio" className="field" rows={3} maxLength={280} defaultValue={user.bio} /></Labeled>
      <FormError text={error} />
      <Button type="submit" busy={busy}>{welcome ? "Continue to dashboard" : "Save changes"}</Button>
    </form>
  );
}
export function Settings() {
  const welcome = useSearchParams().get("welcome") === "1", { user } = useSession();
  return <MembersOnly title="Sign in to change your settings" text="Your interests shape what we recommend."><div className="wrap"><PageTitle title={welcome ? `Welcome, ${user?.name.split(" ")[0]}` : "Settings"} text="Tell us what you like, and we'll suggest where to start." />{user && <Form key={user.id} user={user} welcome={welcome} />}</div></MembersOnly>;
}
