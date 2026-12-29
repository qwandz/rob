import { useEffect, useRef } from "react";
import { paint } from "./paint";
import { locate, total } from "./script";
import type { Outline } from "./outline";
export function LiveSketch({ plan }: { plan: Outline }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.setTransform(1.5, 0, 0, 1.5, 0, 0);
    const start = performance.now(),
      duration = total(plan.shots);
    let id = 0,
      last = -100;
    function tick(now: number) {
      if (c && now - last > 40) {
        const t = ((now - start) / 1000) % duration;
        const { shot, progress } = locate(plan.shots, t);
        paint(c, shot, t, progress, "pulse");
        last = now;
      }
      id = requestAnimationFrame(tick);
    }
    tick(start);
    return () => cancelAnimationFrame(id);
  }, [plan]);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18,
        flexWrap: "wrap",
      }}
    >
      <canvas
        ref={ref}
        width={540}
        height={960}
        style={{ width: 200, maxWidth: "100%", borderRadius: 14 }}
        aria-label="Live animated preview"
      />
      <div>
        <b>
          {plan.shots[0].illustration?.flight
            ? "3D flight"
            : "Illustrated animation"}
        </b>
        <p>
          {plan.shots.length} shots · {total(plan.shots)}s
        </p>
        <small>Silent preview · 9:16</small>
      </div>
    </div>
  );
}
