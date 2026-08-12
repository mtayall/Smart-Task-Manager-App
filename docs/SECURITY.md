# Security Notes

## Implemented boundary

Provider credentials are no longer injected into the Vite client build. The browser uses an internal client module to call `/api/ai`; `GEMINI_API_KEY` is read only by the server function at runtime.

| Control | Implemented behavior | Limit |
|---|---|---|
| Credential isolation | The provider key is read only in `api/ai.ts` | Relies on correct server-environment configuration |
| Request method | Only `POST` is accepted | Does not identify or authenticate callers |
| Action allowlist | The endpoint handles only the application’s supported flows | No user-specific authorization exists |
| Input validation | Bounded text, chat history, tasks, and image data are checked before provider use | Not content moderation |
| Image controls | Supported image MIME types and a size limit are required | Does not scan image safety or malware |
| Basic rate limit | Per-IP, in-memory window | Not shared across serverless instances |
| Error handling | Provider failures are returned as controlled responses | No production alerting or telemetry is configured |

## Generated-content rendering

Model output and user-supplied task data must be treated as untrusted. The server boundary reduces credential exposure; it does not make generated HTML safe. Rich rendering should remain plain text by default or use a maintained renderer plus explicit HTML sanitization and an allowlist. Do not introduce `dangerouslySetInnerHTML` for model output without that additional security work.

## Environment configuration

Create `.env.local` from `.env.example` for local serverless development:

```dotenv
GEMINI_API_KEY=replace-with-your-development-key
```

Never commit local environment files or credentials. Do not use Vite-prefixed provider variables because `VITE_*` variables are intentionally exposed to browser code.

## Deployment requirements

A public deployment must configure `GEMINI_API_KEY` as a server-only runtime variable and confirm that `api/ai.ts` executes server-side. Before claiming public readiness, verify platform logs, quota behavior, runtime errors, and the actual enforcement characteristics of the selected hosting platform.

The endpoint’s current in-memory rate limiter is a modest abuse-control measure. For multi-instance traffic, add a shared rate-limit mechanism and caller authentication or another product-appropriate abuse-control layer.

## Reporting a security concern

Do not put credentials or sensitive vulnerability details in a public issue. Use GitHub private vulnerability reporting when available, or contact the repository owner privately.

## Scope note

This document describes controls visible in the repository. It is not a penetration-test result, compliance certification, or guarantee of production security.
