# Smart Task Manager App

An Arabic-first task-management prototype built with **React**, **TypeScript**, and **Vite**. It combines browser-local tasks with AI-assisted task descriptions, task-list analysis, chat with optional grounding metadata, and task-image editing requests.

> **Status:** Experimental portfolio project. Local type-check, endpoint tests, and production builds pass in the audited environment. No public deployment is verified, so the repository does not claim a live demo or production usage.

## Engineering focus

The UI is separate from the provider integration. Browser code calls a narrow `/api/ai` server function; only that function reads `GEMINI_API_KEY`, validates supported payloads, applies size limits and a basic per-instance request limit, and translates provider failures into controlled responses.

| Area | Verified implementation |
|---|---|
| UI | React 19 and TypeScript |
| Build | Vite |
| Local persistence | Browser `localStorage` |
| AI boundary | Server-side `api/ai.ts`; browser uses `services/geminiService.ts` as an internal client |
| Supported AI flows | Description, task-list analysis, chat, and image-edit request handling |
| Quality checks | TypeScript, Vitest endpoint tests, production build |

## Features

The application creates, edits, completes, and deletes local tasks. The AI-facing flows accept bounded input and return controlled errors when the server-side credential or provider service is unavailable. Grounding metadata is treated as response data for the UI; it is not represented as a claim that every answer is web-verified. Image input is size- and type-checked before it is sent to the provider.

## Architecture

```mermaid
flowchart LR
  U[User] --> UI[React UI]
  UI <--> S[Task state]
  S <--> L[Browser localStorage]
  UI --> C[services/geminiService.ts]
  C -->|POST validated request| API[/api/ai]
  API --> V[Allowlist, input checks, rate limit]
  V --> G[Gemini provider]
  G --> O[Bounded response mapping]
  O --> UI
```

The browser owns local task state and renders responses. The server function owns provider authentication and performs request validation before a provider call. Detailed flows and the remaining limits are documented in [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) and [`docs/SECURITY.md`](./docs/SECURITY.md).

## Local setup

Use Node.js 20 or later.

```bash
npm install
cp .env.example .env.local
```

Configure a server-only local credential:

```dotenv
GEMINI_API_KEY=replace-with-a-development-key
```

Start the Vite client:

```bash
npm run dev
```

To exercise `/api/ai` locally, use a serverless-runtime-compatible development workflow such as `vercel dev` with the same environment value. Do not use `VITE_GEMINI_API_KEY` and do not embed a provider key in client code.

## Quality checks

```bash
npm run typecheck
npm test
npm run build
npm run check
```

Current automated tests cover server-endpoint rejection and safe-failure paths. They do not issue provider requests, assert model quality, or replace browser end-to-end or accessibility tests.

## Deployment

The repository is structured for a Vercel-style deployment: Vite produces `dist/`, while `api/ai.ts` is the server function. Configure `GEMINI_API_KEY` only as a server environment variable, then build with `npm run build`.

No deployment URL is listed because runtime deployment behavior has not been verified publicly.

## Repository structure

```text
.
├── api/ai.ts                   # Server-side AI boundary
├── components/                 # Chat, image editor, and UI components
├── services/geminiService.ts   # Browser client for supported AI operations
├── tests/                      # Endpoint validation tests
├── docs/                       # Architecture and security notes
├── App.tsx                     # Task state and application flows
└── vite.config.ts              # Client build configuration (no key injection)
```

## License

No license file is included. Reuse rights are unspecified until the repository owner adds one.
