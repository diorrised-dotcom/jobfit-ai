// Vercel entry point: reuses the same server-side handler as the Netlify function.
import handler from "../netlify/functions/analyze.mjs";

export const GET = handler;
export const POST = handler;
