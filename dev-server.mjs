// Local preview without the Netlify CLI: serves public/ and runs the function at /api/analyze.
//   node dev-server.mjs          -> uses your real ANTHROPIC_API_KEY
//   node dev-server.mjs --mock   -> fake AI answer, costs nothing
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import analyze from "./netlify/functions/analyze.mjs";

const PORT = Number(process.env.PORT) || 8888;
const PUBLIC = join(import.meta.dirname, "public");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

if (process.argv.includes("--mock")) {
  const fake = http.createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({
        id: "msg_mock", type: "message", role: "assistant", model: "mock", stop_reason: "end_turn",
        usage: { input_tokens: 0, output_tokens: 0 },
        content: [{ type: "text", text: JSON.stringify({
          score: 68,
          summary: "(Mock answer) You cover deployment and API work well. The advert also asks for testing and Docker experience.",
          matches: ["Deploying web apps (Netlify)", "REST API integration", "Keeping API keys server-side"],
          gaps: ["Automated testing", "Docker", "Team Git workflow (pull requests)"],
          pitch: [
            "I have deployed live web apps on Netlify, including a biodiversity map that uses the GBIF API.",
            "I build integrations that keep API keys on the server, never in the browser.",
            "I am learning Docker and automated testing and can contribute from day one on deployment tasks.",
          ],
        }) }],
      }));
    });
  }).listen(0);
  process.env.ANTHROPIC_API_KEY = "mock";
  process.env.ANTHROPIC_BASE_URL = `http://localhost:${fake.address().port}`;
}

http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/analyze")) {
    const body = req.method === "POST" ? await new Promise((r) => { let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => r(d)); }) : undefined;
    const out = await analyze(new Request(`http://localhost${req.url}`, { method: req.method, body, headers: req.headers }));
    res.writeHead(out.status, { "content-type": "application/json" });
    return res.end(await out.text());
  }
  const path = normalize(join(PUBLIC, req.url === "/" ? "index.html" : req.url.split("?")[0]));
  if (!path.startsWith(PUBLIC)) return res.writeHead(403).end();
  try {
    const file = await readFile(path);
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" }).end(file);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(PORT, () => console.log(`JobFit AI on http://localhost:${PORT}`));
