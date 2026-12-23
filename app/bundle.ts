import { script } from "./adventure";
import { strToU8, zipSync } from "fflate";
import { board, grid } from "./planner";
import { z } from "zod";
export type Plan = z.infer<typeof board>;
export function manifest(plans: Plan[], dims: number[]) {
  const boxes = grid(dims[0], dims[1]);
  const validated = z.array(board).nonempty().parse(plans);
  if (
    new Set(validated.map((b) => b.card)).size !== plans.length ||
    validated.some((b) => !boxes[b.card - 1])
  )
    throw Error("Invalid selection");
  return {
    mode: "mock-v1",
    costUSD: 0,
    grid: dims,
    plans: validated.map((b) => ({ ...b, crop: boxes[b.card - 1] })),
  };
}
const stamp = (t: number) => "00:00:" + String(t).padStart(2, "0") + ",000";
export function pack(data: ReturnType<typeof manifest>) {
  const files: Record<string, Uint8Array> = {};
  function json(name: string, value: unknown) {
    files[name + ".json"] = strToU8(JSON.stringify(value, null, 2));
  }
  json("manifest", data);
  for (const b of data.plans) {
    const dir = "short-" + String(b.card).padStart(2, "0") + "/";
    json(dir + "storyboard", b);
    files[dir + "voice-over.txt"] = strToU8(script(b));
    json(dir + "metadata", {
      title: b.title.slice(0, 100),
      description: b.concept + " | " + b.setting,
      tags: ["Shorts", "BlockAnimation"],
      status: "draft",
      durationSeconds: b.night ? 40 : 30,
    });
    files[dir + "captions.srt"] = strToU8(
      b.scenes
        .map((s, i) =>
          [
            i + 1,
            stamp(s.start) + " --> " + stamp(s.start + s.seconds),
            s.line.replace(/[\r\n]+/g, " "),
            "",
            "",
          ].join("\r\n"),
        )
        .join(""),
    );
  }
  return zipSync(files);
}
export function parseDraft(input: string) {
  const dimension = z.number().int().min(1).max(10);
  const data = z
    .object({
      mode: z.literal("mock-v1"),
      costUSD: z.literal(0),
      grid: z.tuple([dimension, dimension]),
      plans: z.array(board).min(1).max(100),
    })
    .parse(JSON.parse(input));
  return manifest(data.plans, data.grid);
}
