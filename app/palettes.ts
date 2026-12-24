export const styles = [
  "Sunset Pop",
  "Electric Lagoon",
  "Candy Rush",
  "Solar Punch",
  "Midnight",
] as const;
export type Style = (typeof styles)[number];
export const skies = {
  "Sunset Pop": ["#3515ac", "#ff218e", "#ffbc36", "#ee4373", "#39096f"],
  "Electric Lagoon": ["#1332c6", "#00ddff", "#c5ff21", "#09c396", "#0f297b"],
  "Candy Rush": ["#730bda", "#ff43cd", "#fff641", "#ff297a", "#5c14a7"],
  "Solar Punch": ["#e12565", "#ff7111", "#fff343", "#fc2849", "#5f136a"],
};
export function lighting(text: string): Style {
  if (/midnight|dark|gloom/i.test(text)) return "Midnight";
  if (/lagoon|ice|sea|snow|ocean|freeze|frost/i.test(text))
    return "Electric Lagoon";
  if (/pink|candy|bubble|sweet/i.test(text)) return "Candy Rush";
  if (/lava|sunny|fire|solar|desert/i.test(text)) return "Solar Punch";
  return "Sunset Pop";
}
