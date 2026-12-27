import { useState } from "react";
import type { Asset } from "./stage";
export function ModelPicker({
  value,
  library,
  apply,
  set = false,
}: {
  value?: Asset;
  library: Asset[];
  apply: (value?: Asset) => void;
  set?: boolean;
}) {
  const [message, status] = useState("");
  const options = Array.from(
    new Map(
      library.map((a) => [
        [
          a.file.name,
          a.file.size,
          a.file.lastModified,
          ...a.motions.map((m) => m.name),
        ].join("|"),
        a,
      ]),
    ).values(),
  );
  const available = Array.from(
    new Map(options.flatMap((a) => a.motions).map((m) => [m.name, m])).values(),
  ).filter((m) => !value?.motions.some((x) => x.name === m.name));
  async function pick(file: File, motion = false) {
    status("Checking file…");
    try {
      const { loadAsset } = await import("./stage");
      const result = await loadAsset(
        motion ? value!.file : file,
        motion
          ? [...value!.motions.filter((m) => m.name !== file.name), file]
          : [],
        set,
      );
      result.dispose();
      apply(result.asset);
      status("");
    } catch (e) {
      status(e instanceof Error ? e.message : "Could not read model.");
    }
  }
  return (
    <details open={!!value}>
      <summary>
        {value?.file.name ??
          (set ? "Import a 3D set" : "Import a 3D character")}
      </summary>
      <p>
        {set
          ? "Self-contained GLB · centre the stage at floor level."
          : "VRM or GLB · use embedded textures. Select motion in Shot."}{" "}
        Save the episode to reuse in this browser.
      </p>
      {options.length > 0 && (
        <select
          aria-label="Reuse saved model"
          value=""
          onChange={(e) => {
            if (e.target.value) apply(options[Number(e.target.value)]);
          }}
        >
          <option value="">Reuse saved model…</option>
          {options.map((a, i) => (
            <option key={i} value={i}>
              {a.file.name} · {a.clips.length} clips
            </option>
          ))}
        </select>
      )}
      <label>
        {set ? "Set GLB" : "Character VRM / GLB"}
        <input
          type="file"
          accept={set ? ".glb" : ".vrm,.glb"}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void pick(f);
            e.target.value = "";
          }}
        />
      </label>
      {!set && value?.vrm && (
        <label>
          Add VRMA action
          <input
            type="file"
            accept=".vrma"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void pick(f, true);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {!set && value?.vrm && available.length > 0 && (
        <select
          aria-label="Reuse motion"
          value=""
          onChange={(e) => {
            if (e.target.value)
              void pick(available[Number(e.target.value)], true);
          }}
        >
          <option value="">Reuse VRMA motion…</option>
          {available.map((m, i) => (
            <option key={i} value={i}>
              {m.name}
            </option>
          ))}
        </select>
      )}
      {message && <p role="status">{message}</p>}
      {value && (
        <button type="button" onClick={() => apply()}>
          Restore {set ? "built-in set" : "studio character"}
        </button>
      )}
    </details>
  );
}
