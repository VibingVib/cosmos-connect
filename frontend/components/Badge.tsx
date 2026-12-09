import { CircleDot, Crown, Flame, Footprints, Orbit, Radio, Rocket, Telescope, type LucideIcon } from "lucide-react";
const ICONS: Record<string, LucideIcon> = { footprints: Footprints, radio: Radio, orbit: Orbit, rocket: Rocket, telescope: Telescope, "circle-dot": CircleDot, flame: Flame, crown: Crown };
/** An earned badge is solid. One still to earn is an outline. */
export function Badge({ name, description, icon, earned }: { name: string; description: string; icon: string; earned: boolean }) {
  const Icon = ICONS[icon] ?? Orbit;
  return <li className="flex items-center gap-4"><span className={`grid size-12 shrink-0 place-items-center rounded-full ${earned ? "bg-ink text-bg" : "border border-dashed border-muted text-muted"}`}><Icon size={22} strokeWidth={2} aria-hidden /></span><span><span className={`block font-extrabold leading-snug ${earned ? "" : "text-muted"}`}>{name}{!earned && <span className="sr-only"> (not earned yet)</span>}</span><span className="block text-sm text-muted">{description}</span></span></li>;
}
