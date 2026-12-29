const bird = (x, u, y = 65, k = 1, m = "run") => [
  "emu",
  x,
  y,
  k,
  u < x ? -1 : 1,
  m,
  u,
  y,
];
const guard = (x, k = 1) => ["ranger", x, 66, k, 1, "nod", x, 66];
const sign = (x, y, m = "drop") => ["sign", x, y, 1, 1, m, x, y];
const shot = (
  line,
  gag,
  cue,
  pan,
  actors,
  label = "",
  sky = "#197dba",
  ground = "#d9884e",
) => ({
  line,
  gag,
  cue,
  pan,
  actors,
  label,
  sky,
  ground,
  world: "field",
  seconds: 3,
});
export const pilot = {
  title: "The breakfast front",
  art: {},
  shots: [
    shot(
      "Western Australia, 1932.",
      "A local steps out to inspect the date.",
      2,
      1,
      [sign(31, 60), bird(115, 66, 68, 1.18)],
      "1932",
    ),
    shot(
      "Emus were eating the wheat.",
      "The breakfast rush arrives in waves.",
      3,
      -1,
      Array.from({ length: 12 }, (_, i) =>
        bird(5 - i * 9, 180 - i * 14, 49 + i * 1.7, 0.42 + i * 0.05),
      ),
    ),
    shot("The army sent soldiers.", "An emu joins the inspection.", 3, 1, [
      guard(28, 1.2),
      bird(70, 70, 65, 1, "reveal"),
    ]),
    shot(
      "The birds split into smaller groups.",
      "The guard gets left directing traffic.",
      3,
      -1,
      [
        guard(50, 0.8),
        bird(43, -13, 60, 0.6),
        bird(53, 115, 63, 0.7),
        bird(47, 8, 69, 0.85),
        bird(52, 89, 70, 0.9),
      ],
      "",
      "#a95278",
      "#af5942",
    ),
    shot(
      "And the wheat?",
      "The new proprietor opens for business.",
      2,
      1,
      [bird(40, 40, 63, 1.35, "nod"), sign(56, 72)],
      "BUFFET",
      "#582c65",
      "#904038",
    ),
  ],
};
