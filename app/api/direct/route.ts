import { brief, decode, instruction } from "../../ai";
export async function POST(req: Request) {
  const fail = (error: string, status: number) =>
    Response.json({ error }, { status });
  if (
    req.headers.get("x-rob-direct") !== "1" ||
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Use the private studio.", 403);
  const key = process.env.ROB_GEMINI_KEY?.trim();
  if (!key)
    return fail(
      "Gemini is off. Set ROB_GEMINI_KEY on the server or use copy and paste below.",
      503,
    );
  const raw = await req.text();
  if (raw.length > 5000) return fail("Shorten the prompt.", 413);
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return fail("Invalid JSON.", 400);
  }
  const b = brief.safeParse(input);
  if (!b.success) return fail("Invalid brief.", 400);
  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        redirect: "error",
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: instruction(b.data) }] }],
          generationConfig: {
            responseMimeType: "application/json",
            maxOutputTokens: b.data.task === "action" ? 768 : 384,
          },
        }),
      },
    );
    if (!res.ok)
      return fail(
        res.status === 429
          ? "Gemini quota reached. Use local mode."
          : "Gemini declined the request. Check the server key and model access.",
        502,
      );
    const data = await res.json();
    const content = data.candidates[0].content.parts
      .filter((p: { thought?: boolean }) => !p.thought)
      .map((p: { text: string }) => p.text)
      .join("");
    return Response.json(decode(b.data.task, content));
  } catch {
    return fail(
      "No valid result. Your original prompt is unchanged. No automatic retry.",
      502,
    );
  }
}
