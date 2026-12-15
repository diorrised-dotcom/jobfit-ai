# JobFit AI

[![Tests](https://github.com/diorrised-dotcom/jobfit-ai/actions/workflows/test.yml/badge.svg)](https://github.com/diorrised-dotcom/jobfit-ai/actions/workflows/test.yml)

Paste a job advert and your skills. JobFit AI gives you a match score, the skills you already have, the gaps to work on, and three honest lines for a cover letter.

**Live demo:** https://jobfit-ai-sigma.vercel.app

## How it works

```
browser (public/)  ──POST /api/analyze──▶  server function (netlify/functions/analyze.mjs)  ──▶  Claude API
```

- The **API key never reaches the browser.** It is stored as the `ANTHROPIC_API_KEY` environment variable on the host and read only by the server-side function.
- The function validates input (both fields required, 12,000 characters max) and handles errors (rate limits, invalid key, unreadable answers) with clear messages.
- AI output is inserted with `textContent`, never as HTML.
- Nothing you paste is stored.

Stack: plain HTML/CSS/JavaScript, serverless functions on Vercel or Netlify (Node), Anthropic TypeScript/JavaScript SDK.

## Tests

`npm test` runs 11 tests against a local fake of the Claude API, so they are free and need no key. They cover valid answers, input validation, a missing or invalid key, refusals and malformed AI output. GitHub Actions runs them on every push, and also builds the Docker image and checks that the container serves the app.

## Docker

```bash
docker build -t jobfit-ai .
docker run -p 8888:8888 -e ANTHROPIC_API_KEY=your-key jobfit-ai   # real AI
docker run -p 8888:8888 jobfit-ai --mock                            # fake answer, no key
```

Then open http://localhost:8888.

## Deploy your own

**Vercel:** import the repo at vercel.com/new, add the environment variable `ANTHROPIC_API_KEY`, deploy. `api/analyze.mjs` and `vercel.json` handle the rest.

**Netlify:** import the repo, add `ANTHROPIC_API_KEY` under Site configuration → Environment variables, deploy. `netlify.toml` handles the rest.

**Locally:** `npm install`, then `node dev-server.mjs --mock` (fake AI answer, free) or `node dev-server.mjs` with `ANTHROPIC_API_KEY` set.
