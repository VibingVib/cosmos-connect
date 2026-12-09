"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useCalm } from "@/lib/calm";
import { num } from "@/lib/format";
import { Globe } from "./Globe";
import { LinkButton } from "./ui";

interface World { slug: string; name: string; color: string; km: number; light: string; text: string; size: number; globe: { gain?: number; vivid?: number; tint?: string; tilt?: number; lean?: number; rings?: boolean; seconds: number } }
/** Average distances from Earth. Light times are those distances divided by the speed of light. */
const WORLDS: World[] = [
  { slug: "earth", name: "Earth", color: "#1B6FE0", km: 0, light: "You are here. Keep scrolling to leave.", text: "The only place we know of with life, and where every journey starts.", size: 1, globe: { seconds: 48, gain: 1.4, vivid: 1.2, tilt: -0.41 } },
  { slug: "moon", name: "Moon", color: "#C9C4BC", km: 384_400, light: "Light gets there in 1.3 seconds.", text: "Twelve people have walked on it. Their footprints are still there.", size: 0.86, globe: { seconds: 60, gain: 1.4, vivid: 1 } },
  { slug: "mars", name: "Mars", color: "#E8691B", km: 225e6, light: "Light gets there in about 12 minutes.", text: "A cold desert where rivers once flowed, with the tallest volcano we know of.", size: 0.94, globe: { seconds: 48, gain: 1.2, vivid: 1.2, tint: "1.04 .86 .72" } },
  { slug: "jupiter", name: "Jupiter", color: "#D9A06B", km: 785e6, light: "Light gets there in about 44 minutes.", text: "Its Great Red Spot is a storm wider than Earth.", size: 1.1, globe: { seconds: 34, gain: 1.35, vivid: 1, tilt: -0.1 } },
  { slug: "saturn", name: "Saturn", color: "#E7C27D", km: 1.44e9, light: "Light gets there in about 80 minutes.", text: "Its rings are mostly water ice, in pieces from dust grains to mountains.", size: 0.6, globe: { seconds: 36, gain: 1.2, vivid: 0.8, rings: true, tilt: 0.38, lean: 0.36 } },
  { slug: "neptune", name: "Neptune", color: "#2F62E8", km: 4.5e9, light: "Light gets there in just over 4 hours.", text: "The windiest planet. Gusts pass 2,000 km/h.", size: 0.9, globe: { seconds: 42, gain: 1.2, vivid: 1.2, tilt: -0.5 } },
];
const mapOf = (w: World) => (w.slug === "moon" ? "moon-map" : w.slug);
const LAST = WORLDS.length - 1, clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Turns steady scrolling into a pause at each world and a quick flight between them. */
const hold = (v: number) => { const i = Math.floor(v), t = clamp((v - i - 0.22) / 0.56); return i + t * t * (3 - 2 * t); };
const far = (at: number) => { const i = Math.min(LAST - 1, Math.floor(at)), a = Math.log(Math.max(1, WORLDS[i]!.km)), b = Math.log(WORLDS[i + 1]!.km); return at <= 0 ? 0 : Math.exp(a + (b - a) * (at - i)); };
const km = (v: number) => v < 1e6 ? `${num(v)} km` : v < 1e9 ? `${Math.round(v / 1e6)} million km` : `${(v / 1e9).toFixed(1)} billion km`;

const SPOT = "absolute left-1/2 top-[71%] w-[min(70vw,40svh)] -translate-x-1/2 -translate-y-1/2 lg:left-[75%] lg:top-1/2 lg:w-[min(43vw,70svh)]";
/** Each world starts small and high up, grows as you reach it, then drops away behind you. */
function Pass({ i, at }: { i: number; at: MotionValue<number> }) {
  const w = WORLDS[i]!, y = useTransform(at, (v) => `${(v < i ? -115 : 150) * Math.abs(v - i) ** 1.3}svh`.replace("svh", "vh"));
  const scale = useTransform(at, (v) => w.size * (v < i ? Math.max(0.05, 1 - (i - v) * 0.9) : 1 + (v - i) * 0.7)), visibility = useTransform(at, (v) => (Math.abs(v - i) < 1 ? "visible" : "hidden"));
  return <div className={SPOT}><motion.div style={{ y, scale, visibility }}><Globe map={mapOf(w)} color={w.color} label={w.name} {...w.globe} className="w-full" /></motion.div></div>;
}
function Flight() {
  const tall = useRef<HTMLElement>(null), dial = useRef<HTMLSpanElement>(null), [here, setHere] = useState(0);
  const { scrollYProgress, scrollY } = useScroll({ target: tall, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 130, damping: 26, mass: 0.5 }), at = useTransform(smooth, (v) => hold(clamp(v) * LAST));
  useMotionValueEvent(at, "change", (v) => { setHere(Math.round(v)); if (dial.current) dial.current.textContent = km(far(v)); });
  const go = (i: number) => { const el = tall.current!; scrollTo({ top: el.getBoundingClientRect().top + scrollY.get() + ((el.offsetHeight - innerHeight) * i) / LAST, behavior: "smooth" }); };
  const w = WORLDS[here]!;
  return (
    <section ref={tall} aria-label="Fly from Earth to Neptune" className="relative" style={{ height: `${LAST * 70 + 100}vh` }}>
      <div className="sticky top-16 h-[calc(100svh-4rem)] overflow-hidden">
        {WORLDS.map((x, i) => <Pass key={x.slug} i={i} at={at} />)}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-44 bg-linear-to-t from-black/90 via-black/75 via-60% to-transparent" />
        <div className="wrap relative flex h-full flex-col justify-between py-7 sm:py-10">
          <div className="flex flex-1 flex-col lg:max-w-[46%] lg:justify-center">
            <p className="text-lg font-bold tabular-nums sm:text-2xl"><span ref={dial} aria-hidden="true">0 km</span><span aria-hidden="true"> from Earth</span><span className="sr-only">{km(w.km)} from Earth</span></p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={w.slug} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.3 }}>
                <h2 className="mt-2 text-[clamp(3.2rem,15vw,5.5rem)] leading-[0.98] tracking-[-0.04em] whitespace-nowrap lg:text-[clamp(4rem,7.3vw,7.4rem)]">{w.name}</h2>
                <p className="mt-3 text-lg font-bold sm:text-2xl lg:mt-5">{w.light}</p><p className="mt-1.5 max-w-md text-base sm:text-xl">{w.text}</p>
                <LinkButton href={`/explore?object=${w.slug}`} className="mt-5 lg:mt-8">Visit {w.slug === "moon" ? "the Moon" : w.name} in 3D</LinkButton>
              </motion.div>
            </AnimatePresence>
          </div>
          <nav aria-label="Worlds on this flight" className="relative"><div className="flex border-t border-line">{WORLDS.map((x, i) => <button key={x.slug} type="button" onClick={() => go(i)} aria-current={i === here ? "step" : undefined} className={`-mt-px flex-1 border-t-2 pt-3 text-left text-[clamp(0.68rem,3vw,0.8rem)] font-bold transition-colors sm:text-base ${i === here ? "border-ink" : "border-transparent text-ink/85 hover:text-ink"}`}>{x.name}</button>)}</div><p className="mt-3 text-sm">Sizes aren&apos;t to scale.</p></nav>
        </div>
      </div>
    </section>
  );
}

/** The same worlds in a plain grid, for anyone who has asked for less motion. */
const Grid = () => (
  <section className="py-20 sm:py-28"><div className="wrap"><h2 className="text-[clamp(1.9rem,4vw,3.25rem)]">Pick a world to visit</h2>
    <ul className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{WORLDS.map((w) => <li key={w.slug} className="flex flex-col"><div className="mb-8 grid h-64 place-items-center"><div className={w.globe.rings ? "w-28" : "w-52"}><Globe map={mapOf(w)} color={w.color} {...w.globe} className="w-full" /></div></div><h3 className="text-2xl">{w.name}</h3><p className="mb-6 mt-2 flex-1 text-lg">{w.text}</p><LinkButton look="quiet" href={`/explore?object=${w.slug}`} className="self-start">Visit in 3D</LinkButton></li>)}</ul>
  </div></section>
);
export const Journey = () => (useCalm() ? <Grid /> : <Flight />);
