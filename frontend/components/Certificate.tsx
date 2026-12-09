"use client";
import { useApi } from "@/lib/api";
import { date } from "@/lib/format";
import { Logo } from "./Logo";
import { Button, Loading, Problem } from "./ui";

export function Certificate({ id }: { id: string }) {
  const { data, error } = useApi<{ id: string; name: string; course: string; level: string; completedAt: string }>(`/courses/certificates/${encodeURIComponent(id)}`);
  if (!data) return <div className="wrap py-20">{error ? <Problem error={error} /> : <Loading />}</div>;
  return (
    <div className="wrap max-w-4xl py-12">
      <div className="tone-white border-2 border-ink p-2 [print-color-adjust:exact]"><div className="border border-ink px-5 py-14 text-center sm:px-16 sm:py-20">
        <Logo size={46} /><h1 className="mt-14 text-xl sm:text-2xl">Certificate of completion</h1><p className="mt-8 text-lg text-muted">This certifies that</p><p className="mt-3 font-display text-[clamp(1.9rem,6vw,3.6rem)] font-extrabold leading-[1.05] tracking-[-0.03em] [overflow-wrap:anywhere]">{data.name}</p><p className="mt-5 text-lg text-muted">completed the {data.level} course</p><p className="mt-3 text-2xl font-extrabold sm:text-3xl">{data.course}</p>
        <div className="mx-auto mt-14 flex max-w-lg flex-wrap justify-between gap-x-8 gap-y-2 border-t border-ink pt-4 text-sm"><p>{date(data.completedAt, { day: "numeric", month: "long", year: "numeric" })}</p><p>Certificate {data.id}</p></div>
      </div></div>
      <div className="no-print mt-6 flex justify-center"><Button onClick={() => window.print()}>Print or save as PDF</Button></div>
    </div>
  );
}
