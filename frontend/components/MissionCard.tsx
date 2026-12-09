import Image from "next/image";
import Link from "next/link";
import { date } from "@/lib/format";
import type { Mission } from "@/lib/types";

export const STATUS: Record<Mission["status"], string> = { completed: "Completed", ongoing: "Ongoing", partial: "Partly successful", check: "Check agency for status" };
/** Fills the photo's place with the launch year when we have no photo we're free to use. */
const Year = ({ m }: { m: Mission }) => <div className="tone-black flex h-full items-end p-6"><span aria-hidden="true" className="font-display text-[clamp(4rem,7vw,6rem)] font-extrabold leading-[0.8] tracking-[-0.04em]">{m.launchDate.slice(0, 4)}</span></div>;
export const MissionCard = ({ m }: { m: Mission }) => (
  <Link href={`/missions/${m.slug}`} className="reveal group flex flex-col">
    <div className="relative aspect-[16/10] overflow-hidden rounded-xs bg-black">{m.image ? <Image src={m.image} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" /> : <Year m={m} />}</div>
    <div className="flex flex-1 flex-col pt-5"><h3 className="text-[1.4rem] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{m.name}</h3><p className="mt-2 flex-1 text-muted">{m.summary}</p><p className="mt-4 text-sm font-bold">{m.agency}, launched {date(m.launchDate)}<span className={`block ${m.status === "ongoing" ? "text-good" : m.status === "partial" ? "text-warn" : "text-muted"}`}>{STATUS[m.status]}</span></p></div>
  </Link>
);
