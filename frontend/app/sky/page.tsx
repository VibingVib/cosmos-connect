import type { Metadata } from "next";
import { Sky } from "@/components/Sky";
import { PageTitle } from "@/components/ui";
export const metadata: Metadata = { title: "Sky calendar" };
export default function Page() { return <div className="wrap"><PageTitle title="Know when to look up" text="Moon phases, eclipses and meteor showers, worked out for you." /><Sky /></div>; }
