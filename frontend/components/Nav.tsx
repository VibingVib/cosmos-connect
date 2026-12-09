"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, ChevronDown, Menu, Search, X } from "lucide-react";
import { api, messageOf, useApi } from "@/lib/api";
import { ago } from "@/lib/format";
import { useSession } from "@/lib/session";
import { Logo } from "./Logo";
import { LinkButton } from "./ui";

const MAIN: [string, string][] = [["/explore", "Explore"], ["/academy", "Academy"], ["/live", "Live data"], ["/missions", "Missions"], ["/community", "Community"], ["/cosmo", "COSMO AI"]];
const MORE: [string, string][] = [["/lab", "Simulation lab"], ["/sky", "Sky calendar"], ["/discover", "Space news"], ["/leaderboard", "Leaderboard"]];

function Dropdown({ label, button, children }: { label: string; button: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1 rounded-xs px-3 py-2 text-[0.94rem] font-bold transition-colors hover:bg-raised">{button}</button>
      {open && <div className="absolute right-0 top-full z-40 mt-2 w-max min-w-48 max-w-[min(22rem,calc(100vw-2rem))] tone-white rounded-xs border border-line p-1.5 shadow-lg shadow-black/25">{children}</div>}
    </div>
  );
}
const item = "block w-full rounded-xs px-4 py-2.5 text-left text-[0.94rem] font-bold transition-colors hover:bg-raised";

function Alerts() {
  const { data, meta, reload } = useApi<{ id: string; text: string; url: string; read: boolean; createdAt: string }[]>("/notifications", 30_000);
  const unread = meta.unread ?? 0;
  return (
    <Dropdown label={unread ? `Notifications, ${unread} unread` : "Notifications"} button={<span className="relative"><Bell size={20} strokeWidth={2.2} aria-hidden />{unread > 0 && <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-bg bg-signal" />}</span>}>
      {!data?.length ? <p className="px-3 py-4 text-sm text-muted">No notifications yet.</p> : (
        <>
          <ul className="max-h-80 overflow-y-auto">{data.map((n) => <li key={n.id}><Link href={n.url || "/dashboard"} className={`${item} text-sm ${n.read ? "text-muted" : ""}`}>{n.text}<span className="block text-xs text-muted">{ago(n.createdAt)}</span></Link></li>)}</ul>
          {unread > 0 && <button type="button" className={`${item} text-sm underline`} onClick={async () => { await api("/notifications/read", { method: "POST" }).catch(() => null); void reload(); }}>Mark all as read</button>}
        </>
      )}
    </Dropdown>
  );
}

export function Nav() {
  const path = usePathname();
  const router = useRouter();
  const { user, ready, setUser, notify } = useSession();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  async function signOut() {
    try { await api("/auth/logout", { method: "POST" }); setUser(null); router.push("/"); } catch (e) { notify(messageOf(e)); }
  }
  const account: [string, string][] = user ? [["/dashboard", "Dashboard"], [`/u/${user.username}`, "Profile"], ["/settings", "Settings"], ...(user.role === "user" ? [] : [["/admin", "Admin"] as [string, string]])] : [];
  return (
    <header className="tone-black sticky top-0 z-30 shadow-[0_1px_0_var(--color-line)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-xs focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">Skip to content</a>
      <div className="wrap flex h-16 items-center gap-2">
        <Link href="/" className="mr-4 shrink-0" aria-label="Cosmos Connect home"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center lg:flex xl:gap-0.5">
          {MAIN.map(([href, text]) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`flex h-16 items-center whitespace-nowrap border-b-2 px-2.5 pt-0.5 text-[0.9rem] font-bold transition-colors xl:px-3.5 xl:text-[0.94rem] ${active(href) ? "border-ink" : "border-transparent text-muted hover:text-ink"}`}>{text}</Link>)}
          <Dropdown label="More pages" button={<>More<ChevronDown size={15} aria-hidden /></>}>{MORE.map(([href, text]) => <Link key={href} href={href} className={item}>{text}</Link>)}</Dropdown>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link href="/search" aria-label="Search" className="rounded-xs p-2.5 transition-colors hover:bg-raised"><Search size={20} strokeWidth={2.2} aria-hidden /></Link>
          {user && <Alerts />}
          {ready && (user ? (
            <div className="hidden lg:block"><Dropdown label="Your account" button={<><span className="grid size-9 place-items-center rounded-full bg-ink font-display font-extrabold text-bg">{user.name.charAt(0).toUpperCase()}</span><ChevronDown size={15} aria-hidden /></>}>
              {account.map(([href, text]) => <Link key={href} href={href} className={item}>{text}</Link>)}<button type="button" onClick={signOut} className={item}>Sign out</button>
            </Dropdown></div>
          ) : <div className="hidden gap-2 sm:flex"><LinkButton look="plain" size="sm" href="/login">Sign in</LinkButton><LinkButton size="sm" href="/register">Join free</LinkButton></div>)}
          <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-xs p-2 lg:hidden">{open ? <X size={26} strokeWidth={2.2} /> : <Menu size={26} strokeWidth={2.2} />}</button>
        </div>
      </div>
      {open && (
        <nav aria-label="Menu" className="tone-black absolute inset-x-0 top-16 h-[calc(100dvh-4rem)] overflow-y-auto px-5 pb-10 pt-4 lg:hidden">
          {[...MAIN, ...MORE, ...account].map(([href, text]) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`block border-b border-line py-3 text-xl font-bold ${active(href) ? "" : "text-muted"}`}>{text}</Link>)}
          {user ? <button type="button" onClick={signOut} className="py-3 text-xl font-bold text-muted">Sign out</button> : <div className="mt-7 grid grid-cols-2 gap-3"><LinkButton look="quiet" href="/login">Sign in</LinkButton><LinkButton href="/register">Join free</LinkButton></div>}
        </nav>
      )}
    </header>
  );
}
