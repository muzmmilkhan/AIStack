/* All website content lives here. Edit this file to change text, tools or logos.
   logo: file name in assets/logos/ (without .svg)   icon: a line icon name from js/icons.js */

window.GROUPS = [
  { id: "all", label: "All layers" },
  { id: "code", label: "Code & AI" },
  { id: "data", label: "Data" },
  { id: "users", label: "Users & Money" },
  { id: "ops", label: "Ops & Security" },
];

window.CATEGORIES = [
  {
    id: "version-control",
    name: "Version Control",
    short: "Git & GitHub",
    icon: "git-branch",
    color: "#F05033",
    group: "code",
    tagline: "Track every change, collaborate safely, automate everything.",
    description:
      "Version control records every change to your code, so you can go back in time, work in parallel on branches, and review work before it is merged. Git runs on your machine; GitHub hosts your repositories online for collaboration, code review (Pull Requests) and automation (GitHub Actions).",
    aiTip:
      "AI writes code fast, and version control is your safety net. Commit small, review AI-generated changes in Pull Requests, and roll back the moment a suggestion breaks something.",
    concepts: ["Repository", "Commit", "Branch", "Merge", "Pull Request", "CI/CD"],
    tools: [
      { name: "Git", logo: "git", bestFor: "Distributed version control that runs on your machine" },
      { name: "GitHub", logo: "github", bestFor: "Hosting, Pull Requests, Issues and team collaboration" },
      { name: "GitHub Actions", logo: "githubactions", bestFor: "CI/CD: test and deploy automatically on every push" },
      { name: "GitLab", logo: "gitlab", bestFor: "All-in-one DevOps alternative, self-hostable" },
    ],
    lab: "git-lab",
  },
  {
    id: "databases",
    name: "Databases",
    short: "SQL · NoSQL · Vector",
    icon: "database",
    color: "#3ECF8E",
    group: "data",
    tagline: "The permanent home for your data, including AI embeddings.",
    description:
      "Every app needs somewhere permanent to keep its data. Relational (SQL) databases store structured rows with strict schemas and relationships. NoSQL databases store flexible JSON-like documents. Vector databases store embeddings, numeric fingerprints of meaning, so AI apps can search by similarity.",
    aiTip:
      "Vector databases power RAG (Retrieval-Augmented Generation): store embeddings of your documents, find the most relevant chunks for a question, and give them to the LLM as context.",
    concepts: ["Schema", "Tables & Rows", "Documents", "Indexes", "Embeddings", "Similarity search", "ACID"],
    tools: [
      { name: "Supabase", logo: "supabase", tag: "SQL", bestFor: "Postgres + auth + storage + realtime: an all-in-one backend" },
      { name: "NeonDB", logo: "neon", tag: "SQL", bestFor: "Serverless Postgres with branching that scales to zero" },
      { name: "PostgreSQL", logo: "postgresql", tag: "SQL", bestFor: "The open-source relational workhorse (with pgvector for AI)" },
      { name: "MongoDB Atlas", logo: "mongodb", tag: "NoSQL", bestFor: "Managed document database for flexible schemas" },
      { name: "Pinecone", logo: "pinecone", tag: "Vector", bestFor: "Fully managed vector DB for production semantic search" },
      { name: "ChromaDB", logo: "chromadb", tag: "Vector", bestFor: "Open-source, embeddable vector DB for local AI prototypes" },
    ],
    lab: "db-lab",
  },
  {
    id: "caching",
    name: "Caching Layer",
    short: "Redis & Memcached",
    icon: "zap",
    color: "#FF4438",
    group: "data",
    tagline: "Serve hot data from memory, 10–100× faster than the database.",
    description:
      "A cache keeps frequently used data in memory so you don't hit the database every time. Reading from RAM takes about 1 ms, versus 50–200 ms for a database query, so pages get faster and the database gets far less load.",
    aiTip:
      "Cache expensive LLM responses and embeddings. The same prompt gets an instant answer, and your AI API bill goes down.",
    concepts: ["Cache hit / miss", "TTL (time-to-live)", "Invalidation", "Session store", "In-memory"],
    tools: [
      { name: "Redis", logo: "redis", bestFor: "In-memory store: cache, sessions, queues, pub/sub, rate limits" },
      { name: "Memcached", logo: "memcached", bestFor: "Simple, very fast distributed key-value cache" },
      { name: "Upstash", logo: "upstash", bestFor: "Serverless Redis with pay-per-request pricing" },
    ],
    lab: "labs",
    labTab: "cache",
  },
  {
    id: "storage",
    name: "File Storage",
    short: "S3 · Azure Blob · GCS",
    icon: "hard-drive",
    color: "#569A31",
    group: "data",
    tagline: "Cheap, durable homes for videos, audio, images and documents.",
    description:
      "Databases are not built for big files. Object storage keeps videos, audio, images, PDFs and backups as objects inside buckets, each with its own URL. It's cheap, extremely durable (99.999999999%), and grows without limit.",
    aiTip:
      "Keep user uploads for RAG, training data, generated images and audio, and model files in object storage. Save only the file's URL in your database.",
    concepts: ["Bucket", "Object", "Pre-signed URL", "Storage classes", "Lifecycle rules"],
    tools: [
      { name: "AWS S3", logo: "aws-s3", bestFor: "The industry-standard object store" },
      { name: "Azure Blob Storage", logo: "azure-blob", bestFor: "Object storage for the Microsoft Azure ecosystem" },
      { name: "Google Cloud Storage", logo: "googlecloudstorage", bestFor: "Object storage tightly integrated with GCP and AI services" },
    ],
    lab: "labs",
    labTab: "storage",
  },
  {
    id: "notifications",
    name: "Notifications",
    short: "Email · SMS · Push",
    icon: "bell",
    color: "#F22F46",
    group: "users",
    tagline: "Bring users back with OTPs, receipts, alerts and reminders.",
    description:
      "Notifications keep users engaged. Pick the channel by urgency: email for detailed messages, SMS for critical alerts and OTPs, and push notifications for real-time engagement in your mobile or web app.",
    aiTip:
      "Use AI to personalise message content and pick the best send time, but always respect opt-outs and local regulations.",
    concepts: ["Transactional vs marketing", "OTP", "Templates", "Delivery rate", "Opt-in / opt-out"],
    tools: [
      { name: "Amazon SES", logo: "amazon-ses", tag: "Email", bestFor: "Very low-cost, high-volume email sending" },
      { name: "Amazon SNS", logo: "amazon-sns", tag: "SMS / Push", bestFor: "Pub/sub fan-out to SMS, push and other services" },
      { name: "SendGrid", logo: "sendgrid", tag: "Email", bestFor: "Email with templates, analytics and deliverability tools" },
      { name: "Twilio", logo: "twilio", tag: "SMS", bestFor: "SMS, WhatsApp and voice APIs worldwide" },
      { name: "Firebase (FCM)", logo: "firebase", tag: "Push", bestFor: "Free push notifications for Android, iOS and web" },
      { name: "Exotel", logo: "exotel", tag: "SMS / Voice", bestFor: "Cloud telephony and SMS, popular in India" },
    ],
    lab: "labs",
    labTab: "notify",
  },
  {
    id: "auth",
    name: "Authentication",
    short: "JWT · OAuth · Auth0",
    icon: "key-round",
    color: "#EB5424",
    group: "users",
    tagline: "Know who your users are, and what they're allowed to do.",
    description:
      "Authentication answers \"who are you?\" and authorization answers \"what can you do?\". Modern apps use signed tokens (JWT) and social login (OAuth) and often hand the hard parts to a managed provider.",
    aiTip:
      "Never let AI-generated code invent its own crypto. Use a proven provider, hash passwords with bcrypt or argon2, and put authentication in front of your AI endpoints so they can't be abused.",
    concepts: ["JWT", "OAuth 2.0", "SSO", "MFA", "Password hashing", "Sessions", "Roles (RBAC)"],
    tools: [
      { name: "JWT", logo: "jsonwebtokens", bestFor: "Signed tokens carrying user claims, for stateless auth" },
      { name: "OAuth 2.0 / OpenID", logo: "openid", bestFor: "The standard behind \"Login with Google / GitHub\"" },
      { name: "Auth0", logo: "auth0", bestFor: "Managed identity: social login, MFA, enterprise SSO" },
      { name: "Firebase Auth", logo: "firebase", bestFor: "Quick, easy auth for mobile and web apps" },
      { name: "Clerk", logo: "clerk", bestFor: "Drop-in sign-in UI and user management for React / Next.js" },
      { name: "Custom Auth", icon: "fingerprint", bestFor: "Your own bcrypt + JWT + refresh tokens: full control, full responsibility" },
    ],
    lab: "labs",
    labTab: "jwt",
  },
  {
    id: "monitoring",
    name: "Monitoring & Logging",
    short: "Prometheus · Grafana · ELK",
    icon: "activity",
    color: "#F46800",
    group: "ops",
    tagline: "You can't fix what you can't see.",
    description:
      "Metrics tell you what is happening (CPU, latency, error rate), logs tell you why, and alerts warn you before users start complaining. Together they keep your system healthy and fast.",
    aiTip:
      "Track AI-specific metrics too: tokens used, cost per request, model latency, and failure or bad-answer reports.",
    concepts: ["Metrics", "Logs", "Traces", "Dashboards", "Alerts", "SLOs"],
    tools: [
      { name: "Prometheus", logo: "prometheus", bestFor: "Collects and stores time-series metrics" },
      { name: "Grafana", logo: "grafana", bestFor: "Dashboards and alerting on top of your metrics" },
      { name: "ELK Stack", logo: "elasticstack", bestFor: "Elasticsearch + Logstash + Kibana: search and visualise logs" },
      { name: "Sentry", logo: "sentry", bestFor: "Error tracking with full stack traces" },
      { name: "Datadog", logo: "datadog", bestFor: "All-in-one hosted observability platform" },
    ],
    lab: "devops-labs",
    labTab: "monitor",
  },
  {
    id: "security",
    name: "Security Layers",
    short: "Encryption · Rate limits · Firewalls",
    icon: "shield-check",
    color: "#7C5CFF",
    group: "ops",
    tagline: "Defence in depth: every layer stops a different attack.",
    description:
      "Security comes in layers. Encrypt data in transit (HTTPS/TLS) and at rest, rate-limit requests to stop abuse and brute-force attacks, and use a firewall (WAF) to block malicious traffic before it reaches your servers.",
    aiTip:
      "AI endpoints are expensive targets. Rate-limit per user, validate every input, and guard against prompt injection.",
    concepts: ["TLS / HTTPS", "Encryption at rest", "Rate limiting", "WAF", "DDoS protection", "OWASP Top 10", "Input validation"],
    tools: [
      { name: "Encryption", icon: "lock", bestFor: "AES-256 for data at rest, TLS for data in transit" },
      { name: "Rate Limiting", icon: "gauge", bestFor: "Token bucket or sliding window, often built on Redis" },
      { name: "Firewall / WAF", icon: "brick-wall", bestFor: "Blocks SQL injection, XSS and bad bots" },
      { name: "Cloudflare", logo: "cloudflare", bestFor: "WAF, DDoS protection and bot management" },
      { name: "Let's Encrypt", logo: "letsencrypt", bestFor: "Free, automated TLS certificates" },
      { name: "OWASP", logo: "owasp", bestFor: "The Top 10 web-security risks checklist" },
    ],
    lab: "labs",
    labTab: "rate",
  },
  {
    id: "cdn",
    name: "CDN",
    short: "Cloudflare · CloudFront",
    icon: "globe",
    color: "#F38020",
    group: "ops",
    tagline: "Deliver content from the server closest to every user.",
    description:
      "A Content Delivery Network copies your static files (images, JavaScript, CSS, videos) to servers around the world, so each user downloads from the nearest location. Pages load faster and your main (origin) server gets less traffic.",
    aiTip:
      "Edge networks now run code, and even AI inference, close to users through edge functions.",
    concepts: ["Edge location", "Origin server", "Cache-Control", "Latency", "Edge functions"],
    tools: [
      { name: "Cloudflare", logo: "cloudflare", bestFor: "Global CDN, security and edge Workers" },
      { name: "AWS CloudFront", logo: "aws-cloudfront", bestFor: "AWS's CDN, pairs naturally with S3" },
      { name: "Vercel Edge Network", logo: "vercel", bestFor: "Zero-config CDN for front-end apps" },
    ],
    lab: "devops-labs",
    labTab: "cdn",
  },
  {
    id: "deploy",
    name: "Deployment & Hosting",
    short: "Docker · Kubernetes · Render",
    icon: "container",
    color: "#2496ED",
    group: "ops",
    tagline: "Package once, run anywhere, ship many times a day.",
    description:
      "Docker packages your app and everything it needs into an image that runs the same everywhere. A CI/CD pipeline tests and deploys every push automatically. In production, a platform like Render or a Kubernetes cluster runs your containers, restarts them if they crash and adds copies when traffic grows.",
    aiTip:
      "Let AI draft your Dockerfile and CI workflow, then read every line: drafts often skip health checks, run as root or bake secrets into the image.",
    concepts: ["Container", "Image & layers", "CI/CD pipeline", "Staging vs production", "Autoscaling", "Health checks", "Rollback", "Zero-downtime deploy"],
    tools: [
      { name: "Docker", logo: "docker", bestFor: "Package your app into a portable container image" },
      { name: "Kubernetes", logo: "kubernetes", bestFor: "Run containers at scale: autoscaling, self-healing, rolling updates" },
      { name: "Render", logo: "render", bestFor: "Simple hosting for web apps, static sites, workers and databases" },
      { name: "Vercel", logo: "vercel", bestFor: "Front-end and Next.js hosting with preview deploys for every pull request" },
      { name: "AWS ECS & Lambda", logo: "aws", bestFor: "Containers and serverless functions on AWS" },
      { name: "Google Cloud Run", logo: "googlecloud", bestFor: "Run a container that scales to zero when idle" },
    ],
    lab: "devops-labs",
    labTab: "docker",
  },
  {
    id: "env",
    name: "Environment & Secrets",
    short: "Vault · Parameter Store",
    icon: "lock-keyhole",
    color: "#C7A600",
    group: "ops",
    tagline: "Keep API keys and passwords out of your code.",
    description:
      "API keys, database passwords and settings differ between development, staging and production, and must never be hard-coded or committed to Git. Environment-management tools store them securely and hand them to your app when it starts.",
    aiTip:
      "Never paste secrets into AI chats or prompts, and add .env to .gitignore. AI-assisted commits can leak keys if you're not careful.",
    concepts: ["Environment variables", ".env files", "Secret rotation", "Dev / Staging / Prod", "Least privilege"],
    tools: [
      { name: "HashiCorp Vault", logo: "vault", bestFor: "Enterprise secrets with dynamic credentials and rotation" },
      { name: "AWS Parameter Store", logo: "aws-parameter-store", bestFor: "Simple, low-cost config and secrets for AWS apps" },
      { name: "dotenv", logo: "dotenv", bestFor: ".env files for local development" },
    ],
    lab: "labs",
    labTab: "secrets",
  },
  {
    id: "payments",
    name: "Payment Gateways",
    short: "Stripe & Razorpay",
    icon: "credit-card",
    color: "#635BFF",
    group: "users",
    tagline: "Turn your product into a business.",
    description:
      "Payment gateways let you accept cards, UPI, wallets and subscriptions without ever touching raw card data. They handle PCI compliance, fraud checks and payouts for you.",
    aiTip:
      "Usage-based billing suits AI products: charge per credit or token, and use webhooks to keep payment status in sync with your app.",
    concepts: ["Checkout", "Subscriptions", "Webhooks", "Refunds", "PCI-DSS", "Usage-based billing"],
    tools: [
      { name: "Stripe", logo: "stripe", bestFor: "Global payments, subscriptions and developer-friendly APIs" },
      { name: "Razorpay", logo: "razorpay", bestFor: "India: UPI, cards, net-banking and wallets" },
      { name: "PayPal", logo: "paypal", bestFor: "Trusted checkout for international buyers" },
    ],
    lab: "labs",
    labTab: "pay",
  },
  {
    id: "ai-tools",
    name: "AI Coding Tools",
    short: "Cursor · Claude Code · Copilot",
    icon: "sparkles",
    color: "#A855F7",
    group: "code",
    tagline: "Your AI pair programmer, from idea to tested code.",
    description:
      "AI coding assistants autocomplete code, explain unfamiliar codebases, generate tests and refactor across many files from plain-English prompts. The newest agentic tools take a whole task: they plan, edit many files, run the tests and open a pull request, while you review.",
    aiTip:
      "You're still the engineer: review every change, keep tests passing, and give the AI good context (PRD, architecture, coding rules).",
    concepts: ["Autocomplete", "Chat with codebase", "Agentic coding", "Prompting", "Context files (rules)", "Code review", "Vibe coding"],
    tools: [
      { name: "Cursor", logo: "cursor", tag: "IDE", bestFor: "AI-first code editor built on VS Code" },
      { name: "Claude Code", logo: "claudecode", tag: "Agent", bestFor: "Agentic coding in your terminal and IDE: plans, edits, runs tests" },
      { name: "GitHub Copilot", logo: "githubcopilot", tag: "IDE", bestFor: "AI pair programmer and coding agent inside GitHub and your IDE" },
      { name: "OpenAI Codex", logo: "openai", tag: "Agent", bestFor: "OpenAI's coding agent for the terminal and cloud" },
      { name: "Windsurf", logo: "windsurf", tag: "IDE", bestFor: "Agentic AI IDE" },
      { name: "Cline", logo: "cline", tag: "Agent", bestFor: "Open-source coding agent inside VS Code" },
      { name: "Replit", logo: "replit", tag: "App builder", bestFor: "Build and deploy full apps from a prompt in the browser" },
      { name: "Lovable", logo: "lovable", tag: "App builder", bestFor: "Prompt-to-web-app builder for non-developers" },
      { name: "Claude", logo: "claude", tag: "Chat", bestFor: "AI assistant for code, reasoning and long documents" },
    ],
    lab: "ai-tools",
  },
];

/* Request flow for the interactive architecture diagram */
window.FLOW = [
  { id: "user", name: "User", sub: "Browser / App", icon: "user" },
  { id: "cdn", name: "CDN", sub: "Cloudflare", logo: "cloudflare", cat: "cdn" },
  { id: "security", name: "Security", sub: "WAF + Rate limit", icon: "shield-check", cat: "security" },
  { id: "auth", name: "Auth", sub: "JWT / OAuth", logo: "auth0", cat: "auth" },
  { id: "app", name: "App Server", sub: "API + AI", icon: "server" },
  { id: "cache", name: "Cache", sub: "Redis", logo: "redis", cat: "caching" },
  { id: "db", name: "Database", sub: "Postgres + Vector", logo: "supabase", cat: "databases" },
];
window.FLOW_SIDE = [
  { id: "storage", name: "File Storage", logo: "aws-s3", cat: "storage" },
  { id: "notifications", name: "Notifications", logo: "twilio", cat: "notifications" },
  { id: "payments", name: "Payments", logo: "stripe", cat: "payments" },
  { id: "monitoring", name: "Monitoring", logo: "grafana", cat: "monitoring" },
  { id: "env", name: "Secrets", logo: "vault", cat: "env" },
  { id: "git", name: "Git & CI/CD", logo: "github", cat: "version-control" },
];

window.SCENARIOS = {
  normal: {
    label: "Normal request",
    steps: [
      ["user", "GET /api/profile from Mumbai", 0],
      ["cdn", "Static assets served from the nearest edge (HIT). API call forwarded to the origin.", 12],
      ["security", "TLS ✓  WAF rules ✓  Rate limit 3/100 ✓", 3],
      ["auth", "JWT signature valid ✓  user_id = 42", 2],
      ["app", "getProfile() running. DB credentials loaded from Vault.", 6, null, "env"],
      ["cache", "Redis: cache MISS for user:42", 1],
      ["db", "SELECT * FROM users WHERE id = 42", 118],
      ["cache", "Result saved in Redis (TTL 60s)", 1],
      ["app", "200 OK: profile returned. Metrics sent to Prometheus / Grafana.", 2, "ok", "monitoring"],
    ],
  },
  cached: {
    label: "Cached request",
    steps: [
      ["user", "GET /api/profile (second visit)", 0],
      ["cdn", "Edge HIT for assets. API call forwarded.", 10],
      ["security", "TLS ✓  WAF ✓  Rate limit 4/100 ✓", 3],
      ["auth", "JWT valid ✓", 2],
      ["app", "getProfile() running", 4],
      ["cache", "Redis: cache HIT for user:42 ⚡ (database skipped)", 1],
      ["app", "200 OK, about 6× faster than a cache miss", 1, "ok", "monitoring"],
    ],
  },
  attack: {
    label: "Bot attack",
    steps: [
      ["user", "POST /login ×500 in 10 seconds (bot)", 0],
      ["cdn", "Cloudflare bot score: 2/99 (very likely a bot)", 4],
      ["security", "Rate limit exceeded → 429 Too Many Requests. IP blocked by the WAF.", 1, "bad"],
    ],
  },
  expired: {
    label: "Expired token",
    steps: [
      ["user", "GET /api/orders with an old token", 0],
      ["cdn", "Forwarded to the origin", 11],
      ["security", "TLS ✓  WAF ✓  Rate limit ✓", 3],
      ["auth", "JWT expired (exp < now) → 401 Unauthorized. Client refreshes the token.", 1, "bad"],
    ],
  },
};

window.DB_USECASES = [
  {
    id: "relational",
    label: "Users, orders & payments",
    type: "SQL",
    pick: ["postgresql", "neon"],
    why: "Data with strict relationships (a user has many orders, an order has many items) and transactions that must never half-complete. Relational SQL with ACID guarantees is the right fit.",
  },
  {
    id: "backend",
    label: "A full backend, fast (DB + auth + storage)",
    type: "SQL",
    pick: ["supabase"],
    why: "Supabase gives you Postgres plus authentication, file storage, realtime and auto-generated APIs in one dashboard. Ideal for MVPs and solo builders.",
  },
  {
    id: "serverless",
    label: "Serverless Postgres + a DB branch per PR",
    type: "SQL",
    pick: ["neon"],
    why: "NeonDB separates storage from compute: it scales to zero when idle and lets you create instant database branches for every feature or pull request.",
  },
  {
    id: "flexible",
    label: "Product catalog with varying fields",
    type: "NoSQL",
    pick: ["mongodb"],
    why: "When every record can have a different shape (a phone has 'screen size', a T-shirt has 'fabric'), a document database like MongoDB Atlas avoids rigid schemas.",
  },
  {
    id: "rag",
    label: "Chat with my PDFs (RAG) in production",
    type: "Vector",
    pick: ["pinecone"],
    why: "Store embeddings of document chunks and retrieve the most similar ones in milliseconds at scale. Pinecone is fully managed, so there are no servers to tune.",
  },
  {
    id: "prototype",
    label: "Local AI prototype / notebook",
    type: "Vector",
    pick: ["chromadb"],
    why: "ChromaDB is open source and runs inside your Python process with one pip install. Perfect for experimenting before you choose a production database.",
  },
];

window.DB_TYPES = {
  SQL: {
    icon: "layout-grid",
    title: "Relational (SQL)",
    text: "Tables, rows and columns with a fixed schema. Relationships via foreign keys. Strong consistency (ACID).",
    sample:
      "<span class=\"tk-k\">SELECT</span> name, plan <span class=\"tk-k\">FROM</span> users\n<span class=\"tk-k\">WHERE</span> id = <span class=\"tk-n\">42</span>;\n\n id | name   | plan\n----+--------+------\n 42 | Aisha  | pro",
  },
  NoSQL: {
    icon: "file-text",
    title: "Document (NoSQL)",
    text: "Flexible JSON-like documents. Each record can have different fields. Scales horizontally with ease.",
    sample:
      "{\n  <span class=\"tk-s\">\"_id\"</span>: <span class=\"tk-s\">\"p_981\"</span>,\n  <span class=\"tk-s\">\"name\"</span>: <span class=\"tk-s\">\"Smartphone X\"</span>,\n  <span class=\"tk-s\">\"specs\"</span>: { <span class=\"tk-s\">\"screen\"</span>: <span class=\"tk-n\">6.1</span>, <span class=\"tk-s\">\"5g\"</span>: <span class=\"tk-k\">true</span> },\n  <span class=\"tk-s\">\"tags\"</span>: [<span class=\"tk-s\">\"mobile\"</span>, <span class=\"tk-s\">\"new\"</span>]\n}",
  },
  Vector: {
    icon: "brain",
    title: "Vector DB",
    text: "Stores embeddings: lists of numbers that capture meaning. Finds 'similar' items, not exact matches. Powers RAG and semantic search.",
    sample:
      "<span class=\"tk-c\">// \"How do I reset my password?\"</span>\nembedding = [<span class=\"tk-n\">0.021</span>, <span class=\"tk-n\">-0.334</span>, <span class=\"tk-n\">0.718</span>, … <span class=\"tk-n\">1536 dims</span>]\n\nquery(top_k=<span class=\"tk-n\">3</span>) →\n  <span class=\"tk-n\">0.94</span>  \"Account recovery guide\"\n  <span class=\"tk-n\">0.89</span>  \"Login troubleshooting\"",
  },
};

window.PROCESS = [
  {
    id: "brd", short: "BRD", name: "Business Requirement Document", phase: "Plan", icon: "target",
    who: "Founders, business stakeholders",
    what: "Why are we building this? Defines the business problem, goals, target users, success metrics, budget and timeline.",
    output: "BRD: the 'why' and the business case",
    tools: ["notion", "confluence"],
    ai: "Use AI to research the market and draft a first version, then validate it with real users.",
  },
  {
    id: "prd", short: "PRD", name: "Product Requirement Document", phase: "Plan", icon: "clipboard-list",
    who: "Product manager",
    what: "What exactly will we build? Features, user stories, acceptance criteria and priorities (MVP now vs later).",
    output: "PRD with user stories and acceptance criteria",
    tools: ["notion", "jira"],
    ai: "Turn the BRD into user stories with AI. A clear PRD also becomes great context for AI coding tools later.",
  },
  {
    id: "hld", short: "HLD", name: "High-Level Design", phase: "Design", icon: "network",
    who: "Architect / tech lead",
    what: "The big picture: major components, services, data flow and stack choices (which database, cache, auth, cloud).",
    output: "System architecture diagram",
    tools: ["miro", "figma"],
    ai: "Ask AI to compare stack options and list the trade-offs. You make the final call.",
  },
  {
    id: "lld", short: "LLD", name: "Low-Level Design", phase: "Design", icon: "boxes",
    who: "Developers",
    what: "Detailed design of each module: database schemas, API endpoints, classes, sequence diagrams and error handling.",
    output: "DB schema + API contracts (OpenAPI)",
    tools: ["notion", "postman"],
    ai: "Generate schema drafts and OpenAPI specs with AI, then review them as a team.",
  },
  {
    id: "sprint", short: "Sprint", name: "Sprint Planning", phase: "Plan", icon: "calendar-range",
    who: "Whole team + scrum master",
    what: "Break the work into tasks, estimate them, and plan 1–2 week sprints with clear goals.",
    output: "Sprint backlog on a board",
    tools: ["jira", "trello"],
    ai: "AI can split big epics into smaller tasks and suggest estimates.",
  },
  {
    id: "wireframe", short: "Wireframe", name: "Wireframing", phase: "Design", icon: "layout-template",
    who: "UI/UX designer",
    what: "Sketch screens and user flows, moving from low-fidelity boxes to high-fidelity clickable prototypes.",
    output: "Clickable Figma prototype",
    tools: ["figma", "miro"],
    ai: "AI design tools can generate first UI drafts from a text description.",
  },
  {
    id: "architecture", short: "Arch", name: "Architecture Setup", phase: "Build", icon: "blocks",
    who: "Tech lead / DevOps",
    what: "Set up the real foundation: repository, environments, CI/CD, infrastructure and all the base system components on this page.",
    output: "A working project skeleton",
    tools: ["github", "docker", "kubernetes"],
    ai: "Generate boilerplate, Dockerfiles and CI configs in minutes, then review them.",
  },
  {
    id: "coding", short: "Code", name: "Coding", phase: "Build", icon: "code-xml",
    who: "Developers",
    what: "Build features branch by branch, open Pull Requests and review each other's code.",
    output: "Merged, reviewed features",
    tools: ["cursor", "claudecode", "githubcopilot", "github"],
    ai: "AI pair programming is the biggest speed-up of the AI era. Review every diff it produces.",
  },
  {
    id: "testing", short: "Test", name: "Testing", phase: "Quality", icon: "flask-conical",
    who: "QA engineers + developers",
    what: "Unit, integration, end-to-end, performance and security tests.",
    output: "Test reports and coverage",
    tools: ["jest", "postman", "cypress", "selenium"],
    ai: "Have AI generate test cases, especially edge cases you didn't think of.",
  },
  {
    id: "fixing", short: "Fix", name: "Bug Fixing", phase: "Quality", icon: "wrench",
    who: "Developers",
    what: "Triage bugs by severity, fix them, re-test, and add tests so they never come back.",
    output: "Stable release candidate",
    tools: ["jira", "sentry"],
    ai: "Paste stack traces into an AI assistant for root-cause hints.",
  },
  {
    id: "deploy", short: "Deploy", name: "Deployment", phase: "Ship", icon: "rocket",
    who: "DevOps",
    what: "Release to production through CI/CD, monitor closely, and keep a rollback plan ready.",
    output: "Live product 🚀",
    tools: ["githubactions", "docker", "vercel"],
    ai: "AI-assisted monitoring can summarise incidents and suggest fixes after release.",
  },
];

window.AI_DEMO = {
  prompt: "Add Redis caching to getUser() with a 60 second TTL",
  code: [
    ["c", "// ✨ Cursor: Added a cache-aside pattern"],
    ["", "<span class=\"tk-k\">async function</span> <span class=\"tk-f\">getUser</span>(id) {"],
    ["+", "  <span class=\"tk-k\">const</span> key = <span class=\"tk-s\">`user:${id}`</span>;"],
    ["+", "  <span class=\"tk-k\">const</span> cached = <span class=\"tk-k\">await</span> redis.<span class=\"tk-f\">get</span>(key);"],
    ["+", "  <span class=\"tk-k\">if</span> (cached) <span class=\"tk-k\">return</span> JSON.<span class=\"tk-f\">parse</span>(cached);"],
    ["", ""],
    ["", "  <span class=\"tk-k\">const</span> user = <span class=\"tk-k\">await</span> db.users.<span class=\"tk-f\">findById</span>(id);"],
    ["+", "  <span class=\"tk-k\">await</span> redis.<span class=\"tk-f\">set</span>(key, JSON.<span class=\"tk-f\">stringify</span>(user), { EX: <span class=\"tk-n\">60</span> });"],
    ["", "  <span class=\"tk-k\">return</span> user;"],
    ["", "}"],
  ],
};

window.AI_PRACTICES = [
  { icon: "file-text", title: "Give context", text: "Share the PRD, architecture and coding rules so the AI writes code that fits your project." },
  { icon: "git-pull-request", title: "Review every diff", text: "Read AI changes like a teammate's Pull Request. You own the code that ships." },
  { icon: "flask-conical", title: "Test first", text: "Ask the AI for tests, and keep them passing. Tests catch confident-but-wrong code." },
  { icon: "lock", title: "Protect secrets", text: "Never paste API keys or customer data into prompts. Keep .env files out of Git." },
  { icon: "git-commit-horizontal", title: "Commit small", text: "Small commits make it easy to undo a bad suggestion without losing good work." },
  { icon: "brain", title: "Keep learning", text: "Ask the AI to explain its code. Understanding beats copy-paste." },
];

window.SOCIAL = [
  { name: "LinkedIn", logo: "linkedin", use: "B2B audience, founder stories" },
  { name: "X", logo: "x", use: "Build in public, tech community" },
  { name: "YouTube", logo: "youtube", use: "Tutorials and demos" },
  { name: "Instagram", logo: "instagram", use: "Reels and short behind-the-scenes clips" },
  { name: "Product Hunt", logo: "producthunt", use: "Launch day spotlight" },
  { name: "Reddit", logo: "reddit", use: "Niche communities and feedback" },
  { name: "Discord", logo: "discord", use: "Your own user community" },
  { name: "Medium", logo: "medium", use: "Long-form technical blogs" },
];

window.BIZ_MODELS = [
  { icon: "repeat", name: "Subscription (SaaS)", text: "Monthly or yearly plans. Predictable recurring revenue (MRR).", pro: "Predictable", con: "Must keep delivering value" },
  { icon: "sparkles", name: "Freemium", text: "Free tier to attract users, paid tier for power features.", pro: "Fast growth", con: "Free users still cost money" },
  { icon: "cpu", name: "Usage-based", text: "Pay per credit, API call or token. A natural fit for AI products.", pro: "Revenue tracks your costs", con: "Less predictable" },
  { icon: "dollar-sign", name: "One-time license", text: "Pay once, own it. Common for templates, tools and courses.", pro: "Simple", con: "No recurring income" },
  { icon: "users", name: "Marketplace", text: "Take a commission on transactions between buyers and sellers.", pro: "Scales with network", con: "Chicken-and-egg start" },
];

window.PRESETS = {
  "AI SaaS Starter": ["GitHub", "Supabase", "Pinecone", "Redis", "AWS S3", "SendGrid", "Clerk", "Sentry", "cdn:Cloudflare", "dotenv", "Stripe", "Render", "Cursor"],
  "India-first Startup": ["GitHub", "NeonDB", "MongoDB Atlas", "Redis", "AWS S3", "Exotel", "Firebase (FCM)", "Firebase Auth", "Grafana", "cdn:Cloudflare", "AWS Parameter Store", "Razorpay", "Cursor"],
  "Modern AI Agent App": ["GitHub", "Supabase", "Redis", "AWS S3", "Clerk", "Sentry", "cdn:Cloudflare", "dotenv", "Stripe", "Docker", "Claude Code",
    "llms:Claude", "OpenRouter", "LangGraph", "Model Context Protocol", "pgvector", "Unstructured", "Langfuse", "Guardrails AI", "Next.js", "Vercel AI SDK"],
  "Enterprise Grade": ["GitLab", "PostgreSQL", "Pinecone", "Redis", "Azure Blob Storage", "Amazon SES", "Auth0", "Prometheus", "Grafana", "ELK Stack", "Firewall / WAF", "AWS CloudFront", "HashiCorp Vault", "Stripe", "Docker", "Kubernetes", "GitHub Copilot"],
};
