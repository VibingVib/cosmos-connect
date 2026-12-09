import { Certificate } from "@/components/Certificate";
export const metadata = { title: "Certificate" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Certificate id={(await params).id} />; }
