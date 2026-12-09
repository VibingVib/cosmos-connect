"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Bookmark, LoaderCircle } from "lucide-react";
import { api, messageOf, type ApiFailure, type Meta } from "@/lib/api";
import { useSession } from "@/lib/session";
import { ago } from "@/lib/format";
import { photoFor } from "@/lib/photos";

const LOOK = {
  primary: "bg-(--btn) text-(--btn-ink) hover:bg-(--btn-hover)",
  quiet: "border border-ink text-ink hover:bg-ink hover:text-bg",
  plain: "text-ink hover:bg-raised",
  danger: "border border-bad text-bad hover:bg-bad hover:text-bg",
};
const SIZE = { md: "px-6 py-3", sm: "px-4 py-2 text-sm", lg: "px-7 py-4 text-lg" };
type Look = { look?: keyof typeof LOOK; size?: keyof typeof SIZE; className?: string };
const style = ({ look = "primary", size = "md", className = "" }: Look) => `inline-flex items-center justify-center gap-2 rounded-xs font-bold whitespace-nowrap transition-colors disabled:opacity-50 ${LOOK[look]} ${SIZE[size]} ${className}`;

export function Button({ look, size, className, busy, children, disabled, ...rest }: Look & { busy?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} disabled={disabled || busy} className={style({ look, size, className })}>{busy && <LoaderCircle size={17} className="animate-spin" aria-hidden />}{children}</button>;
}
export function LinkButton({ href, children, ...look }: Look & { href: string; children: ReactNode }) {
  return href.startsWith("http") ? <a href={href} target="_blank" rel="noreferrer" className={style(look)}>{children}</a> : <Link href={href} className={style(look)}>{children}</Link>;
}

/** The black band at the top of a page. The photo belongs to the section, unless the page brings its own. */
export function PageTitle({ title, text, photo, children }: { title: string; text?: string; photo?: string; children?: ReactNode }) {
  const own = photoFor(usePathname());
  return (
    <div className="tone-black bleed relative isolate mb-12 flex items-end py-12 sm:mb-16 md:min-h-[25rem] md:py-14">
      <div aria-hidden="true" className="absolute inset-y-0 left-1/2 -z-10 hidden w-[50vw] [mask-image:linear-gradient(to_right,transparent,#000_40%)] md:block"><Image src={photo ?? own.src} alt="" fill preload sizes="50vw" className={`object-cover ${photo ? "" : "grayscale"}`} style={{ objectPosition: photo ? "50% 50%" : own.position }} /></div>
      <div className="md:max-w-[56%]"><h1 className="text-[clamp(2.1rem,4.6vw,3.9rem)] leading-[1.02]">{title}</h1>{text && <p className="mt-5 max-w-xl text-lg font-bold sm:text-xl">{text}</p>}{children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}</div>
    </div>
  );
}
export type Tone = "black" | "grey";
/** A part of a page under a black rule, or a filled block when it has a tone. */
export const Panel = ({ children, className = "", tone }: { children: ReactNode; className?: string; tone?: Tone }) => <section className={`min-w-0 ${tone ? `tone-${tone} rounded-xs p-5 sm:p-8` : "border-t-2 border-ink pt-5"} ${className}`}>{children}</section>;

/** Headline numbers in a row. */
export const Tiles = ({ items }: { items: [label: string, value: string][] }) => <dl className="grid grid-cols-2 gap-x-6 gap-y-9 sm:gap-x-8 lg:grid-cols-4">{items.map(([k, v]) => <div key={k} className="flex flex-col justify-between gap-3 border-t-2 border-ink pt-4"><dt className="font-bold leading-tight">{k}</dt><dd className="font-display text-[clamp(1.8rem,3.4vw,2.9rem)] font-extrabold leading-none tracking-[-0.03em]">{v}</dd></div>)}</dl>;

export const Loading = ({ label = "Loading", className = "py-16" }: { label?: string; className?: string }) => (
  <div role="status" className={`flex items-center justify-center gap-3 font-bold text-muted ${className}`}><svg viewBox="0 0 40 40" className="size-8" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="var(--color-line)" strokeWidth="2" /><g className="orbit"><circle cx="35" cy="20" r="4" fill="var(--color-ink)" /></g></svg>{label}</div>
);
export const Empty = ({ title, text, children }: { title: string; text: string; children?: ReactNode }) => (
  <div className="tone-grey rounded-xs px-6 py-12 sm:px-10"><h2 className="text-2xl">{title}</h2><p className="mt-2 max-w-md text-muted">{text}</p>{children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}</div>
);
export const Problem = ({ error, retry }: { error: ApiFailure | Error; retry?: () => void }) => (
  <div role="alert" className="rounded-xs border border-bad px-6 py-8 text-center"><p className="font-bold">{error.message}</p>{retry && <Button look="quiet" size="sm" className="mt-4" onClick={retry}>Try again</Button>}</div>
);
export const FormError = ({ text }: { text: string }) => (text ? <p role="alert" className="rounded-xs border border-bad px-4 py-2.5 text-sm font-bold text-bad">{text}</p> : null);

/** Says where live data came from and how old it is. */
export function Stamp({ meta }: { meta: Meta }) {
  if (!meta.fetchedAt) return null;
  return <p className="text-sm text-muted">{meta.stale && <span className="text-warn">Source not responding. Showing the last copy. </span>}{meta.source}, updated {ago(meta.fetchedAt)}</p>;
}

export function Choice<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`rounded-xs px-4 py-2 text-sm font-bold transition-colors ${v === value ? "bg-ink text-bg" : "bg-surface text-ink hover:bg-raised"}`}>{text}</button>)}
    </div>
  );
}

export function Labeled({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block font-bold">{label}</span>{children}{hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}</label>;
}

export function Progress({ value, label }: { value: number; label: string }) {
  return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 bg-raised"><div className="h-full bg-ink transition-[width] duration-500" style={{ width: `${value}%` }} /></div>;
}

export function SignInPrompt({ title, text }: { title: string; text: string }) {
  const path = usePathname(), next = encodeURIComponent(path), { src, position } = photoFor(path);
  return (
    <div className="tone-black relative isolate overflow-hidden rounded-xs px-6 py-16 sm:px-12 sm:py-24">
      <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 [mask-image:linear-gradient(to_right,transparent,#000_45%)] md:block"><Image src={src} alt="" fill sizes="40vw" className="object-cover grayscale" style={{ objectPosition: position }} /></div>
      <div className="md:max-w-[52%]"><h2 className="text-3xl sm:text-5xl">{title}</h2><p className="mt-4 max-w-md text-lg">{text}</p><div className="mt-8 flex flex-wrap gap-3"><LinkButton href={`/register?next=${next}`}>Create an account</LinkButton><LinkButton look="quiet" href={`/login?next=${next}`}>Sign in</LinkButton></div></div>
    </div>
  );
}
/** Shows its children only to signed-in people. The server checks this as well. */
export function MembersOnly({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  const { user, ready } = useSession();
  if (!ready) return <Loading />;
  return user ? <>{children}</> : <div className="wrap pt-12"><SignInPrompt title={title} text={text} /></div>;
}

export function SaveButton({ kind, refId, title, url, initial = false, look = "plain" }: { kind: "article" | "object" | "mission" | "post" | "course"; refId: string; title: string; url: string; initial?: boolean; look?: Look["look"] }) {
  const { user, notify } = useSession();
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    if (!user) return notify("Sign in to save things.");
    setBusy(true);
    try {
      const { data } = await api<{ saved: boolean }>("/bookmarks", { body: { kind, refId, title: title.slice(0, 300), url } });
      setSaved(data.saved);
      notify(data.saved ? "Saved to your dashboard." : "Removed from saved.");
    } catch (e) { notify(messageOf(e)); } finally { setBusy(false); }
  }
  return <Button look={look} size="sm" onClick={toggle} disabled={busy} aria-pressed={saved} aria-label={`${saved ? "Remove" : "Save"} ${title}`}><Bookmark size={16} fill={saved ? "currentColor" : "none"} aria-hidden />{saved ? "Saved" : "Save"}</Button>;
}
