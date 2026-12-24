export const shapes = [
  "Hood",
  "Cat ears",
  "Hair",
  "Robot",
  "Horns",
  "Natural",
] as const;
export const builds = ["Block", "Round", "Chibi", "Slim", "Giant"] as const;
export const gear = [
  "Backpack",
  "Wings",
  "Tail",
  "Cape",
  "Headphones",
  "Crown",
  "Jetpack",
  "Scarf",
  "None",
] as const;
export const kinds = ["Girl", "Boy", "Monster", "Pet"] as const;
export type Kind = (typeof kinds)[number];
const human = [
  "Classic",
  "Freckles",
  "Glasses",
  "Blush",
  "Bandage",
  "Eye patch",
  "Face paint",
  "Star cheeks",
  "Scar",
  "Sunglasses",
  "Goggles",
  "Clown",
];
export const faces: Record<Kind, string[]> = {
  Girl: human,
  Boy: human,
  Monster: [
    "Cyclops",
    "Vampire",
    "Spider",
    "Zombie",
    "Skull",
    "Alien",
    "Demon",
    "Slime",
    "Scarecrow",
    "Yeti",
    "Three eyes",
    "Pumpkin",
    "Shark",
    "Lava",
    "Ghost",
    "Goblin",
  ],
  Pet: [
    "Kitten",
    "Puppy",
    "Bunny",
    "Panda",
    "Bear",
    "Fox",
    "Piglet",
    "Mouse",
    "Duck",
    "Frog",
    "Tiger",
    "Koala",
    "Owl",
    "Seal",
    "Raccoon",
    "Hamster",
  ],
};
export const moods = [
  "Happy",
  "Angry",
  "Wink",
  "Surprised",
  "Sleepy",
  "Sad",
  "Grin",
  "Silly",
] as const;
export const cuts = [
  "Original",
  "Spikes",
  "Mohawk",
  "Buns",
  "Ponytail",
  "Curls",
  "Side sweep",
  "Bob",
] as const;
export const outfits = [
  "Classic",
  "Racer",
  "Armour",
  "Jacket",
  "Hero",
  "Streetwear",
  "Ninja",
  "Varsity",
] as const;
export type Model = {
  cut?: (typeof cuts)[number];
  outfit?: (typeof outfits)[number];
  kind?: Kind;
  look?: string;
  mood?: (typeof moods)[number];
  build?: (typeof builds)[number];
  gear?: (typeof gear)[number];
  shape: (typeof shapes)[number];
  head: string;
  face: string;
  suit: string;
  accent: string;
};
export function preset(role: number): Model {
  return [
    {
      shape: "Natural",
      kind: "Boy",
      look: "Freckles",
      mood: "Happy",
      cut: "Spikes",
      outfit: "Jacket",
      gear: "Headphones",
      build: "Round",
      head: "#ff6724",
      face: "#ffd5a7",
      suit: "#ff217d",
      accent: "#e4ff28",
    },
    {
      shape: "Cat ears",
      gear: "Tail",
      outfit: "Varsity",
      head: "#ffaa09",
      face: "#ffe9ba",
      suit: "#00e599",
      accent: "#ff31ae",
    },
    {
      shape: "Horns",
      gear: "Wings",
      outfit: "Armour",
      head: "#a52cff",
      face: "#382640",
      suit: "#ff3625",
      accent: "#c6ff1a",
    },
  ][role] as Model;
}
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0");
const distance = (a: number, b: number) =>
  Math.max(
    ...[16, 8, 0].map((k) => Math.abs(((a >> k) & 255) - ((b >> k) & 255))),
  );
// Ignore transparent pixels and flood-fill the dominant border colour. Never
// put the input bitmap on a mesh, even when the background is complex.
export function analyse(
  pixels: Uint8ClampedArray,
  w: number,
  h: number,
  role: number,
): Model {
  const model = preset(role);
  const colors = new Int32Array(w * h),
    border = new Map<number, number>();
  const quant = (c: number) => c & 0xe0e0e0;
  for (let i = 0; i < colors.length; i++) {
    const x = i % w,
      y = Math.floor(i / w),
      k = i * 4;
    colors[i] =
      pixels[k + 3] < 100
        ? -1
        : (pixels[k] << 16) | (pixels[k + 1] << 8) | pixels[k + 2];
    if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
      const key = quant(colors[i]);
      if (colors[i] >= 0) border.set(key, (border.get(key) ?? 0) + 1);
    }
  }
  const [bg, count] = [...border.entries()].sort((a, b) => b[1] - a[1])[0] ?? [
    -1, 0,
  ];
  if (count >= (w + h) * 0.55) {
    const stack: number[] = [];
    function mark(i: number) {
      if (colors[i] >= 0 && distance(colors[i], bg | 0x101010) < 42) {
        colors[i] = -1;
        stack.push(i);
      }
    }
    for (let x = 0; x < w; x++) {
      mark(x);
      mark(w * (h - 1) + x);
    }
    for (let y = 0; y < h; y++) {
      mark(y * w);
      mark(y * w + w - 1);
    }
    while (stack.length) {
      const i = stack.pop()!;
      if (i % w) mark(i - 1);
      if (i % w < w - 1) mark(i + 1);
      if (i >= w) mark(i - w);
      if (i < colors.length - w) mark(i + w);
    }
  }
  let l = w,
    t = h,
    r = -1,
    b = -1;
  colors.forEach((c, i) => {
    if (c < 0) return;
    const x = i % w,
      y = Math.floor(i / w);
    l = Math.min(l, x);
    r = Math.max(r, x);
    t = Math.min(t, y);
    b = Math.max(b, y);
  });
  if (r <= l || b <= t) return model;
  const buckets = Array.from({ length: 4 }, () => new Map<number, number[]>());
  let ears = 0,
    mid = 0;
  colors.forEach((color, i) => {
    if (color < 0) return;
    const x = Math.abs(((i % w) - l) / (r - l) - 0.5),
      y = (Math.floor(i / w) - t) / (b - t);
    if (y < 0.13) {
      if (x > 0.17 && x < 0.45) ears++;
      if (x < 0.17) mid++;
    }
    if (x > 0.43) return;
    const red = color >> 16,
      green = (color >> 8) & 255,
      blue = color & 255;
    const zone =
      y < 0.21
        ? 0
        : y < 0.51 && x < 0.21
          ? 1
          : y > 0.54 && y < 0.83 && x < 0.31
            ? 2
            : 3;
    for (const index of zone === 3 ? [3] : [zone, 3]) {
      const bucket = buckets[index],
        key = quant(color),
        row = bucket.get(key) ?? [0, 0, 0, 0];
      row[0]++;
      row[1] += red;
      row[2] += green;
      row[3] += blue;
      bucket.set(key, row);
    }
  });
  function pick(index: number, avoid: number[] = []) {
    const rows = [...buckets[index].values()].sort((a, b) => b[0] - a[0]);
    for (const [n, r, g, b] of rows) {
      const c =
        (Math.round(r / n) << 16) |
        (Math.round(g / n) << 8) |
        Math.round(b / n);
      if (n >= 3 && avoid.every((v) => distance(c, v) > 65)) return c;
    }
  }
  const head = pick(0),
    face = pick(1),
    suit = pick(2),
    accent = pick(3, [head ?? 0, suit ?? 0, face ?? 0]);
  if (head != null) model.head = hex(head);
  if (face != null) model.face = hex(face);
  if (suit != null) model.suit = hex(suit);
  if (accent != null) model.accent = hex(accent);
  if (role !== 2 && ears > 2 * mid + 4) model.shape = "Cat ears";
  else if (
    role === 0 &&
    face != null &&
    head != null &&
    distance(head, face) > 65
  )
    model.shape = "Hair";
  return model;
}
export async function fromImage(src: string, role: number) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, 128, 128);
  return analyse(ctx.getImageData(0, 0, 128, 128).data, 128, 128, role);
}

const palettes = [
  ["#ff4512", "#ffce9d", "#ff1081", "#eeff24"],
  ["#ffbd08", "#ffe0bd", "#f63912", "#21ffe6"],
  ["#02d9c6", "#bdfdee", "#ff248a", "#fff22a"],
  ["#ef247d", "#ffbd98", "#ffdc0d", "#14ff98"],
  ["#af39ff", "#ce9eff", "#ff4320", "#bdff04"],
  ["#ff7b04", "#bd7b52", "#00df92", "#ffff18"],
  ["#9dfc00", "#edf6ab", "#9712ff", "#ffbe09"],
  ["#ff3f9b", "#ffe2ad", "#00c6ec", "#faff19"],
] as const;
export function randomModel(current: Model): Model {
  function pick<T>(items: readonly T[]) {
    return items[Math.floor(Math.random() * items.length)];
  }
  const [head, face, suit, accent] = pick(
    palettes.filter((p) => p[0] !== current.head),
  );
  return {
    head,
    face,
    suit,
    accent,
    build: pick(builds.filter((b) => b !== (current.build ?? "Block"))),
    shape: pick(shapes),
    ...(current.kind && {
      kind: current.kind,
      look: pick(faces[current.kind].filter((f) => f !== current.look)),
      mood: pick(moods),
    }),
    gear: pick(gear.filter((g) => g !== current.gear && g !== "None")),
    cut: pick(cuts.filter((c) => c !== current.cut && c !== "Original")),
    outfit: pick(
      outfits.filter((o) => o !== current.outfit && o !== "Classic"),
    ),
  };
}

export function changeKind(m: Model, kind?: Kind): Model {
  if (!kind) return { ...m, kind, look: undefined, mood: undefined };
  const pet = kind === "Pet",
    monster = kind === "Monster";
  return {
    ...m,
    kind,
    look: faces[kind][0],
    mood: monster ? "Angry" : "Happy",
    shape: pet || monster ? "Natural" : "Hair",
    build: pet ? "Chibi" : monster ? "Giant" : "Round",
    gear: pet ? "Tail" : monster ? "Wings" : "Backpack",
  };
}
