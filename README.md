# SeedDance Studio

A personal AI video creation tool built on top of [ByteDance SeedDance 2.0](https://openrouter.ai/bytedance/seedance-2.0) via OpenRouter. Generate cinematic short videos from text prompts or images — single shots or full multi-scene storyboards with automatic frame chaining.

This is a small, focused project. It does exactly what it needs to do and nothing more — but it's designed to be easy to extend.

---

## Screenshots

### Generator — single video, image-to-video, reference images

![Generator Panel](public/screenshot-storyboard.png)

### Storyboard — multi-scene sequences with automatic frame chaining

![Storyboard Panel](public/screenshot-generator.png)

---

## What makes it special

### Storyboard + Automatic Frame Chaining

The storyboard mode is the core feature. You define a sequence of scenes, each with its own prompt, settings, and optional reference images. When you hit **Generate All**, the scenes generate sequentially and the last frame of each scene is automatically extracted (via ffmpeg server-side) and passed as the first frame of the next scene.

This means your video sequences are **visually continuous** — the camera, subject, and lighting flow seamlessly from one clip to the next without any manual work. It's the same principle professional AI video pipelines use, just wired up automatically.

### First Frame / Last Frame Control

Every scene (and the single generator) supports optional first frame and last frame image uploads. SeedDance 2.0 uses them to anchor the start and end of the clip — useful for continuity, character consistency, or art-directing specific moments.

### Reference Images

You can attach character, style, or subject reference images to any scene. In your prompt, reference them as `@Image1`, `@Image2`, etc. SeedDance uses them to maintain visual consistency across generations.

### Scene-level Settings

Each scene in the storyboard has its own aspect ratio (16:9, 9:16, 1:1, 4:3), resolution (480p, 720p), duration (4–15s), and audio toggle. You can mix portrait and landscape clips in the same storyboard.

### Persistence

Scenes are stored in a local SQLite database via `better-sqlite3`. They survive server restarts, browser refreshes, and tab closes. No account, no cloud sync — everything stays on your machine.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, TypeScript) |
| Styling | Tailwind CSS v4 + shadcn/ui |
| State | Zustand |
| Persistence | better-sqlite3 (local SQLite) |
| Video Processing | fluent-ffmpeg (frame extraction) |
| API | OpenRouter → ByteDance SeedDance 2.0 |

---

## Setup

### 1. Clone and install

```bash
git clone https://github.com/your-username/VideoCreationPlatform
cd VideoCreationPlatform
npm install
```

### 2. Get an OpenRouter API key

Sign up at [openrouter.ai](https://openrouter.ai) and create an API key. You need credits for `bytedance/seedance-2.0`.

### 3. Create `.env.local`

```bash
OPENROUTER_API_KEY=sk-or-your-key-here
```

This file is gitignored. The key is only used server-side and never exposed to the browser.

### 4. Run

```bash
npm run dev
# → http://localhost:4000
```

The SQLite database is created automatically at `.data/scenes.db` on first run.

---

## Deployment

SeedDance Studio uses SQLite for persistence, which means it needs a **persistent filesystem** — it won't work on Vercel's serverless/edge infrastructure.

Good options: **Railway**, **Render**, **Fly.io** — any platform that gives you a persistent volume. Mount it at `.data/` and set the `OPENROUTER_API_KEY` environment variable.

---

## Extending It

The project is intentionally small. Some things you could add:

- **Export / compile**: stitch all scene videos together into a single file via ffmpeg
- **Prompt templates**: save and reuse scene prompt patterns
- **Version history per scene**: keep previous generations alongside the current one
- **Multiple storyboards**: add a storyboard selector to manage several projects
- **Webhook polling**: replace the server-sent polling with OpenRouter webhooks when they become available
- **Auth layer**: add NextAuth if you want to deploy this as a shared tool

The API integration lives entirely in [`lib/openrouter.ts`](lib/openrouter.ts). The storyboard logic is in [`hooks/useSceneGeneration.ts`](hooks/useSceneGeneration.ts). Both are isolated and well-typed — easy to swap or extend.

---

## Known Limitations

- **720p max**: SeedDance 2.0 currently caps at 720p (actual output for 9:16 is ~496×864px)
- **Real person photos**: ByteDance's privacy filter blocks generations containing real human faces in reference or frame images
- **Sequential only**: Generate All runs scenes one at a time to enable frame chaining — no parallel generation
- **Local only by default**: SQLite means single-machine deployment; swap to Turso or Postgres if you need multi-instance

---

## License

MIT
