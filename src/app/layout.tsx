import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/site";
import "./globals.css";
import "@/parts/drawings.css";

const mona = localFont({ src: "../fonts/mona-sans-latin.woff2", weight: "200 900", display: "swap", variable: "--mona", adjustFontFallback: false, declarations: [{ prop: "font-stretch", value: "75% 125%" }] });
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Avinash Dhumal, freelance full-stack developer", template: "%s | Avinash Dhumal" },
  authors: [{ name: site.name, url: site.url }], creator: site.name,
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
};
export const viewport: Viewport = { themeColor: "#0b4a3b", colorScheme: "light" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={mona.variable}><body>{children}</body></html>;
}
