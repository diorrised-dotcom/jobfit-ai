// Server-side function: the API key lives only here (Netlify environment variable),
// never in the browser.
import Anthropic from "@anthropic-ai/sdk";

const MAX_CHARS = 12000;

const SYSTEM = `You compare a job advert with a candidate's skills and help them apply.
Reply with ONLY a JSON object, no prose around it, in this shape:
{"score": number 0-100, "summary": string (2 sentences),
 "matches": string[] (skills the candidate has that the job wants),
 "gaps": string[] (things the job wants that the candidate did not mention),
 "pitch": string[] (3 short sentences the candidate could use in a cover letter, first person, honest - never invent experience)}
Write in the same language as the job advert.`;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  if (!process.env.ANTHROPIC_API_KEY) {
    return json({ error: "The server has no API key yet. Add ANTHROPIC_API_KEY to the hosting environment variables." }, 500);
  }

  let job, skills;
  try {
    ({ job, skills } = await req.json());
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (typeof job !== "string" || typeof skills !== "string" || !job.trim() || !skills.trim()) {
    return json({ error: "Please fill in both the job advert and your skills." }, 400);
  }
  if (job.length > MAX_CHARS || skills.length > MAX_CHARS) {
    return json({ error: `Each field can be at most ${MAX_CHARS} characters.` }, 400);
  }

  const client = new Anthropic();
  try {
    const response = await client.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [
        { role: "user", content: `JOB ADVERT:\n${job}\n\nMY SKILLS AND EXPERIENCE:\n${skills}` },
      ],
    });

    if (response.stop_reason === "refusal") {
      return json({ error: "The AI declined this request. Try different text." }, 422);
    }
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    const result = JSON.parse(text.slice(start, end + 1));
    return json(result);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return json({ error: "Too many requests right now. Try again in a minute." }, 429);
    }
    if (err instanceof Anthropic.AuthenticationError) {
      return json({ error: "The server's API key is invalid." }, 500);
    }
    if (err instanceof Anthropic.APIError) {
      return json({ error: "The AI service had a problem. Try again." }, 502);
    }
    return json({ error: "Could not read the AI's answer. Try again." }, 500);
  }
};

export const config = { path: "/api/analyze" };
