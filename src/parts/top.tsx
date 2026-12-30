import Link from "next/link";
import { site } from "@/site";

/** `here` is the page being shown. The invoice reader is a page of its own and has the same bar in samples/invoice-reader/src/page.html. */
export function Top({ here }: { here: "agent-gate" | "approval-flow" | "data-access" | "work" }) {
  const to = (id: typeof here, name: string) => <Link href={`/${id}`} aria-current={here === id ? "page" : undefined}>{name}</Link>;
  return (
    <nav className="sitebar" aria-label="Pages">
      <Link className="me" href="/">{site.name}</Link>
      <span className="made">{here === "work" ? "Work since 2018" : "Sample, made-up data"}</span>
      <a href="/invoice-reader">Invoices</a>{to("approval-flow", "Approvals")}{to("data-access", "Data access")}{to("agent-gate", "AI agent")}{to("work", "Work")}
    </nav>
  );
}
