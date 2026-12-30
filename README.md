# Four samples you can try to break

The portfolio of Avinash Dhumal, freelance full-stack developer in Pune, India. Every sample shows one thing business software gets wrong often. All names and figures are made up, and this is not client work.

| Sample | The question behind it | Look here first |
|---|---|---|
| **Invoice reader** | What happens when a value is missing, wrong or has two meanings? | `samples/invoice-reader/src/engine.mjs` |
| **Approval flow** | Does money go out without anyone being asked? | `src/lib/flow/engine.ts` |
| **Data access** | Can one customer read the data of another? | `src/lib/access/engine.ts` |
| **AI agent gate** | What can an AI assistant do with your tools when it is tricked? | `src/lib/gate/engine.ts` |

The rules live in plain files without page code, so they can be tested on their own. The data access sample runs a real Postgres in the browser and in the tests ([PGlite](https://pglite.dev)): each hole is opened alone, and only its own attack may get through. The agent gate is tested the same way, and with 20,000 random calls. No AI model runs in it: the visitor plays the assistant.

`/work` describes earlier work at a high level. Those products belong to the companies named there, so there are no screens, links or customers.

The home page is one place where about 3,200 sheets of paper (1,500 on a phone) build a new figure for each sample. It is drawn with plain WebGL 2 and no 3D library, see `src/stage/`. Without a graphics chip it shows pictures, and with reduced motion it stands still.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
npm test               # the engines
npm run build          # makes out/, a site of plain files
npm run test:browser   # uses the finished site in an invisible Chrome, at six widths
```

Needs Node 22.18 or newer. The browser test also needs Google Chrome.

Built with Next.js, React, TypeScript, React Flow and PGlite, and with the help of AI tools. The typeface is Mona Sans, under the SIL Open Font License 1.1.
