import type { Metadata } from "next";
import { Live } from "@/components/Live";
import { LinkButton, PageTitle } from "@/components/ui";
export const metadata: Metadata = { title: "Live data" };
export default function Page() { return <div className="wrap"><PageTitle title="Space, right now" text="Live readings from NASA, NOAA and other public sources."><LinkButton href="/sky">See tonight&apos;s sky</LinkButton></PageTitle><Live /></div>; }
