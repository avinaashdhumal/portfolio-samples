import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const shared: NextConfig = { images: { unoptimized: true }, transpilePackages: ["@electric-sql/pglite"], poweredByHeader: false };

/* The invoice reader is a ready page in public/. A web server opens the index.html of a folder by itself, `next dev` does not. */
const config = (phase: string): NextConfig => phase === PHASE_DEVELOPMENT_SERVER
  ? { ...shared, rewrites: async () => [{ source: "/invoice-reader", destination: "/invoice-reader/index.html" }] }
  : { ...shared, output: "export" };
export default config;
