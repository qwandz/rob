import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
export function proxy(req: NextRequest) {
  const password = process.env.ROB_OWNER_PASSWORD;
  if (!password || password.length < 16)
    return new NextResponse(
      "Set ROB_OWNER_PASSWORD (16+ characters) and restart.",
      { status: 503 },
    );
  const expected = Buffer.from(
    "Basic " + Buffer.from("owner:" + password).toString("base64"),
  );
  const actual = Buffer.from(req.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return new NextResponse("Private studio", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="ROB", charset="UTF-8"',
        "Cache-Control": "no-store",
      },
    });
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Frame-Options", "DENY");
  return response;
}
