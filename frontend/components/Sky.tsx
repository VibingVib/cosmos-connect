"use client";
import { useEffect, useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, LocateFixed } from "lucide-react";
import { useApi } from "@/lib/api";
import { date, dateTime, time } from "@/lib/format";
import { useSession } from "@/lib/session";
import { Button, Choice, Loading, Panel, Problem } from "./ui";

interface SkyEvent { type: "eclipse" | "meteor" | "conjunction" | "phase"; title: string; date: string; dateOnly: boolean; detail: string; visibleHere?: boolean; hereText?: string }
interface Data { year: number; month: number; moon: { day: number; angle: number; lit: number; name: string }[]; events: SkyEvent[]; tonight: { sunset: string | null; sunrise: string | null; bodies: { name: string; rise: string | null; set: string | null; altitude: number; magnitude: number }[] } | null }
interface Place { name: string; lat: number; lon: number }
const CITIES: Place[] = [["Delhi", 28.61, 77.21], ["Mumbai", 19.08, 72.88], ["Bengaluru", 12.97, 77.59], ["Chennai", 13.08, 80.27], ["Kolkata", 22.57, 88.36], ["Hyderabad", 17.39, 78.49], ["London", 51.51, -0.13], ["New York", 40.71, -74.01], ["Sydney", -33.87, 151.21]].map(([name, lat, lon]) => ({ name, lat, lon }) as Place);
const KEY = "cosmos-place";

function MoonShape({ angle, r = 40 }: { angle: number; r?: number }) {
  const k = Math.cos((angle * Math.PI) / 180), waxing = angle <= 180;
  return <g><circle r={r} fill="#383838" /><path d={`M0 ${-r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}A${Math.abs(k) * r} ${r} 0 0 ${(k > 0) === waxing ? 0 : 1} 0 ${-r}`} fill="#F2F0EA" /></g>;
}

/** Makes a standard calendar file, so reminders work in any calendar app. */
function remind(e: SkyEvent) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, ""), at = new Date(e.date), day = e.date.slice(0, 10).replaceAll("-", ""), next = new Date(at.getTime() + 864e5).toISOString().slice(0, 10).replaceAll("-", "");
  const clean = (s: string) => s.replace(/([\\,;])/g, "\\$1");
  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cosmos Connect//EN", "BEGIN:VEVENT", `UID:${day}-${e.title.replace(/\W+/g, "-")}@cosmos-connect`, `DTSTAMP:${stamp(new Date())}`, ...(e.dateOnly ? [`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next}`] : [`DTSTART:${stamp(at)}`, `DTEND:${stamp(new Date(at.getTime() + 36e5))}`]), `SUMMARY:${clean(e.title)}`, `DESCRIPTION:${clean(`${e.detail} Predicted event.`)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${clean(e.title)}`, "TRIGGER:-PT3H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar" })), a = document.createElement("a");
  a.href = url; a.download = `${e.title.toLowerCase().replace(/\W+/g, "-")}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Sky() {
  const { notify } = useSession(), [now] = useState(() => new Date());
  const [month, setMonth] = useState(() => ({ y: now.getFullYear(), m: now.getMonth() + 1 })), [place, setPlace] = useState<Place | null>(null), [type, setType] = useState("all"), [finding, setFinding] = useState(false);
  useEffect(() => { try { const p = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (p && typeof p.lat === "number" && typeof p.lon === "number" && typeof p.name === "string") setPlace(p); } catch { /* storage can be blocked */ } }, []);
  const choose = (p: Place | null) => { setPlace(p); try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch { /* storage can be blocked */ } };
  const { data, error, reload } = useApi<Data>(`/space-data/sky?year=${month.y}&month=${month.m}${place ? `&lat=${place.lat}&lon=${place.lon}` : ""}`);
  const move = (by: number) => setMonth(({ y, m }) => { const d = new Date(y, m - 1 + by, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; });
  function locate() {
    if (!navigator.geolocation) return notify("This browser can't share a location. Choose a city instead.");
    setFinding(true);
    // Rounded to about 10 km, which is enough for rise and set times.
    navigator.geolocation.getCurrentPosition((p) => { setFinding(false); choose({ name: "My location", lat: Math.round(p.coords.latitude * 10) / 10, lon: Math.round(p.coords.longitude * 10) / 10 }); }, () => { setFinding(false); notify("We couldn't get your location. Choose a city instead."); }, { timeout: 10_000 });
  }
  if (!data) return error ? <Problem error={error} retry={reload} /> : <Loading label="Calculating the sky" />;
  const shift = (new Date(data.year, data.month - 1, 1).getDay() + 6) % 7, today = now.getFullYear() === data.year && now.getMonth() + 1 === data.month ? now.getDate() : 0;
  const events = data.events.filter((e) => (type === "all" ? e.type !== "phase" : e.type === type)).slice(0, 14);
  return (
    <div className="grid items-start gap-x-12 gap-y-16 lg:grid-cols-[1.25fr_1fr]">
      <Panel tone="black"><div className="mb-6 flex items-center justify-between"><h2 className="text-2xl sm:text-3xl">{date(new Date(data.year, data.month - 1, 1), { month: "long", year: "numeric" })}</h2><div className="flex gap-1"><Button look="plain" size="sm" aria-label="Previous month" onClick={() => move(-1)} disabled={month.y <= 2000 && month.m === 1}><ChevronLeft size={24} strokeWidth={2.2} /></Button><Button look="plain" size="sm" aria-label="Next month" onClick={() => move(1)} disabled={month.y >= 2100 && month.m === 12}><ChevronRight size={24} strokeWidth={2.2} /></Button></div></div>
        <div className="grid grid-cols-7 gap-y-3 text-center">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="text-sm font-bold text-muted">{d}</span>)}{Array.from({ length: shift }, (_, i) => <span key={`x${i}`} />)}
          {data.moon.map((d) => <div key={d.day} title={`${d.name}, ${d.lit}% lit`} className={`rounded-xs py-2 font-bold ${d.day === today ? "bg-raised outline-2 outline-ink" : ""}`}><svg viewBox="-42 -42 84 84" className="mx-auto w-8 sm:w-11" role="img" aria-label={`${d.day}: ${d.name}, ${d.lit}% lit`}><MoonShape angle={d.angle} /></svg><span className="mt-1 block text-sm">{d.day}</span></div>)}</div>
        <p className="mt-5 text-sm text-muted">Shown as seen from the northern hemisphere. In the south, the lit side is reversed.</p></Panel>
      <Panel><h2 className="text-2xl sm:text-3xl">Tonight</h2><div className="mb-5 mt-4 flex gap-2"><select aria-label="Location" value={place?.name ?? ""} onChange={(e) => choose(CITIES.find((c) => c.name === e.target.value) ?? null)} className="field"><option value="">Choose a city</option>{place && !CITIES.some((c) => c.name === place.name) && <option>{place.name}</option>}{CITIES.map((c) => <option key={c.name}>{c.name}</option>)}</select><Button look="quiet" busy={finding} onClick={locate} aria-label="Use my location">{!finding && <LocateFixed size={18} />}</Button></div>
        {data.tonight && place ? <><p className="text-muted">Next sunset {data.tonight.sunset ? time(data.tonight.sunset) : "not today"}, next sunrise {data.tonight.sunrise ? time(data.tonight.sunrise) : "not today"}</p><table className="mt-4 w-full text-left"><thead className="text-sm text-muted"><tr><th className="pb-2 font-bold">Object</th><th className="pb-2 font-bold">Next rise</th><th className="pb-2 font-bold">Next set</th><th className="pb-2 text-right font-bold">Now</th></tr></thead><tbody>{data.tonight.bodies.map((b) => <tr key={b.name} className="border-t border-line"><td className="py-2.5 font-extrabold">{b.name}</td><td>{b.rise ? time(b.rise) : "None"}</td><td>{b.set ? time(b.set) : "None"}</td><td className={`text-right font-bold ${b.altitude > 0 ? "text-good" : "text-muted"}`}>{b.altitude > 0 ? `${b.altitude}° up` : "Below horizon"}</td></tr>)}</tbody></table><p className="mt-4 text-sm text-muted">Times use this device&apos;s time zone.</p></> : <p className="text-muted">Pick a place to see which planets are up. Your choice stays in this browser.</p>}
        <h3 className="mt-7 text-lg">Better stargazing</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-muted"><li>Give your eyes 20 minutes to adapt to the dark.</li><li>Use a dim red light, not your phone screen.</li><li>Go out near a New Moon for faint objects.</li></ul></Panel>
      <Panel className="lg:col-span-2"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl sm:text-3xl">Coming up</h2><Choice label="Event type" value={type} onChange={setType} options={[["all", "Highlights"], ["eclipse", "Eclipses"], ["meteor", "Meteor showers"], ["conjunction", "Planets"], ["phase", "Moon phases"]]} /></div>
        <ul className="divide-y divide-line">{events.map((e) => <li key={e.title + e.date} className="grid items-center gap-1 py-4 sm:grid-cols-[10rem_1fr_auto] sm:gap-6"><p className="text-lg font-extrabold">{e.dateOnly ? date(e.date) : <>{date(e.date)}<span className="block text-sm font-semibold text-muted">{dateTime(e.date).split(", ").at(-1)}</span></>}</p><div><h3 className="text-xl">{e.title}</h3><p className="text-muted">{e.detail}{e.visibleHere !== undefined && place && <span className={e.visibleHere ? "text-good" : ""}> {e.visibleHere ? `Visible at its peak from ${place.name}.${e.hereText ? ` ${e.hereText}` : ""}` : `Not visible at its peak from ${place.name}.`}</span>}</p></div><Button look="quiet" size="sm" className="mt-3 justify-self-start sm:mt-0" onClick={() => remind(e)} aria-label={`Add ${e.title} to your calendar`}><CalendarPlus size={16} />Remind me</Button></li>)}</ul>
        <p className="mt-4 text-sm text-muted">These are predictions, calculated with Astronomy Engine. Meteor shower dates are typical yearly peaks.</p></Panel>
    </div>
  );
}
