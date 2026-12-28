import type { Shot } from "./script";
type Form = Exclude<Shot["mount"], undefined | "Lynx">;
export function suspension(form: Shot["mount"], phase: number) {
  const a = phase * 2 * Math.PI;
  return form === "Ray"
    ? -19 * Math.sin(a)
    : form === "Walker"
      ? -9 * Math.cos(2 * a)
      : -24 * Math.cos(2 * a);
}
export function mount(
  c: CanvasRenderingContext2D,
  form: Form,
  phase: number,
  pose: string,
) {
  const a = phase * 2 * Math.PI,
    run = pose === "run",
    hit = pose === "hit",
    jump = pose === "jump",
    roar = pose === "roar";
  const ink = "#100f25",
    gold = "#ffb343",
    ice = "#9ffdf9",
    metal = "#475475";
  function path(d: string, color: string, width = 5) {
    const p = new Path2D(d);
    c.fillStyle = color;
    c.fill(p);
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke(p);
  }
  function disk(x: number, y: number, r: number, color: string) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.stroke();
  }
  c.save();
  c.lineJoin = "round";
  const lift = run
    ? suspension(form, phase)
    : hit
      ? 38
      : jump
        ? -39
        : 5 * Math.sin(a);
  c.translate(hit ? -35 : 0, -158 + lift);
  if (form === "Ray") {
    c.rotate(hit ? -0.41 : roar ? -0.19 : 0.05 * Math.cos(a));
    for (let i = 0; i < 3; i++) {
      const y = 50 * Math.sin(a + i) + 25 * i;
      path(
        `M-87 0 Q-205 ${y} -350 ${y - 52} Q-250 ${y + 22} -87 34Z`,
        i === 1 ? ice : "#6043ab",
        3,
      );
    }
    for (const side of [-1, 1]) {
      c.save();
      c.rotate((run ? 0.44 : 0.17) * Math.sin(a + 0.36 * side) + side * 0.23);
      path(
        "M55 0 Q-28 -126 -292 -185 L-170 -62 L-195 -62 Q-113 30 47 54Z",
        side < 0 ? "#313660" : "#8173da",
      );
      path("M-238 -154 Q-73 -95 2 0 L-128 -84Z", ice, 2);
      c.restore();
      if (side < 0) {
        path(
          "M-173 17 Q-62 -99 103 -49 L247 -112 L200 -36 Q281 -3 223 34 Q37 129 -173 17Z",
          "#464197",
        );
        path("M-111 30 Q97 60 244 4 Q177 92 30 77Z", "#a8c7fc", 3);
        path("M94 -32 Q160 -2 213 -24 L176 17 Q121 27 94 -32Z", ink);
        disk(156, -4, roar ? 22 : 14, ice);
        disk(161, -5, 5, ink);
        if (roar) path("M140 54 L235 16 L239 69Z", "#fb5580");
      }
    }
  } else {
    function leg(i: number) {
      const q = a + i * Math.PI * 0.67,
        base = (i - 1) * 115,
        foot = base + (run ? 65 * Math.sin(q) : jump ? 68 : 0),
        y = 148 - lift - (run ? 65 * Math.max(0, Math.cos(q)) : jump ? 80 : 0);
      const knee = base - 62 + 22 * Math.sin(q),
        h = y * 0.48;
      path(
        `M${base - 23} 0 L${knee - 20} ${h} L${foot - 16} ${y} h32 L${knee + 23} ${h} L${base + 29} 0Z`,
        i === 1 ? ink : metal,
      );
      disk(knee, h, 21, gold);
      disk(knee, h, 8, ink);
      path(`M${foot - 22} ${y - 14} h42 l25 24 h-72Z`, gold);
    }
    leg(1);
    leg(0);
    leg(2);
    c.rotate(hit ? -0.19 : roar ? -0.1 : 0.026 * Math.cos(a));
    path("M-153 -47 L-95 -68 H94 L177 -35 L146 36 L-118 44 L-179 13Z", metal);
    path("M-185 -54 L-101 -68 L-141 5 L-212 17Z", gold);
    for (let i = -2; i <= 2; i++)
      path(`M${i * 34} -41 h22 l-10 54 h-22Z`, i === 0 ? ice : ink, 2);
    c.translate(148, -13);
    c.rotate(roar ? -0.38 : 0.09 * Math.sin(a));
    path("M-56 -54 L-81 -134 L9 -86 L91 -64 L126 12 L58 55 L-35 30Z", gold);
    path("M-15 -47 L93 -32 L103 -3 L-4 0Z", ink);
    path("M17 -34 L88 -24 L56 -9 L18 -14Z", ice, 2);
    path("M-24 28 L86 25 L111 47 L5 66Z", metal);
    if (roar) path("M48 55 L124 42 L114 90 L15 71Z", gold);
  }
  c.restore();
}
