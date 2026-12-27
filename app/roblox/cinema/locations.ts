export const places = ["Sunset", "Midnight", "School", "Forest"] as const;
export type Place = (typeof places)[number];
export const placeLabels: Record<Place, string> = {
  Sunset: "Rooftop · Sunset",
  Midnight: "Rooftop · Midnight",
  School: "School · After class",
  Forest: "Forest · Fireflies",
};
export function placeLabel(key: string) {
  return places.find((p) => p === key) ? placeLabels[key as Place] : key;
}
export function locationHint(text: string): Place | undefined {
  const stage = text
    .replace(/["“][^"”]*["”]/g, "")
    .replace(/^\s*(?:[^:\n]+):.*$/gm, "");
  const match = stage.match(
    /\b(?:school(?: hallway| corridor)?|lockers?|hallway|forest|woods|woodland|rooftop)\b/i,
  );
  if (match && /forest|woods|woodland/i.test(match[0])) return "Forest";
  if (match && !/rooftop/i.test(match[0])) return "School";
  if (/\b(?:midnight|night|moonlight|dark)\b/i.test(stage)) return "Midnight";
  if (match || /sunset|dusk|golden hour/i.test(stage)) return "Sunset";
}
