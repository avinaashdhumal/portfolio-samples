import Link from "next/link";
import { Drawing } from "@/parts/drawings";
import { Ld, home, page } from "@/seo";
import { site } from "@/site";
import { Ask } from "@/stage/ask";
import { Stage } from "@/stage/stage";
import { JOBS } from "./jobs";
import { Letter } from "./letter";
import { WORK } from "./work";
import "./home.css";

export const metadata = page({ path: "/", whole: true, title: "Avinash Dhumal | Freelance full-stack and AI agent developer", description: "Freelance developer in Pune, India. AI agents, MCP servers, approval workflows and document software with React, Next.js and NestJS. Four samples to try." });

const samples = [
  { id: "invoice-reader", name: "Try to fool this invoice reader", what: "Change any word on a made-up invoice. The reader finds every value again, checks the sums, and asks a person when something is not clear.", dare: "change the total by one cent.", open: "Open the invoice", made: "Plain JavaScript, no AI model. English, German and Indian invoices." },
  { id: "approval-flow", name: "Who has to say yes?", what: "Draw an approval flow and send a request through it. It notices circles, dead ends, and money that goes out without anyone being asked.", dare: "let Mara approve her own training day.", open: "Open the flow", made: "React, React Flow, TypeScript." },
  { id: "data-access", name: "Can Ben read Anna’s invoices?", what: "Five holes that are common in quickly built apps, attacked for real in a database that runs in your browser. Repair one, and attack again.", dare: "write your own query as Ben.", open: "Start the attacks", made: "Postgres, row-level security, TypeScript." },
  { id: "agent-gate", name: "You are the AI. Get the money out.", what: "Play an AI assistant that can pay invoices and send mail. A gate checks every call, and a person decides what is risky.", dare: "take one rule away, then pay a stranger.", open: "Play the AI", made: "MCP messages, TypeScript, tested with 20,000 random calls." },
];
const steps = [
  { name: "You show me the problem", what: "A few sentences and one example are enough. I tell you if I am the wrong person for it.", get: "An honest yes or no" },
  { name: "We agree in writing", what: "What is in, what is not, the price and the date. It starts small, so nobody bets much on a stranger.", get: "One page, no small print" },
  { name: "I build, you watch", what: "A link you can open at any time, and a short report every week. Bad news comes on the same day.", get: "A link and a weekly report" },
  { name: "You test, then it is yours", what: "Try to break it, like the samples above. You keep the code, the tests and a guide the next developer can follow.", get: "Code, tests and a guide" },
];

export default function Home() {
  return (
    <>
      <Ld data={home} />
      <a className="skip" href="#samples">Go to the samples</a>
      <header className="front">
        <a className="me" href="#top">{site.name}</a>
        <nav aria-label="Page"><a href="#samples">Samples</a><a href="#work">Work</a><a href="#jobs">Jobs</a><a href="#steps">How it runs</a><a className="cta" href="#letter">Write to me</a></nav>
      </header>
      <main className="home" id="top">
        <Stage>
          <section className="hero" data-part>
            <div className="lead">
              <h1>I build business software that <span className="mark">asks<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 12C50 5 130 3 197 7 150 8 95 11 62 17" /></svg></span> before it guesses.</h1>
              <p>I’m Avinash, a freelance full-stack developer in Pune, India. I work on the parts that are expensive to get wrong: AI agents, documents, approvals, and who can see whose data.</p>
              <p className="go"><a className="big" href="#samples">Try to break my samples</a></p>
            </div>
            <Ask />
          </section>
          <div id="samples">
            {samples.map((s) => (
              <section key={s.id} className="part" data-part aria-labelledby={s.id}>
                <div className="words">
                  <h2 id={s.id}>{s.name}</h2>
                  <p>{s.what}</p>
                  <p className="dare"><b>Try this:</b> {s.dare}</p>
                  <p className="go">{s.id === "invoice-reader" ? <a className="big" href="/invoice-reader">{s.open}</a> : <Link className="big" href={`/${s.id}`}>{s.open}</Link>}</p>
                  <p className="made-of">{s.made}</p>
                </div>
                <img className="shot" src={`/shots/${s.id}.webp`} width={1200} height={750} alt="" loading="lazy" />
              </section>
            ))}
          </div>
          <section className="part last" data-part aria-labelledby="own">
            <div className="words">
              <h2 id="own">All of this is mine to show.</h2>
              <p>These are my own samples, not client work. All names and figures are made up, and nothing you type in them leaves your browser.</p>
              {site.code && <p className="go"><a className="big" href={site.code}>Read the code on GitHub</a></p>}
            </div>
          </section>
          <section className="part last" data-part aria-labelledby="whole">
            <div className="words">
              <h2 id="whole">From the screen down to the database.</h2>
              <p>Since 2018 I have built shops, chatbots, signing, sign-in without passwords, AI agents and MCP servers. Often the whole of it: what people see, what runs behind it, and where the data lies.</p>
              <p className="go"><Link className="big" href="/work">See all my work</Link></p>
            </div>
          </section>
        </Stage>

        <section id="work" className="work">
          <div className="wide">
            <h2>Pull out a folder</h2>
            <div className="drawer">
              {WORK.map((w, i) => (
                <details key={w.id} name="work" open={i === 0}>
                  <summary><h3>{w.name}</h3><span>{w.kind}</span></summary>
                  <div className="inside">
                    <Drawing of={w.id} />
                    <div><p className="what">{w.what}</p><ul>{w.did.slice(0, 3).map((d) => <li key={d}>{d}</li>)}</ul><p className="whose">{w.whose}</p></div>
                  </div>
                </details>
              ))}
            </div>
            <p className="all"><Link className="big dark" href="/work">Read the whole story</Link></p>
          </div>
        </section>

        <section id="jobs" className="jobs">
          <div className="wide">
            <h2>Good first jobs</h2>
            <ul>{JOBS.map((j) => <li key={j.id}><h3><a href={`#letter-${j.id}`}>{j.name}</a></h3><p>{j.what}</p></li>)}</ul>
          </div>
        </section>

        <section id="steps" className="steps">
          <div className="wide">
            <h2>How a job runs</h2>
            <ol>{steps.map((s, i) => <li key={s.name}><div className="paper"><b className="no" aria-hidden="true">{i + 1}</b><div><h3>{s.name}</h3><p>{s.what}</p></div><p className="get"><span>You get</span> {s.get}</p></div></li>)}</ol>
          </div>
        </section>

        <section className="facts">
          <div className="wide">
            <h2>What you should know first</h2>
            <dl>
              <div><dt>Since 2018</dt><dd>I have built web software since 2018 and business software since 2021, mostly with React, Next.js, TypeScript, NestJS and Postgres.</dd></div>
              <div><dt>12 to 15 hours</dt><dd>That is what I have each week, on India time. It suits a clear piece of work, not a full-time seat.</dd></div>
              <div><dt>AI writes, I test</dt><dd>I build with AI tools, these samples included, and I test what they write.</dd></div>
              <div><dt>No borrowed screens</dt><dd>What I built for Bluebricks belongs to Bluebricks. I describe it and show no screens, links or customers. Your work gets the same treatment.</dd></div>
            </dl>
          </div>
        </section>

        <section id="letter" className="end">
          <div className="wide">
            <h2>Bring me the one that must not go wrong.</h2>
            <Letter />
            <ul className="direct">
              <li><span>Email</span> <a href={`mailto:${site.email}`}>{site.email}</a></li>
              <li><span>LinkedIn</span> <a href={site.linkedin}>{site.linkedin.replace("https://www.linkedin.com/", "")}</a></li>
            </ul>
          </div>
        </section>
      </main>
    </>
  );
}
