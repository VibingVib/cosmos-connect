import type { Metadata } from "next";
import { Suspense } from "react";
import { Lab } from "@/components/lab/Lab";
import { Loading, PageTitle } from "@/components/ui";
export const metadata: Metadata = { title: "Simulation lab" };
export default function Page() { return <div className="wrap"><PageTitle title="Play with the laws of physics" text="Change a number and see what the universe does." /><Suspense fallback={<Loading />}><Lab /></Suspense></div>; }
