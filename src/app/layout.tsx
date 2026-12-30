import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/site";
import "./globals.css";

const mona = localFont({ src: "../fonts/mona-sans-latin.woff2", weight: "200 900", display: "swap", variable: "--mona", declarations: [{ prop: "font-stretch", value: "75% 125%" }] });
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Avinash Dhumal, freelance web developer", template: "%s | Avinash Dhumal" },
  description: "Freelance developer in Pune, India. Documents, approval workflows and data access in business web apps. Three working samples you can try to break.",
  openGraph: { type: "website", siteName: site.name, images: [{ url: "/share.png", width: 1200, height: 630, alt: "I build business software that asks before it guesses." }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0b4a3b", colorScheme: "light" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={mona.variable}><body>{children}</body></html>;
}
