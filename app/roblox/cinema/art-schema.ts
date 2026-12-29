import { z } from "zod";
export const subjects = [
  "girl",
  "boy",
  "fox",
  "rabbit",
  "robot",
  "whale",
  "rocket",
  "cat",
] as const;
export const illustration = z.object({
  pursuit: z
    .object({
      ships: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      hunter: z.enum(["rabbit", "rocket"]),
    })
    .optional(),
  flight: z.enum(["chase", "bank", "boost", "escape"]).optional(),
  course: z.boolean().optional(),
  scene: z.enum(["woods", "city", "space", "sea", "dunes", "mountains"]),
  cast: z.array(z.enum(subjects)).min(1).max(2),
  tint: z.enum(["gold", "night", "dawn"]),
  motion: z.enum(["fly", "dive", "rise", "float", "ground"]),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  seed: z.number().int().min(0).max(65535),
});
export type Art = z.infer<typeof illustration>;
