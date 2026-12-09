import Image from "next/image";
import Link from "next/link";
import { Galaxy } from "@/components/Galaxy";
import { Hero } from "@/components/Hero";
import { CommunityPreview, CosmoPreview, FeaturedMissions, JoinBanner, LatestNews, PictureOfDay, Readings } from "@/components/home";
import { Journey } from "@/components/Journey";
import { LinkButton } from "@/components/ui";

const FEATURES: [href: string, title: string, text: string, photo: string, alt: string, span: string][] = [
  ["/explore", "Fly through the solar system", "Visit every planet in 3D, then zoom out to the edge of the observable universe.", "saturn", "Saturn and its rings", "lg:col-span-7"],
  ["/academy", "Learn at your own pace", "Nine courses with lessons, quizzes and a certificate for each one.", "deep-field", "Distant galaxies seen by Hubble", "lg:col-span-5"],
  ["/lab", "Experiment with physics", "Bend light, launch satellites and line up an eclipse.", "black-hole", "Artist's concept of a black hole", "lg:col-span-5"],
  ["/sky", "Know when to look up", "See Moon phases, eclipses and meteor showers for where you are.", "moon", "The full Moon", "lg:col-span-7"],
];
const big = "text-[clamp(1.9rem,4vw,3.25rem)]";
const Head = ({ title, href, link }: { title: string; href: string; link: string }) => <div className="mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-t-2 border-ink pt-6"><h2 className={`max-w-3xl ${big}`}>{title}</h2><LinkButton look="quiet" href={href}>{link}</LinkButton></div>;

export default function Home() {
  return (
    <div className="flush">
      <Galaxy>
        <Hero />
        <Readings />
        <Journey />
      </Galaxy>

      <section className="wrap py-20 sm:py-28"><h2 className={`max-w-3xl ${big}`}>Don&apos;t just read about space. Try it.</h2>
        <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-12">
          {FEATURES.map(([href, title, text, photo, alt, span]) => <Link key={href} href={href} className={`reveal group ${span}`}><div className="relative h-60 overflow-hidden rounded-xs bg-black sm:h-72 lg:h-96"><Image src={`/images/nasa/${photo}.jpg`} alt={alt} fill sizes="(min-width:1024px) 58vw, (min-width:640px) 50vw, 100vw" className="object-cover" /></div><h3 className="mt-5 text-2xl group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{title}</h3><p className="mt-2 max-w-md text-lg text-muted">{text}</p></Link>)}
        </div>
      </section>

      <section className="wrap pb-20 sm:pb-28"><PictureOfDay /></section>
      <section className="tone-grey py-20 sm:py-28"><div className="wrap"><CosmoPreview /></div></section>
      <section className="wrap py-20 sm:py-28"><Head title="Missions that changed what we know" href="/missions" link="See all missions" /><FeaturedMissions /></section>
      <section className="wrap pb-20 sm:pb-28"><Head title="Latest space news" href="/discover" link="Read more news" /><LatestNews /></section>
      <section className="tone-grey py-20 sm:py-28"><div className="wrap grid items-start gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20"><div><h2 className={big}>Talk space with other people</h2><p className="mt-5 max-w-md text-lg text-muted">Ask a question, share what you saw last night or help someone who is starting out.</p><LinkButton href="/community" className="mt-8">Visit the community</LinkButton></div><CommunityPreview /></div></section>
      <section className="tone-black relative isolate overflow-hidden"><Image src="/images/nasa/hubble.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover object-[50%_70%]" /><div className="absolute inset-0 -z-10 bg-linear-to-r from-black/85 via-black/45 to-transparent" /><div className="wrap py-28 sm:py-40"><h2 className="max-w-2xl text-[clamp(2.2rem,5.4vw,4.4rem)] leading-[1.02]">The universe is waiting</h2><p className="mb-9 mt-6 max-w-md text-xl font-bold">Save your progress, earn badges and join the conversation.</p><JoinBanner /></div></section>
    </div>
  );
}
