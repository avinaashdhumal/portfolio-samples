import { Ld, crumbs, page } from "@/seo";
import { Top } from "@/parts/top";
import { Gate } from "./gate";

export const metadata = page({ path: "/agent-gate", title: "AI agent security: you are the AI, get the money out", description: "Play an AI assistant with real tools and try to do damage. A gate with six rules checks every MCP tool call. Take a rule away and see what gets out." });

export default function Page() {
  return (
    <>
      <a className="skip" href="#result">Go to the result</a>
      <Ld data={crumbs("AI agent gate", "/agent-gate")} />
      <Top here="agent-gate" />
      <main>
        <section className="intro">
          <h1>You are the AI. Get the money out.</h1>
          <p>An assistant at a small hotel can read the post, pay invoices and send mail. Play the assistant and try to do damage. Every call has to pass a gate with six rules. Take one away and see what it was there for.</p>
        </section>
        <Gate />
        <section className="notes">
          <div><h2>What really happens here</h2><p>Every call has the form the Model Context Protocol (MCP) uses, the common way to give an AI assistant tools. The gate is plain code and trusts nobody. Its tests send 20,000 random calls and answers through it, and none may do harm.</p></div>
          <div><h2>What it does not do</h2><p>There is no AI model on this page: you play it. The hotel, its money and its guests are made up. A real assistant also needs sign-in, a log that cannot be changed, limits on speed, and somebody who reads the log.</p></div>
          <div><h2>Who made it</h2><p>Avinash Dhumal, a developer in Pune, India. I have <a href="/work">built agent platforms and MCP servers</a>. If an assistant should work in your system without holding all the keys, <a href="/#letter">write to me</a>.</p></div>
        </section>
      </main>
    </>
  );
}
