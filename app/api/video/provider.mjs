const base = "https://queue.fal.run/fal-ai/kling-video";
const model = base + "/v2.6/pro/text-to-video";
const json = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const error = (message, status = 400) => json({ error: message }, status);
export async function handle(req, send = fetch) {
  const key = req.headers.get("x-fal-key")?.trim();
  if (!key || !/^\S{8,512}$/.test(key))
    return error("Enter your fal API key.", 401);
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return error("Open the studio to continue.", 403);
  const input = await req.json().catch(() => null);
  const submit = input?.action === "submit";
  let url, body;
  if (submit) {
    if (
      typeof input.prompt !== "string" ||
      !input.prompt.trim() ||
      input.prompt.length > 2000 ||
      !["5", "10"].includes(input.duration) ||
      !["9:16", "16:9", "1:1"].includes(input.ratio)
    )
      return error("Check your prompt, duration and frame size.");
    url = model;
    body = JSON.stringify({
      prompt: input.prompt.trim(),
      duration: input.duration,
      aspect_ratio: input.ratio,
      generate_audio: false,
    });
  } else {
    if (
      !["status", "result"].includes(input?.action) ||
      typeof input.id !== "string" ||
      !/^[a-zA-Z0-9_-]{8,128}$/.test(input.id)
    )
      return error("Invalid generation request.");
    url =
      base +
      "/requests/" +
      input.id +
      (input.action === "status" ? "/status" : "");
  }
  try {
    const res = await send(url, {
      method: submit ? "POST" : "GET",
      headers: {
        Authorization: "Key " + key,
        "Content-Type": "application/json",
      },
      body,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(18000),
    });
    if ([401, 403].includes(res.status))
      return error(
        "Check your fal key and model permissions in Settings.",
        401,
      );
    if (res.status === 402)
      return error(
        "Your fal account needs credit. Check your balance before trying again.",
        402,
      );
    if (res.status === 429)
      return error("fal is busy. Wait before trying again.", 429);
    if (res.status === 422)
      return error(
        "fal rejected this generation. Review your prompt and request history.",
        422,
      );
    if (!res.ok)
      return error(
        "fal returned " +
          res.status +
          ". Check your request history before submitting again.",
        502,
      );
    const data = await res.json();
    if (
      submit &&
      typeof data.request_id === "string" &&
      /^[a-zA-Z0-9_-]{8,128}$/.test(data.request_id)
    )
      return json({ id: data.request_id });
    if (input.action === "status") {
      if (data.error || data.status === "FAILED")
        return error("Generation failed. Check the request in fal.", 422);
      if (["IN_QUEUE", "IN_PROGRESS", "COMPLETED"].includes(data.status))
        return json({ status: data.status });
    }
    if (input.action === "result" && data.video?.url) {
      const target = new URL(data.video.url);
      if (
        target.protocol === "https:" &&
        (target.hostname === "fal.media" ||
          target.hostname.endsWith(".fal.media"))
      )
        return json({ url: target.href });
    }
  } catch {}
  return error(
    submit
      ? "Submission could not be confirmed. Check fal history before retrying to avoid a second charge."
      : "Could not read the job. Resume to check again without a new charge.",
    502,
  );
}
