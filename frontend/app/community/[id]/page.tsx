import { Discussion } from "@/components/Community";
export const metadata = { title: "Discussion" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Discussion id={(await params).id} />; }
