import Image from "next/image";
import { LinkButton } from "@/components/ui";
export default function NotFound() {
  return <div className="flush tone-black relative isolate overflow-hidden"><Image src="/images/nasa/voyager.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover object-[40%_50%] opacity-40 md:translate-x-[18%] md:opacity-100" /><div className="wrap flex min-h-[calc(100svh-4rem)] flex-col items-start justify-center py-16"><h1 className="text-[clamp(2.6rem,7vw,5.6rem)]">Lost in space</h1><p className="mt-5 text-xl">This page doesn&apos;t exist, or it has moved.</p><LinkButton size="lg" href="/" className="mt-9">Back to home</LinkButton></div></div>;
}
