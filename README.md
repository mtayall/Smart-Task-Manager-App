# Smart Task Manager App

An Arabic-first task-management prototype built with **React**, **TypeScript**, and **Vite**. It combines local task management with Gemini-assisted suggestions, task-list analysis, a chat interface with optional Google Search grounding, and prompt-guided image editing for a selected task.

> **Project status:** Experimental client-side AI product prototype. The audited source compiles successfully, but the repository has no automated test suite and no verified public deployment.

## Verified capabilities

- Create, update, complete, and delete locally stored tasks.
- Request a short Arabic task description from a task title.
- Request an Arabic project-status analysis from the local task list.
- Use an in-app chat flow that can optionally return Google Search grounding links.
- Attach a selected image to a task and send it with an image-editing prompt.
- Persist tasks in browser `localStorage`.

## Architecture

```mermaid
flowchart TD
  U[User] --> UI[React UI]
  UI <--> T[Task state]
  T <--> L[localStorage]
  UI --> G[Gemini SDK]
  G --> S[Suggestions and project analysis]
  G --> C[Chat with optional search grounding]
  G --> I[Image editing response]
  S --> UI
  C --> UI
  I --> UI
```

The application is a browser-only React single-page application. `App.tsx` coordinates task state and screens, `services/geminiService.ts` owns Gemini calls, and dedicated components implement chat and image-editing interactions. Vite injects the local development API-key value into browser code during the build.

Read [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the detailed request flows and current system boundary.

## Tech stack

| Area | Verified technology |
|---|---|
| UI | React 19, TypeScript |
| Build tooling | Vite |
| AI integration | `@google/genai` |
| Local persistence | Browser `localStorage` |
| Search grounding | Gemini Google Search tool when selected in chat |
| Styling | Tailwind CSS CDN and the Tajawal font |

## Local setup

### Prerequisites

- Node.js 20 or later is recommended.
- A Gemini API key for controlled local development.

### Run locally

Install dependencies:

```bash
npm install
```

Create `.env.local` in the project root:

```bash
GEMINI_API_KEY=replace-with-your-local-development-key
```

Start the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

## Quality checks

```bash
npm run typecheck
npm run build
npm run check
```

The repository currently has **no automated unit, integration, or end-to-end tests**. Build and type-check results validate compilation only; they do not verify provider behaviour, rendered AI content, accessibility, or production deployment.

## Security and deployment boundary

The current implementation is browser-only. Its Vite configuration makes `GEMINI_API_KEY` available to client code, and the task-analysis output is rendered as HTML after a minimal Markdown transformation. For these reasons, the current code should be treated as a local prototype rather than a secure public production application.

Do not commit credentials. Before public deployment, place provider requests behind a server-side boundary, enforce input and response validation, render model output with a safe Markdown renderer or plain text, and add request limits. See [`docs/SECURITY.md`](./docs/SECURITY.md) for the current security notes.

## Deployment

No live demo link is listed because a functioning deployment was not verified during this review. Add a demo only after the URL, configuration, and security boundary are verified.

## Repository structure

```text
.
├── App.tsx                     # Task-management screen and user flows
├── components/                 # Chat, image editor, and reusable UI
├── services/geminiService.ts   # Gemini request helpers
├── types.ts                    # Task, chat, and grounding types
├── vite.config.ts              # Build and environment mapping
└── docs/                       # Architecture and security notes
```

## License

No license file is currently included. Treat reuse rights as unspecified until the repository owner adds one.
