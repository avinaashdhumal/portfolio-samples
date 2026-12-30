import { site } from "@/site";
import { JOBS } from "../jobs";
import { TOOLBOX, WORK } from "../work";

/* The site as plain text, for assistants that look a person up. */
export const dynamic = "force-static";
export const GET = () => new Response(`# ${site.name}

> Freelance full-stack developer in Pune, India. AI agents and MCP servers, documents, approval workflows, sign-in and data access. 12 to 15 hours a week, for clients in any country.

Contact: ${site.email}, ${site.linkedin}

## Samples to try
- [AI agent gate](${site.url}/agent-gate): play an AI assistant and try to get money past six rules
- [Invoice reader](${site.url}/invoice-reader): finds every value on an invoice, checks the sums and asks when something is not clear
- [Approval flow](${site.url}/approval-flow): draw who has to say yes, and find the gaps
- [Data access test](${site.url}/data-access): five common holes attacked in a real Postgres in the browser

## Work since 2018 (${site.url}/work)
${WORK.map((w) => `- ${w.name}: ${w.what} ${w.whose}.`).join("\n")}

## Small first jobs
${JOBS.map((j) => `- ${j.name}: ${j.what}`).join("\n")}

## Tools
${TOOLBOX.map((t) => `- ${t.name}: ${t.what}`).join("\n")}
`, { headers: { "content-type": "text/plain; charset=utf-8" } });
