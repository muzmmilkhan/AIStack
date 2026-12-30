# AI Stack: The Software Development Stack in the AI Era

An interactive, single-page website that explains the base system components every modern product needs, plus the modern AI stack on top (LLMs, frameworks, agents, MCP, vector search, guardrails and evals), with real tool logos and hands-on demos.

## How to open it

Double-click `index.html`. It works offline in any modern browser (Chrome, Safari, Edge, Firefox) with no install, server or internet connection.

To share it online, upload the whole folder to any static host (Render, GitHub Pages, Netlify, Vercel, Cloudflare Pages). There is no build step: the site is served exactly as it is in this folder.

## What's inside

| Section | What you can do |
|---|---|
| **Hero** | Switch the layer tower between the base system and the AI stack |
| **Stack** | 13 base layer cards (Version Control → Deployment & Hosting → AI Coding Tools). Filter, search (press `/`), and open a card for details, tools and a link to its lab |
| **AI Stack** | 14 AI layers arranged as a map: Application → Agents & Orchestration → Data & Knowledge → Models & Compute, with Gateways, Guardrails and LLM Observability running alongside. Filter, search, and open any layer |
| **Frameworks** | Pick what you're building (chatbot, RAG, agents, multi-agent, MCP, TypeScript…) to get a framework recommendation, then compare 17 frameworks by language, type and learning curve |
| **RAG & Agents** | **RAG lab:** ask a question and watch every step (input guardrail → embed → vector search → re-rank → prompt → LLM → output check → trace), including PII redaction and prompt-injection blocking. **Agent lab:** give an agent a task and watch it call MCP tools, ask your permission for risky actions, and ignore hidden instructions in a web page |
| **Architecture** | Send a request (normal, cached, bot attack, expired token) through CDN → Security → Auth → App → Cache → DB |
| **Git lab** | A practice terminal for `git init / add / commit / push / pull`, with a teammate who pushes and a merge you have to resolve |
| **Databases** | SQL vs NoSQL vs Vector, plus a picker that recommends Supabase, NeonDB, MongoDB Atlas, Pinecone or ChromaDB |
| **Labs** | Redis caching, a token-bucket rate limiter, JWT login and tampering (a real HMAC-SHA256 signature), Email/SMS/Push notifications, plus: **File storage** (upload to S3 with a presigned URL, private bucket, expiring share links), **Secrets** (move a key into `.env`, `.gitignore`, GitHub push protection, Vault, key rotation), **Payments** (Stripe checkout with test cards, 3-D Secure, webhooks, idempotency) and **Encryption** (HTTP vs HTTPS on café Wi-Fi, plain text vs SHA-256 vs salted PBKDF2, computed for real in your browser) |
| **DevOps labs** | **Docker** (Dockerfile → image layers → containers, build cache and why layer order matters), **CI/CD** (a GitHub Actions pipeline that blocks a failing test, ships a clean commit and rolls back a bad deploy), **Kubernetes** (load balancer, autoscaling from 2 to 10 pods, self-healing after a crash), **CDN** (edge caching on a world map: origin vs MISS vs HIT load times) and **Monitoring** (live Prometheus/Grafana-style charts, alert rules that fire and resolve, and logs) |
| **Process** | The 11 steps from BRD → PRD → HLD → LLD → … → Deployment, with an auto-play mode |
| **AI Tools** | A simulated Cursor edit, AI coding tools (Cursor, Claude Code, Copilot, Codex, Windsurf, Cline…) and best practices |
| **Growth** | Social platforms, business models, and a profit calculator that includes AI costs |
| **My Stack** | Collect tools as you browse, load a preset (including "Modern AI Agent App"), and copy the result as text |

All labs are simulations that run entirely in your browser. No real AI model, payment, upload or deploy happens, and nothing is sent anywhere.

## Editing the content

- **`js/data.js`**: the base system layers, the request simulator, the process steps, growth content and the My Stack presets.
- **`js/data-ai.js`**: the AI stack layers, the AI map tiers, the framework chooser and comparison table, the RAG sample questions, and the agent tasks and MCP servers.

Change a description, add a tool, or reorder steps there. You don't need to touch the other files.

```js
{ name: "LangGraph", logo: "langgraph", tag: "Py · TS", bestFor: "Graph-based, stateful agents..." }
```

`logo` is a file name in `assets/logos/`, without `.svg`.

## Folder layout

```
index.html          page structure
css/styles.css      design (dark + light theme, responsive)
js/data.js          base system content (edit this)
js/data-ai.js       AI stack content (edit this)
js/app.js           interactivity
js/labs-extra.js    storage, secrets, payments, encryption and DevOps labs
js/icons.js         line icons (Lucide)
js/logos.js         logo list and colours
assets/logos/       brand logo SVGs
assets/favicon.svg  site logo
```

## About the logos

- Brand logos come from [Simple Icons](https://simpleicons.org) (CC0), shown in each brand's official colour.
- Brands that aren't in Simple Icons appear as **letter badges** in a matching colour (for example "S3", "Tw" or "LS"). Some brands asked Simple Icons to remove their logos, and some newer AI tools aren't in it yet:
  - **Base system:** AWS (S3, SES, SNS, CloudFront, Parameter Store), Azure Blob, Pinecone, ChromaDB, Memcached, SendGrid, Twilio, Exotel, LinkedIn, Render.
  - **AI stack:** OpenAI, AWS, Amazon Bedrock, LlamaIndex, Cohere, Weaviate, DSPy, Semantic Kernel, AutoGen, Mastra, RunPod, Lambda, Groq, Together AI, Unsloth, Unstructured, LlamaParse, Docling, Firecrawl, Tavily, Exa, Browserbase, Composio, Guardrails AI, Lakera, LangSmith, Langfuse, Phoenix, Helicone, Promptfoo, Ragas, LiteLLM, Portkey, Flowise, Lovable.
- If you have permission to use an official logo, save it over the matching file in `assets/logos/` (for example `aws-s3.svg` or `langfuse.svg`) and it will show everywhere. If the new logo has its own background, add `badge: true` for it in `js/logos.js` so it fills the tile.
- Line icons come from [Lucide](https://lucide.dev) (ISC licence).
- All trademarks belong to their respective owners.
