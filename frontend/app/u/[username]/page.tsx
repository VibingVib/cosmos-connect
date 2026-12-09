import { ProfilePage } from "@/components/People";
export const metadata = { title: "Profile" };
export default async function Page({ params }: { params: Promise<{ username: string }> }) { return <ProfilePage username={(await params).username} />; }
