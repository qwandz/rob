import type { Shot } from "./script";
import { direct, review } from "./direction";
export function CutReview({
  shots,
  index,
  select,
  apply,
}: {
  shots: Shot[];
  index: number;
  select: (i: number) => void;
  apply: (list: Shot[], i: number) => boolean;
}) {
  const notes = review(shots);
  const look = shots[index].atmosphere;
  function set(atmosphere: Shot["atmosphere"], all = false) {
    apply(
      shots.map((s, i) => (all || i === index ? { ...s, atmosphere } : s)),
      index,
    );
  }
  return (
    <details>
      <summary>Atmosphere &amp; cut review · {notes.length} notes</summary>
      {!shots[0]?.ink && (
        <>
          <p>
            Frame dialogue, hold exchanges and pull back on farewells. Keeps
            existing camera moves and audio.
          </p>
          <button type="button" onClick={() => apply(direct(shots), index)}>
            Direct portrait shots
          </button>
        </>
      )}
      <label>
        Shot atmosphere
        <select
          value={look ?? ""}
          onChange={(e) =>
            set((e.target.value || undefined) as Shot["atmosphere"])
          }
        >
          <option value="">Clear</option>
          {["Rain", "Snow", "Embers", "Fireflies"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => set(look, true)}>
        Apply {look ?? "clear skies"} to all shots
      </button>
      <p>
        Checks reading speed, repeated angles and free animation framing.
        Intentional holds are fine.
      </p>
      {notes.map(({ index: i, text }) => (
        <button type="button" key={i + text} onClick={() => select(i)}>
          Shot {i + 1} · {text}
        </button>
      ))}
    </details>
  );
}
