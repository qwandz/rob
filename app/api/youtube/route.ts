import { z } from "zod";
const metadata = z.object({
  title: z.string().trim().min(1).max(200),
  author_name: z.string().trim().min(1).max(150),
});
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !/^[-\w]{11}$/.test(id))
    return Response.json({ error: "Invalid video ID" }, { status: 400 });
  const endpoint = new URL("https://www.youtube.com/oembed");
  endpoint.searchParams.set("url", "https://www.youtube.com/watch?v=" + id);
  endpoint.searchParams.set("format", "json");
  try {
    const result = await fetch(endpoint, {
      redirect: "error",
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!result.ok) throw Error();
    const row = metadata.parse(await result.json());
    return Response.json(
      { title: row.title, channel: row.author_name },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Enter the title and channel manually." },
      { status: 502 },
    );
  }
}
