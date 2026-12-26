import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Model } from "./character-template";
// A single rig for the turntable, rehearsal and exported animation.
export function rig(m: Model) {
  const root = new T.Group(),
    mats = new Map<string, T.MeshStandardMaterial>();
  const geo = new RoundedBoxGeometry(1, 1, 1, 1, 0.095);
  const curved = !!m.build && m.build !== "Block";
  const soft = curved ? new RoundedBoxGeometry(1, 1, 1, 3, 0.46) : geo;
  const chibi = m.build === "Chibi",
    slim = m.build === "Slim",
    giant = m.build === "Giant";
  function joint(parent: T.Object3D, x: number, y: number, z: number) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function box(
    parent: T.Object3D,
    color: string,
    size: number[],
    at: number[],
    roll = 0,
    geometry = soft,
  ) {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.62 }));
    const mesh = new T.Mesh(geometry, mats.get(color));
    mesh.scale.fromArray(size);
    mesh.position.fromArray(at);
    mesh.rotation.z = roll;
    parent.add(mesh);
    return mesh;
  }
  const ink = "#151629",
    white = "#fff6eb",
    horn = m.shape === "Horns" || (m.shape === "Natural" && m.look === "Demon"),
    robot = m.shape === "Robot",
    cat =
      m.shape === "Cat ears" ||
      (m.shape === "Natural" &&
        ["Kitten", "Tiger", "Raccoon"].includes(m.look ?? "")),
    hair = m.shape === "Hair";
  const body = joint(root, 0, 0.92, 0),
    head = joint(body, 0, 1.08, 0);
  const width = giant ? 1.32 : slim ? 0.74 : chibi ? 0.88 : 1;
  body.scale.set(width, chibi ? 0.79 : slim ? 1.12 : 1, 1);
  head.scale.set(
    (chibi ? 1.34 : giant ? 0.92 : 1) / width,
    (chibi ? 1.18 : slim ? 1.01 : 1) / body.scale.y,
    chibi ? 1.15 : 1,
  );
  box(body, m.suit, [1.04, 1.03, 0.72], [0, 0.54, 0]);
  box(body, ink, [0.98, 0.17, 0.74], [0, 0.18, 0]);
  box(body, m.accent, [0.3, 0.19, 0.1], [0, 0.2, 0.39]);
  if (!m.gear || m.gear === "Backpack") {
    box(body, m.head, [0.88, 0.8, 0.39], [0, 0.58, -0.47]);
    box(body, m.accent, [0.7, 0.19, 0.45], [0, 0.76, -0.48]);
  } else if (m.gear === "Wings") {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        box(
          body,
          i === 1 ? m.accent : m.head,
          [0.4, 1.57 - 0.26 * i, 0.22],
          [sign * (0.84 - 0.1 * i), 0.98 - 0.31 * i, -0.43],
          -sign * (0.92 + i * 0.22),
        );
      }
    }
  } else if (m.gear === "Tail") {
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      box(
        body,
        i > 5 ? m.accent : m.head,
        [0.29, 0.32, 0.32],
        [0.82 * t, 0.22 + 0.82 * t * t, -0.28 - 0.86 * t],
      );
    }
  }
  box(body, m.accent, [0.075, 0.59, 0.07], [0, 0.6, 0.37]);
  box(body, m.head, [1.14, 0.24, 0.84], [0, 0.98, 0]);
  box(head, m.head, [1.33, 1.21, 1.19], [0, 0.59, -0.07]);
  box(head, m.face, [1.18, 0.95, 0.86], [0, 0.51, 0.2]);
  if (curved) box(head, m.face, [1.19, 0.96, 0.18], [0, 0.51, 0.542]);
  if (robot && !m.kind) box(head, ink, [1.25, 0.64, 0.35], [0, 0.55, 0.54]);
  if (hair) {
    for (let i = -2; i <= 2; i++)
      box(
        head,
        m.head,
        [0.32, 0.34 + 0.1 * (i % 2), 0.47],
        [0.255 * i, 1.01, 0.49],
        -0.17,
      );
    box(head, m.head, [1.13, 1.32, 0.56], [0, 0.47, -0.49]);
  }
  if (cat || m.shape === "Hood")
    box(head, m.head, [1.38, 0.25, 1.3], [0, 1.09, 0]);
  if (m.shape === "Hood")
    box(head, m.accent, [0.31, 0.21, 0.11], [0, 1.095, 0.65]).rotation.z = 0.77;

  // All wardrobe pieces share the body or head transform during the chase.
  const trim = m.accent;
  const stripe = (
    x: number,
    y: number,
    w: number,
    h: number,
    r = 0,
    c = trim,
  ) => box(body, c, [w, h, 0.115], [x, y, 0.42], r, geo);
  for (const d of [-1, 1]) {
    if (m.outfit === "Hero") {
      stripe(d * 0.17, 0.64, 0.45, 0.15, d * 0.64);
      box(body, trim, [0.36, 0.29, 0.82], [d * 0.53, 0.88, 0]);
    }
    if (m.outfit === "Armour") {
      box(body, trim, [0.48, 0.4, 0.85], [d * 0.56, 0.86, 0], d * 0.19);
      stripe(d * 0.22, 0.55, 0.39, 0.32, d * 0.22, ink);
    }
    if (m.outfit === "Jacket" || m.outfit === "Varsity") {
      stripe(d * 0.31, 0.55, 0.39, 0.74, 0, m.suit);
      stripe(
        d * 0.19,
        0.76,
        0.16,
        0.46,
        d * -0.5,
        m.outfit === "Jacket" ? trim : white,
      );
      stripe(d * 0.33, 0.39, 0.23, 0.07, d * 0.18, ink);
    }
    if (m.outfit === "Streetwear") {
      stripe(d * 0.12, 0.75, 0.05, 0.38, 0, white);
      stripe(d * 0.18, 0.36, 0.37, 0.21, d * -0.16);
    }
    if (m.gear === "Headphones") {
      box(head, ink, [0.25, 0.56, 0.52], [d * 0.708, 0.54, 0]);
      box(head, trim, [0.24, 0.43, 0.43], [d * 0.78, 0.54, 0]);
      box(head, trim, [0.1, 0.53, 0.14], [d * 0.65, 0.91, 0], -d * 0.21);
    }
    if (m.gear === "Jetpack") {
      box(body, ink, [0.42, 1.22, 0.57], [d * 0.55, 0.51, -0.47]);
      box(body, trim, [0.46, 0.36, 0.59], [d * 0.55, 0.78, -0.47]);
      box(body, "#ff7033", [0.24, 0.48, 0.28], [d * 0.55, -0.19, -0.47]);
    }
    if (m.cut === "Buns")
      box(head, m.head, [0.65, 0.63, 0.67], [d * 0.58, 1.15, -0.1]);
    if (m.cut === "Bob")
      box(head, m.head, [0.34, 1.29, 0.92], [d * 0.6, 0.5, -0.04], d * 0.1);
  }
  if (m.outfit === "Ninja") {
    stripe(0, 0.58, 0.21, 1.22, -0.8, ink);
    stripe(0, 0.31, 1, 0.15);
  }
  if (m.outfit === "Racer") {
    stripe(-0.24, 0.59, 0.17, 0.85);
    stripe(-0.08, 0.59, 0.08, 0.85, 0, white);
    stripe(0.25, 0.7, 0.23, 0.19, 0, ink);
  }
  if (m.outfit === "Armour" || m.outfit === "Hero")
    box(body, white, [0.21, 0.21, 0.12], [0, 0.57, 0.51], 0.785, geo);
  if (m.gear === "Cape") {
    for (let j = -2; j <= 2; j++) {
      const fold = box(
        body,
        j % 2 ? m.head : trim,
        [0.36, 1.73, 0.16],
        [j * 0.285, 0.17, -0.65],
        j * 0.09,
        geo,
      );
      fold.rotation.x = 0.28;
    }
  }
  if (m.gear === "Scarf") {
    box(body, trim, [1.33, 0.33, 0.99], [0, 0.97, 0.04]);
    box(body, trim, [0.29, 0.78, 0.14], [0.32, 0.66, 0.54], 0.21);
  }
  if (m.gear === "Crown") {
    box(head, "#ffaf07", [1.14, 0.28, 0.95], [0, 1.21, 0]);
    for (let j = -2; j <= 2; j++)
      box(
        head,
        "#ffed17",
        [0.19, j % 2 ? 0.32 : 0.55, 0.23],
        [j * 0.23, 1.38, 0.34],
        -j * 0.12,
      );
  }
  if (m.cut === "Ponytail") {
    box(head, trim, [0.46, 0.44, 0.42], [0, 1, -0.7]);
    box(head, m.head, [0.61, 1.39, 0.67], [0, 0.66, -1], 0.18).rotation.x =
      0.34;
  }
  if (m.cut === "Mohawk")
    for (let j = -2; j <= 2; j++)
      box(
        head,
        j % 2 ? m.head : trim,
        [0.37, 0.59, 0.32],
        [0, 1.26, j * 0.24],
      ).rotation.x = -0.28;
  if (m.cut === "Spikes" || m.cut === "Curls" || m.cut === "Side sweep")
    for (let j = -2; j <= 2; j++) {
      const curls = m.cut === "Curls",
        sweep = m.cut === "Side sweep";
      box(
        head,
        j === -1 && !curls ? trim : m.head,
        [
          curls ? 0.49 : 0.34,
          curls ? 0.51 : sweep ? 0.68 : 0.65 - 0.07 * Math.abs(j),
          0.62,
        ],
        [
          j * 0.256,
          sweep ? 1.09 - j * 0.045 : 1.17 - 0.044 * Math.abs(j),
          0.27,
        ],
        sweep ? -0.93 : -j * 0.29,
      );
    }
  const eyes: T.Mesh[] = [];
  const lids: T.Object3D[][] = [];
  let mouthStart = 0;
  const limbs = [-1, 1].map((side) => {
    const arm = joint(body, side * 0.73, 0.91, 0),
      leg = joint(root, side * 0.263, 0.94, 0);
    if (curved) {
      box(leg, ink, [0.44, 0.45, 0.48], [0, -0.04, 0]);
      box(arm, m.suit, [0.45, 0.36, 0.43], [-side * 0.14, -0.06, 0]);
      arm.position.x = side * 0.62;
      leg.position.x = side * 0.245 * width;
      leg.scale.x = width;
      arm.scale.y = chibi ? 0.93 : 1;
      box(arm, m.suit, [0.41, 0.42, 0.53], [0, -0.01, 0]);
    }
    box(arm, m.suit, [0.39, 0.68, 0.58], [0, -0.23, 0]);
    box(arm, m.accent, [0.4, 0.13, 0.6], [0, -0.48, 0]);
    box(arm, robot ? m.head : m.face, [0.37, 0.36, 0.51], [0, -0.73, 0.03]);
    box(leg, ink, [0.46, 0.78, 0.51], [0, -0.38, 0]);
    box(leg, m.head, [0.49, 0.34, 0.72], [0, -0.75, 0.09]);
    box(leg, m.accent, [0.49, 0.1, 0.73], [0, -0.89, 0.09]);
    box(head, m.head, [0.18, 0.4, 0.4], [side * 0.65, 0.51, 0.03]);
    if (robot) {
      box(head, m.accent, [0.12, 0.33, 0.24], [side * 0.77, 0.51, 0.04]);
      box(
        head,
        m.head,
        [0.12, 0.49, 0.13],
        [side * 0.54, 1.25, 0],
        -side * 0.2,
      );
      box(head, m.accent, [0.21, 0.21, 0.21], [side * 0.59, 1.49, 0]);
    }
    if (cat || horn) {
      box(
        head,
        m.head,
        [0.39, 0.57, 0.47],
        [side * 0.48, 1.26, 0],
        -side * 0.25,
      );
      box(
        head,
        m.accent,
        [0.23, 0.35, 0.16],
        [side * 0.48, 1.28, 0.19],
        -side * 0.25,
      );
      if (horn)
        box(
          head,
          m.accent,
          [0.24, 0.49, 0.29],
          [side * 0.63, 1.58, -0.05],
          -side * 0.44,
        );
    }
    if (m.kind) return { side, arm, leg };
    const begin = head.children.length;
    const z = robot ? 0.75 : 0.67;
    box(
      head,
      horn ? m.accent : ink,
      [0.245, 0.335, 0.115],
      [side * 0.268, 0.535, z],
      horn ? side * 0.27 : 0,
    );
    const eye = box(
      head,
      horn ? "#fc393c" : robot ? m.accent : white,
      [0.16, 0.246, 0.12],
      [side * 0.268, 0.54, z + 0.025],
    );
    eyes.push(eye);
    if (!robot && !horn)
      box(head, ink, [0.105, 0.19, 0.052], [side * 0.245, 0.51, z + 0.086]);
    box(
      head,
      white,
      [0.054, 0.062, 0.043],
      [side * 0.246 - 0.028, 0.59, z + 0.108],
    );
    if (horn || hair)
      box(
        head,
        ink,
        [0.31, 0.072, 0.11],
        [side * 0.276, 0.758, z],
        side * (horn ? 0.42 : 0.11),
      );
    if (cat)
      for (let n = 0; n < 2; n++)
        box(
          head,
          ink,
          [0.27, 0.032, 0.05],
          [side * 0.48, 0.31 + 0.076 * n, 0.66],
          side * (n - 0.5) * 0.29,
        );
    lids.push(
      head.children
        .slice(begin)
        .filter((o) => o.position.y > 0.35 && o.position.y < 0.73),
    );
    return { side, arm, leg };
  });
  mouthStart = head.children.length;
  if (m.kind) {
    const pet = m.kind === "Pet",
      beast = m.kind === "Monster",
      mood = m.mood;
    const is = (...names: string[]) => names.includes(m.look ?? "");
    const pink = "#ff8198",
      gold = "#ffb22a",
      red = "#ff3344";
    function mark(
      c: string,
      x: number,
      y: number,
      w: number,
      h: number,
      z = 0.68,
      r = 0,
      d = 0.115,
    ) {
      return box(head, c, [w, h, d], [x, y, z], r, soft);
    }
    const iris = beast
      ? is("Alien", "Slime", "Goblin")
        ? "#baff38"
        : is("Ghost", "Yeti")
          ? "#82efff"
          : red
      : ink;
    function eye(x: number, y: number, k: number) {
      const shut = mood === "Sleepy" || (mood === "Wink" && x >= 0);
      mark(ink, x, y, 0.285 * k, 0.34 * k);
      mark(white, x, y, 0.245 * k, 0.3 * k, 0.71);
      const pupil = mark(iris, x, y, 0.165 * k, 0.226 * k, 0.75);
      eyes.push(pupil);
      mark(white, x - 0.034 * k, y + 0.05 * k, 0.055 * k, 0.061 * k, 0.807);
      lids.push(head.children.slice(-4));
      if (shut) {
        for (const part of head.children.slice(-4)) part.scale.y *= 0.13;
        head.children.at(-1)!.visible = false;
      }
    }
    if (is("Cyclops")) eye(0, 0.55, 1.52);
    for (const side of [-1, 1]) {
      const x = side * 0.255;
      if (m.kind === "Girl")
        mark(m.head, side * 0.61, 0.37, 0.32, 1.06, 0.14, side * 0.14, 0.53);
      if (m.kind === "Boy")
        mark(m.head, side * 0.25, 1.08, 0.43, 0.42, 0.39, side * 0.44, 0.36);
      if (is("Panda", "Raccoon", "Skull", "Owl", "Goggles"))
        mark(ink, x, 0.54, 0.45, is("Raccoon") ? 0.38 : 0.51, 0.65);
      if (!is("Cyclops"))
        eye(x, 0.555, is("Alien", "Owl", "Ghost") ? 1.26 : pet ? 1.1 : 1);
      if (is("Spider")) {
        eye(side * 0.47, 0.72, 0.55);
        eye(side * 0.12, 0.83, 0.52);
        eye(side * 0.45, 0.39, 0.45);
      }
      if (is("Glasses", "Sunglasses", "Goggles")) {
        mark(ink, x, 0.55, 0.43, 0.35, 0.825);
        if (!is("Sunglasses")) {
          mark(
            is("Goggles") ? m.accent : "#cbeaff",
            x,
            0.55,
            0.355,
            0.272,
            0.85,
          );
          mark(ink, x, 0.55, 0.12, 0.18, 0.88);
        }
        mark(white, x - 0.09, 0.61, 0.07, 0.032, 0.91, 0.6);
        mark(ink, 0, 0.57, 0.16, 0.045, 0.81);
      }
      if (is("Eye patch") && side === 1) {
        mark(ink, x, 0.55, 0.4, 0.38, 0.83);
        mark(ink, 0, 0.69, 1.12, 0.065, 0.81, -0.47);
      }
      if (is("Freckles", "Seal", "Scarecrow"))
        for (let j = 0; j < 3; j++)
          mark(
            ink,
            side * (0.34 + j * 0.063),
            0.34 + 0.05 * (j % 2),
            0.04,
            0.04,
            0.71,
          );
      if (is("Blush", "Hamster", "Clown"))
        mark(pink, side * 0.405, 0.34, 0.215, 0.12);
      if (is("Star cheeks"))
        for (let j = 0; j < 3; j++)
          mark(gold, side * 0.39, 0.34, 0.2, 0.05, 0.71, (j * Math.PI) / 3);
      if (is("Face paint", "Tiger", "Lava", "Zombie"))
        for (let j = 0; j < 2; j++)
          mark(
            is("Lava") ? gold : is("Face paint") ? m.accent : ink,
            side * 0.46,
            0.33 + j * 0.085,
            0.22,
            0.045,
            0.71,
            side * 0.29,
          );
      if (is("Scar", "Bandage", "Zombie") && side < 0)
        mark(
          is("Bandage") ? "#efc398" : red,
          x,
          0.49,
          0.09,
          is("Bandage") ? 0.44 : 0.67,
          0.83,
          0.45,
        );
      if (is("Kitten", "Tiger", "Mouse", "Fox", "Seal"))
        for (let j = 0; j < 2; j++)
          mark(
            ink,
            side * 0.44,
            0.21 + j * 0.087,
            0.37,
            0.025,
            0.76,
            side * (j - 0.5) * 0.35,
          );
      if (
        is(
          "Bunny",
          "Puppy",
          "Mouse",
          "Bear",
          "Koala",
          "Panda",
          "Hamster",
          "Piglet",
          "Fox",
          "Frog",
          "Goblin",
          "Shark",
        )
      ) {
        const flop = is("Puppy"),
          long = is("Bunny"),
          wide = is("Goblin", "Shark");
        const ex = side * (flop || wide ? 0.72 : 0.55),
          ey = flop ? 0.58 : wide ? 0.62 : 1.06;
        mark(
          is("Panda", "Puppy") ? ink : m.head,
          ex,
          ey,
          wide ? 0.64 : long ? 0.29 : 0.47,
          long || flop ? 0.95 : 0.46,
          0.08,
          side * (wide ? 0.46 : -0.24),
          0.39,
        );
        mark(
          is("Frog") ? white : pink,
          ex,
          ey,
          wide ? 0.41 : 0.21,
          long || flop ? 0.66 : 0.22,
          0.25,
          side * (wide ? 0.46 : -0.24),
        );
        if (is("Frog")) mark(ink, ex, ey, 0.11, 0.14, 0.32);
      }
      if (is("Demon", "Yeti", "Vampire", "Goblin"))
        mark(
          white,
          side * 0.202,
          0.195,
          0.088,
          is("Vampire") ? 0.26 : 0.18,
          0.84,
          side * 0.22,
        );
      if (is("Slime", "Ghost"))
        mark(
          is("Ghost") ? ink : iris,
          side * 0.3,
          0.36,
          0.095,
          side > 0 ? 0.26 : 0.39,
          0.684,
        );
      if (mood === "Angry" || mood === "Sad")
        mark(
          ink,
          x,
          0.764,
          0.34,
          0.071,
          0.83,
          side * (mood === "Angry" ? 0.41 : -0.37),
        );
    }
    if (is("Three eyes")) eye(0, 0.827, 0.77);
    if (
      is(
        "Kitten",
        "Bear",
        "Puppy",
        "Hamster",
        "Yeti",
        "Fox",
        "Seal",
        "Tiger",
        "Mouse",
        "Bunny",
      )
    ) {
      for (const side of [-1, 1])
        mark(white, side * 0.102, 0.288, 0.26, 0.21, 0.695);
    }
    if (pet || is("Clown", "Pumpkin", "Skull", "Scarecrow", "Yeti")) {
      mark(
        is("Piglet", "Mouse", "Bunny")
          ? pink
          : is("Duck", "Owl", "Scarecrow")
            ? gold
            : is("Clown")
              ? red
              : ink,
        0,
        0.36,
        is("Duck", "Piglet") ? 0.39 : 0.17,
        is("Koala", "Owl", "Clown") ? 0.24 : 0.137,
        0.78,
        0,
        0.17,
      );
      if (is("Piglet"))
        for (const side of [-1, 1])
          mark(ink, side * 0.084, 0.36, 0.05, 0.074, 0.86);
    }
    mouthStart = head.children.length;
    const teeth = is("Shark", "Pumpkin", "Skull", "Demon") || mood === "Grin";
    if (teeth || mood === "Surprised" || mood === "Silly") {
      mark(ink, 0, 0.178, teeth ? 0.68 : 0.205, 0.203, 0.76);
      if (teeth)
        for (let j = -3; j <= 3; j++)
          mark(
            is("Pumpkin") ? gold : white,
            j * 0.083,
            0.18,
            0.064,
            j % 2 ? 0.12 : 0.085,
            0.82,
          );
      if (mood === "Silly") mark(pink, 0, 0.105, 0.137, 0.157, 0.83);
    } else
      for (const side of [-1, 1])
        mark(
          ink,
          side * 0.085,
          0.18,
          0.21,
          0.046,
          0.778,
          side * (mood === "Sad" || mood === "Angry" ? -0.32 : 0.32),
        );
    if (is("Scarecrow"))
      for (let j = -2; j <= 2; j++)
        mark(ink, j * 0.09, 0.188, 0.025, 0.118, 0.82);
    if (is("Bunny", "Mouse", "Hamster"))
      mark(white, 0, 0.127, 0.123, 0.12, 0.84);
  } else if (horn) {
    box(head, ink, [0.85, 0.24, 0.14], [0, 0.198, 0.665]);
    for (let i = -3; i <= 3; i++)
      box(
        head,
        white,
        [0.085, i % 2 ? 0.13 : 0.09, 0.09],
        [i * 0.111, i % 2 ? 0.22 : 0.15, 0.746],
      );
  } else if (robot) box(head, m.accent, [0.38, 0.06, 0.08], [0, 0.143, 0.642]);
  else
    for (const side of [-1, 1])
      box(
        head,
        ink,
        [0.154, 0.048, 0.052],
        [side * 0.064, 0.244, 0.656],
        side * 0.3,
      );
  const rest = (o: T.Object3D) => ({
    o,
    x: o.position.x,
    y: o.position.y,
    h: o.scale.y,
  });
  const eyelids = lids.map((parts) => parts.map(rest));
  const mouth = head.children.slice(mouthStart).map(rest);
  function act(
    t: number,
    speaking: boolean,
    look: number,
    surprise = 0,
    offset = 0,
  ) {
    const blink = Math.max(
      0,
      1 - Math.abs(((t + offset) % 3.73) - 2.85) / 0.092,
    );
    const voice =
      speaking && t % 4 < 2.6
        ? Math.abs(Math.sin(14 * t) * Math.cos(4 * t))
        : 0;
    for (const parts of eyelids) {
      const center = parts[0]?.y ?? 0;
      const scale = (1 - 0.91 * blink) * (1 + 0.18 * surprise);
      for (const { o, x, y, h } of parts) {
        o.position.y = center + (y - center) * scale;
        o.scale.y = h * scale;
        o.position.x = x + (o.position.z >= 0.745 ? 0.044 * look : 0);
      }
    }
    for (const { o, y, h } of mouth) {
      o.position.y = y - 0.045 * voice;
      o.scale.y = h * (1 + 0.55 * surprise + voice * (h < 0.09 ? 2.1 : 0.48));
    }
  }
  // Keep the original character face when the performance track is off.
  const brows = [-1, 1].map((side) =>
    box(head, ink, [0.255, 0.052, 0.08], [side * 0.255, 0.795, 0.83]),
  );
  const tears = [-1, 1].map((side) =>
    box(head, "#92edff", [0.066, 0.148, 0.078], [side * 0.31, 0.36, 0.867]),
  );
  const lips = box(head, ink, [0.28, 0.06, 0.09], [0, 0.19, 0.85]);
  const corners = [-1, 1].map((side) =>
    box(head, ink, [0.14, 0.052, 0.07], [side * 0.145, 0.2, 0.85]),
  );
  const blush = [-1, 1].map((side) =>
    box(head, "#ff8694", [0.185, 0.066, 0.055], [side * 0.43, 0.318, 0.796]),
  );
  const extras = [...brows, ...tears, lips, ...corners, ...blush];
  extras.forEach((o) => (o.visible = false));
  function perform(
    t: number,
    index: number,
    cue?: ReturnType<typeof import("./roblox/performance").acting>,
  ) {
    const human = !horn && !robot && m.kind !== "Pet" && m.kind !== "Monster";
    extras.forEach((o) => (o.visible = false));
    mouth.forEach(({ o }) => (o.visible = !cue || !human));
    if (!cue) return;
    const speaking = index === cue.speaker;
    const { mood, age } = cue;
    const fear = mood === "Worried" || mood === "Alarm",
      sad = mood === "Heartbroken",
      shy = mood === "Shy",
      happy = mood === "Joy";
    const open = speaking ? cue.open : 0;
    const glance = speaking ? Math.sin(t * 4) * 0.38 : index ? -1 : 1;
    act(t, false, glance, fear ? 0.95 : sad || shy ? -0.75 : 0.1, index);
    const pulse = Math.sin(Math.PI * Math.min(1, age / 0.56));
    head.rotation.x +=
      (shy || sad ? 0.21 : fear ? -0.12 : 0) + 0.065 * open + 0.08 * pulse;
    head.rotation.z +=
      (index ? -1 : 1) *
      (shy ? 0.22 : happy ? 0.12 : 0.045) *
      Math.sin(age * 2);
    head.rotation.y = speaking
      ? head.rotation.y * 0.34
      : (index ? -1 : 1) * 0.43;
    if (!human) {
      mouth.forEach(({ o, h }) => (o.scale.y = h * (1 + open * 0.85)));
      return;
    }
    lips.visible = true;
    lips.scale.set(
      fear ? 0.15 : 0.24 + 0.07 * open,
      0.047 + 0.158 * open + (fear ? 0.052 : 0),
      0.086,
    );
    lips.position.y = 0.195 - 0.044 * open;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1,
        b = brows[i],
        drop = tears[i],
        corner = corners[i];
      b.visible = true;
      b.rotation.z = side * (fear || sad || shy ? -0.32 : happy ? 0.08 : 0.34);
      b.position.y = 0.785 + (fear ? 0.062 : 0) + pulse * 0.043 + 0.02 * open;
      blush[i].visible = shy || happy;
      drop.visible = sad && age > 0.22 + i * 0.26;
      drop.position.y =
        0.36 - 0.48 * Math.max(0, (age - 0.22 - i * 0.26) / 2.5);
      const smile = happy || shy ? 1 : sad ? -1 : 0;
      corner.visible = !fear;
      corner.rotation.z = side * smile * 0.43;
      corner.position.y = 0.195 + smile * 0.027 - 0.022 * open;
    }
  }
  const evil = new T.MeshStandardMaterial({
    color: 0xff1428,
    emissive: 0xb50010,
  });
  const original = eyes[0].material;
  function pose(t: number, angry = false) {
    head.rotation.y = 0.19 * Math.sin(3 * t);
    head.rotation.x = 0.09 * Math.cos(4 * t);
    for (const { side, arm, leg } of limbs) {
      arm.rotation.x = -0.38 + side * 0.46 * Math.sin(t * 6);
      arm.rotation.z = side * (0.26 + 0.14 * Math.cos(t * 4));
      leg.rotation.x = -side * 0.41 * Math.sin(6 * t);
    }
    eyes.forEach((e) => (e.material = angry ? evil : original));
  }
  return {
    root,
    body,
    head,
    limbs,
    pose,
    act,
    perform,
    dispose() {
      if (curved) soft.dispose();
      geo.dispose();
      mats.forEach((v) => v.dispose());
      evil.dispose();
    },
  };
}
