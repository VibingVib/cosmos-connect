"use client";
import { useState, type FormEvent } from "react";
import { useApi } from "@/lib/api";
import type { Article } from "@/lib/types";
import { ArticleCard } from "./ArticleCard";
import { Button, Choice, Empty, Loading, Problem, Stamp } from "./ui";

const TOPICS: [string, string][] = [["", "Latest"], ["telescope", "Telescopes"], ["galaxy", "Galaxies"], ["exoplanet", "Exoplanets"], ["Mars", "Mars"], ["Moon", "Moon"], ["ISRO", "ISRO"]];
export function Discover() {
  const [q, setQ] = useState(""), [page, setPage] = useState(1);
  const { data, meta, error, loading, reload } = useApi<{ articles: Article[]; pages: number }>(`/space-data/news?page=${page}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  const search = (v: string) => { setQ(v); setPage(1); };
  return (
    <><div className="flex flex-wrap items-center gap-3"><Choice label="Topic" value={q} onChange={search} options={TOPICS} /><form className="flex w-full gap-2 sm:w-auto" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); search(String(new FormData(e.currentTarget).get("q")).trim()); }}><input type="search" name="q" aria-label="Search news" placeholder="Search news" maxLength={80} className="field !py-1.5 text-sm" /><Button type="submit" look="quiet" size="sm">Search</Button></form></div>
      <div className={`mt-8 transition-opacity ${loading && data ? "opacity-50" : ""}`} aria-busy={loading}>
        {error ? <Problem error={error} retry={reload} /> : !data ? <Loading label="Loading news" /> : data.articles.length ? <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{data.articles.map((a) => <ArticleCard key={a.id} a={a} />)}</div> : <Empty title="No stories found" text="Try a shorter or different search." />}
      </div>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4"><div><Stamp meta={meta} /><p className="text-sm text-muted">Headlines link to the original publisher.</p></div>{data && data.pages > 1 && <div className="flex items-center gap-3"><Button look="quiet" size="sm" disabled={page === 1 || loading} onClick={() => setPage(page - 1)}>Newer</Button><span className="text-sm text-muted">Page {page}</span><Button look="quiet" size="sm" disabled={page >= Math.min(500, data.pages) || loading} onClick={() => setPage(page + 1)}>Older</Button></div>}</div></>
  );
}
