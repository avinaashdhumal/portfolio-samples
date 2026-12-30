import { Ld, crumbs, page, person } from "@/seo";
import { site } from "@/site";
import { Drawing } from "@/parts/drawings";
import { Top } from "@/parts/top";
import { TOOLBOX, WORK, YEARS } from "../work";
import "./work.css";

export const metadata = page({ path: "/work", title: "Work: AI agents, MCP servers and full-stack apps", description: "What Avinash Dhumal has built since 2018: Kulvara with its MCP server, AI agent and partner platforms, e-signature, chatbots and passkey sign-in." });
const about = { "@context": "https://schema.org", "@type": "AboutPage", name: "Work", url: `${site.url}/work`, mainEntity: person };

export default function Page() {
  return (
    <>
      <a className="skip" href="#work">Go to the work</a>
      <Ld data={about} /><Ld data={crumbs("Work", "/work")} />
      <Top here="work" />
      <main className="book">
        <section className="intro">
          <h1>Eight years of software other people rely on.</h1>
          <p>It began with shops for small businesses. Then came five years on chatbots, signing, sign-in and AI agents at Bluebricks Technologies, and now my own product.</p>
        </section>
        <div id="work" className="works">
          {WORK.map((w) => (
            <article key={w.id} id={w.id}>
              <Drawing of={w.id} />
              <div>
                <h2>{w.name}</h2>
                <p className="kind">{w.kind}</p>
                <p>{w.what}</p>
                <h3>What I built</h3>
                <ul>{w.did.map((d) => <li key={d}>{d}</li>)}</ul>
                <p className="with">{w.made.join(", ")}</p>
                <p className="whose">{w.whose}</p>
              </div>
            </article>
          ))}
        </div>
        <section className="years">
          <h2>In order</h2>
          <ol>{YEARS.map((y) => <li key={y.when}><b>{y.when}</b><div><h3>{y.what}</h3><p>{y.more}</p></div></li>)}</ol>
        </section>
        <section className="toolbox">
          <h2>What I work with</h2>
          <dl>{TOOLBOX.map((t) => <div key={t.name}><dt>{t.name}</dt><dd>{t.what}</dd></div>)}</dl>
        </section>
        <section className="notes">
          <div><h2>Why there are no screens</h2><p>The products I built at Bluebricks belong to Bluebricks. I describe them and show no screens, links or customers. I treat your work the same way.</p></div>
          <div><h2>What you can try</h2><p>The samples are mine, so you can take them apart: an <a href="/agent-gate">AI agent gate</a>, an <a href="/invoice-reader">invoice reader</a>, an <a href="/approval-flow">approval flow</a> and a <a href="/data-access">data access test</a>.</p></div>
          <div><h2>Ask me about it</h2><p>If one of these sounds like your problem, <a href="/#letter">write to me</a>. I can tell you on a call what was hard about it.</p></div>
        </section>
      </main>
    </>
  );
}
