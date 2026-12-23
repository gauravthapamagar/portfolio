import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { profile } from "@/content/profile";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

const title = profile.pageTitle;
const description = `${profile.start.lead} ${profile.availability}`;

export const metadata: Metadata = {
  title,
  description,
  authors: [{ name: profile.name }],
  openGraph: { title, description, type: "website" },
};

export const viewport: Viewport = { themeColor: "#2a2340" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={bricolage.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
