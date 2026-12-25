export const contactEmail = "ajayhnd1973@gmail.com";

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
    summary: "I joined Revvable to build Apex from scratch. Think Shopify meets Framer, built specifically for powersports dealerships. We shipped in two months and migrated roughly 70 websites across five clients. I then built four AI agents into the platform and brought conversational lead sequencing to Revv AI, our CRM assistant.",
    detailLabel: "Building Apex and Revv AI",
    contents: [
      {
        heading: "A visual builder for dealerships",
        body: "I designed and built Apex Builder in React and TypeScript, giving dealers control over everything from branding and page layouts to inventory collections and vehicle detail pages. A shared content model let them switch templates without rebuilding their websites.",
      },
      {
        heading: "From editor to production",
        body: "I engineered the publishing pipeline that takes a dealer’s changes from the visual editor to a live Astro website through Cloud Run and Cloudflare, with revision checks to protect against lost edits.",
      },
      {
        heading: "One inventory, multiple storefronts",
        body: "I developed Go and MySQL services that let dealership groups share inventory across websites while independently managing brand restrictions, pricing and lead routing.",
      },
      {
        heading: "AI agents built into the platform",
        body: "I built a shared Go framework powering Collections, Promotions, SEO and Site Health. The agents help dealers merchandise inventory, match manufacturer offers, improve search visibility and catch publishing issues, with permission checks, evaluations and human approval built into the workflow.",
      },
      {
        heading: "Revv AI",
        body: "I built conversational editing for Revvable’s CRM assistant so sales reps could rewrite entire follow-up sequences in plain English, with transactional updates keeping messages, timing and step order consistent.",
      },
    ],
  },
  {
    title: "Software Engineer",
    job: "JPMorgan Chase",
    anchor: "experience-jpmorgan",
    date: "January 2025 – May 2026",
    summary: "I built software for a trading and settlement platform handling over a million trades a day. My work gave traders a real-time view of their portfolios and helped risk teams investigate trading activity and generate compliance reports faster.",
    detailLabel: "Trading systems and reliability",
    contents: [
      {
        heading: "Trading infrastructure",
        body: "I developed Java and Spring Boot microservices and GraphQL APIs that consolidated equity and foreign exchange positions, exposure and P&L.",
      },
      {
        heading: "Risk and compliance",
        body: "I built Elasticsearch workflows that made millions of transaction records searchable and reduced reporting time from hours to minutes.",
      },
      {
        heading: "Production reliability",
        body: "I automated deployments to Amazon EKS and introduced CloudWatch alerts and distributed tracing to detect and diagnose failures across services.",
      },
    ],
  },
  {
    title: "Software Engineer (part-time)",
    job: "Syracuse University",
    date: "September 2023 – November 2024",
    anchor: "experience-syracuse",
    summary: "I built an AI research assistant that let policy researchers ask questions across more than 100,000 legal documents in plain English and trace answers back to their original sources.",
    detailLabel: "Document intelligence and retrieval",
    contents: [
      {
        heading: "Document processing",
        body: "I built an asynchronous Python pipeline with FastAPI and LangChain to process legal documents, store them in Cloudflare R2 and index embeddings in Weaviate.",
      },
      {
        heading: "Retrieval and generation",
        body: "I developed a RAG pipeline that grounded AI-generated answers in relevant passages researchers could independently verify.",
      },
      {
        heading: "Research workspace",
        body: "I built a Next.js chat interface with a typed Node.js API for uploading documents, tracking indexing and exploring research.",
      },
    ],
  },
  {
    title: "Software Engineer",
    job: "LTIMindtree",
    anchor: "experience-ltimindtree",
    date: "July 2021 – December 2022",
    summary: "I started my engineering career building healthcare systems processing over two million transactions a month, spanning patient records, insurance claims, billing and real-time clinical data.",
    detailLabel: "Healthcare systems and data infrastructure",
    contents: [
      {
        heading: "Healthcare APIs",
        body: "I built Java and Spring Boot services on AWS with encrypted patient data, role-based access and auditable record access.",
      },
      {
        heading: "Event streaming",
        body: "I developed Kafka pipelines that kept patient vitals, lab results and insurance claims synchronized across services.",
      },
      {
        heading: "Database performance",
        body: "I optimized Hibernate and PostgreSQL queries, cutting claims and compliance reporting time by more than half.",
      },
    ],
  },
];

export const reviews = [];
