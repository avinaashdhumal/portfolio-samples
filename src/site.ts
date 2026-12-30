/* Everything about the person in one place. Because the site shows an email address, its link must not be used on Upwork
   before a contract has started: Upwork forbids contact details, also behind a link. Use pictures of the samples there. */
export const site = {
  name: "Avinash Dhumal",
  email: "avinash.leader1@gmail.com",
  linkedin: "https://www.linkedin.com/in/avinaashdhumal",
  github: "https://github.com/avinaashdhumal",
  /* Vercel tells the build its public address. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  code: "https://github.com/avinaashdhumal/portfolio-samples",
};
