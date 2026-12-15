// Tests for the server function. A fake Claude API runs locally, so tests are free and need no key.
// Run with: npm test
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import handler from "../netlify/functions/analyze.mjs";

let fake;
let nextReply; // what the fake API answers next: { status, body }
let lastRequest; // what the function sent to the fake API

before(async () => {
  fake = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      lastRequest = { headers: req.headers, body: JSON.parse(raw) };
      res.writeHead(nextReply.status, { "content-type": "application/json" });
      res.end(JSON.stringify(nextReply.body));
    });
  });
  await new Promise((r) => fake.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://localhost:${fake.address().port}`;
});

after(() => fake.close());

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = "test-key";
  lastRequest = undefined;
  nextReply = { status: 200, body: aiMessage('{"score": 70, "summary": "Fits.", "matches": ["APIs"], "gaps": ["Docker"], "pitch": ["I build APIs."]}') };
});

function aiMessage(text, stop_reason = "end_turn") {
  return {
    id: "msg_test", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason,
    content: [{ type: "text", text }], usage: { input_tokens: 1, output_tokens: 1 },
  };
}

async function call(body, method = "POST") {
  const res = await handler(new Request("http://localhost/api/analyze", {
    method,
    body: method === "POST" ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
  }));
  return { status: res.status, data: await res.json() };
}

const valid = { job: "Junior web developer, REST APIs", skills: "Built a REST API integration" };

test("returns the AI's analysis for a valid request", async () => {
  const { status, data } = await call(valid);
  assert.equal(status, 200);
  assert.equal(data.score, 70);
  assert.deepEqual(data.gaps, ["Docker"]);
});

test("sends the job advert and skills to the AI", async () => {
  await call(valid);
  const sent = lastRequest.body.messages[0].content;
  assert.match(sent, /Junior web developer/);
  assert.match(sent, /REST API integration/);
});

test("finds the JSON even when the AI adds text around it", async () => {
  nextReply = { status: 200, body: aiMessage('Sure! {"score": 55, "summary": "", "matches": [], "gaps": [], "pitch": []} Hope that helps.') };
  const { status, data } = await call(valid);
  assert.equal(status, 200);
  assert.equal(data.score, 55);
});

test("rejects GET requests", async () => {
  const { status } = await call(null, "GET");
  assert.equal(status, 405);
});

test("explains when the server has no API key", async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const { status, data } = await call(valid);
  assert.equal(status, 500);
  assert.match(data.error, /ANTHROPIC_API_KEY/);
});

test("rejects empty fields", async () => {
  const { status } = await call({ job: "   ", skills: "x" });
  assert.equal(status, 400);
});

test("rejects text over the length limit", async () => {
  const { status } = await call({ job: "x".repeat(12001), skills: "x" });
  assert.equal(status, 400);
});

test("rejects a body that is not JSON", async () => {
  const { status } = await call("not json");
  assert.equal(status, 400);
});

test("handles an AI refusal", async () => {
  nextReply = { status: 200, body: aiMessage("", "refusal") };
  const { status } = await call(valid);
  assert.equal(status, 422);
});

test("handles an invalid API key", async () => {
  nextReply = { status: 401, body: { type: "error", error: { type: "authentication_error", message: "bad key" } } };
  const { status, data } = await call(valid);
  assert.equal(status, 500);
  assert.match(data.error, /invalid/);
});

test("handles an answer that is not JSON", async () => {
  nextReply = { status: 200, body: aiMessage("I cannot format this.") };
  const { status } = await call(valid);
  assert.equal(status, 500);
});
