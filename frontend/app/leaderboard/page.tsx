import type { Metadata } from "next";
import { Leaderboard } from "@/components/People";
import { PageTitle } from "@/components/ui";
export const metadata: Metadata = { title: "Leaderboard" };
export default function Page() { return <div className="wrap"><PageTitle title="Climb the leaderboard" text="Learn something every day and watch your XP grow." /><Leaderboard /></div>; }
