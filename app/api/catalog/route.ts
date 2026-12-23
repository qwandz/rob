import { offers } from "../../catalog";
export async function GET() {
  try {
    const response = await fetch("https://ai-gateway.vercel.sh/v1/models", {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    if (!response.ok) throw Error();
    const rows = offers(await response.json());
    return Response.json(
      { rows, checked: new Date().toISOString() },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json({ error: "Catalog unavailable" }, { status: 503 });
  }
}
