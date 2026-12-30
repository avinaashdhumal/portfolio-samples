/* What search engines and link previews read. Only facts that also stand on the page. */
import type { Metadata } from "next";
import { site } from "@/site";

export function page({ path, title, description, whole = false }: { path: string; title: string; description: string; whole?: boolean }): Metadata {
  const image = { url: `/share${path === "/" ? "" : path}.png`, width: 1200, height: 630, alt: title };
  return {
    title: whole ? { absolute: title } : title, description, alternates: { canonical: path },
    openGraph: { type: "website", siteName: site.name, locale: "en_GB", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

const at = (path: string) => site.url + path, ME = at("/#avinash"), SITE = at("/#site");
export const person = {
  "@type": "Person", "@id": ME, name: site.name, url: at("/"), jobTitle: "Freelance full-stack developer", email: `mailto:${site.email}`,
  address: { "@type": "PostalAddress", addressLocality: "Pune", addressRegion: "Maharashtra", addressCountry: "IN" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "MIT Academy of Engineering, Pune" },
  knowsAbout: ["AI agents", "Model Context Protocol (MCP)", "React", "Next.js", "TypeScript", "Node.js", "NestJS", "PostgreSQL", "Approval workflows", "Document processing", "Passkeys and single sign-on", "Web application security"],
  sameAs: [site.linkedin, site.github, site.code],
};
export const home = { "@context": "https://schema.org", "@graph": [
  { "@type": "WebSite", "@id": SITE, url: at("/"), name: site.name, inLanguage: "en", publisher: { "@id": ME } },
  { "@type": "ProfilePage", "@id": at("/#page"), url: at("/"), name: `${site.name}, freelance full-stack developer`, isPartOf: { "@id": SITE }, mainEntity: { "@id": ME } },
  person,
] };
export const crumbs = (name: string, path: string) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
  { "@type": "ListItem", position: 1, name: site.name, item: at("/") }, { "@type": "ListItem", position: 2, name, item: at(path) },
] });
/** `<` is written differently, so that no text can end the script. */
export const Ld = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }} />;
