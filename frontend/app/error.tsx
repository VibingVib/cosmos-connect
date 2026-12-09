"use client";
import { Button } from "@/components/ui";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div className="wrap flex min-h-[70svh] flex-col items-start justify-center py-16"><h1 className="text-[clamp(2.2rem,5vw,4rem)]">Something went wrong</h1><p className="mt-5 text-xl">This page hit a problem. Trying again often fixes it.</p><Button size="lg" className="mt-9" onClick={reset}>Try again</Button></div>;
}
