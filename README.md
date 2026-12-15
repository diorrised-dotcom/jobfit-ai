# JobFit AI

Paste a job advert and your skills. JobFit AI gives you a match score, the skills you already have, the gaps to work on, and three honest lines for a cover letter.

**Live demo:** _add your Netlify link here_

## How it works

```
browser (public/)  ──POST /api/analyze──▶  server function (netlify/functions/analyze.mjs)  ──▶  Claude API
```

- The **API key never reaches the browser.** It is stored as the `ANTHROPIC_API_KEY` environment variable on the host and read only by the server-side function.
- The function validates input (both fields required, 12,000 characters max) and handles errors (rate limits, invalid key, unreadable answers) with clear messages.
- AI output is inserted with `textContent`, never as HTML.
- Nothing you paste is stored.

Stack: plain HTML/CSS/JavaScript, serverless functions on Vercel or Netlify (Node), Anthropic TypeScript/JavaScript SDK.

## Deploy your own

**Vercel:** import the repo at vercel.com/new, add the environment variable `ANTHROPIC_API_KEY`, deploy. `api/analyze.mjs` and `vercel.json` handle the rest.

**Netlify:** import the repo, add `ANTHROPIC_API_KEY` under Site configuration → Environment variables, deploy. `netlify.toml` handles the rest.

**Locally:** `npm install`, then `node dev-server.mjs --mock` (fake AI answer, free) or `node dev-server.mjs` with `ANTHROPIC_API_KEY` set.
