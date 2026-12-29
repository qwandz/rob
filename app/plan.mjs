export const direction = `Direct an original vertical cartoon. Return ONLY JSON, no markdown. Make the requested subjects and action visible. Use 3-10 different shots, setup, escalation, silent visual payoff. No invented facts presented as history. Under 90 spoken words. Format:
{"title":"Title","art":{"name":[["#hexcolor","SVG path d"],["#hexcolor","SVG path d"]]},"shots":[{"line":"Short narration here","gag":"Describe the separate visual joke","seconds":3,"cue":2,"world":"city","sky":"#355588","ground":"#826651","pan":1,"actors":[["name",20,65,1,1,"run",65,65]]}]}
Draw custom detailed layered SVG paths for EVERY distinct character, costume, vehicle, landmark and prop in art, reused by name. Use six digit hex colors. Coordinates in art: x -75 to 75, y -200 to 0, feet at (0,0), facing right. Dark outlines added automatically. Actor array is [art name,start X percent,start feet Y percent,scale,facing (1 or -1),motion,end X percent,end feet Y percent]. At scale 1 character is 31% screen height. Layer back to front. Motion run, jump, drop, reveal, fly, nod or hold. Drop and reveal land on cue (zero-based word index). Stage action with several actors. Keep faces clear, feet above 73%. World city, field, space or forest. Alternate pan 1 and -1. Each shot 2-5 seconds. Brief: `;
export function validate(p) {
  const check = (b) => {
    if (!b) throw Error("Check the shot format, artwork and timing.");
  };
  const hex = (s) => /^#[0-9a-f]{6}$/i.test(s);
  check(
    typeof p?.title === "string" &&
      p.art &&
      Array.isArray(p.shots) &&
      p.shots.length > 0 &&
      p.shots.length <= 24,
  );
  for (const layers of Object.values(p.art)) {
    check(Array.isArray(layers) && layers.length && layers.length <= 80);
    for (const [color, path] of layers)
      check(
        hex(color) &&
          typeof path === "string" &&
          path.length < 4000 &&
          /^[Mm][MmLlHhVvCcQqSsAaTtZz0-9., +\-]*$/.test(path),
      );
  }
  for (const s of p.shots) {
    check(
      typeof s.line === "string" &&
        s.line.trim() &&
        s.line.length <= 140 &&
        typeof s.gag === "string" &&
        hex(s.sky) &&
        hex(s.ground) &&
        [1, -1].includes(s.pan) &&
        ["field", "forest", "space", "city"].includes(s.world) &&
        Number.isFinite(s.seconds) &&
        s.seconds >= 2 &&
        s.seconds <= 5 &&
        Number.isInteger(s.cue) &&
        s.cue >= 0 &&
        s.cue < s.line.trim().split(/\s+/).length &&
        Array.isArray(s.actors) &&
        s.actors.length &&
        s.actors.length <= 32,
    );
    for (const [name, x, y, k, d, m, u, v] of s.actors)
      check(
        (["emu", "ranger", "sign"].includes(name) ||
          Object.hasOwn(p.art, name)) &&
          typeof name === "string" &&
          [x, y, k, u, v].every(
            (n) => Number.isFinite(n) && Math.abs(n) <= 300,
          ) &&
          k > 0 &&
          k <= 4 &&
          [1, -1].includes(d) &&
          ["run", "jump", "drop", "reveal", "fly", "nod", "hold"].includes(m),
      );
  }
  return p;
}
export function timeline(plan, marks, duration) {
  let start = 0,
    i = 0;
  return plan.shots.map((s) => {
    const words = s.line.trim().split(/\s+/);
    const frames = Math.round(s.seconds * 30);
    const at = marks ? marks[i] : start;
    const times = words.map((w, j) =>
      marks
        ? marks[i++] - at
        : Math.round(6 + (j * (frames - 16)) / words.length),
    );
    const end = marks ? (marks[i] ?? Math.ceil(duration * 30)) : start + frames;
    start = end;
    return {
      ...s,
      start: at,
      frames: end - at,
      words,
      times,
      hit: times[s.cue],
    };
  });
}

// Estimate timing by cumulative voiced frames, keeping pauses out of the word budget.
export function estimate(track, count) {
  const pcm = track.getChannelData(0),
    n = Math.floor(track.duration * 30);
  if (n < count || n > 3600)
    throw Error(
      "Use a recording up to two minutes long, with at least one frame per word.",
    );
  let total = 0;
  const mass = Array.from({ length: n }, (_, i) => {
    let power = 0;
    for (let j = i * 1600; j < (i + 1) * 1600; j += 8) power += pcm[j] ** 2;
    total += 0.05 + Math.min(1, Math.sqrt(power) * 4);
    return total;
  });
  let cursor = 0;
  return Array.from({ length: count }, (_, i) => {
    while (cursor < n - count + i && mass[cursor] < (i * total) / count)
      cursor++;
    return cursor++;
  });
}
