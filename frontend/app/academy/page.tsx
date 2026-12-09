import type { Metadata } from "next";
import { Catalog } from "@/components/Catalog";
import { LinkButton, PageTitle } from "@/components/ui";
export const metadata: Metadata = { title: "Academy" };
export default function Page() { return <div className="wrap"><PageTitle title="Learn the universe" text="Short lessons, a quiz for every course and a certificate when you finish."><LinkButton href="/academy/introduction-to-astronomy">Start with the basics</LinkButton></PageTitle><Catalog /></div>; }
