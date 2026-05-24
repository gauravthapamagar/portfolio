import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gaurav Thapa | Full Stack Developer",
  description:
    "Final-year Software Engineering student building scalable backend systems and clean frontend experiences — from Spring Boot microservices to Next.js interfaces.",
  keywords: [
    "Gaurav Thapa",
    "Full Stack Developer",
    "Software Engineer",
    "Next.js",
    "Spring Boot",
    "React",
    "Nepal",
  ],
  authors: [{ name: "Gaurav Thapa" }],
  openGraph: {
    title: "Gaurav Thapa | Full Stack Developer",
    description:
      "Final-year Software Engineering student building scalable backend systems and clean frontend experiences.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
