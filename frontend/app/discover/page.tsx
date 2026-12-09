import type { Metadata } from "next";
import { Discover } from "@/components/Discover";
import { PageTitle } from "@/components/ui";
export const metadata: Metadata = { title: "Space news" };
export default function Page() { return <div className="wrap"><PageTitle title="What's new in space" text="Discoveries and launches from trusted newsrooms and agencies." /><Discover /></div>; }
