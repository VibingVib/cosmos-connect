import Image from "next/image";
import type { ReactNode } from "react";

/** A few bright stars that fade in and out: left and top in percent, size in pixels, seconds. */
const TWINKLES = [[6, 14, 3, 5], [17, 78, 2, 6.5], [24, 9, 2, 4.5], [33, 90, 3, 7], [41, 22, 2, 5.5], [47, 70, 3, 6], [55, 12, 3, 4.8], [61, 84, 2, 7.5], [70, 31, 2, 5.2], [78, 8, 3, 6.8], [86, 62, 2, 4.6], [94, 26, 3, 5.8]] as const;

/** The Milky Way behind the top of the home page. It stays in place while the page scrolls over it. */
export const Galaxy = ({ children }: { children: ReactNode }) => (
  <div className="tone-black relative isolate">
    <div aria-hidden="true" className="absolute inset-0 -z-10"><div className="sticky top-16 h-[calc(100svh-4rem)] overflow-hidden"><div className="approach absolute inset-0">
      <Image src="/images/milky-way.jpg" alt="" fill preload sizes="max(100vw, 160vh)" className="object-cover" />
      {TWINKLES.map(([x, y, size, s]) => <span key={x} className="twinkle absolute rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDuration: `${s}s`, animationDelay: `${-x / 9}s` }} />)}
    </div><div className="absolute inset-0 bg-black/25 lg:bg-transparent lg:bg-linear-to-r lg:from-black/55 lg:to-transparent lg:to-60%" /></div></div>
    {children}
  </div>
);
