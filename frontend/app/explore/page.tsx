import type { Metadata } from "next";
import { Suspense } from "react";
import { Explorer } from "@/components/explorer/Explorer";
import { Loading } from "@/components/ui";
export const metadata: Metadata = { title: "Universe explorer" };
export default function Page() { return <Suspense fallback={<Loading className="h-[70vh]" />}><Explorer /></Suspense>; }
