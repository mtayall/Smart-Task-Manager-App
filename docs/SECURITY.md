# Security Notes

## Current security boundary

This repository is a browser-only prototype. It does not contain a server-side API, authentication layer, authorization policy, database, or server-only secret store.

## Provider key exposure

The current Vite configuration maps `GEMINI_API_KEY` into code executed by the browser. Any key shipped through this mechanism must be treated as visible to visitors who can load a deployed application.

- Never commit a real key, token, or `.env.local` file.
- Use a restricted local-development key only for controlled experimentation.
- Do not deploy a long-lived provider key using the current client-side design.

## AI-generated HTML boundary

The task-analysis flow turns a model response into HTML and renders it with `dangerouslySetInnerHTML`. The current minimal transformation is not a sanitisation layer. Model responses and user-controlled task content should not be treated as trusted HTML.

Before a public deployment, replace this path with plain-text rendering or a maintained Markdown renderer plus explicit HTML sanitisation. Validate model responses before display and keep a strict allowlist of supported formatting.

## Public deployment prerequisites

A public deployment should introduce a server-side provider proxy, keep credentials on the server, validate request and response shapes, apply rate limits, define error-handling behaviour, and use safe rendering for generated text. These measures are recommended future work; they are not present in the current source.

## Reporting a security concern

Do not post credentials or sensitive vulnerability details in a public issue. Use GitHub private vulnerability reporting when available; otherwise, contact the repository owner through a private channel.

## Scope note

This document records the verified implementation boundary. It is not a security-audit certification or a claim of compliance with a security standard.
