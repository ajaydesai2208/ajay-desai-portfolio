export const contactEmail = "ajayhnd1983@gmail.com";

export const myProjects = [
  {
    id: 8, title: "Finsight AI", repo: "FinsightAI", image: "finsight.svg",
    description: "A spending tracker that catches duplicate entries across bank imports.",
    subDescription: [
      "I connected bank accounts through Plaid and built an import path for transaction files. A unique key in PostgreSQL keeps an overlapping import from doubling a purchase.",
      "The question-answering route uses the signed-in user’s financial history. In this demo, you can compare two rules before importing. During import, I skip transactions already linked to expenses, then apply merchant matches before category matches.",
    ],
    tags: ["Next.js", "PostgreSQL", "Plaid", "OpenAI"],
  },
  {
    id: 5, title: "FinQuant", repo: "AI_Investment_Agent", image: "ai-investment-agent.webp",
    description: "A research agent for comparing two stocks, from price history to news and SEC filings.",
    subDescription: [
      "I kept the arithmetic in Python. The model interprets calculated results alongside news and filings, and a reader can follow the sources back to the original material.",
      "The app includes payoff scenarios and PDF export. Here, indexing both prices to 100 makes relative performance visible despite different starting prices.",
    ],
    tags: ["Python", "Streamlit", "Agno", "Docker"],
  },
  {
    id: 10, title: "Lapchat", repo: "lapchat", image: "mesh.svg",
    description: "A local network chat app for laptops. This developer preview is still in progress.",
    subDescription: [
      "I separated the Electron interface from a TypeScript networking core. Nearby peers announce their presence over UDP multicast.",
      "A persistent SQLite outbox tracks acknowledgments and retries. A missing acknowledgment means the sender is uncertain, even if the recipient already got the message.",
    ],
    tags: ["Electron", "React", "TypeScript", "SQLite"],
  },
  {
    id: 1, title: "Legal Research Assistant", href: "#experience-syracuse", image: "ai-legal-research.webp",
    description: "At Syracuse, I built an assistant for policy researchers working across over 100,000 legal documents.",
    subDescription: [
      "Researchers uploaded PDFs in a Next.js chat, followed indexing progress and asked questions in plain language.",
      "An asynchronous Python pipeline processed over 50 PDFs an hour. Weaviate retrieved relevant passages. The local illustration uses fictional policy excerpts and a simple matching rule.",
    ],
    tags: ["Next.js", "Python", "Weaviate", "Docker"],
  },
  {
    id: 9, title: "Feedback Insights", repo: "feedback-insights", image: "feedback.svg",
    description: "A way to test what a language model actually captured from a customer’s feedback.",
    subDescription: [
      "I separated sentiment, themes and feature requests. Each result can be compared with a reference and traced to the original feedback.",
      "A model that correctly flags frustration can still miss a specific request.",
    ],
    tags: ["Python", "FastAPI", "React", "SQLite"],
  },
  {
    id: 4, title: "Vaaj", repo: "vaaj", image: "vaaj.webp",
    description: "A mobile feed for sharing AI-generated videos and the prompts behind them.",
    subDescription: ["I built a publishing flow that pairs each clip with its thumbnail, title and prompt. Appwrite stores the media and post records so the app can find clips by title."],
    tags: ["React Native", "Expo", "Appwrite"],
  },
  {
    id: 3, title: "Mythical Fridge", repo: "MythicalFridge", image: "mythical-fridge.jpg",
    description: "Turn what’s left in the fridge into dinner ideas.",
    subDescription: ["The Spring Boot service combines ingredients and dietary preferences before looking up recipes. A Next.js cooking view takes the chosen recipe from search to preparation."],
    tags: ["Java", "Spring Boot", "Next.js"],
  },
  {
    id: 2, title: "Findash", repo: "Findash", image: "findash.webp",
    description: "A revenue dashboard that puts a simple projection beside recorded sales.",
    subDescription: ["I paired an Express metrics API with React charts. A linear fit over monthly revenue gives the next year’s extrapolation a baseline readers can check against past results."],
    tags: ["TypeScript", "React", "Express", "MongoDB"],
  },
  {
    id: 11, title: "Flight Price Prediction", repo: "Flight-Price-Prediction", image: "flight.svg",
    description: "A flight fare estimator with a model you can query through a web form.",
    subDescription: ["The training notebook encodes route and airline features, tunes a random forest and measures error on held-out data. Flask serves the estimate. The repository packages the project as a ZIP."],
    tags: ["Python", "scikit-learn", "Flask"],
  },
  {
    id: 6, title: "File Sharing Application", repo: "FileSharingApp", image: "file-sharing.webp",
    description: "Schedule an email attachment for a future date.",
    subDescription: ["I separated storage from delivery. A Spring service schedules a sharing job after upload, so delivery can happen after the user has left the React app."],
    tags: ["Spring Boot", "React", "AWS S3"],
  },
  {
    id: 12, title: "P2P Terminal Chat", repo: "P2P-terminal-Chat-Application", image: "terminal.svg",
    description: "An early experiment in direct messaging between two terminals.",
    subDescription: ["One Python process accepts a socket connection from another. That single connection makes it easy to follow how text moves between peers, before adding discovery and retry behavior in Lapchat."],
    tags: ["Python", "Sockets"],
  },
  {
    id: 7, title: "Anime Recommendation System", repo: "Anime-Recommendation-System", image: "anime-recommendation.webp",
    description: "A team project that turns viewer ratings into a personal watchlist.",
    subDescription: ["Our desktop app uses collaborative filtering. We fit a matrix factorization model to ratings, then rank unseen titles by the predicted rating for a viewer."],
    tags: ["Python", "Tkinter", "Surprise SVD"],
  },
].map(({ repo, href, image, ...project }) => ({
  ...project,
  href: href ?? `https://github.com/ajaydesai2208/${repo}`,
  image: `/assets/projects/${image}`,
}));

export const mySocials = [
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/in/ajayhdesai/",
    icon: "/assets/socials/linkedIn.svg", // This icon should already exist
  },
  {
    name: "GitHub",
    href: "https://github.com/ajaydesai2208",
    icon: "/assets/socials/github.svg", // We might need to add this icon if it doesn't exist
  },
  {
    name: "Email", // Adding an email icon
    href: `mailto:${contactEmail}`,
    icon: "/assets/socials/email.svg", // We might need to add this icon if it doesn't exist
  },
];

export const experiences = [
  {
    title: "Software Engineer",
    job: "Revvable",
    anchor: "experience-revvable",
    date: "May 2026 – December 2026",
    summary: "I led Apex Builder’s rollout and built the Go framework behind four AI agents. I designed 24 checks for Collections. Our team moved roughly 70 dealer sites onto Apex.",
    detailLabel: "Apex launch, publishing and agents",
    contents: [
      {
        heading: "Apex launch and migrations",
        body: "Our team launched Apex, a website and inventory platform for powersports dealers, in two months. We migrated five clients. I wrote reusable migration scripts and a rollout guide for other engineers.",
      },
      {
        heading: "Editing and publishing",
        body: "I built the React and TypeScript editor around a shared page-block format. I processed saves one at a time and checked revisions to prevent lost edits. Publishing from the editor triggered a Cloud Run service to build the Astro site and deploy it to Cloudflare Pages.",
      },
      {
        heading: "Four dealer-facing agents",
        body: "I built a shared Go framework with typed tools, dealer permissions, structured output checks and human approval. Collections grouped vehicles by price and type so dealers could approve the collection and its page in one step. Promotions matched manufacturer offers to eligible vehicles, SEO drafted page metadata, and Site Health flagged indexing issues.",
      },
      {
        heading: "Agent evaluations",
        body: "I designed 24 Collections evaluations covering cases such as stale inventory, revoked access and duplicate writes on retry. I defined a benchmark to compare rules and language models on ranking quality, latency and cost.",
      },
      {
        heading: "Revv AI follow-up sequences",
        body: "I built a Go service that let sales reps revise an entire lead follow-up sequence in plain language. One MySQL transaction updated the messages, timing and step order together.",
      },
    ],
  },
  {
    title: "Software Engineer",
    job: "JPMorgan Chase",
    anchor: "experience-jpmorgan",
    date: "January 2025 – May 2026",
    summary: "I gave traders a real-time view of equity and foreign exchange positions and cut compliance reporting from several hours to under 30 minutes.",
    detailLabel: "Trading, compliance and observability",
    contents: [
      {
        heading: "Trading and settlement",
        body: "I built Java and Spring Boot services for a trading and settlement platform that handled more than a million trades a day. My GraphQL APIs let traders track exposure and profit and loss across equity and foreign exchange positions.",
      },
      {
        heading: "Compliance reporting",
        body: "I built Elasticsearch workflows for 1.2 million-plus daily transactions to speed up compliance reporting for risk managers.",
      },
      {
        heading: "Production observability",
        body: "I automated deployments to Amazon EKS and set up CloudWatch alerts that brought mean time to detection under three minutes. I used distributed traces, logs and metrics to diagnose production failures.",
      },
    ],
  },
  {
    title: "Software Engineer (part-time)",
    job: "Syracuse University",
    date: "September 2023 – November 2024",
    anchor: "experience-syracuse",
    summary: "I built a legal research assistant at the Center for Policy Research that let analysts ask questions across more than 100,000 documents.",
    detailLabel: "Legal document search and upload",
    contents: [
      {
        heading: "Legal retrieval",
        body: "I wrote an asynchronous Python pipeline that processed more than 50 PDFs per hour. I indexed document embeddings in Weaviate so the assistant could retrieve relevant passages for each question.",
      },
      {
        heading: "Research workflow",
        body: "I built the Next.js chat where researchers could upload PDFs, track indexing and ask questions once their documents were searchable.",
      },
    ],
  },
  {
    title: "Software Engineer",
    job: "LTIMindtree",
    anchor: "experience-ltimindtree",
    date: "July 2021 – December 2022",
    summary: "I built healthcare APIs for patient records, billing and claims, and cut claims and compliance reporting from 45 minutes to under 20.",
    detailLabel: "Healthcare APIs, events and reporting",
    contents: [
      {
        heading: "Patient records and claims",
        body: "I built Spring Boot APIs on a healthcare platform that handled more than two million transactions a month. I enforced role-based access to patient data and logged record access.",
      },
      {
        heading: "Streaming and reporting",
        body: "I streamed patient vitals, lab results and claims through Kafka. I rewrote PostgreSQL queries and added indexes to speed up claims and compliance reporting.",
      },
    ],
  },
];

export const reviews = [];
