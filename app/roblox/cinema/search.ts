export type AssetIndex = {
  id: string;
  category: string;
  name: string;
  tags: string;
  date: number;
  owned: boolean;
  voiced?: boolean;
};
function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
export function findAssets<T extends AssetIndex>(
  items: T[],
  query: string,
  filter: string,
  order: string,
  stars: string[],
) {
  const q = normalize(query),
    words = q.split(" "),
    saved = new Set(stars);
  return items
    .flatMap((item) => {
      const star = saved.has(item.id);
      if (
        (filter === "Starred" && !star) ||
        (filter === "Mine" && !item.owned) ||
        (filter === "Voiced" && !item.voiced)
      )
        return [];
      const name = normalize(item.name),
        text = name + " " + normalize(item.tags + " " + item.category);
      if (!words.every((w) => text.includes(w))) return [];
      const score =
        (q
          ? name === q
            ? 100
            : name.startsWith(q)
              ? 60
              : name.includes(q)
                ? 30
                : 0
          : 0) +
        (star ? 10 : 0) +
        (item.owned ? 2 : 0);
      return [{ item, score }];
    })
    .sort((a, b) =>
      order === "Name"
        ? a.item.name.localeCompare(b.item.name)
        : order === "Newest"
          ? b.item.date - a.item.date
          : b.score - a.score || b.item.date - a.item.date,
    )
    .map((r) => r.item);
}
