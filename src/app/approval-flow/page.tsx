import { Ld, crumbs, page } from "@/seo";
import { Top } from "@/parts/top";
import { Builder } from "./builder";

export const metadata = page({ path: "/approval-flow", title: "Approval workflow builder: who has to say yes?", description: "Draw an approval flow and send a request through it. It notices circles, dead ends, and money that goes out without anyone being asked." });

export default function Page() {
  return (
    <>
      <a className="skip" href="#result">Go to the result</a>
      <Ld data={crumbs("Approval flow", "/approval-flow")} />
      <Top here="approval-flow" />
      <main>
        <section className="intro">
          <h1>Who has to say yes?</h1>
          <p>This is how a small company decides about money. Change it, break it, and send a request through. It tells you what is missing before anyone relies on it.</p>
        </section>
        <Builder />
        <section className="notes">
          <div><h2>What really happens here</h2><p>The flow is checked again after every change, by walking through it with an amount below, between and above all limits. A flow with a real fault cannot be handed over. The drawing uses React Flow, the checks are my own code with tests.</p></div>
          <div><h2>What it does not do</h2><p>It sends no messages and keeps nothing: reload the page and it starts again. In a real system, answers belong in a database with the time and the person, and a changed flow must not touch requests that are already on their way.</p></div>
          <div><h2>Who made it</h2><p>Avinash Dhumal, a developer in Pune, India. If approvals run through email and memory in your company, <a href="/">see how I work</a> or <a href="/#letter">write to me</a>.</p></div>
        </section>
      </main>
    </>
  );
}
