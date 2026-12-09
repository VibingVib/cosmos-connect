import { MissionDetail } from "@/components/Missions";
export const metadata = { title: "Mission" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) { return <MissionDetail slug={(await params).slug} />; }
