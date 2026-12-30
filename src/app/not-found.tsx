import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/site";

export const metadata: Metadata = { title: "Nothing here", robots: { index: false } };
export default function NotFound() {
  return (
    <main className="lost">
      <Link className="me" href="/">{site.name}</Link>
      <h1>This sheet is missing.</h1>
      <p>The address does not lead anywhere. <Link href="/">Go to the start</Link>, look at <Link href="/work">my work</Link> or <Link href="/agent-gate">play the AI</Link>.</p>
    </main>
  );
}
