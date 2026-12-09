import Link from "next/link";
import { Logo } from "./Logo";
import { PauseMotion } from "./motion";

const GROUPS: [string, [string, string][]][] = [
  ["Explore", [["/explore", "Universe explorer"], ["/missions", "Missions"], ["/live", "Live data"], ["/sky", "Sky calendar"]]],
  ["Learn", [["/academy", "Academy"], ["/cosmo", "COSMO AI"], ["/lab", "Simulation lab"], ["/discover", "Space news"]]],
  ["Connect", [["/community", "Community"], ["/leaderboard", "Leaderboard"], ["/credits", "Credits and sources"]]],
];
export const Footer = () => (
  <footer className="tone-black border-t border-line">
    <div className="wrap grid gap-10 pb-14 pt-16 sm:grid-cols-3 lg:grid-cols-[2.2fr_1fr_1fr_1fr]">
      <div className="sm:col-span-3 lg:col-span-1"><Logo size={44} /><p className="mt-6 max-w-xs text-lg text-muted">Explore beyond. Discover within.</p></div>
      {GROUPS.map(([title, links]) => (
        <nav key={title} aria-label={title}><h2 className="text-base">{title}</h2><ul className="mt-4 space-y-2.5">{links.map(([href, text]) => <li key={href}><Link href={href} className="text-muted transition-colors hover:text-ink hover:underline">{text}</Link></li>)}</ul></nav>
      ))}
    </div>
    <div className="wrap"><div className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-7"><p className="text-sm text-muted">A student project. Not affiliated with NASA, ISRO, ESA or SpaceX.</p><PauseMotion /></div></div>
  </footer>
);
