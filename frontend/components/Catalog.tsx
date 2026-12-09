"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useApi } from "@/lib/api";
import { cap } from "@/lib/format";
import type { CourseCard } from "@/lib/types";
import { Choice, Loading, Problem, Progress } from "./ui";

export function Catalog() {
  const { data, error, reload } = useApi<CourseCard[]>("/courses");
  const [level, setLevel] = useState("all");
  if (!data) return error ? <Problem error={error} retry={reload} /> : <Loading label="Loading courses" />;
  return (
    <><Choice label="Level" value={level} onChange={setLevel} options={[["all", "All levels"], ["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]]} />
      <ul className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{data.filter((c) => level === "all" || c.level === level).map((c) => (
        <li key={c.slug} className="reveal"><Link href={`/academy/${c.slug}`} className="group flex h-full flex-col">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xs bg-black"><Image src={c.image} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" /></div>
          <div className="flex flex-1 flex-col pt-5"><h2 className="text-[1.4rem] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{c.title}</h2><p className="mt-2 flex-1 text-muted">{c.summary}</p><p className="mt-4 text-sm font-bold">{cap(c.level)}, {c.lessons} lessons, {c.minutes} min</p>{c.enrolled && <div className="mt-3"><Progress value={(c.done / c.lessons) * 100} label={`${c.title} progress`} /><p className="mt-1.5 text-sm font-bold">{c.completed ? "Completed" : `${c.done} of ${c.lessons} lessons done`}</p></div>}</div>
        </Link></li>))}</ul></>
  );
}
