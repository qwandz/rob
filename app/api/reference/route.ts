import { parseLink } from "../../roblox/cinema/reference";
export async function GET(req: Request) {
  const ref = parseLink(new URL(req.url).searchParams.get("url") ?? "");
  if (!ref)
    return Response.json(
      { error: "Use a YouTube video or TikTok post link." },
      { status: 400 },
    );
  const endpoint = new URL(
    ref.platform === "YouTube"
      ? "https://www.youtube.com/oembed"
      : "https://www.tiktok.com/oembed",
  );
  endpoint.searchParams.set("url", ref.url);
  endpoint.searchParams.set("format", "json");
  try {
    const response = await fetch(endpoint, {
      redirect: "error",
      signal: AbortSignal.timeout(7500),
      cache: "no-store",
    });
    if (!response.ok) throw Error();
    const { title } = await response.json();
    if (typeof title !== "string" || !title.trim()) throw Error();
    return Response.json({ title: title.trim().slice(0, 500) });
  } catch {
    return Response.json(
      {
        error:
          "No public caption available. Try the full public post URL or add a description below.",
      },
      { status: 502 },
    );
  }
}
