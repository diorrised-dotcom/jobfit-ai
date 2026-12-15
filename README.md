# JobFit AI

Paste a job advert and your skills. JobFit AI gives you a match score, the skills you already have, the gaps to work on, and three honest lines for a cover letter.

**Live demo:** _add your Netlify link here_

## How it works

```
browser (public/)  ──POST /api/analyze──▶  Netlify Function (netlify/functions/analyze.mjs)  ──▶  Claude API
```

- The **API key never reaches the browser.** It is stored as the `ANTHROPIC_API_KEY` environment variable in Netlify and read only by the server-side function.
- The function validates input (both fields required, 12,000 characters max) and handles errors (rate limits, invalid key, unreadable answers) with clear messages.
- AI output is inserted with `textContent`, never as HTML.
- Nothing you paste is stored.

Stack: plain HTML/CSS/JavaScript, Netlify Functions (Node), Anthropic TypeScript/JavaScript SDK.

## Deploy your own

1. Fork this repo and import it in Netlify (**Add new site → Import an existing project**).
2. In **Site configuration → Environment variables**, add `ANTHROPIC_API_KEY` with your key from the Claude Console.
3. Deploy.
