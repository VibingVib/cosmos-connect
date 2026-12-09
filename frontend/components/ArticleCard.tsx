"use client";
import { useState } from "react";
import { date } from "@/lib/format";
import type { Article } from "@/lib/types";
import { SaveButton } from "./ui";

/** NASA's originals can be 30 megapixels, which makes scrolling stutter, so ask for a smaller copy. */
const small = (src: string) => (/^https:\/\/(www|science)\.nasa\.gov\/wp-content\/uploads\/[^?]+$/.test(src) ? `${src}?w=900` : src);

export function ArticleCard({ a }: { a: Article }) {
  const [broken, setBroken] = useState(!a.image?.startsWith("https://"));
  return (
    <article className="reveal flex h-full flex-col">
      {/* News images come from many publishers, so they load directly. */}
      {!broken && <img src={small(a.image)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="aspect-[16/9] w-full rounded-xs bg-surface object-cover" />}
      <div className="flex flex-1 flex-col pt-5">
        <h3 className="text-xl leading-snug"><a href={a.url} target="_blank" rel="noreferrer" className="hover:underline">{a.title}</a></h3>
        <p className="mt-2 line-clamp-3 flex-1 text-muted">{a.summary}</p>
        <div className="mt-4 flex items-center justify-between gap-2"><p className="text-sm font-bold">{a.site}, {date(a.publishedAt)}</p><SaveButton kind="article" refId={a.id} title={a.title} url={a.url} /></div>
      </div>
    </article>
  );
}
