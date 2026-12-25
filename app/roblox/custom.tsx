import { useState, useEffect } from "react";
import { all, put, type World, type Quest } from "./episode";
import { missions, props } from "./motion";
import { themes } from "./scene";
export function Worlds({
  pick,
  current,
}: {
  pick: (w: World) => void;
  current?: World;
}) {
  const [items, list] = useState<World[]>([]),
    [error, say] = useState(""),
    [w, edit] = useState<World>({
      name: "",
      terrain: "Forest",
      colors: themes[3].slice(1),
    });
  useEffect(() => {
    all<World>("worlds")
      .then(list)
      .catch(() => say("Storage unavailable"));
  }, []);
  return (
    <>
      {items.map((v, i) => (
        <button
          key={i}
          aria-pressed={current?.name === v.name}
          onClick={() => pick(v)}
        >
          {v.name} · {v.terrain}
        </button>
      ))}
      <details>
        <summary>+ Create environment</summary>
        <input
          placeholder="Environment name"
          value={w.name}
          maxLength={35}
          onChange={(e) => edit({ ...w, name: e.target.value })}
        />
        <select
          aria-label="Terrain"
          value={w.terrain}
          onChange={(e) => edit({ ...w, terrain: e.target.value })}
        >
          {["Forest", "Cavern", "City"].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <div>
          {w.colors.map((c, i) => (
            <label key={i}>
              {["Sky", "Path", "Gold", "Base"][i]}
              <input
                type="color"
                value={c}
                onChange={(e) =>
                  edit({
                    ...w,
                    colors: w.colors.map((v, j) =>
                      i === j ? e.target.value : v,
                    ),
                  })
                }
              />
            </label>
          ))}
        </div>
        <button
          disabled={!w.name.trim()}
          onClick={async () => {
            try {
              await put("worlds", w);
              list([w, ...items]);
              pick(w);
              edit({ ...w, name: "" });
            } catch {
              say("Could not save environment");
            }
          }}
        >
          Save environment
        </button>
      </details>
      {error}
    </>
  );
}
export function Quests({
  pick,
  current,
}: {
  pick: (q: Quest) => void;
  current?: Quest;
}) {
  const [items, list] = useState<Quest[]>([]),
    [error, say] = useState(""),
    [q, edit] = useState<Quest>({ name: "", kind: 3, item: "Coins", count: 5 });
  useEffect(() => {
    all<Quest>("quests")
      .then(list)
      .catch(() => say("Storage unavailable"));
  }, []);
  return (
    <>
      {items.map((v, i) => (
        <button
          key={i}
          aria-pressed={current?.name === v.name}
          onClick={() => pick(v)}
        >
          {v.name} · {v.count} {v.kind === 4 ? "gates" : v.item}
        </button>
      ))}
      <details>
        <summary>+ Create action</summary>
        <input
          placeholder="Action name"
          maxLength={35}
          value={q.name}
          onChange={(e) => edit({ ...q, name: e.target.value })}
        />
        <select
          aria-label="Mission"
          value={q.kind}
          onChange={(e) => edit({ ...q, kind: +e.target.value })}
        >
          {missions.map((n, i) => (
            <option key={n} value={3 + i}>
              {n}
            </option>
          ))}
        </select>
        {q.kind !== 4 && (
          <select
            aria-label="Collectible"
            value={q.item}
            onChange={(e) => edit({ ...q, item: e.target.value })}
          >
            {props.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        )}
        <label>
          Targets · {q.count}
          <input
            type="range"
            min={2}
            max={7}
            value={q.count}
            onChange={(e) => edit({ ...q, count: +e.target.value })}
          />
        </label>
        <button
          disabled={!q.name.trim()}
          onClick={async () => {
            try {
              await put("quests", q);
              list([q, ...items]);
              pick(q);
              edit({ ...q, name: "" });
            } catch {
              say("Could not save action");
            }
          }}
        >
          Save action
        </button>
      </details>
      {error}
    </>
  );
}
