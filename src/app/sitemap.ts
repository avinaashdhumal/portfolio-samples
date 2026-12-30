import type { MetadataRoute } from "next";
import { site } from "@/site";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap { return ["/", "/work", "/agent-gate", "/invoice-reader", "/approval-flow", "/data-access"].map((p) => ({ url: site.url + p })); }
