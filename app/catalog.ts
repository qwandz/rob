import { z } from "zod";
const strings = z.array(z.string());
const video = z.object({
  id: z.string().min(1),
  type: z.literal("video"),
  video_capabilities: z.object({
    supported_operations: strings,
    supported_resolutions: strings,
    supported_aspect_ratios: strings,
    supported_durations_seconds: z.array(z.number()),
  }),
  pricing: z.object({ video_duration_pricing: z.array(z.unknown()) }).nullish(),
});
const rate = z
  .object({
    resolution: z.string(),
    cost_per_second: z.string().regex(/^\d+(\.\d{1,8})?$/),
  })
  .strict();
export function offers(raw: unknown) {
  const models = z.object({ data: z.array(z.unknown()) }).parse(raw);
  const results = [] as {
    id: string;
    resolution: string;
    usdPerSecond: number | null;
  }[];
  for (const row of models.data) {
    const parsed = video.safeParse(row);
    if (!parsed.success) continue;
    const model = parsed.data,
      c = model.video_capabilities;
    if (
      !c.supported_operations.includes("reference-to-video") ||
      !c.supported_aspect_ratios.includes("9:16") ||
      !c.supported_durations_seconds.includes(6)
    )
      continue;
    for (const resolution of ["720p", "1080p"]) {
      if (!c.supported_resolutions.includes(resolution)) continue;
      const entries =
        model.pricing?.video_duration_pricing?.filter(
          (r) =>
            !!r &&
            typeof r === "object" &&
            "resolution" in r &&
            r.resolution === resolution,
        ) ?? [];
      const simple = entries.length === 1 ? rate.safeParse(entries[0]) : null;
      const value = simple?.success
        ? Number(simple.data.cost_per_second)
        : null;
      results.push({
        id: model.id,
        resolution,
        usdPerSecond: value && Number.isFinite(value) ? value : null,
      });
    }
  }
  return results;
}
export function estimate(count: number, usdPerSecond: number) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 100 ||
    !Number.isFinite(usdPerSecond) ||
    usdPerSecond <= 0
  )
    throw Error("Invalid quote");
  const units = Math.round(usdPerSecond * 1e8);
  const seconds = count * 5 * 6;
  if (!Number.isSafeInteger(units * seconds * 3) || !units)
    throw Error("Unsupported rate");
  return {
    seconds,
    initial: Math.ceil((units * seconds) / 1e6) / 100,
    withRetries: Math.ceil((units * seconds * 3) / 1e6) / 100,
  };
}
