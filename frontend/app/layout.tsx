import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
export const metadata: Metadata = {
  title: { default: "Cosmos Connect: explore beyond, discover within", template: "%s | Cosmos Connect" },
  description: "Explore a 3D solar system, learn astronomy, follow live space data and meet other space enthusiasts.",
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="flex min-h-dvh flex-col">
        <SessionProvider><Nav /><main id="main" className="flex-1">{children}</main><Footer /></SessionProvider>
      </body>
    </html>
  );
}
