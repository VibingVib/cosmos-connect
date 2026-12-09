import type { Metadata } from "next";
import { Suspense } from "react";
import { Community } from "@/components/Community";
export const metadata: Metadata = { title: "Community" };
export default function Page() { return <Suspense><Community /></Suspense>; }
