import { z } from "zod";
import { youtubeId } from "../../references";
import { rooftop, type Shot } from "./script";
export function parseLink(raw: string) {
  try {
    const url = new URL(raw.trim());
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port
    )
      return null;
    const id = youtubeId(raw);
    if (id)
      return {
        platform: "YouTube" as const,
        id,
        url: "https://www.youtube.com/watch?v=" + id,
      };
    const host = url.hostname,
      path = url.pathname.replace(/\/$/, "");
    if (
      (["www.tiktok.com", "tiktok.com", "m.tiktok.com"].includes(host) &&
        /^\/@[a-zA-Z0-9_.]{1,32}\/video\/\d{10,24}$/.test(path)) ||
      (["vm.tiktok.com", "vt.tiktok.com"].includes(host) &&
        /^\/[\w-]{4,30}$/.test(path)) ||
      (host === "www.tiktok.com" && /^\/t\/[\w-]{4,30}$/.test(path))
    ) {
      return {
        platform: "TikTok" as const,
        url:
          "https://" +
          (host === "tiktok.com" || host === "m.tiktok.com"
            ? "www.tiktok.com"
            : host) +
          path +
          (path.includes("/video/") ? "" : "/"),
      };
    }
  } catch {}
  return null;
}
export const styleSchema = z.object({
  mood: z.enum([
    "romance",
    "loss",
    "reunion",
    "suspense",
    "comedy",
    "farewell",
  ]),
  pace: z.enum(["fast", "steady", "slow"]),
  framing: z.enum(["close", "wide", "mixed"]),
  night: z.boolean(),
});
export type Style = z.infer<typeof styleSchema>;
export function inferStyle(text: string): Style {
  const t = text.toLowerCase();
  return {
    mood: /horror|scary|ghost|creepy|haunt|monster|suspense|😱/.test(t)
      ? "suspense"
      : /reunite|reunion|returns|came back/.test(t)
        ? "reunion"
        : /sad|lost|last online|miss|death|heartbreak|💔|😭/.test(t)
          ? "loss"
          : /goodbye|farewell|leaving/.test(t)
            ? "farewell"
            : /funny|prank|comedy|😂|🤣|troll/.test(t)
              ? "comedy"
              : "romance",
    pace: /fast|rush|speed|quick|chase|prank/.test(t)
      ? "fast"
      : /slow|sad|heartbreak|💔/.test(t)
        ? "slow"
        : "steady",
    framing: /pov|close|reaction/.test(t)
      ? "close"
      : /wide|landscape/.test(t)
        ? "wide"
        : "mixed",
    night: /night|horror|dark|moon|ghost/.test(t),
  };
}
export function referenceCut(style: Style, names: string[]) {
  const library = rooftop().shots,
    shots: Shot[] = [];
  const hold =
    style.pace === "fast" ? 1.45 : style.pace === "slow" ? 3.7 : 2.35;
  function card(line: string, mood: Shot["mood"] = "Title") {
    shots.push({
      speaker: "Text",
      line,
      mood,
      camera: mood === "Title" ? "Wide" : "Two shot",
      seconds: Math.max(hold, Math.ceil(line.length / 14)),
    });
  }
  function say(index: number, mood?: Shot["mood"]) {
    const source = library[index];
    const camera =
      style.framing === "mixed" || source.speaker === "Text"
        ? source.camera
        : style.framing === "wide"
          ? "Wide"
          : source.speaker;
    shots.push({
      ...source,
      mood: mood ?? source.mood,
      camera,
      seconds: Math.max(source.seconds, hold),
    });
  }
  let title = "";
  switch (style.mood) {
    case "suspense":
      title = "Someone Else Logged In";
      card("That wasn't " + names[0] + ".", "Alone");
      say(7);
      card("Account deleted 2 years ago", "Tears");
      say(4, "Talk");
      card("Incoming call · " + names[0], "Alone");
      say(17);
      break;
    case "loss":
      title = "The Last Voice Note";
      card("One message left.", "Alone");
      say(9);
      say(10);
      say(11);
      say(7);
      card("Replay?", "Tears");
      say(17);
      break;
    case "reunion":
      title = "Back In The Same Server";
      card("Day 365 · Still waiting", "Alone");
      say(17);
      card(names[0] + " joined", "Arrival");
      say(1);
      say(2);
      say(5);
      say(6, "Lean in");
      break;
    case "comedy":
      title = "One Small Detail";
      card("Three hours building a date…", "Arrival");
      say(0);
      say(1);
      card("He forgot to bring the stars.", "Talk");
      say(2);
      card("Task failed successfully.", "Lean in");
      break;
    case "farewell":
      title = "Before The Server Closed";
      card("Server closing soon", "Talk");
      say(4);
      say(5);
      say(6);
      say(7);
      card("Server unavailable", "Alone");
      break;
    default:
      title = "I Meant You";
      card("He rehearsed all afternoon.", "Arrival");
      say(1);
      say(2);
      card("So much for the script.", "Shy");
      say(5);
      say(6, "Lean in");
  }
  return { title, shots };
}
