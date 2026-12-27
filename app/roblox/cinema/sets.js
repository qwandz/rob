import * as T from "three";

// Batch the repeated scenery into a handful of instanced draws per location.
export function buildSet(place, root, glow) {
  const batch = new Map();
  const cube = new T.BoxGeometry(),
    crown = new T.DodecahedronGeometry(1),
    cone = new T.ConeGeometry(1, 1, 8);
  function add(color, x, y, z, w, h, d, geometry = cube, roll = 0) {
    const lit = color.startsWith("!");
    const key = geometry.uuid + lit;
    if (!batch.has(key)) batch.set(key, { geometry, lit, parts: [] });
    const matrix = new T.Matrix4()
      .makeRotationZ(roll)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    batch
      .get(key)
      .parts.push([matrix, new T.Color("#" + color.replace("!", ""))]);
  }
  if (place === "School") {
    // Recessed classroom doors, lockers, clerestory windows and tiled floor.
    add("68729b", 0, -0.13, 0, 48, 0.2, 24);
    for (let i = -15; i <= 15; i++)
      for (let j = -4; j < 8; j++)
        add(
          (i + j) % 2 ? "c7c8dc" : "a9b4d5",
          i * 1.4,
          -0.062,
          j * 1.4,
          1.38,
          0.11,
          1.38,
        );
    add("a9a7ca", 0, 3.5, -6.8, 48, 7, 0.4);
    add("6c628c", 0, 6.96, 0, 48, 0.2, 18);
    for (let bay = -3; bay <= 3; bay++) {
      const x = bay * 6.4;
      add("37375b", x, 2.31, -6.42, 2.56, 4.62, 0.36);
      add("965773", x, 2.19, -6.2, 2.24, 4.38, 0.1);
      add("392e50", x, 3.1, -6.12, 1.62, 1.75, 0.12);
      add("!ffd9b5", x, 3.1, -6.04, 1.42, 1.56, 0.08);
      add("ffd267", x + 0.83, 1.94, -6.02, 0.16, 0.4, 0.14);
      add("444265", x, 5.62, -6.47, 6.4, 1.56, 0.26);
      for (let j = -1; j <= 1; j++)
        add("!ffdda9", x + j * 2.08, 5.62, -6.29, 1.98, 1.36, 0.1);
      glow(root, x, 5.56, -6, 6, 0xffb369, 0.55);
      for (let j = 0; j < 4; j++) {
        const dx = x + 1.78 + j * 0.94;
        add("253555", dx, 2, -6.12, 0.94, 4, 0.94);
        add(
          ["318596", "3896a1", "32688a", "446ba8"][j],
          dx,
          2,
          -5.62,
          0.89,
          3.87,
          0.08,
        );
        for (let k = 0; k < 3; k++)
          add("183052", dx, 3.52 - 0.12 * k, -5.56, 0.55, 0.05, 0.04);
        add("ffdfa1", dx - 0.27, 2, -5.53, 0.1, 0.32, 0.09);
        if ((bay + j) % 3 === 0)
          add("fff4d4", dx, 2.67, -5.54, 0.41, 0.54, 0.035, cube, 0.13);
      }
      add("!ffeaca", x, 6.76, -3, 4.1, 0.12, 0.62);
    }
    // Clock above the central door
    add("282b55", 0, 4.68, -5.95, 0.55, 0.55, 0.13, crown);
    add("fff1d9", 0, 4.68, -5.86, 0.48, 0.48, 0.11, crown);
    add("43344f", 0.1, 4.68, -5.74, 0.25, 0.045, 0.03);
    add("43344f", 0, 4.84, -5.74, 0.04, 0.34, 0.03);
  } else {
    add("233f47", 0, -0.115, 0, 64, 0.2, 58);
    add("586267", 0, -0.056, 0, 18, 0.1, 6.9);
    for (let i = 0; i < 104; i++) {
      const x = Math.sin(i * 13.31) * 21,
        z = -5 - (i % 11) * 1.83;
      const h = 4.5 + 2.2 * (1 + Math.cos(i * 17));
      add("282238", x, h / 2, z, 0.58, h, 0.59);
      for (let j = 0; j < 3; j++)
        add(
          ["174459", "156062", "26857a"][j],
          x,
          h * 0.59 + j * 1.48,
          z,
          2.35 - 0.48 * j,
          4,
          2.35 - 0.48 * j,
          cone,
        );
      add(i % 2 ? "296354" : "204752", x, 0.42, z, 1.75, 0.94, 1.35, crown);
    }
    for (let i = 0; i < 140; i++) {
      const x = Math.sin(i * 1.79) * 11,
        z = -3.5 - (i % 8) * 0.24,
        y = 0.08 + (i % 7) * 0.073;
      add("498575", x, y / 2, z, 0.044, y, 0.044);
      add(i % 3 ? "!ffd67e" : "!ff8fc9", x, y, z, 0.08, 0.065, 0.077, crown);
    }
    for (let i = 0; i < 25; i++)
      glow(
        root,
        9 * Math.sin(15 * i),
        0.42 + (i % 7) * 0.61,
        -4 - i * 0.22,
        0.53,
        0xffed85,
        0.89,
      );
  }
  for (const { geometry, lit, parts } of batch.values()) {
    const mesh = new T.InstancedMesh(
      geometry,
      lit ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      parts.length,
    );
    parts.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    root.add(mesh);
  }
}
