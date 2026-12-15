---
title: "What's New in Cloudflare AI Web 6.0"
description: "Cloudflare AI Web 6.0 is out: unified in-chat image generation with reference-image reuse, zero-key AI Gateway hosting and Personal Providers, document/web/AI Search context injection, a 6-tab Settings center with an independent Usage Ledger, offline PWA support, and a 5.x upgrade guide."
pubDate: 2026-11-25
author: Jazee
tags:
  - Cloudflare
  - Cloudflare AI Web
  - AI Gateway
  - PWA
  - Release
---

Cloudflare AI Web 6.0 is officially released.

Built on Cloudflare Workers AI and AI Gateway, this open-source web client keeps all chat history, model organization, and personal preferences in browser local storage. It supports one-click deployment to Cloudflare Workers, Vercel, and Docker, with a live demo at [ai.vuiki.com](https://ai.vuiki.com).

Compared to 5.x, 6.0 is a ground-up upgrade focused on everyday usability. Beyond migrating the stack from Next.js to a lighter TanStack Start + Vite 8 foundation, it delivers the most requested features: in-chat image generation and editing, bring-your-own API keys for visitors, document/webpage/knowledge-base reading for every text model, a redesigned 6-tab Settings center with an independent Usage Ledger, and out-of-the-box offline PWA support.

![Overview of core experience upgrades from Cloudflare AI Web 5.x to 6.0](https://blog-cdn.vuiki.com/2026/11/927c73e132f6ba129c222c57f76d9eaa.avif)

## 1. Unified Chat & Image Generation in One Thread

In 5.x, image generation lived on a separate page with its own history. Brainstorming a prompt in chat meant switching pages and copy-pasting; asking a vision model to critique or refine a generated image meant downloading it and uploading it back into chat.

6.0 removes the standalone image page and consolidates everything into a single model selector. Switch to an image model inside any regular conversation and the composer automatically enters image mode with its parameter panel—generated images land right inside the conversation stream.

![Cloudflare AI Web 6.0 unified conversation UI showing reasoning replies and FLUX.2 image generation with parameter controls and reference-image reuse](https://blog-cdn.vuiki.com/2026/11/128070112eee737011ee9c033c404927.avif)

Merging the two unlocks two smooth workflows:

- **Iterative editing with up to 4 reference images**: Models that support reference images—such as FLUX.2, OpenAI Images, and Gemini—let you upload local files or pick images just generated in the current thread for follow-up edits. Image requests only see the current prompt and selected references, so dozens of earlier chat turns won't pollute the output.
- **Hand off straight back to vision models**: Right after generating an image, switch back to any vision-capable chat model to keep discussing or refining it—no download/re-upload dance. Parameter panels adapt automatically to each image model family, preserving compatible settings when switching models, and regenerating without a locked seed automatically re-randomizes and bypasses cache.

Upgrading users won't lose old creations either. The first time you open 6.0, existing 5.x image records are losslessly migrated into a regular conversation named `Image History`, ready to browse or regenerate.

## 2. Zero-Key AI Gateway Hosting & Visitor Personal Providers

With a multi-model client, people usually want both the free Workers AI models and quick access to OpenAI, Claude, Gemini, or DeepSeek in the same UI. In 5.x, that meant juggling upstream keys and model lists across multiple environment variables—tedious to maintain and risky to manage.

6.0 splits external models into two clear paths: host-configured and visitor-owned.

On the host side, store upstream API keys in Cloudflare AI Gateway via BYOK (free on all plans) or Unified Billing. The app then only needs a single `CF_AI_GATEWAY_MODELS` variable to declare exposed models, including `dynamic/*` dynamic routes, leaving zero upstream keys in your deployment environment. Declared external models are automatically pinned to the top of the model selector.

On the visitor side, **Personal Provider** is now built in. Under **Settings → Providers**, visitors can enter their own API keys for 10 third-party providers—OpenAI, Anthropic, Google AI Studio, DeepSeek, Grok, Mistral, Groq, Cerebras, Perplexity AI, and Cohere—including OpenAI and Gemini image models.

![Cloudflare AI Web 6.0 Settings → Providers page showing local key storage notice, deployment gateway vs custom gateway options, and model list fetching](https://blog-cdn.vuiki.com/2026/11/dfe14a2360fa0ac75c0aeca002ca53a8.avif)

When adding models, you can fetch a provider's model list with one click and check the ones you want instead of typing model IDs by hand. Requests can route through either the site's AI Gateway or the visitor's own Cloudflare AI Gateway.

Security and privacy boundaries are built in from the start: visitor API keys stay strictly in browser local storage—never persisted on the server, never written to error logs, and never included in exported backups. When forwarding through the host's gateway, the server enforces that the visitor's own key is present and blocks dynamic routing so host credits can never be consumed. In addition, `CF_ACCOUNT_ID` and `CF_WORKERS_AI_TOKEN` are now optional; leave every environment variable blank and the app still runs cleanly as a personal multi-model client.

## 3. Documents, Webpages & Knowledge Bases for Every Text Model

Many chat clients implement document reading, web fetching, and knowledge-base search via model Tool Calling. However, many lightweight free models on Workers AI struggle to invoke tools reliably—failures and retry loops quickly ruin the experience and burn through quotas.

6.0 moves all three external context sources ahead of model inference. The server extracts and cleans the material first, then injects it into the current turn's context so every text model benefits equally.

```mermaid
flowchart TD
  Input["Message with attached context"]
  Doc["Documents\n55 formats, free rich-doc to Markdown"]
  URL["Web Links\nDirect Markdown → Static parse → On-demand headless browser"]
  RAG["Knowledge Base Toggle\nCloudflare AI Search retrieves top chunks with citations"]
  Infer["Inject into turn context → Any text model answers directly"]

  Input --> Doc --> Infer
  Input --> URL --> Infer
  Input --> RAG --> Infer
```

- **Document attachments**: Up to 4 MiB per file and 4 attachments per message, covering 40 code/plain-text formats plus 15 common rich document types (PDF, Word, Excel, Numbers, CSV, HTML, XML, and more). Rich documents are converted via Workers AI `toMarkdown` without consuming Neurons quota, truncated cleanly on paragraph boundaries within 24,000 characters, and only the extracted Markdown text is stored locally in the browser.
- **Webpage content extraction**: Uses a three-tier "zero-quota first" strategy. First, a direct request uses native Markdown responses when a site supports them. Second, static HTML is fetched and converted to Markdown for free as long as it isn't an empty client-rendered shell. Only for dynamically rendered or anti-bot pages—and only when the host configures `CF_BROWSER_RUN_TOKEN`—does it fall back to Cloudflare Browser Run headless browsing, without aggressive retries on rate limits to protect the 10-minute daily free quota, alongside built-in SSRF/private-network protection.
- **Read-only knowledge base (RAG)**: Integrates Cloudflare AI Search with an explicit host whitelist via `CF_AI_SEARCH_INSTANCES`. When toggled on in a conversation, the app uses recent turns to retrieve the 5 most relevant chunks, injects them into context, and attaches source links and snippets beneath the reply (refreshing retrieval on retry).

## 4. Redesigned 6-Tab Settings, Model Organization & Usage Ledger

6.0 replaces the cramped settings modal with a dedicated 6-tab Settings center: General, Models, Providers, Voice, Usage, and Data.

**Organize your model list freely.** In **Settings → Models**, you can hide models you rarely use, create custom groups, rename or hide entire groups, drag and drop to reorder both groups and models so your favorites sit at the top, and clean up stale upstream models with one click.

**Independent Usage Ledger.** Local usage trackers usually sum tokens across remaining chat threads—meaning deleting old chats or retrying a message erases spent tokens and cost from your stats. In **Settings → Usage**, 6.0 maintains an independent ledger that records tokens, model name, and estimated cost as each response finishes.

![Cloudflare AI Web 6.0 Settings → Usage Ledger page showing 7/30/90-day stacked cost bar charts by model and a sortable breakdown table](https://blog-cdn.vuiki.com/2026/11/3e710b283c674be25ab66d544f0bc8ed.avif)

The Usage page supports 7-, 30-, and 90-day views with a daily stacked bar chart for the top 5 models and a sortable breakdown table. Workers AI models are priced automatically using official catalog rates, external and personal models support custom local pricing, and AI Gateway cache hits are logged as `$0`. Clearing chats or retrying responses never alters the ledger; backups include ledger entries and merge them by ID on import.

**Quality-of-life additions:**

- Native browser speech-to-text input and text-to-speech playback.
- Custom Instructions (system prompt) and an AI Gateway cache toggle.
- Full JSON export/import of conversations, with an option to include or exclude chat images.
- Clear composer footer indicators separating "messages sent on next turn" from "model-reported context window usage," plus hover badges on assistant replies showing which model generated them.
- Multi-language top-right announcement banner via `APP_ANNOUNCEMENT`; once dismissed, it stays quiet until the announcement text changes.

## 5. Offline PWA Browsing, Smoother Rendering & a Lighter Stack

6.0 adds PWA support so you can install it to your desktop or home screen. After the first visit, you can open the app offline to browse locally saved conversations and images. Caching stays disciplined: chat API endpoints are never cached, and unused syntax-highlighting language packs aren't eagerly preloaded on first visit.

Rendering performance also got targeted improvements. Markdown, math equations, and syntax highlighting load on demand so initial page loads stay fast; high-speed streaming uses 50 ms batching and line-by-line incremental highlighting so scrolling stays smooth even during large code blocks.

Finally, migrating from Next.js 16 to TanStack Start + Vite 8 pays off directly on the Cloudflare Workers free plan. Because pages compile down to a pure static shell, loading the home page, switching settings tabs, and refreshing deep links are served straight from static assets without spending free Workers CPU time—Workers only wake up when you actually send messages, generate images, or preprocess context. The same codebase continues to adapt automatically to Cloudflare Workers, Vercel, and Docker.

## Quick Checklist: Upgrading from 5.x to 6.0

If you already self-host 5.x, check these four items before upgrading:

1. **Update Vercel Framework Preset**: Under Build and Deployment in project settings, change Framework Preset to `Other`, clear any custom Build Command and Output Directory, and redeploy.
2. **Migrate external model environment variables**: Remove the old `CF_AI_GATEWAY_PROVIDERS`, `NEXT_PUBLIC_CF_AI_GATEWAY_PROVIDERS`, and `GOOGLE_API_KEY`. Move upstream keys into Cloudflare AI Gateway BYOK and declare external models in a single `CF_AI_GATEWAY_MODELS` variable. If you only want a personal multi-model client, `CF_ACCOUNT_ID` and `CF_WORKERS_AI_TOKEN` can be left blank.

```bash
CF_AI_GATEWAY_MODELS="google-ai-studio/gemini-4-hydrogen?name=Gemini+4+Hydrogen&input=image,search&contextWindow=1048576,openai/gpt-5?input=image&reasoning=true&contextWindow=400000,dynamic/smart-chat?name=Smart+Chat"
```

3. **Configure optional add-on variables**: Add `CF_BROWSER_RUN_TOKEN` if you need headless extraction for client-rendered pages, and `CF_AI_SEARCH_TOKEN` + `CF_AI_SEARCH_INSTANCES` if you want knowledge-base retrieval.
4. **Seamless Docker and browser migration**: Docker images keep the same startup flow, and opening 6.0 in the browser automatically migrates old preferences and image history with no manual steps.

Source code and deployment docs are at [github.com/Jazee6/cloudflare-ai-web](https://github.com/Jazee6/cloudflare-ai-web), and the live demo is running at [ai.vuiki.com](https://ai.vuiki.com).
