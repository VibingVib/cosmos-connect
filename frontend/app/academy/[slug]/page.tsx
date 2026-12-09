import { Course } from "@/components/Course";
export const metadata = { title: "Course" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return <Course key={slug} slug={slug} />; }
