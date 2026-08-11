# Architecture

## System boundary

`Smart-Task-Manager-App` is a browser-based React application. The inspected code does not include a backend, user authentication, database, or server-side API proxy. Task data and AI interactions are initiated from the browser.

```mermaid
flowchart TD
  U[User] --> A[App.tsx]
  A <--> L[localStorage: tasks]
  A --> GS[geminiService.ts]
  GS --> SG[Task suggestion]
  GS --> PA[Project analysis]
  GS --> CH[Chat with optional search grounding]
  GS --> IE[Image editing]
  SG --> A
  PA --> A
  CH --> A
  IE --> A
```

## Component responsibilities

| Component / module | Verified responsibility |
|---|---|
| `App.tsx` | Owns the task list, selected-task state, local persistence, project-analysis display, and composition of the main experience. |
| `components/Chatbot.tsx` | Presents the chat interface and consumes the chat service flow. |
| `components/ImageEditor.tsx` | Supplies the task-image editing interaction. |
| `services/geminiService.ts` | Initializes the Gemini SDK and exposes suggestion, chat/search-grounding, analysis, and image-editing functions. |
| `types.ts` | Defines task, chat-message, and grounding-source shapes used by the application. |

## Data and rendering flows

Task data is loaded from and written to browser `localStorage`. Project analysis accepts a string assembled from local task titles, descriptions, and completion status. The returned analysis string is passed through a minimal formatting helper and rendered with `dangerouslySetInnerHTML`.

That output path is an important design boundary: neither the implementation nor this document should be read as establishing that arbitrary model output is safe HTML. A public-ready version should use a sanitised Markdown renderer or render the response as text.

## AI provider boundary

The provider integration runs in the browser. The Vite configuration maps `GEMINI_API_KEY` onto `process.env.API_KEY` during the build. This design makes the application easy to run locally, but it does not protect a long-lived provider key from a user who can load the deployed site.

A future production architecture should separate browser UI from a server-side application API. That API should hold provider credentials, restrict accepted inputs, validate structured outputs, limit abusive traffic, and record operational events consistent with the deployment’s privacy requirements.

## Explicitly absent capabilities

The inspected source does not provide user accounts, remote synchronization, database storage, role-based access, rate limiting, server-side authorization, automated tests, or verified deployment configuration.
