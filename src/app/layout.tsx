import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Tracker from "@/analytics/Tracker";
import { profile } from "@/content/profile";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
// Only the trace panel uses it, so the start screen does not wait for it
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], preload: false });

export const metadata: Metadata = {
  title: profile.pageTitle,
  description: `${profile.start.lead} ${profile.availability}`,
  authors: [{ name: profile.name }],
  // Each page's own title and description are used for sharing too
  openGraph: { type: "website", siteName: profile.name },
};

export const viewport: Viewport = { themeColor: "#2a2340" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${jetbrains.variable}`}>
      <body className="antialiased">
        {children}
        {/* The script only exists on Vercel. Anywhere else it would be a 404. */}
        {process.env.VERCEL && <Analytics />}
        {(process.env.VERCEL_ENV === "production" || process.env.NEXT_PUBLIC_TEST === "1") && <Tracker />}
      </body>
    </html>
  );
}
