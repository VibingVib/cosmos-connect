"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApi } from "@/lib/api";
import { Button, Empty, Loading, PageTitle, Problem } from "./ui";

type Hit = { title: string; text: string; url: string };
const GROUPS: [string, string][] = [["objects", "Planets and objects"], ["courses", "Courses"], ["missions", "Missions"], ["articles", "News"], ["posts", "Community posts"], ["people", "People"]];
export function SearchPage() {
  const q = (useSearchParams().get("q") ?? "").trim(), router = useRouter();
  const { data, meta, error, loading, reload } = useApi<Record<string, Hit[]>>(q.length > 1 ? `/search?q=${encodeURIComponent(q.slice(0, 80))}` : null);
  const groups = data ? GROUPS.filter(([k]) => data[k]?.length) : [];
  return (
    <div className="wrap"><PageTitle title="Search the cosmos"><form className="flex w-full max-w-xl gap-2" onSubmit={(e) => { e.preventDefault(); router.replace(`/search?q=${encodeURIComponent(String(new FormData(e.currentTarget).get("q")).trim())}`); }}><input key={q} type="search" name="q" defaultValue={q} required minLength={2} maxLength={80} autoFocus aria-label="Search" placeholder="Try Mars, black holes or Chandrayaan" className="field tone-white text-lg" /><Button type="submit">Search</Button></form></PageTitle>
      <div className="max-w-4xl space-y-12" aria-live="polite">{q.length > 1 && (loading ? <Loading label="Searching" /> : error ? <Problem error={error} retry={reload} /> : data && (groups.length ? groups.map(([k, name]) => <section key={k}><h2 className="text-2xl">{name}</h2><ul className="mt-4 border-b border-line">{data[k]!.map((h) => <li key={h.url}>{h.url.startsWith("/") ? <Link href={h.url} className="block border-t border-line py-4 hover:underline"><span className="text-xl font-extrabold">{h.title}</span><span className="block text-muted">{h.text}</span></Link> : <a href={h.url} target="_blank" rel="noreferrer" className="block border-t border-line py-4 hover:underline"><span className="text-xl font-extrabold">{h.title}</span><span className="block text-muted">{h.text}</span></a>}</li>)}</ul></section>) : <Empty title={`Nothing found for "${q}"`} text="Check the spelling or try a broader word." />))}{data && meta.articlesAvailable === false && <p className="text-sm text-warn">News results aren&apos;t available right now.</p>}</div></div>
  );
}
