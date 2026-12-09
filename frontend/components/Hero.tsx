import { Globe } from "./Globe";
import { LinkButton } from "./ui";

export const Hero = () => (
  <section className="relative isolate overflow-hidden">
    <div className="wrap !max-w-[88rem] pointer-events-none relative z-10 flex flex-col pb-[88vw] pt-14 sm:pt-20 md:min-h-[min(calc(100svh-11.5rem),52rem)] md:justify-center md:py-16">
      <h1 className="text-[clamp(2.7rem,12vw,5rem)] leading-[0.98] tracking-[-0.035em] md:text-[clamp(3.2rem,6.1vw,6.2rem)]"><span className="block">Explore beyond.</span>{" "}<span className="block">Discover within.</span></h1>
      <p className="mt-7 max-w-md text-lg font-bold sm:text-xl">Travel the solar system in 3D, learn astronomy and follow space as it happens.</p>
      <div className="pointer-events-auto mt-9 flex flex-wrap gap-3"><LinkButton size="lg" href="/explore">Begin your exploration</LinkButton><LinkButton size="lg" look="quiet" href="/academy">Browse courses</LinkButton></div>
    </div>
    <div className="absolute -bottom-[26vw] left-1/2 w-[104vw] -translate-x-1/2 md:-right-[16vw] md:bottom-auto md:left-auto md:top-1/2 md:w-[min(52vw,56rem)] md:-translate-y-1/2 md:translate-x-0">
      <Globe map="mars" color="#8A4A22" seconds={60} from={0.42} vivid={1.2} gain={1.2} tint="1.04 .86 .72" drag label="Mars, turning slowly. Drag it to spin it." className="w-full" />
    </div>
  </section>
);
