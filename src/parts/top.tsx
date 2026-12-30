import Link from "next/link";
import { site } from "@/site";

/** `here` is the sample being shown. The invoice reader is a page of its own, so it gets a plain link. */
export function Top({ here }: { here: "approval-flow" | "data-access" }) {
  return (
    <nav className="sitebar" aria-label="Samples">
      <Link className="me" href="/">{site.name}</Link>
      <span className="made">Sample, made-up data</span>
      <a href="/invoice-reader">Invoice reader</a>
      <Link href="/approval-flow" aria-current={here === "approval-flow" ? "page" : undefined}>Approval flow</Link>
      <Link href="/data-access" aria-current={here === "data-access" ? "page" : undefined}>Data access</Link>
    </nav>
  );
}
