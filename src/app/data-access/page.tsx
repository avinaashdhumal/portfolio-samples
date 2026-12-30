import { Ld, crumbs, page } from "@/seo";
import { Top } from "@/parts/top";
import { Attacks } from "./attacks";

export const metadata = page({ path: "/data-access", title: "Data access test: can Ben read Anna’s invoices?", description: "Five holes that are common in quickly built apps, attacked for real in a Postgres database that runs in your browser." });

export default function Page() {
  return (
    <>
      <a className="skip" href="#result">Go to the result</a>
      <Ld data={crumbs("Data access test", "/data-access")} />
      <Top here="data-access" />
      <main>
        <section className="intro">
          <h1>Can Ben read Anna’s invoices?</h1>
          <p>Ben and Anna work for different companies and use the same bookkeeping app. It was built quickly and has five holes. Each one is attacked for real. Repair them and see what still gets through.</p>
        </section>
        <Attacks />
        <section className="notes">
          <div><h2>What really happens here</h2><p>Your browser runs a real Postgres database, PGlite. Every attack is a real query with the rights of that person, and it is taken back afterwards. The roles and rules have the same shape as in Supabase.</p></div>
          <div><h2>What it does not do</h2><p>It does not look at your app, and five holes are not all there are. A review of a real app also covers files, server keys, payment messages and the code around the database. It is a careful read by one person, not a certificate.</p></div>
          <div><h2>Who made it</h2><p>Avinash Dhumal, a developer in Pune, India. If your app was built fast and customers share one database, <a href="/">see how I work</a> or <a href="/#letter">write to me</a>.</p></div>
        </section>
      </main>
    </>
  );
}
