/* The first jobs. `hurts` is how a visitor says it, the rest fills the letter. */
export const JOBS = [
  { id: "repair", name: "Repair", hurts: "Something in our app is broken", what: "Up to five listed faults in a React or Next.js app. You get the cause, the repair and a test for each.",
    line: "Something in our app is broken.", ask: "What goes wrong", hint: "the total is wrong after a refund", need: "Please find the cause, repair it and leave a test." },
  { id: "look", name: "Second look", hurts: "It was built fast and I do not trust it", what: "I read through an app that was built fast, often with AI tools: the login, who can see whose data, open keys. You get a list in order of danger, with the repair for each.",
    line: "Our app was built fast, and I want a second look before more people use it.", ask: "What worries me most", hint: "one customer could see another one’s data", need: "Please send me a list in order of danger." },
  { id: "read", name: "Read my documents", hurts: "We type documents in by hand", what: "One kind of document goes in, checked fields come out, on a page where a person can correct them.",
    line: "We still type documents into our system by hand.", ask: "What they are", hint: "supplier invoices, about 200 a month", need: "I would like checked fields, and a question when something is not clear." },
  { id: "agent", name: "Tools for your AI", hurts: "An AI assistant should work in our system", what: "Your system gets a small MCP server: a few tools, reading first, a log, and a person who decides what is risky.",
    line: "We want an AI assistant to work in our system without holding all the keys.", ask: "What it should do", hint: "look up orders and draft replies", need: "Please tell me where you would start and what you would not allow." },
  { id: "studio", name: "Behind your studio", hurts: "I have a design and need someone to build it", what: "You have the client and the design. I build it the way it was drawn, including the empty, loading and error states.",
    line: "We have a client and a finished design, and need someone to build it.", ask: "What it is", hint: "a customer portal, 12 screens in Figma", need: "Please tell me how you would split the work." },
] as const;
