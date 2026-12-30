# For whoever works on this next

- **One person, not a company.** Text says "I". No invented results.
- **Earlier work** stands in `src/app/work.ts`, for the home page and `/work`. The owner allowed it on 30 December 2026: Bluebricks products by name and at a high level, without links, screens, customers or people. Kulvara is his own, but its address stays private. No percentages nobody can check. Ask him before adding any other company.
- **Contact details** (email and LinkedIn) stand in `src/site.ts` and are shown at the end of the home page, because the owner asked for it on 30 December 2026. **So never put a link to this site on Upwork before a contract has started.** Upwork forbids contact details, also behind a link. Use pictures of the samples there.
- **Two pencils.** Blue is what the software found or did, red is what a person has to look at. Nothing else is blue or red. The rest is a green cutting mat and white paper.
- **The scene** (`src/stage/`): `figures.ts` says where each sheet lies, `prints.ts` what is printed on it, `shaders.ts` and `scene.ts` draw it. Guide: `.claude/skills/change-the-scene/SKILL.md`. The words of the page never depend on it.
- **Search:** every page takes its title, text, address and picture from `page()` in `src/seo.tsx`, a new page also needs a line in `sitemap.ts` and in `shots.mjs`. The invoice reader gets the same from its `build.mjs`. `npm run test:browser` checks all of it.
- **Pencil drawings** (`src/parts/drawings.tsx`): one per piece of work, for the eye only. The words beside them say everything.
- **No** small labels above headings, arrows in links, gradient text, glass, glows or cards inside cards.
- **Rules first, page second.** Change an engine only with a test that fails before.
- The invoice reader is one file without any library. `npm run sample` builds it into `public/invoice-reader/`, which is not in git. Its styles are its own: do not use class names that its invoices use, such as `.top`.
- Home page pictures and the pictures for shared links are real screens: build, `node scripts/shots.mjs`, build again.
- `node scripts/look.mjs <folder>` takes pictures at three widths. `ONLY=home` or `ONLY=pages` takes one half. Look at them before you publish.
- `next.config.ts` has a rewrite for `next dev` only, because the dev server does not open the `index.html` of a folder.
- Publishing: commit, `git push`, then `vercel deploy --prod` from this folder. The address for the sitemap and shared links comes from Vercel (`NEXT_PUBLIC_SITE_URL` overrides it). After that run `SITE=https://… npm run test:browser`. To go back: `vercel rollback`.
- React Flow asks free users to keep its small mark. Keep it.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
