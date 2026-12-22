<p align="center">
  <img src="public/social/opengraph-1200x630.jpg" alt="Marvel Atlas — Explore the Marvel Universe" width="760" />
</p>

<h1 align="center">Marvel Atlas</h1>

<p align="center">
  <strong>Explore the Marvel Universe.</strong><br />
  <em>Characters. Stories. Timelines.</em>
</p>

<p align="center">
  An interactive, open-canvas explorer of the Marvel Cinematic Universe paired with a spoiler-safe AI guide.
</p>

---

> **Unofficial Fan Project**
>
> Marvel Atlas is a **free, strictly non-commercial fan project** built for the community. It is **not affiliated with, endorsed by, or sponsored by** Marvel Studios, Marvel Entertainment, or The Walt Disney Company. All Marvel characters, titles, and trademarks belong to their respective owners.

---

## Community & Contributions Welcome

**Anybody can contribute to make Marvel Atlas better!** Whether you're a developer, designer, writer, or MCU lore enthusiast, pull requests and issues are always welcome.

### Great ways to contribute
- **Expand the MCU dataset** (`data/graph.json` & `data/dossiers.json`): add more Phase 2–6 characters, Disney+ series episodes, relationships (`edges`), quotes, or screenplay links.
- **UI, motion & canvas polish**: refine the tactile Chapter Dial, poster transitions, mobile layouts, or keyboard/accessibility navigation.
- **AI Guide & RAG improvements**: improve retrieval quality, add new canvas tools, or wire optional Supabase `pgvector` indexing.
- **Bug fixes & performance**: fix edge cases, broken links, or improve rendering performance as the graph grows.

### How to contribute
1. **Fork** this repository on GitHub.
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/<your-username>/MCU.git
   cd MCU
   ```
3. **Create a branch** for your change:
   ```bash
   git checkout -b feat/your-improvement
   ```
4. **Make your changes** and verify checks pass:
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   ```
5. **Commit & push** to your fork, then open a **Pull Request** against `main` describing what you improved.

---

## Features

- **Infinite Interactive Canvas**: Pan and zoom across 47 MCU releases, characters, artifacts, teams, events, and locations using `@xyflow/react`.
- **Tactile Chapter Dial**: Horizontal straight-line MCU filmstrip with a precision vernier scrubber and Web Audio mechanical tick sound.
- **Multiple Views**: Switch between **Journey** (release order), **Chronology** (in-universe timeline), **Network** (force-directed relationship graph), and **Film** (isolated cast, lore, and connections).
- **Spoiler-Safe Shield**: Set how far you've watched — anything beyond your cutoff is completely hidden from the canvas, search (`⌘K` / `Ctrl+K`), and AI chat context.
- **Ask MCU Guide (Gemini AI)**: Streaming AI assistant with canvas tool calling (`highlight_nodes`, `focus_path`, `show_film`, `show_timeline`) and clickable citation chips that fly the camera to matching nodes.
- **Full Title Pages (`/title/[id]`)**: Dedicated pages with formatted plots, notable quotes, linked cast & lore, and official shooting screenplay PDFs where available.

---

## Getting Started Locally

### Prerequisites
- Node.js 20+
- `pnpm`

### Setup
```bash
pnpm install
cp .env.example .env.local
```

Add a free [Google AI Studio (Gemini) API key](https://aistudio.google.com/) in `.env.local`:
```env
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
CHAT_MODEL=gemini-3.5-flash-lite
```

Start the development server:
```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Deploying (e.g. Vercel)
Add `GOOGLE_GENERATIVE_AI_API_KEY` and `CHAT_MODEL=gemini-3.5-flash-lite` in your hosting provider's **Environment Variables** settings so every visitor can use **Ask MCU Guide** without exposing your API key in the repository.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, React 19, TypeScript strict)
- **Styling & UI**: Tailwind CSS v4, shadcn/ui, Framer Motion, Liquid Glass components
- **Canvas & Graph**: `@xyflow/react`, `d3-force`, Zustand, Zod
- **AI**: Vercel AI SDK (`ai` + `@ai-sdk/google`) with Gemini

---

## Attribution & License

- **Lore & Wiki Data**: Derived from the [Marvel Cinematic Universe Wiki](https://marvelcinematicuniverse.fandom.com/wiki/Marvel_Cinematic_Universe_Wiki) and [Marvel Database](https://marvel.fandom.com/wiki/Marvel_Database) under **CC BY-SA 3.0**. Derived graph datasets are likewise shared under CC BY-SA 3.0.
- **Screenplay Links**: Linked for educational/fan reading from public screenplay archives including [Bulletproof Screenwriting](https://bulletproofscreenwriting.tv/marvel-studios-screenplays-download/).
- **Code License**: See [LICENSE](./LICENSE).
