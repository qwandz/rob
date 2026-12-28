import { z } from "zod";
import { formats, formatPlan } from "./formats";

const date = z.iso.date();
const line = z.string().trim().min(1).max(62);
const count = z.number().int().nonnegative();
const row = z.object({
  id: z.string().regex(/^[-_a-zA-Z0-9]{11}$/),
  channel: z.string().trim().min(1).max(100),
  published: date, observed: date, views: count,
  previous: z.object({ observed: date, views: count }).optional(),
  format: z.enum(["return","rule","gems","lava","pet"]),
  title: line, hook: line, alternate: line, ending: line, theme: line,
  lesson: z.string().trim().min(1).max(150),
});
export const research = z.object({ checked: date, items: z.array(row).min(1).max(40) })
  .refine(s => new Set(s.items.map(i => i.id)).size === s.items.length &&
    s.items.every(i => i.published <= i.observed && i.observed <= s.checked &&
      (!i.previous || (i.previous.observed >= i.published && i.previous.observed < i.observed))));
export type Entry = z.infer<typeof row>;
const days = (end: string, start: string) => (Date.parse(end) - Date.parse(start)) / 86400000;
export function dailyChange(i: Entry) {
  if (!i.previous) return null;
  return Math.round((i.views - i.previous.views) / days(i.observed, i.previous.observed));
}
export const filters = ["Recent", "Most viewed", "Gaining"] as const;
export function ranked(data: z.infer<typeof research>, mode: typeof filters[number], genre = "") {
  const list = data.items.filter(i => !genre || i.format === genre);
  if (mode === "Recent") return list.filter(i => days(data.checked, i.published) < 30)
    .sort((a,b) => b.views - a.views);
  if (mode === "Gaining") return list.filter(i => (dailyChange(i) ?? 0) > 0 && i.observed === data.checked)
    .sort((a,b) => dailyChange(b)! - dailyChange(a)!);
  return list.sort((a,b) => b.views - a.views);
}

export function trendPlan(item: Entry, opening: string, ending: string, captions: boolean) {
  const format = formats.find(f => f.id === item.format)!;
  return { ...formatPlan(format, opening, ending, captions), title: item.title };
}
