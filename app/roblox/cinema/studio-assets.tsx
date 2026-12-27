"use client";
import { places, placeLabel } from "./locations";
import { useEffect, useState } from "react";
import type { Character } from "../../model-card";
import type { Model } from "../../character-template";
import { actors, cameras, moods, type Shot } from "./script";
import { type StudioAction, type StudioTheme } from "./library";
import { download, type Video } from "../episode";

export function CharacterForm({
  add,
}: {
  add: (name: string, model: Model) => Promise<boolean | undefined>;
}) {
  const [name, setName] = useState("");
  const [model, setModel] = useState(actors()[0]);
  return (
    <form
      className="assetform"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await add(name, model)) setName("");
      }}
    >
      <h3>New character</h3>
      <div className="formpair">
        <label>
          Name
          <input
            required
            maxLength={45}
            value={name}
            placeholder="e.g. Ava"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Actor style
          <select
            value={model.kind}
            onChange={(e) =>
              setModel(actors()[e.target.value === "Boy" ? 1 : 0])
            }
          >
            <option>Girl</option>
            <option>Boy</option>
          </select>
        </label>
      </div>
      <div className="palette">
        {(["head", "face", "suit", "accent"] as const).map((key) => (
          <label key={key}>
            {key}
            <input
              type="color"
              value={model[key]}
              onChange={(e) => setModel({ ...model, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <button className="primary" disabled={!name.trim()}>
        Save character
      </button>
    </form>
  );
}
export function CharacterCard({
  character,
  use,
}: {
  character: Character;
  use?: (slot: number) => void;
}) {
  const m = character.model;
  return (
    <article className="asset-card">
      <div
        className="character-preview"
        style={{
          background: "radial-gradient(ellipse at bottom,#292e42,#151822)",
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 150 128" height="112">
          <rect x="44" y="67" width="62" height="50" rx="8" fill={m.suit} />
          <rect x="22" y="71" width="23" height="43" rx="7" fill={m.suit} />
          <rect x="105" y="71" width="23" height="43" rx="7" fill={m.suit} />
          <rect x="44" y="16" width="62" height="60" rx="16" fill={m.face} />
          <path
            d="M44 43V24Q44 11 64 9H92Q111 11 106 37L91 26 78 35 64 25 44 43Z"
            fill={m.head}
          />
          <circle cx="63" cy="49" r="4" fill="#211925" />
          <circle cx="87" cy="49" r="4" fill="#211925" />
          <path
            d="M67 61Q75 65 83 61"
            fill="none"
            stroke="#4c2b31"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M75 79l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z"
            fill={m.accent}
          />
        </svg>
      </div>
      <h3>{character.name}</h3>
      <p>Character · {m.kind || "Saved palette"}</p>
      {use && (
        <div className="card-actions">
          <button onClick={() => use(0)}>Use left</button>
          <button onClick={() => use(1)}>Use right</button>
        </div>
      )}
    </article>
  );
}
export function ThemeForm({
  save,
}: {
  save: (name: string, sky: string) => Promise<boolean>;
}) {
  const [name, setName] = useState(""),
    [sky, setSky] = useState("Sunset");
  return (
    <form
      className="assetform"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await save(name, sky)) setName("");
      }}
    >
      <h3>New theme preset</h3>
      <div className="formpair">
        <label>
          Theme name
          <input
            value={name}
            required
            maxLength={45}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Last sunset"
          />
        </label>
        <label>
          Built-in set
          <select value={sky} onChange={(e) => setSky(e.target.value)}>
            {places.map((p) => (
              <option key={p} value={p}>
                {placeLabel(p)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Set a default location here. You can change individual shots in Scenes.
      </p>
      <button className="primary" disabled={!name.trim()}>
        Save theme
      </button>
    </form>
  );
}
export function ThemeCard({
  theme,
  use,
}: {
  theme: StudioTheme;
  use?: () => void;
}) {
  return (
    <article className="asset-card">
      <div
        className={
          "theme-preview " +
          (theme.sky === "Midnight" ? "night" : theme.sky.toLowerCase())
        }
      >
        <span>✦</span>
        <span>✧</span>
        <span>✦</span>
        <div />
      </div>
      <h3>{theme.name}</h3>
      <p>{theme.set?.file.name ?? placeLabel(theme.sky)}</p>
      {use && <button onClick={use}>Apply theme</button>}
    </article>
  );
}
export function ActionForm({
  save,
}: {
  save: (name: string, shot: Shot) => Promise<boolean>;
}) {
  const [name, setName] = useState(""),
    [mood, setMood] = useState<Shot["mood"]>("Talk"),
    [camera, setCamera] = useState<Shot["camera"]>("Two shot"),
    [seconds, setSeconds] = useState(3);
  return (
    <form
      className="assetform"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await save(name, { mood, camera, seconds, speaker: "Text", line: "" })
        )
          setName("");
      }}
    >
      <h3>New action preset</h3>
      <label>
        Action name
        <input
          required
          maxLength={45}
          placeholder="e.g. Quiet goodbye"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="formpair">
        <label>
          Acting
          <select
            value={mood}
            onChange={(e) => setMood(e.target.value as Shot["mood"])}
          >
            {moods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Camera
          <select
            value={camera}
            onChange={(e) => setCamera(e.target.value as Shot["camera"])}
          >
            {cameras.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Duration (seconds)
        <input
          type="number"
          min={1}
          max={8}
          step=".01"
          value={seconds}
          onChange={(e) => setSeconds(+e.target.value)}
          required
        />
      </label>
      <button className="primary" disabled={!name.trim()}>
        Save action
      </button>
    </form>
  );
}
export function ActionCard({
  action,
  use,
}: {
  action: StudioAction;
  use?: () => void;
}) {
  return (
    <article className="asset-card">
      <div className="action-preview">
        <span>◉</span>
        <span>{action.shot.camera}</span>
      </div>
      <h3>{action.name}</h3>
      <p>
        {action.shot.mood} · {action.shot.seconds}s
      </p>
      {use && <button onClick={use}>Insert after selected shot</button>}
    </article>
  );
}
export function VideoCard({ video }: { video: Video }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(video.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [video.blob]);
  return (
    <article className="asset-card">
      <video src={url || undefined} controls playsInline preload="metadata" />
      <h3>{video.title}</h3>
      <p>
        {new Date(video.date).toLocaleDateString()} ·{" "}
        {video.series || "Standalone"}
      </p>
      <button onClick={() => download(video.blob, video.title)}>
        Download
      </button>
    </article>
  );
}
