# Architecture

## System boundary

`Smart-Task-Manager-App` is a Vite React application with browser-local task persistence and a separate serverless AI boundary. The UI never receives a Gemini credential and does not directly construct a provider client.

```mermaid
sequenceDiagram
  participant User
  participant UI as React UI
  participant Storage as localStorage
  participant Client as geminiService client
  participant API as /api/ai server function
  participant Provider as Gemini API

  User->>UI: starts supported AI flow
  UI->>Storage: reads local task data if needed
  UI->>Client: invokes application helper
  Client->>API: POST action and bounded payload
  API->>API: validates request and rate limits
  API->>Provider: authenticated provider request
  Provider-->>API: provider response
  API->>API: maps output to response contract
  API-->>Client: data or controlled error
  Client-->>UI: state update or error state
```

## Component responsibilities

| Component / module | Verified responsibility |
|---|---|
| `App.tsx` | Task state, browser persistence, screen composition, and presentation of AI-flow state |
| `components/Chatbot.tsx` | Chat interaction and rendering of client-returned messages |
| `components/ImageEditor.tsx` | Image-edit interaction and local image selection |
| `services/geminiService.ts` | Browser client that calls `/api/ai`; no provider credential or SDK client |
| `api/ai.ts` | Server-side action allowlist, input limits, provider credential, rate limit, and response mapping |
| `types.ts` | Shared UI shapes for tasks, chat messages, and grounding metadata |

## Supported request classes

The endpoint accepts `POST` only. It recognizes the application’s task description, task-list analysis, chat, and image-edit request shapes. Each flow validates basic type and size constraints before a provider call. Image data is required to be a supported image MIME type and is size-bounded; text and history inputs are capped to avoid unbounded requests.

Provider output is treated as untrusted data. The endpoint returns stable JSON payloads to the UI; it does not establish that model text is safe to insert as arbitrary HTML. Any code path that displays rich model output must retain safe rendering or sanitization appropriate to its format.

## Deployment contract

`dist/` is the Vite client output. `api/ai.ts` is intended for a Vercel-style server function. The deployment environment must provide `GEMINI_API_KEY` server-side only. The existing implementation does not provide authentication, remote persistence, user accounts, or verified production telemetry.

## Known limits

The in-memory rate limiter is per function instance and is not a distributed control. Search-grounding metadata and generated content remain provider output; they are not a guarantee of accuracy. The project has no verified live deployment, so latency, function behavior, and platform configuration are not claimed as production-proven.
