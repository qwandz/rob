"use client";
import { CutReview } from "./roblox/cinema/cut-review";
import { TrendsPanel } from "./roblox/cinema/trends-panel";
import { InkEditor } from "./roblox/cinema/ink-editor";
import { nextShot } from "./roblox/cinema/ink-motion";
import { FormatPicker } from "./roblox/cinema/format-picker";
import { SceneList } from "./roblox/cinema/scene-list";
import { moveShot, removeShot } from "./roblox/cinema/timeline";
import { SceneBuilder } from "./roblox/cinema/scene-builder";
import { reaction, fitCut, withAction } from "./roblox/cinema/edit";
import { expressions, moves } from "./roblox/cinema/script";
import { voiceWarnings } from "./roblox/cinema/preflight";
import { places, placeLabel, locationHint } from "./roblox/cinema/locations";
import { CaptionChoice, Finish } from "./roblox/cinema/finish";
import { loadCaptions } from "./roblox/cinema/captions";
import { ModelPicker } from "./roblox/cinema/model-picker";
import type { Stage } from "./roblox/cinema/stage";
async function loadStage(stage?: Stage) {
  if (!stage || !Object.values(stage).some(Boolean)) return {};
  return (await import("./roblox/cinema/stage")).prepareStage(stage);
}
import { FromLink } from "./roblox/cinema/from-link";
import {
  generatedTake,
  needsVoice,
  voiceShots,
  defaults,
  voices,
  type CastVoices,
} from "./roblox/cinema/voices";
import { shortReview } from "./roblox/cinema/short-review";
import { soundtrack, voiceMatch, scores, type Score } from "./roblox/cinema/autocut";
import { quiet } from "./roblox/cinema/story";
import { Finished, Prompt } from "./roblox/cinema/prompt";
import { lighting, type Outline } from "./roblox/cinema/outline";
import { RecordLine } from "./roblox/record";
import { useEffect, useRef, useState } from "react";
import { createStore, values, set } from "idb-keyval";
import { useCharacters } from "./model-card";
import { all, put, download, type Song, type Video } from "./roblox/episode";
import {
  actors,
  actions as stageActions,
  props as stageProps,
  blank,
  rooftop,
  sheCameBack,
  cameras,
  moods,
  total,
  locate,
  MAX_SHOTS,
  type Shot,
  type Film,
  filmPrompt,
  filmSchema,
} from "./roblox/cinema/script";
import { artwork } from "./branding";
import { findAssets, type AssetIndex } from "./roblox/cinema/search";
import { cover } from "./roblox/cinema/art";
import { mix } from "./roblox/cinema/audio";
import { paint } from "./roblox/cinema/paint";
import { rooftopScene } from "./roblox/cinema/rooftop";
import { encode } from "./roblox/export";
import {
  createDraft,
  seriesNames,
  themePresets,
  actionFromShot,
  type Draft,
  type StudioSeries,
  type StudioTheme,
  type StudioAction,
} from "./roblox/cinema/library";
import {
  CharacterForm,
  CharacterCard,
  ThemeForm,
  ThemeCard,
  ActionForm,
  ActionCard,
  VideoCard,
} from "./roblox/cinema/studio-assets";
import "./cinema.css";
const tracks = () => createStore("rob-music-v1", "tracks");
const pilot = {
  id: "",
  title: "See You Tomorrow",
  series: "Last Online",
  film: rooftop(),
  cast: actors(),
  level: 18,
  date: 0,
};

const uid = () => crypto.randomUUID();
const assetTabs = ["All", "Cast", "Themes", "Actions", "Dialogue", "Music"];
const assetLabels: Record<string, string> = {
  All: "All assets",
  Cast: "Characters",
  Themes: "Themes",
  Actions: "Actions",
  Dialogue: "Dialogue",
  Music: "Music",
};
const builtinActions: StudioAction[] = moods.map((mood) => ({
  id: "builtin-" + mood,
  name: mood,
  date: 0,
  shot: actionFromShot(
    pilot.film.shots.find((s) => s.mood === mood) ?? {
      ...blank().shots[0],
      mood,
    },
  ),
}));
const newest = (a: { date: number }, b: { date: number }) => b.date - a.date;
const steps = ["Cast", "Theme", "Shot", "Audio", "Review"];
const labels = ["Cast", "Setting", "Scenes", "Sound", "Review"];
function Dialogue({ film }: { film: Film }) {
  const [url, set] = useState(""),
    [error, fail] = useState(false);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const shots = film.shots.filter((s) => s.voice || s.sample !== undefined);
  if (!shots.length) return null;
  return url ? (
    <div>
      <audio
        controls
        autoPlay
        src={url}
        onPlay={() => document.querySelector("video")?.pause()}
      />
      <a href={url} download="dialogue.wav">
        Download voices
      </a>
    </div>
  ) : (
    <button
      onClick={async () => {
        document.querySelector("video")?.pause();
        try {
          set(
            URL.createObjectURL(
              (await mix({ ...film, shots, volume: 100 })).file,
            ),
          );
        } catch {
          fail(true);
        }
      }}
    >
      {error ? "Retry dialogue" : "Play dialogue only"}
    </button>
  );
}
function Listen({ file, clip }: { file?: Blob; clip?: Shot }) {
  const [url, set] = useState(""),
    [error, fail] = useState(false);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url ? (
    <audio controls autoPlay src={url} style={{ width: "100%" }} />
  ) : (
    <button
      onClick={async () => {
        try {
          const src = file ?? (await mix({ ...blank(), shots: [clip!] })).file;
          set(URL.createObjectURL(src));
        } catch {
          fail(true);
        }
      }}
    >
      {error ? "Retry preview" : "▷ Listen"}
    </button>
  );
}
function VoiceChoice({
  line,
  cast,
  setCast,
  neural,
  choose,
}: {
  line?: Shot;
  cast: CastVoices;
  setCast: (v: CastVoices) => void;
  neural: boolean;
  choose: (n: boolean) => void;
}) {
  const [url, setUrl] = useState(""),
    [status, report] = useState(""),
    [busy, start] = useState(false);
  const job = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      job.current?.abort();
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function audition() {
    const ctrl = (job.current = new AbortController());
    start(true);
    try {
      const shots: Shot[] = line
        ? [
            {
              ...line,
              voice: undefined,
              sample: undefined,
              cues: undefined,
              wordTimes: undefined,
            },
          ]
        : [
            {
              speaker: "Left",
              line: "Hey... you still remember me?",
              camera: "Left",
              mood: "Shy",
              seconds: 3.5,
            },
            {
              speaker: "Right",
              line: "I never stopped waiting.",
              camera: "Right",
              mood: "Talk",
              seconds: 3,
            },
          ];
      const missing = await voiceShots(
        shots,
        ctrl.signal,
        report,
        neural,
        cast,
      );
      if (missing) throw Error();
      const file = (await mix({ ...blank(), shots, volume: 100 })).file;
      ctrl.signal.throwIfAborted();
      setUrl(URL.createObjectURL(file));
    } catch {
      report(
        ctrl.signal.aborted
          ? ""
          : neural
            ? "Check your connection or give the line more time."
            : "Voice preview unavailable.",
      );
    } finally {
      start(false);
    }
  }
  return (
    <div>
      <label>
        Voice engine
        <select
          value={neural ? "neural" : "compact"}
          disabled={busy}
          onChange={(e) => {
            setUrl("");
            report("");
            choose(e.target.value === "neural");
          }}
        >
          <option value="neural">Kokoro · expressive English</option>
          <option value="compact">Compact · synthetic English</option>
        </select>
      </label>
      {neural && (
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
        >
          {cast.map((voice, i) => (
            <label key={i}>
              {i ? "Right actor" : "Left actor"}
              <select
                value={voice}
                disabled={busy}
                onChange={(e) => {
                  const updated: CastVoices = [...cast];
                  updated[i] = e.target.value;
                  setCast(updated);
                  setUrl("");
                  report("");
                }}
              >
                {voices.map((v) => (
                  <option key={v} value={v}>
                    {v[3].toUpperCase() + v.slice(4)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
      <p>
        {neural
          ? "Large first download over Wi-Fi recommended. Speech runs on your device."
          : "21 MB on first use. Faster, more robotic speech."}
      </p>
      {url ? (
        <audio controls autoPlay style={{ width: "100%" }} src={url} />
      ) : (
        <button
          type="button"
          onClick={() => (busy ? job.current?.abort() : void audition())}
        >
          {busy
            ? "Cancel sample"
            : line
              ? "Audition this line"
              : "Hear both voices"}
        </button>
      )}
      {status && <p role="status">{status}</p>}
    </div>
  );
}
export default function Studio() {
  const [filter, filterBy] = useState("Any"),
    [order, sortBy] = useState("Best match"),
    [stars, pin] = useState<string[]>([]);
  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("rob-stars") || "[]");
      if (Array.isArray(ids)) pin(ids);
    } catch {}
  }, []);
  function star(id: string) {
    const next = stars.includes(id)
      ? stars.filter((x) => x !== id)
      : [...stars, id];
    pin(next);
    try {
      localStorage.setItem("rob-stars", JSON.stringify(next));
    } catch {
      M("Favourites only available this session.");
    }
  }

  const [finished, showFilm] = useState<{
    blob: Blob;
    item: Draft;
    saved: boolean;
  }>();
  const [ideas, setIdeas] = useState<Record<string,string>>({});
  const [linkMode, link] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [guided, guide] = useState(true);
  const [draft, D] = useState<Draft>(),
    [films, F] = useState<Draft[]>([]),
    [videos, V] = useState<Video[]>([]),
    [songs, S] = useState<Song[]>([]),
    [tab, T] = useState("New episode"),
    [query, Q] = useState(""),
    [msg, M] = useState(""),
    [dirty, B] = useState(false),
    [time, H] = useState(0),
    [playing, P] = useState(false),
    [voiceStage, stage] = useState(""),
    [voiceCast, setVoiceCast] = useState<CastVoices>(defaults),
    [neural, setNeural] = useState(true),
    [busy, G] = useState<number>(),
    [audio, A] = useState<Awaited<ReturnType<typeof mix>>>(),
    [brief, J] = useState(""),
    [series, setSeries] = useState<StudioSeries[]>([]),
    [themes, setThemes] = useState<StudioTheme[]>([]),
    [actions, setActions] = useState<StudioAction[]>([]),
    [dialogue, setDialogue] = useState<StudioAction[]>([]),
    [ready, setReady] = useState(false),
    [selectedSeries, selectSeries] = useState(pilot.series),
    [seriesName, setSeriesName] = useState(""),
    [episodeName, setEpisodeName] = useState(""),
    [source, setSource] = useState<"blank" | "pilot" | "reuse">("blank"),
    [inspector, setInspector] = useState("Shot"),
    [assetName, setAssetName] = useState(""),
    [revision, redraw] = useState(0),
    [saving, setSaving] = useState(false);
  const { characters, add, issue } = useCharacters();
  const canvas = useRef<HTMLCanvasElement>(null),
    player = useRef<HTMLAudioElement>(null),
    scene = useRef<ReturnType<typeof rooftopScene> | null>(null),
    abort = useRef<AbortController | null>(null);
  const d: Draft = draft ?? pilot,
    f = d.film,
    shots = f.shots,
    duration = total(shots),
    { shot, index } = locate(shots, time),
    editing = !!draft && tab === "Edit";
  type Snapshot = { item: Draft; at: number };
  const before = useRef<Snapshot[]>([]),
    after = useRef<Snapshot[]>([]);
  const [loop, setLoop] = useState(false);
  const [target, setTarget] = useState("");
  const range = useRef<{ start: number; end: number } | undefined>(undefined);
  function resetHistory() {
    before.current = [];
    after.current = [];
    setLoop(false);
    range.current = undefined;
    setTarget("");
  }
  function rewind(redo = false) {
    const next = (redo ? after : before).current.pop();
    if (!next) return;
    stop();
    (redo ? before : after).current.push({ item: d, at: time });
    D(next.item);
    H(next.at);
    B(true);
    M("");
    setVoiceCast(next.item.film.voiceCast ?? defaults);
  }
  const thumbnails = useRef<(HTMLCanvasElement | null)[]>([]);
  // Reuse the existing WebGL stage. Restore the displayed frame before the next paint.
  useEffect(() => {
    const renderer = scene.current,
      source = canvas.current;
    if (!editing || playing || saving || !source || !renderer) return;
    const backup = document.createElement("canvas");
    backup.width = source.width;
    backup.height = source.height;
    const snapshot = backup.getContext("2d"),
      view = source.getContext("2d");
    if (!snapshot || !view) return;
    let i = 0,
      at = 0;
    let timer: ReturnType<typeof setTimeout>;
    function capture() {
      if (
        !renderer ||
        scene.current !== renderer ||
        !source ||
        !snapshot ||
        !view ||
        i >= f.shots.length
      )
        return;
      const target = thumbnails.current[i];
      const shot = f.shots[i];
      if (target) {
        snapshot.drawImage(source, 0, 0);
        try {
          renderer.draw(at + shot.seconds * 0.46, f, audio?.lips);
          target
            .getContext("2d")
            ?.drawImage(source, 0, 0, target.width, target.height);
        } finally {
          view.save();
          view.resetTransform();
          view.drawImage(backup, 0, 0);
          view.restore();
        }
      }
      i++;
      at += shot.seconds;
      if (i < f.shots.length) timer = setTimeout(capture, 65);
    }
    timer = setTimeout(capture, 380);
    return () => clearTimeout(timer);
  }, [editing, playing, saving, f, revision, audio, d.cast, d.stage]);
  const cast = [
    ...pilot.cast.map((model, i) => ({
      name: pilot.film.names[i],
      model,
      id: String(i),
    })),
    ...characters,
  ];
  const names = seriesNames(series, films);
  const availableThemes = [...themePresets, ...themes];
  const availableActions = [...actions, ...builtinActions];
  const pool = [pilot, ...films].flatMap((x) =>
    x.film.shots.map((s, i) => ({
      s,
      title: x.title,
      id: (x.id || "pilot") + "-" + i + "-" + s.line,
      date: x.date,
      tags:
        x.series +
        " " +
        (s.speaker === "Text"
          ? ""
          : x.film.names[Number(s.speaker === "Right")]),
    })),
  );
  async function refresh() {
    try {
      const [f, v, s, se, th, a, di] = await Promise.all([
        all<Draft>("films"),
        all<Video>("videos"),
        values<Song>(tracks()),
        all<StudioSeries>("cinema-series"),
        all<StudioTheme>("cinema-themes"),
        all<StudioAction>("cinema-actions"),
        all<StudioAction>("cinema-dialogue"),
      ]);
      F(f.sort(newest));
      V(v.sort(newest));
      S(s.sort(newest));
      setSeries(se.sort(newest));
      setThemes(th.sort(newest));
      setActions(a.sort(newest));
      setDialogue(di.sort(newest));
      setReady(true);
    } catch {
      setReady(true);
      M("Storage unavailable. Download your video before leaving.");
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    if (dirty) window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!editing) return;
    try {
      const preview = (scene.current = rooftopScene(
        canvas.current!,
        false,
        d.cast,
      ));
      void loadCaptions().then(() => {
        if (scene.current === preview) redraw((n) => n + 1);
      });
      if (d.stage)
        void loadStage(d.stage)
          .then((assets) => {
            if (scene.current !== preview) {
              Object.values(assets).forEach((asset) => asset.dispose());
              return;
            }
            preview.attach(assets);
            redraw((n) => n + 1);
          })
          .catch(() => {
            if (scene.current === preview)
              M(
                "Model load failed. Restore the studio model or choose another file.",
              );
          });
      return () => {
        scene.current?.dispose();
        scene.current = null;
      };
    } catch {
      M("Preview requires WebGL 2. Enable hardware acceleration.");
    }
  }, [editing, d.cast, d.stage]);
  useEffect(() => {
    if (!editing) return;
    scene.current?.draw(time, f, audio?.lips);
  }, [time, editing, f, audio, d.cast, revision, d.stage]);
  useEffect(() => {
    A(undefined);
    if (!editing) return;
    let active = true,
      url = "";
    const timer = setTimeout(
      () =>
        mix(f, d.song?.file, d.level)
          .then((a) => {
            if (active) {
              player.current!.src = url = URL.createObjectURL(a.file);
              A(a);
            }
          })
          .catch((e) => {
            if (active)
              M(
                e instanceof Error && e.message.startsWith("Shot ")
                  ? e.message
                  : "Audio unavailable. Check the recording or music file.",
              );
          }),
      180,
    );
    return () => {
      active = false;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [editing, f, d.song, d.level]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    function tick() {
      if (player.current) {
        if (
          range.current &&
          player.current.currentTime >= range.current.end - 0.012
        )
          player.current.currentTime = range.current.start;
        H(player.current.currentTime);
        id = requestAnimationFrame(tick);
      }
    }
    tick();
    return () => cancelAnimationFrame(id);
  }, [playing]);
  function stop() {
    range.current = undefined;
    player.current?.pause();
    P(false);
  }
  function go(t: string) {
    stop();
    T(t);
    window.scrollTo(0, 0);
    if (!(assetTabs.includes(t) && assetTabs.includes(tab))) {
      Q("");
      filterBy("Any");
    }
    M("");
  }
  function open(x: Draft, copy = false, unsaved = false) {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    resetHistory();
    setVoiceCast(x.film.voiceCast ?? defaults);
    D({
      ...x,
      id: copy || !x.id ? uid() : x.id,
      title: x.title + (copy ? " · Copy" : ""),
    });
    H(0);
    selectSeries(x.series);
    setInspector(x.film.shots.some((s) => s.line) ? "Shot" : "Cast");
    setAssetName("");
    B(unsaved || copy || !x.id);
    go("Edit");
  }
  function change(x: Partial<Draft>) {
    stop();
    before.current = [...before.current.slice(-29), { item: d, at: time }];
    after.current = [];
    D({ ...d, ...x });
    B(true);
    M("");
  }
  function update(x: Partial<Film>) {
    change({ film: { ...f, ...x } });
  }
  function jump(t: number) {
    stop();
    H(t);
  }
  function arrange(list: Shot[], i: number) {
    if (total(list) > 60 || list.length > MAX_SHOTS) {
      M(
        `Keep the episode to ${MAX_SHOTS} shots and 60 seconds. Shorten or remove a shot first.`,
      );
      return false;
    }
    update({ shots: list });
    H(total(list.slice(0, i)));
    return true;
  }
  function patch(x: Partial<Shot>) {
    const list = shots.slice();
    list[index] = {
      ...shot,
      ...x,
      ...("line" in x ? { stageOnly: false } : {}),
      ...("voice" in x ? { cues: x.cues, wordTimes: x.wordTimes } : {}),
      ...(x.speaker && shot.speaker !== x.speaker
        ? {
            voice: undefined,
            sample: undefined,
            wordTimes: undefined,
            cues: undefined,
          }
        : {}),
    };
    arrange(list, index);
  }
  function previewScene(plan: Shot[]) {
    const source = canvas.current, renderer = scene.current;
    if (!source || !renderer || playing || saving || busy !== undefined) return "";
    const board = document.createElement("canvas");
    board.width = 180 * plan.length;
    board.height = 320;
    const ctx = board.getContext("2d");
    if (!ctx) return "";
    let at = 0;
    try {
      const film = { ...f, shots: plan };
      plan.forEach((s, i) => {
        renderer.draw(at + s.seconds * 0.55, film, undefined);
        ctx.drawImage(source, i * 180, 0, 180, 320);
        at += s.seconds;
      });
      return board.toDataURL("image/jpeg", 0.88);
    } finally {
      renderer.draw(time, f, audio?.lips);
    }
  }
  function insert(s: Shot) {
    if (
      arrange(
        [...shots.slice(0, index + 1), { ...s }, ...shots.slice(index + 1)],
        index + 1,
      )
    ) {
      go("Edit");
      setInspector("Shot");
    }
  }
  async function restoreProject(file: File) {
    setSaving(true);
    try {
      const restored = await (
        await import("./roblox/cinema/backup")
      ).restore(file);
      if (
        dirty &&
        !confirm("Discard unsaved changes and open the restored copy?")
      )
        return;
      let stored = false;
      try {
        await put("films", restored);
        stored = true;
        F((old) => [restored, ...old]);
      } catch {}
      stop();
      resetHistory();
      setVoiceCast(restored.film.voiceCast ?? defaults);
      D(restored);
      H(0);
      B(!stored);
      selectSeries(restored.series);
      setInspector("Shot");
      go("Edit");
      M(
        stored
          ? "Project restored as a new draft ✓"
          : "Opened without saving. Free browser storage before closing.",
      );
    } catch {
      M(
        "Unable to restore. Choose an intact .rob file from Editing files. Your drafts are unchanged.",
      );
    } finally {
      setSaving(false);
    }
  }
  async function save() {
    if (!d.title.trim() || !d.series.trim()) {
      M("Name the series and episode first.");
      return false;
    }
    try {
      const saved = {
        ...d,
        title: d.title.trim(),
        series: d.series.trim(),
        date: Date.now(),
      };
      await put("films", saved);
      D(saved);
      selectSeries(saved.series);
      B(false);
      M("Episode saved to this browser ✓");
      await refresh();
      return true;
    } catch {
      M("Save failed. Check free browser storage.");
      return false;
    }
  }
  async function makeVideo(
    item: Draft,
    track: Awaited<ReturnType<typeof mix>>,
    ctrl: AbortController,
    proof = false,
  ) {
    await loadCaptions();
    const illustrated = item.film.shots.every(s=>s.illustration);
    const assets = await loadStage(illustrated ? undefined : item.stage);
    let attached = false;
    try {
      return await encode(
        total(item.film.shots),
        track.file,
        ctrl.signal,
        G,
        (c) => {
          if(illustrated){
            const scale=item.fullHD?3:2;
            c.width=360*scale;
            c.height=640*scale;
            const ctx=c.getContext("2d",{willReadFrequently:true})!;
            ctx.scale(scale,scale);
            return {draw(t:number){
              const {shot,progress}=locate(item.film.shots,t);
              paint(ctx,shot,t,progress,item.film.captionStyle);
            },lost:()=>ctx.isContextLost?.()??false,dispose(){}};
          }
          const r = rooftopScene(c, item.fullHD ? 1080 : true, item.cast);
          r.attach(assets);
          if(item.film.shots[0]?.ink) r.draw(0,item.film,track.lips);
          attached = true;
          return { ...r, draw: (t) => r.draw(t, item.film, track.lips) };
        },
        item.film.shots.some(shot => shot.world || shot.ink) ? 30 : 24,
        !!item.fullHD,
        proof ? "proof" : item.film.shots.some(s=>s.storyCut || s.ink) ? "clean" : "studio",
      );
    } finally {
      if (!attached) Object.values(assets).forEach((a) => a.dispose());
    }
  }
  async function reviewCopy(item:Draft) {
    const ctrl=(abort.current=new AbortController());
    G(0);
    try{
      const track=await mix(item.film,item.song?.file,item.level);
      const video=await makeVideo(item,track,ctrl,true);
      download(video,item.title+" - REVIEW");
    }catch(e){M(ctrl.signal.aborted?"Preview cancelled.":"Preview failed. "+String(e));}
    finally{G(undefined);}
  }
  async function prepareSound(choice?: Score, voicesToo = false) {
    stop();
    const ctrl = (abort.current = new AbortController());
    setSaving(true);
    G(0);
    try {
      stage("Choosing music…");
      const song = voicesToo && d.song ? d.song :
        await soundtrack(voicesToo ? d.prompt || "" : "", undefined, ctrl.signal, shots, choice);
      ctrl.signal.throwIfAborted();
      const level = song && !d.song && d.level === 18 ? 55 : d.level;
      if (!voicesToo) {
        change({ song, level });
        M("Music ready. Play the scene to hear the mix.");
        return;
      }
      const copy = shots.map(s => ({ ...s }));
      const missing = await voiceShots(copy, ctrl.signal, stage, true, voiceCast, true);
      ctrl.signal.throwIfAborted();
      change({ song, level, film: { ...f, shots: copy, voiceCast } });
      M(missing ? missing + " lines still need a voice. Completed takes kept. Retry in Audio." :
        "Mix ready. Preview the timing and save your episode.");
    } catch (error) {
      M(ctrl.signal.aborted ? "Sound cancelled." : "Could not prepare sound. " + String(error));
    } finally {
      stage("");
      G(undefined);
      setSaving(false);
    }
  }
  async function dub(single = false) {
    const ctrl = (abort.current = new AbortController());
    stop();
    G(0);
    setSaving(true);
    try {
      const copy = shots.map((s, i) =>
        (!single || i === index) && neural && generatedTake(s)
          ? { ...s, voice: undefined, wordTimes: undefined, cues: undefined }
          : { ...s },
      );
      const left = await voiceShots(
        single ? [copy[index]] : copy,
        ctrl.signal,
        stage,
        neural,
        voiceCast,
      );
      ctrl.signal.throwIfAborted();
      if (!left) update({ shots: copy, voiceCast });
      M(
        left
          ? left +
              " lines failed. Existing takes kept. Check the connection or allow more shot time."
          : "Voices ready. Play to check timing.",
      );
    } catch {
      M("Voice generation cancelled.");
    } finally {
      G(undefined);
      setSaving(false);
    }
  }
  async function autoRender(item: Draft, fitSpeech = false) {
    const ctrl = (abort.current = new AbortController());
    setSaving(true);
    G(0);
    M("");
    let saved = false;
    async function checkpoint() {
      try {
        await put("films", item);
        const snapshot = structuredClone(item);
        F((old) => [snapshot, ...old.filter((x) => x.id !== item.id)]);
        return true;
      } catch {
        return false;
      }
    }
    try {
      stage("Preparing your scenes…");
      await checkpoint();
      ctrl.signal.throwIfAborted();
      let missing =
        item.reference || !quiet.test(item.prompt || "")
          ? await voiceShots(
              item.film.shots,
              ctrl.signal,
              stage,
              neural,
              item.film.voiceCast ?? voiceCast,
              fitSpeech,
            )
          : 0;
      // Keep the simple prompt flow usable when the neural voice download fails.
      // voiceShots only fills missing takes, preserving recorded and timed speech.
      const compactFallback = missing > 0 && neural && !item.reference && !advanced;
      if (compactFallback) {
        missing = await voiceShots(item.film.shots, ctrl.signal, stage, false);
      }
      stage("Adding sound…");
      item.song = await soundtrack(item.prompt || "", item.song, ctrl.signal, item.film.shots);
      ctrl.signal.throwIfAborted();
      saved = await checkpoint();
      const noSpeech =
        !item.reference &&
        !quiet.test(item.prompt || "") &&
        !/^\s*caption:/im.test(item.prompt || "") &&
        !item.film.shots.some((s) => s.voice || s.sample !== undefined);
      if (missing || (noSpeech && !item.film.shots.every(s=>s.illustration))) {
        D(item);
        B(!saved);
        H(0);
        setInspector(missing ? "Audio" : "Shot");
        go("Edit");
        M(
          noSpeech && !missing
            ? "This plan has no spoken lines. Add dialogue or choose Auto before exporting."
            : missing +
                " lines could not be voiced. Existing takes kept. Retry in Audio or record in Scenes. Export paused.",
        );
        return;
      }
      const track = await mix(item.film, item.song?.file, item.level);
      ctrl.signal.throwIfAborted();
      stage("");
      const blob = await makeVideo(item, track, ctrl);
      ctrl.signal.throwIfAborted();
      const video: Video = {
        id: uid(),
        series: item.series,
        title: item.title,
        date: Date.now(),
        blob,
      };
      let stored = false;
      try {
        await put("videos", video);
        V((old) => [video, ...old]);
        stored = true;
      } catch {}
      setIdeas(old => ({...old, [item.series]:""}));
      showFilm({ blob, item, saved });
      go("Preview");
      M(
        saved && stored
          ? (compactFallback ? "Used built-in voices for missing lines. " : "") + "Draft and video saved in this browser."
          : "Storage incomplete. Download the video before leaving.",
      );
    } catch (e) {
      if (!saved) saved = await checkpoint();
      if (saved && guided && !linkMode) {
        M(ctrl.signal.aborted ? "Stopped. Your idea is still here and the draft is saved in Series." :
          "Could not finish this video. The draft is in Series. Try again here. " + String(e));
        return;
      }
      D(item);
      B(!saved);
      H(0);
      setInspector("Shot");
      go("Edit");
      M(
        (ctrl.signal.aborted
          ? "Render cancelled."
          : "Render failed. " + String(e)) +
          (saved
            ? " Draft saved in Series."
            : " Unsaved. Download a project backup before leaving."),
      );
    } finally {
      stage("");
      G(undefined);
      setSaving(false);
    }
  }
  const warningDialog = useRef<HTMLDialogElement>(null);
  const warnings = voiceWarnings(f);
  async function render() {
    stop();
    G(0);
    try {
      if (!(await save())) return;
      const ctrl = (abort.current = new AbortController());
      const blob = await makeVideo(d, audio!, ctrl);
      download(blob, d.title);
      try {
        await put("videos", {
          id: uid(),
          series: d.series,
          title: d.title,
          date: Date.now(),
          blob,
        } as Video);
        await refresh();
        M("Export saved in Videos ✓");
      } catch {
        M("Download started. Browser storage full — keep the downloaded copy.");
      }
    } catch (e) {
      M(abort.current?.signal.aborted ? "Export cancelled" : String(e));
    } finally {
      G(undefined);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("audio/") || file.size > 40_000_000) {
      M("Choose an audio file under 40 MB.");
      return;
    }
    const song = { id: uid(), name: file.name, file, date: Date.now() };
    try {
      await set(song.id, song, tracks());
      await refresh();
      M("Music saved to the library ✓");
    } catch {
      M("Music could not be saved.");
    }
  }
  function assign(i: number, c: (typeof cast)[number]) {
    change({
      stage: { ...d.stage, [i === 0 ? "left" : "right"]: undefined },
      cast: d.cast.map((m, j) => (i === j ? c.model : m)),
      film: { ...f, names: f.names.map((n, j) => (i === j ? c.name : n)) },
    });
    go("Edit");
    setInspector("Cast");
  }
  const match = (s: string) =>
    s.toLowerCase().includes(query.trim().toLowerCase());
  function fresh(seriesName = selectedSeries) {
    selectSeries(seriesName);
    setAdvanced(false);
    link(false);
    guide(true);

    setNeural(true);
    setVoiceCast(
      films.find((x) => x.series === seriesName)?.film.voiceCast ?? defaults,
    );

    setEpisodeName("");
    setSource(films.some((x) => x.series === seriesName) ? "reuse" : "blank");
    go("New episode");
  }
  async function addSeries() {
    const name = seriesName.trim();
    if (!name || names.some((n) => n.toLowerCase() === name.toLowerCase())) {
      M("Choose a new, unique series name.");
      return;
    }
    setSaving(true);
    try {
      await put("cinema-series", {
        id: uid(),
        name,
        date: Date.now(),
      } as StudioSeries);
      await refresh();
      selectSeries(name);
      setSeriesName("");
      go("Episodes");
      M("Series created. Start your first episode.");
    } catch {
      M("Could not save series.");
    } finally {
      setSaving(false);
    }
  }
  const previous = films.find((x) => x.series === selectedSeries);
  async function begin(plan?: Outline, text = "", reference?: string, formatMode?: "edit" | "video") {
    if (
      (!plan && !episodeName.trim()) ||
      (dirty && !confirm("Discard unsaved changes?"))
    )
      return;
    resetHistory();
    const item = createDraft(
      uid(),
      (plan ? plan.title : episodeName.trim()) || "New episode",
      selectedSeries,
      Date.now(),
      plan ? (previous ? "reuse" : "blank") : source,
      previous,
    );
    if (plan) {
      B(false);
      if (
        item.level === 18 &&
        (!item.song || item.song.id.startsWith("studio-score-"))
      )
        item.level = 64;
      item.fullHD = true;
      item.prompt = text;
      item.reference = reference;
      // A matching line from an unrelated cast must never override the selected voice.
      const takes =
        plan.design || neural
          ? []
          : [pilot, ...films]
              .filter((x) => x.series === item.series)
              .flatMap((x) =>
                x.film.shots.filter((s) => {
                  const slot = Number(s.speaker === "Right");
                  return (
                    x.film.names[slot] === item.film.names[slot] &&
                    !generatedTake(s)
                  );
                }),
              );
      item.film.captionStyle = "pulse";
      if (plan.design) {
        item.cast = plan.design.models;
        item.film.names = plan.design.names;
        item.stage = { set: item.stage?.set };
        setVoiceCast(plan.design.voices);
      }
      item.film.voiceCast = plan.design?.voices ?? previous?.film.voiceCast ?? defaults;
      item.film.volume = 100;
      item.film.shots = plan.shots.map((s) =>
        reference || !quiet.test(text) ? voiceMatch(s, takes) : s,
      );
      item.film.sky = lighting(text, item.film.sky);
      if (
        item.stage?.set &&
        /\b(school|lockers?|forest|woods|rooftop|hallway)\b/i.test(text) &&
        locationHint(text)
      )
        item.stage = { ...item.stage, set: undefined };
      if (formatMode) {
        if (item.stage?.set) item.stage = { ...item.stage, set: undefined };
        if (item.song?.id.startsWith("studio-score-")) item.song = undefined;
        setVoiceCast(item.film.voiceCast);
      }
      if (formatMode !== "edit") {
        await autoRender(item, plan.fitSpeech);
        return;
      }
    }
    setSaving(true);
    try {
      await put("films", item);
      D(item);
      B(false);
      H(0);
      setInspector(plan || source === "pilot" ? "Shot" : "Cast");
      setAssetName("");
      await refresh();
      go("Edit");
      M("Episode created and saved ✓");
    } catch {
      M("Could not create episode. Check browser storage.");
    } finally {
      setSaving(false);
    }
  }
  async function saveTheme(name: string, sky: string) {
    if (!name.trim()) return false;
    try {
      await put("cinema-themes", {
        id: uid(),
        name: name.trim(),
        sky,
        set: editing ? d.stage?.set : undefined,
        date: Date.now(),
      } as StudioTheme);
      await refresh();
      M("Theme saved to library ✓");
      return true;
    } catch {
      M("Could not save theme.");
      return false;
    }
  }
  async function saveAsset(
    kind: "actions" | "dialogue",
    name: string,
    value: Shot,
  ) {
    if (!name.trim()) return false;
    try {
      await put("cinema-" + kind, {
        id: uid(),
        name: name.trim(),
        shot: kind === "actions" ? actionFromShot(value) : { ...value },
        date: Date.now(),
      } as StudioAction);
      await refresh();
      M("Saved to library ✓");
      return true;
    } catch {
      M("Could not save preset.");
      return false;
    }
  }
  const episodes = films.filter(
    (x) => x.series === selectedSeries && match(x.title),
  );
  const showVideos = videos.filter((v) => v.series === selectedSeries);
  const visibleVideos = videos.filter((v) => match(v.title + " " + v.series));
  const library = assetTabs.includes(tab);
  const step = steps.indexOf(inspector);
  function navigate(i: number) {
    stop();
    setInspector(steps[i]);
    setAssetName("");
    document.querySelector(".lo .props")?.scrollTo(0, 0);
  }
  const recent = draft ?? films[0];
  const entries: (AssetIndex & { view: () => React.ReactNode })[] = [];
  if (library) {
    for (const c of cast)
      entries.push({
        category: "Cast",
        id: "cast:" + c.id,
        name: c.name,
        tags: ["character", c.model.kind, c.model.look, c.model.mood].join(" "),
        date: 0,
        owned: c.id.length > 1,
        view: () => (
          <CharacterCard
            key={c.id}
            character={c}
            use={draft ? (slot) => assign(slot, c) : undefined}
          />
        ),
      });
    for (const t of availableThemes)
      entries.push({
        category: "Themes",
        id: "theme:" + t.id,
        name: t.name,
        tags:
          t.sky + " " + (t.set?.file.name ?? placeLabel(t.sky)) + " setting",
        date: t.date,
        owned: !!t.date,
        view: () => (
          <ThemeCard
            key={t.id}
            theme={t}
            use={
              draft
                ? () => {
                    change({
                      film: { ...f, sky: t.sky },
                      stage: { ...d.stage, set: t.set },
                    });
                    go("Edit");
                    setInspector("Theme");
                  }
                : undefined
            }
          />
        ),
      });
    for (const a of availableActions)
      entries.push({
        category: "Actions",
        id: "action:" + a.id,
        name: a.name,
        tags: a.shot.mood + " " + a.shot.camera + " " + a.shot.seconds + "s",
        date: a.date,
        owned: !!a.date,
        view: () => (
          <ActionCard
            key={a.id}
            action={a}
            use={draft ? () => insert(a.shot) : undefined}
          />
        ),
      });
    for (const { s, title, id, date, tags } of [
      ...dialogue.map((x) => ({
        s: x.shot,
        title: x.name,
        id: x.id,
        date: x.date,
        tags: "",
      })),
      ...pool,
    ]) {
      if (!s.line) continue;
      const voiced = !!s.voice || s.sample !== undefined;
      entries.push({
        category: "Dialogue",
        id: "line:" + id,
        name: s.line,
        tags: [
          title,
          tags,
          s.speaker,
          s.mood,
          s.camera,
          voiced ? "voice recording" : "caption",
        ].join(" "),
        date,
        owned: !!date,
        voiced,
        view: () => (
          <article className="asset-card">
            <small>{title}</small>
            <h3>{s.line}</h3>
            <p>
              {s.seconds}s ·{" "}
              {s.voice || s.sample !== undefined
                ? "Voice recording"
                : "Caption"}
            </p>
            {(s.voice || s.sample !== undefined) && <Listen clip={s} />}
            {draft && (
              <button
                onClick={() => {
                  const list = shots.slice();
                  list[index] = {
                    ...shot,
                    line: s.line,
                    cues: s.cues,
                    wordTimes: s.wordTimes,
                    voice: s.voice,
                    sample: s.sample,
                    speaker: s.speaker,
                    seconds: s.seconds,
                  };
                  if (arrange(list, index)) {
                    go("Edit");
                    setInspector("Shot");
                  }
                }}
              >
                Replace selected dialogue
              </button>
            )}
          </article>
        ),
      });
    }
    for (const s of songs)
      entries.push({
        category: "Music",
        id: "music:" + s.id,
        name: s.name,
        tags: "audio track",
        date: s.date,
        owned: true,
        view: () => (
          <article className="asset-card" key={s.id}>
            <div className="action-preview">♫</div>
            <h3>{s.name}</h3>
            <Listen file={s.file} />
            {draft && (
              <button
                onClick={() => {
                  change({ song: s });
                  go("Edit");
                  setInspector("Audio");
                }}
              >
                Use music
              </button>
            )}
          </article>
        ),
      });
  }
  const results = findAssets(entries, query, filter, order, stars);
  const shown = results.filter((x) => tab === "All" || x.category === tab);

  const title =
    (
      {
        Preview: finished?.item.title || "Preview",
        Home: "Studio",
        Series: "Series",
        Episodes: selectedSeries,
        "New episode": linkMode ? "Start from a video" : guided ? "Create a video" : "Build an episode",
        Videos: "Video library",
      } as Record<string, string>
    )[tab] || "Asset library";
  function selectShow(name: string) {
    selectSeries(name);
    go("Episodes");
  }
  function card(x: Draft) {
    return (
      <article key={x.id} className="episode-card">
        <div
          className="episode-thumb"
          style={{
            backgroundImage:
              x.series === pilot.series
                ? "linear-gradient(0deg,#10131dd0,transparent),url(" +
                  cover +
                  ")"
                : undefined,
          }}
        >
          <span>{total(x.film.shots)}s</span>
          <small>{x.film.shots.length} shots</small>
        </div>
        <div className="episode-info">
          <small>
            {x.series} ·{" "}
            {videos.some((v) => v.series === x.series && v.title === x.title)
              ? "Export available"
              : "Draft"}
          </small>
          <h3>{x.title}</h3>
          <p>{x.film.names.join(" & ")}</p>
          <div className="card-actions">
            <button onClick={() => open(x)}>Open episode</button>
            <button onClick={() => open(x, true)}>Duplicate</button>
          </div>
        </div>
      </article>
    );
  }
  return (
    <div className={tab === "New episode" || tab === "Preview" ? "lo creation" : "lo"}>
      {busy !== undefined && (
        <div className="curtain" role="status">
          <h2>{voiceStage || "Making your video · " + busy + "%"}</h2>
          <progress aria-label="Video progress" max={100} value={voiceStage ? undefined : busy} />
          <p>Keep this screen open. Your preview will appear here.</p>
          <button onClick={() => abort.current?.abort()}>Cancel</button>
        </div>
      )}
      <aside className="studio-nav">
        <div className="studio-brand">
          <img src={artwork} alt="Last Online" width="156" />
        </div>
        <div className="nav-group">
          <button aria-current={tab==="New episode" ? "page":undefined} onClick={()=>fresh()}>Create</button>
          <button aria-current={tab==="Videos" ? "page":undefined} onClick={()=>go("Videos")}>My videos</button>
          <button aria-current={["Series","Episodes"].includes(tab) ? "page":undefined} onClick={()=>go("Series")}>Series</button>
          <button aria-current={library || tab==="Home" ? "page":undefined} onClick={()=>go("Home")}>Studio</button>
        </div>
        {draft && (
          <div className="nav-group">
            <small>OPEN EPISODE</small>
            <button
              aria-current={editing ? "page" : undefined}
              onClick={() => go("Edit")}
            >
              ✎{" "}
              <span>
                {d.title}
                {dirty ? " •" : ""}
              </span>
            </button>
          </div>
        )}
        <div className="nav-bottom">
          <button onClick={()=>go("All")}>Asset library</button>
          <details><summary>Other tools</summary>
          <a href="/roblox">Action studio ↗</a>
          <a href="/roblox/series">Action series ↗</a>
          <a href="/classic">Classic ↗</a>
          <a href="/tools">Tools ↗</a></details>
          <p>
            Local workspace
            <br />
            Saved on this device
          </p>
        </div>
      </aside>
      <section className="desk">
        <div className="studio-top">
          <span>
            ROB Studio /{" "}
            {editing
              ? d.series
              : library
                ? "Assets"
                : tab === "Episodes"
                  ? "Series"
                  : title}
          </span>
          <small className="local-badge">● Local workspace</small>
        </div>
        <div className="bar studio-heading">
          {editing ? (
            <>
              <div className="editor-title">
                <button
                  className="text-button"
                  onClick={() => selectShow(d.series)}
                >
                  ← {d.series}
                </button>
                <input
                  aria-label="Episode title"
                  value={d.title}
                  onChange={(e) => change({ title: e.target.value })}
                />
              </div>
              <div className="header-actions">
                <button
                  disabled={
                    saving || busy !== undefined || !before.current.length
                  }
                  onClick={() => rewind()}
                >
                  Undo
                </button>
                <button
                  disabled={
                    saving || busy !== undefined || !after.current.length
                  }
                  onClick={() => rewind(true)}
                >
                  Redo
                </button>
                <span className="save-state">
                  {dirty ? "Unsaved changes" : "Saved draft"}
                </span>
                <button disabled={busy !== undefined || saving} onClick={save}>
                  Save draft
                </button>
                <button
                  className="primary"
                  disabled={!audio || busy !== undefined || saving}
                  onClick={() => {
                    if (warnings.length) {
                      stop();
                      warningDialog.current?.showModal();
                    } else void render();
                  }}
                >
                  Export video
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <h1>{title}</h1>
                <p>
                  {library
                    ? "Search by name, character, mood, camera or spoken words."
                    : tab === "Preview"
                      ? finished?.item.film.shots[0]?.ink ? finished.item.fullHD ? "Finished video · 1920 × 1080" : "Finished video · 1280 × 720" : finished?.item.fullHD
                        ? "Finished video · 1080 × 1920"
                        : "Finished video · 720 × 1280"
                      : tab === "Home"
                        ? "Pick up where you left off or start a new story."
                        : tab === "Series"
                          ? "Organise your shows and episodes."
                          : tab === "Videos"
                            ? "Watch and download your finished exports."
                            : tab === "Episodes"
                              ? "Your episode drafts and exports in one place."
                              : guided
                                ? selectedSeries +
                                  " · " +
                                  (previous ?? pilot).film.names.join(" & ")
                                : "Set up your episode."}
                </p>
              </div>
              {tab !== "New episode" && tab !== "Preview" && tab !== "Home" && (
                <button
                  className="primary"
                  disabled={!ready}
                  onClick={() => fresh()}
                >
                  ＋ Create video
                </button>
              )}
            </>
          )}
        </div>
        {editing && (
          <dialog
            ref={warningDialog}
            className="voice-check"
            aria-labelledby="voice-check-title"
          >
            <h2 id="voice-check-title">Check dialogue before export</h2>
            <p>
              These lines will be silent.
              {f.captionStyle === "clean"
                ? " Dialogue captions are also hidden."
                : ""}
            </p>
            {warnings.map((w) => (
              <button
                key={w.index}
                onClick={() => {
                  warningDialog.current?.close();
                  jump(total(shots.slice(0, w.index)));
                  navigate(f.volume === 0 ? 3 : 2);
                }}
              >
                Shot {w.index + 1} · {w.who} · {w.reason}
                <br />
                {w.line} →
              </button>
            ))}
            <button onClick={() => warningDialog.current?.close()}>
              Back to editor
            </button>
            <button
              className="primary"
              disabled={!audio || saving || busy !== undefined}
              onClick={() => {
                warningDialog.current?.close();
                void render();
              }}
            >
              Export anyway
            </button>
          </dialog>
        )}
        {(msg || issue) && <p role="status">{msg || issue}</p>}
        {editing ? (
          <>
            <nav className="journey" aria-label="Episode steps">
              {labels.map((label, i) => (
                <button
                  key={label}
                  aria-current={step === i ? "step" : undefined}
                  onClick={() => navigate(i)}
                >
                  <span>{i + 1}</span>
                  {label}
                </button>
              ))}
            </nav>
            <div className="cut">
              <div className="strip">
                <h2>
                  Storyboard{" "}
                  <small>
                    {shots.length} shots · {duration}s
                  </small>
                </h2>
                {shots.map((s, i) => (
                  <button
                    key={i}
                    draggable={!saving}
                    title="Drag to reorder"
                    onDragStart={(e) =>
                      e.dataTransfer.setData("application/rob-shot", String(i))
                    }
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes("application/rob-shot"))
                        e.preventDefault();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const data = e.dataTransfer.getData(
                        "application/rob-shot",
                      );
                      if (!data || saving) return;
                      const from = Number(data);
                      if (!Number.isInteger(from) || !shots[from] || from === i)
                        return;
                      arrange(moveShot(shots, from, i), i);
                    }}
                    aria-pressed={index === i}
                    onClick={() => {
                      jump(total(shots.slice(0, i)));
                      setInspector("Shot");
                      setAssetName("");
                    }}
                  >
                    <canvas
                      aria-hidden="true"
                      className="shot-thumb"
                      ref={(el) => {
                        thumbnails.current[i] = el;
                      }}
                      width={90}
                      height={160}
                    />
                    <small>
                      {i === 0 || s.sceneStart ? "◆ " : ""}{String(i + 1).padStart(2, "0")} · {s.seconds}s ·{" "}
                      {s.speaker === "Text"
                        ? (s.blocking?.action ?? s.mood)
                        : f.names[s.speaker === "Right" ? 1 : 0]}
                    </small>
                    <br />
                    <span className="shot-copy">{s.line || s.camera}</span>
                  </button>
                ))}
                <button onClick={() => insert(shots[0]?.ink ? nextShot(shot) : {...blank().shots[0],illustration:shot.illustration})}>
                  ＋ New shot
                </button>
                <button onClick={() => go("Actions")}>Browse actions</button>
              </div>
              <div className="screen">
                <div className="preview-stage">
                  <div className="preview-label">
                    <span>PREVIEW</span>
                    <span>
                      {f.shots[0]?.ink ? d.fullHD ? "16:9 · 1920 × 1080" : "16:9 · 1280 × 720" : d.fullHD ? "9:16 · 1080 × 1920" : "9:16 · 720 × 1280"}{" "}
                      <button
                        className="text-button"
                        onClick={(e) => {
                          if (document.fullscreenElement)
                            void document.exitFullscreen();
                          else
                            void e.currentTarget
                              .closest(".screen")
                              ?.requestFullscreen()
                              .catch(() =>
                                M(
                                  "Full-screen preview is unavailable on this device.",
                                ),
                              );
                        }}
                      >
                        ⛶ Full screen
                      </button>
                    </span>
                  </div>
                  <canvas ref={canvas} />
                </div>
                <audio
                  ref={player}
                  onEnded={() => {
                    if (range.current && player.current) {
                      player.current.currentTime = range.current.start;
                      void player.current.play().catch(() => stop());
                      return;
                    }
                    P(false);
                    H(duration);
                  }}
                />
                <div className="bar">
                  <button
                    disabled={!audio}
                    onClick={() => {
                      if (playing) return stop();
                      const a = player.current!;
                      const start = total(shots.slice(0, index));
                      range.current = loop
                        ? { start, end: start + shot.seconds }
                        : undefined;
                      a.currentTime = loop
                        ? start
                        : time >= duration - 0.02
                          ? 0
                          : time;
                      a.play()
                        .then(() => P(true))
                        .catch(() => M("Playback unavailable"));
                    }}
                  >
                    {playing ? "Pause" : "Play"}
                  </button>
                  <input
                    aria-label="Timeline"
                    type="range"
                    min="0"
                    max={duration}
                    step=".01"
                    value={time}
                    onChange={(e) => jump(+e.target.value)}
                  />
                  {time.toFixed(1)}s / {duration}s
                  <label style={{ gridColumn: "1 / -1" }}>
                    <input
                      type="checkbox"
                      style={{ width: "auto" }}
                      checked={loop}
                      onChange={(e) => {
                        stop();
                        setLoop(e.target.checked);
                      }}
                    />{" "}
                    Loop this shot in preview
                  </label>
                </div>
              </div>
              <div className="props">
                <div className="guide">
                  <small>STEP {step + 1} OF 5</small>
                  <h2>
                    {
                      [
                        "Choose your characters",
                        "Set the mood",
                        "Direct each shot",
                        "Balance your audio",
                        "Ready to export?",
                      ][step]
                    }
                  </h2>
                  <div className="stepnav">
                    {step > 0 && (
                      <button onClick={() => navigate(step - 1)}>← Back</button>
                    )}
                    {step < 4 ? (
                      <button
                        className="primary"
                        onClick={() => navigate(step + 1)}
                      >
                        Next · {labels[step + 1]} →
                      </button>
                    ) : (
                      <button onClick={() => jump(0)}>Restart preview</button>
                    )}
                  </div>
                </div>
                {inspector === "Review" && (
                  <div className="checklist">
                    <h2>{d.title}</h2>
                    <h3>Shorts review</h3>
                    {shortReview(shots).map(note =>
                      <button key={note.text} onClick={() => {
                        jump(total(shots.slice(0, note.index)));
                        setInspector("Shot");
                      }}>Shot {note.index + 1} · {note.text}</button>)}
                    <button onClick={() => setInspector("Audio")}>
                      {d.song?.name || "Add music"} · {shots.filter(needsVoice).length} lines need voices
                    </button>
                    <CaptionChoice
                      value={f.captionStyle}
                      change={(captionStyle) => update({ captionStyle })}
                    />
                    <Finish item={d} />
                    <details>
                      <summary>Fit to duration</summary>
                      <p>
                        Keep dialogue timing intact. Spread the change across
                        silent shots.
                      </p>
                      <label>
                        Target seconds
                        <input
                          type="number"
                          min="1"
                          max="60"
                          step=".01"
                          value={target}
                          placeholder={String(duration)}
                          onChange={(e) => setTarget(e.target.value)}
                        />
                      </label>
                      <button
                        disabled={!target}
                        onClick={() => {
                          try {
                            const list = fitCut(shots, Number(target));
                            if (list !== shots) arrange(list, index);
                            M("Episode length · " + total(list) + "s");
                          } catch (e) {
                            M(String(e));
                          }
                        }}
                      >
                        Fit episode
                      </button>
                    </details>
                    <label>
                      <input
                        style={{ width: "auto" }}
                        type="checkbox"
                        checked={!!d.fullHD}
                        onChange={(e) => change({ fullHD: e.target.checked })}
                      />{" "}
                      Full HD · {f.shots[0]?.ink ? "1920 × 1080" : "1080 × 1920"} (slower)
                    </label>
                    <p>
                      {d.series} · {duration}s · {f.shots[0]?.ink ? "16:9" : "9:16"}
                    </p>
                    {[
                      [f.names.join(" & "), 0],
                      [d.stage?.set?.file.name ?? placeLabel(f.sky), 1],
                      [
                        shots.length +
                          " shots · " +
                          shots.filter((s) => s.line).length +
                          " captions",
                        2,
                      ],
                      [
                        shots.filter((s) => s.voice || s.sample !== undefined)
                          .length +
                          " voice clips · " +
                          (d.song?.name || "No music"),
                        3,
                      ],
                    ].map(([text, i]) => (
                      <button key={i} onClick={() => navigate(Number(i))}>
                        {text}　→
                      </button>
                    ))}
                    <p>
                      {shots.some(
                        (s) =>
                          s.line &&
                          s.speaker !== "Text" &&
                          !s.voice &&
                          s.sample === undefined,
                      )
                        ? "Some spoken lines have captions only. Add recordings in Scenes if needed."
                        : "Play through once to check timing."}
                    </p>
                  </div>
                )}
                {inspector === "Shot" && (
                  <>
                    {d.prompt && (
                      <details>
                        <summary>Original prompt</summary>
                        <p>{d.prompt}</p>
                      </details>
                    )}
                    <h2>Shot {index + 1}</h2>
                    <CutReview shots={shots} index={index} apply={arrange} select={i=>jump(total(shots.slice(0,i)))}/>
                    <SceneList shots={shots} index={index} sky={f.sky}
                      locked={saving || busy !== undefined} apply={arrange}
                      select={i => { jump(total(shots.slice(0, i))); setAssetName(""); }} />
                    {shots[0]?.ink ? <>
                      <InkEditor key={d.id+":"+index} shot={shot} patch={patch}/>
                      <label>Speaker<select value={shot.speaker} onChange={e=>patch({speaker:e.target.value as Shot["speaker"]})}>
                        <option value="Text">Caption only</option>
                        <option value="Left">{f.names[0]}</option>
                        <option value="Right">{f.names[1]}</option>
                      </select></label>
                    </> : <>
                    <SceneBuilder preview={previewScene} key={d.id + ":" + index} names={f.names} shots={shots}
                      index={index} sky={f.sky} apply={arrange} />
                    <label>
                      <input type="checkbox" checked={!!shot.sceneStart}
                        onChange={e => patch({ sceneStart: e.target.checked })} />
                      Start fresh · reset poses and props
                    </label>
                    <button onClick={() => insert(reaction(shot))}>
                      ＋ Reaction shot
                    </button>
                    {!shot.world && <label>
                      Background character
                      <select value={shot.visitor ?? ""} onChange={e => patch({
                        visitor: (e.target.value || undefined) as Shot["visitor"],
                      })}>
                        <option value="">None</option>
                        <option value="dragon">Flying dragon</option>
                        <option value="ghost">Floating ghost</option>
                      </select>
                    </label>}
                    <label>
                      Camera movement
                      <select
                        value={shot.move ?? ""}
                        onChange={(e) =>
                          patch({
                            move: moves.find((m) => m === e.target.value),
                          })
                        }
                      >
                        <option value="">Auto</option>
                        {moves.map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Expression
                      <select
                        value={shot.expression ?? ""}
                        onChange={(e) =>
                          patch({
                            expression: expressions.find(
                              (m) => m === e.target.value,
                            ),
                          })
                        }
                      >
                        <option value="">Auto</option>
                        {expressions.map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                    <details>
                      <summary>
                        Performance · {shot.blocking?.action ?? "Auto"}{" "}
                        {shot.blocking?.prop}
                      </summary>
                      <label>
                        Actor
                        <select
                          value={
                            shot.blocking?.actor ??
                            (shot.speaker === "Right" ? 1 : 0)
                          }
                          onChange={(e) =>
                            patch({
                              ...(shot.blocking?.solo !== undefined
                                ? {
                                    camera:
                                      Number(e.target.value) === 2
                                        ? "Two shot"
                                        : Number(e.target.value) === 1
                                          ? "Right"
                                          : "Left",
                                  }
                                : {}),
                              blocking: {
                                ...shot.blocking,
                                actor: Number(e.target.value),
                                solo:
                                  shot.blocking?.solo !== undefined &&
                                  Number(e.target.value) !== 2
                                    ? Number(e.target.value)
                                    : undefined,
                              },
                            })
                          }
                        >
                          {[...f.names, "Both"].map((n, i) => (
                            <option
                              key={i}
                              value={i}
                              disabled={
                                i === 2 &&
                                !!(
                                  shot.blocking?.prop ||
                                  shot.blocking?.action === "leave"
                                )
                              }
                            >
                              {n}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Action
                        <select
                          value={shot.blocking?.action ?? ""}
                          onChange={(e) => {
                            const action = stageActions.find(
                              (x) => x === e.target.value,
                            );
                            patch(withAction(shot, action));
                          }}
                        >
                          <option value="">Auto</option>
                          {stageActions.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                      {shot.blocking?.actor !== 2 &&
                        !["give", "hug"].includes(
                          shot.blocking?.action ?? "",
                        ) && (
                          <label>
                            <input
                              style={{ width: "auto" }}
                              type="checkbox"
                              checked={shot.blocking?.solo !== undefined}
                              onChange={(e) => {
                                const actor =
                                  shot.blocking?.actor ??
                                  (shot.speaker === "Right" ? 1 : 0);
                                patch({
                                  blocking: {
                                    ...shot.blocking,
                                    actor,
                                    solo: e.target.checked ? actor : undefined,
                                  },
                                  camera: e.target.checked
                                    ? actor === 1
                                      ? "Right"
                                      : "Left"
                                    : "Two shot",
                                });
                              }}
                            />{" "}
                            Show only this actor
                          </label>
                        )}
                      {shot.blocking?.action === "leave" &&
                        shot.blocking.actor !== 2 && (
                          <label>
                            <input
                              type="checkbox"
                              style={{ width: "auto" }}
                              checked={!!shot.vanish}
                              onChange={(e) =>
                                patch({ vanish: e.target.checked })
                              }
                            />{" "}
                            Disappear into sparks
                          </label>
                        )}
                      {(shot.blocking?.prop ||
                        (shot.blocking?.action === "run" &&
                          shot.blocking.actor !== 2)) && (
                        <label>
                          Prop
                          <select
                            value={shot.blocking.prop ?? ""}
                            onChange={(e) =>
                              patch({
                                blocking: {
                                  ...shot.blocking!,
                                  prop: stageProps.find(
                                    (x) => x === e.target.value,
                                  ),
                                },
                              })
                            }
                          >
                            {shot.blocking.action === "run" && (
                              <option value="">Empty hands</option>
                            )}
                            {stageProps.map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                        </label>
                      )}
                    </details>
                    {[d.stage?.left, d.stage?.right].map((a, i) =>
                      a?.clips.length ? (
                        <label key={i}>
                          {f.names[i]} · motion
                          <select
                            value={shot.clips?.[i] || ""}
                            onChange={(e) => {
                              const clips = [...(shot.clips ?? ["", ""])];
                              clips[i] = e.target.value;
                              patch({ clips });
                            }}
                          >
                            <option value="">Auto · follow mood</option>
                            {a.clips.map((c, j) => (
                              <option key={j}>{c}</option>
                            ))}
                          </select>
                        </label>
                      ) : null,
                    )}
                    {(
                      [
                        ["mood", moods],
                        ["camera", cameras],
                        ["speaker", ["Left", "Right", "Text"]],
                      ] as const
                    ).map(([key, opts]) => (
                      <label key={key}>
                        {key}
                        <select
                          value={shot[key]}
                          onChange={(e) => patch({ [key]: e.target.value })}
                        >
                          {opts.map((o) => (
                            <option key={o} value={o}>
                              {o === "Left" || o === "Right"
                                ? o + " · " + f.names[Number(o === "Right")]
                                : o}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                    <label>
                      Scene location
                      <select
                        value={shot.place ?? ""}
                        onChange={(e) =>
                          patch({
                            place: places.find((p) => p === e.target.value),
                          })
                        }
                      >
                        <option value="">
                          Episode default ·{" "}
                          {d.stage?.set?.file.name ?? placeLabel(f.sky)}
                        </option>
                        {places.map((p) => (
                          <option key={p} value={p}>
                            {placeLabel(p)}
                          </option>
                        ))}
                      </select>
                    </label>
                    </>}
                    <label>
                      Seconds
                      <input
                        type="number"
                        min="1"
                        max="8"
                        step=".01"
                        value={shot.seconds}
                        onChange={(e) =>
                          patch({
                            seconds: Math.max(1, Math.min(8, +e.target.value)),
                          })
                        }
                      />
                    </label>
                    <textarea
                      placeholder="Caption or dialogue"
                      maxLength={62}
                      value={shot.line}
                      onChange={(e) =>
                        patch({
                          line: e.target.value,
                          sample: undefined,
                          voice: undefined,
                        })
                      }
                    />
                    <p>
                      {shot.voice?.name ??
                        (shot.sample !== undefined
                          ? "Pilot recording"
                          : "Caption only")}{" "}
                      · Editing text detaches audio.
                    </p>
                    {neural && (needsVoice(shot) || generatedTake(shot)) && (
                      <label>
                        Line delivery
                        <select
                          value={shot.pace ?? ""}
                          onChange={(e) =>
                            patch({
                              pace: (e.target.value ||
                                undefined) as Shot["pace"],
                            })
                          }
                        >
                          <option value="">Automatic</option>
                          <option value="hesitant">
                            Hesitant · pause first
                          </option>
                          <option value="measured">Slow and measured</option>
                          <option value="quick">Quick reply</option>
                        </select>
                        <small>
                          Audition first. Choose “Voice just this line” to apply
                          a new take.
                        </small>
                      </label>
                    )}
                    {(shots.some(needsVoice) || shots.some(generatedTake)) && (
                      <VoiceChoice
                        key={[
                          index,
                          shot.line,
                          shot.speaker,
                          shot.seconds,
                          shot.mood,
                          shot.pace,
                        ].join("|")}
                        line={
                          shot.speaker !== "Text" && shot.line
                            ? shot
                            : undefined
                        }
                        cast={voiceCast}
                        setCast={setVoiceCast}
                        neural={neural}
                        choose={setNeural}
                      />
                    )}
                    {(shots.some(needsVoice) ||
                      (neural && shots.some(generatedTake))) && (
                      <div>
                        {(needsVoice(shot) ||
                          (neural && generatedTake(shot))) && (
                          <button onClick={() => dub(true)} disabled={saving}>
                            Voice just this line
                          </button>
                        )}
                        <button onClick={() => dub()} disabled={saving}>
                          {neural
                            ? "Revoice generated lines and fill gaps"
                            : "Voice missing lines"}
                        </button>
                      </div>
                    )}
                    <RecordLine
                      key={index}
                      seconds={shot.seconds}
                      start={stop}
                      save={(voice) => patch({ voice, sample: undefined })}
                    />
                    <label>
                      Replace voice
                      <input
                        key={index}
                        type="file"
                        accept="audio/*"
                        onChange={(e) => {
                          if (e.target.files?.[0])
                            patch({
                              sample: undefined,
                              voice: e.target.files[0],
                            });
                        }}
                      />
                    </label>
                    <button onClick={() => go("Dialogue")}>
                      Dialogue library
                    </button>
                    <div>
                      <button onClick={() => insert({ ...shot, sceneStart: false })}>Duplicate</button>
                      <button
                        disabled={shots.length === 1}
                        onClick={() =>
                          arrange(
                            removeShot(shots, index),
                            Math.min(index, shots.length - 2),
                          )
                        }
                      >
                        Delete
                      </button>
                      {[-1, 1].map((n) => (
                        <button
                          key={n}
                          disabled={!shots[index + n]}
                          onClick={() => {
                            arrange(moveShot(shots, index, index + n), index + n);
                          }}
                        >
                          {n < 0 ? "↑" : "↓"}
                        </button>
                      ))}
                    </div>
                    <div className="preset-save">
                      <label>
                        Preset name
                        <input
                          value={assetName}
                          maxLength={45}
                          placeholder={shot.mood + " · " + shot.camera}
                          onChange={(e) => setAssetName(e.target.value)}
                        />
                      </label>
                      <div className="card-actions">
                        <button
                          onClick={() =>
                            saveAsset(
                              "actions",
                              assetName || shot.mood + " · " + shot.camera,
                              shot,
                            )
                          }
                        >
                          Save action
                        </button>
                        <button
                          disabled={!shot.line}
                          onClick={() =>
                            saveAsset("dialogue", assetName || shot.line, shot)
                          }
                        >
                          Save dialogue
                        </button>
                      </div>
                    </div>
                  </>
                )}
                {inspector === "Theme" && (
                  <>
                    <h2>Environment</h2>
                    <ModelPicker
                      set
                      value={d.stage?.set}
                      library={[
                        ...films.map((x) => x.stage?.set),
                        ...themes.map((x) => x.set),
                      ].flatMap((a) => (a ? [a] : []))}
                      apply={(set) => change({ stage: { ...d.stage, set } })}
                    />
                    <label>
                      <input
                        style={{ width: "auto" }}
                        type="checkbox"
                        checked={f.glow !== false}
                        onChange={(e) => update({ glow: e.target.checked })}
                      />{" "}
                      Soft glow & vignette
                    </label>
                    <label>
                      Built-in set
                      <select
                        value={f.sky}
                        onChange={(e) =>
                          change({
                            film: { ...f, sky: e.target.value },
                            stage: { ...d.stage, set: undefined },
                          })
                        }
                      >
                        {places.map((p) => (
                          <option key={p} value={p}>
                            {placeLabel(p)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Preset name
                      <input
                        value={assetName}
                        onChange={(e) => setAssetName(e.target.value)}
                        maxLength={45}
                        placeholder={
                          d.stage?.set?.file.name ?? placeLabel(f.sky)
                        }
                      />
                    </label>
                    <button
                      onClick={() =>
                        saveTheme(
                          assetName ||
                            (d.stage?.set?.file.name ?? placeLabel(f.sky)),
                          f.sky,
                        )
                      }
                    >
                      Save theme
                    </button>{" "}
                    <button onClick={() => go("Themes")}>Browse themes</button>
                  </>
                )}
                {inspector === "Cast" && (
                  <>
                    <h2>Cast</h2>
                    <p>Solo shots use the right actor at night.</p>
                    {(["left", "right"] as const).map((slot, i) => (
                      <div key={slot}>
                        <b>
                          {f.names[i]} · {slot}
                        </b>
                        <ModelPicker
                          value={d.stage?.[slot]}
                          library={[d, ...films].flatMap((x) =>
                            [x.stage?.left, x.stage?.right].flatMap((a) =>
                              a ? [a] : [],
                            ),
                          )}
                          apply={(asset) =>
                            change({ stage: { ...d.stage, [slot]: asset } })
                          }
                        />
                      </div>
                    ))}
                    {d.cast.map((m, i) => (
                      <div key={i}>
                        <input
                          value={f.names[i]}
                          onChange={(e) =>
                            update({
                              names: f.names.map((n, j) =>
                                i === j ? e.target.value : n,
                              ),
                            })
                          }
                        />
                        {(["head", "face", "suit", "accent"] as const).map(
                          (k) => (
                            <input
                              key={k}
                              aria-label={k}
                              type="color"
                              value={m[k]}
                              onChange={(e) =>
                                change({
                                  cast: d.cast.map((a, j) =>
                                    i === j ? { ...a, [k]: e.target.value } : a,
                                  ),
                                })
                              }
                            />
                          ),
                        )}
                        <button
                          onClick={async () => {
                            if (await add(f.names[i], m))
                              M("Character saved ✓");
                          }}
                        >
                          Save character
                        </button>
                      </div>
                    ))}
                    <button onClick={() => go("Cast")}>Swap cast</button>
                  </>
                )}
                {inspector === "Audio" && (
                  <>
                    <h2>Sound mix</h2>
                    <button className="primary" disabled={saving || busy !== undefined}
                      onClick={() => void prepareSound(undefined, true)}>
                      Add music & voice missing lines
                    </button>
                    <p>Uses Kokoro and keeps your recordings and selected track. Shots may lengthen for natural speech. First use downloads the voice model.</p>
                    <details>
                      <summary>Studio soundtracks</summary>
                      {(Object.keys(scores) as Score[]).map(id =>
                        <button key={id} disabled={saving || busy !== undefined}
                          aria-pressed={d.song?.id === "studio-score-" + id}
                          onClick={() => void prepareSound(id)}>{scores[id]}</button>)}
                    </details>
                    <button onClick={() => go("Music")}>
                      {d.song?.name || "Choose music"}
                    </button>
                    {d.song && (
                      <button onClick={() => change({ song: undefined })}>
                        Remove
                      </button>
                    )}
                    <label>
                      Music {d.level}%
                      <input
                        type="range"
                        value={d.level}
                        onChange={(e) => change({ level: +e.target.value })}
                      />
                    </label>
                    <label>
                      Voice {f.volume}%
                      <input
                        type="range"
                        value={f.volume}
                        onChange={(e) => update({ volume: +e.target.value })}
                      />
                    </label>
                  </>
                )}
                {inspector === "Shot" && (
                  <details>
                    <summary>Import a script</summary>
                    <textarea
                      placeholder="Story idea or returned JSON"
                      value={brief}
                      onChange={(e) => J(e.target.value)}
                    />
                    <button
                      onClick={() =>
                        navigator.clipboard
                          .writeText(filmPrompt(brief))
                          .then(() =>
                            M("Paste into your AI chat, then bring back JSON."),
                          )
                          .catch(() => J(filmPrompt(brief)))
                      }
                    >
                      Copy AI prompt
                    </button>
                    <button
                      onClick={() => {
                        try {
                          const x = filmSchema.parse(JSON.parse(brief));
                          if (confirm("Replace current shots and title?")) {
                            change({
                              title: x.title,
                              film: { ...f, shots: x.shots },
                            });
                            H(0);
                          }
                        } catch {
                          M("Paste valid shot JSON, up to 60 seconds.");
                        }
                      }}
                    >
                      Import JSON
                    </button>
                  </details>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            {!ready && <p>Loading saved workspace…</p>}
            {tab === "Preview" && finished && (
              <div className="finished-film">
                <Finished blob={finished.blob} />
                <div>
                  <small>
                    {finished.item.series} · {total(finished.item.film.shots)}s
                  </small>
                  <h2>Ready to save</h2>
                  <button
                    className="primary"
                    onClick={() => download(finished.blob, finished.item.title)}
                  >
                    Download video
                  </button>
                  {finished.item.film.shots.some(s=>s.storyCut) && <button onClick={()=>void reviewCopy(finished.item)}>Download watermarked review copy</button>}
                  <button onClick={()=>fresh(finished.item.series)}>New video</button>
                  {finished.item.prompt && !finished.item.reference && <button onClick={()=>{
                    setIdeas(old=>({...old,[finished.item.series]:finished.item.prompt || ""}));
                    fresh(finished.item.series);
                  }}>Revise prompt</button>}
                  <details className="episode-tools">
                    <summary>Edit and export options</summary>
                  <Finish item={finished.item} video />
                  <button
                    onClick={() => open(finished.item, false, !finished.saved)}
                  >
                    Edit episode
                  </button>
                  <p>{finished.item.prompt}</p>
                  <Dialogue key={finished.item.id} film={finished.item.film} />
                  <small>
                    {
                      finished.item.film.shots.filter(
                        (s) => s.voice || s.sample !== undefined,
                      ).length
                    }{" "}
                    voice clips ·{" "}
                    {finished.item.song
                      ? "Music " + finished.item.level + "%"
                      : "No music"}
                  </small>
                  {finished.item.reference && (
                    <a
                      target="_blank"
                      rel="noopener noreferrer"
                      href={finished.item.reference}
                    >
                      View reference ↗
                    </a>
                  )}
                  </details>
                </div>
              </div>
            )}
            {tab === "Home" && (
              <>
                <div className="assetform new-episode"><Prompt
                          series={selectedSeries}
                          key={selectedSeries}
                          text={ideas[selectedSeries] ?? ""}
                          type={value=>setIdeas(old=>({...old,[selectedSeries]:value}))}
                          names={(previous ?? pilot).film.names}
                          disabled={!ready || saving}
                          accept={begin}
                        /></div>
                <div
                  className="hero"
                  style={{
                    backgroundImage:
                      "linear-gradient(90deg,#181426 4%,#181426ee 30%,transparent 86%),url(" +
                      cover +
                      ")",
                  }}
                >
                  <div>
                    <small>LAST ONLINE　 /　 ROOFTOP PILOT</small>
                    <h2>See You Tomorrow</h2>
                    <p>Mia & Eli · 18 shots · 43 seconds</p>
                    <div className="card-actions">
                      <button className="primary" onClick={() => open(pilot)}>
                        Remix pilot
                      </button>
                      <button
                        onClick={() => open({
                          ...pilot,
                          title: "She Came Back",
                          film: sheCameBack(),
                        })}
                      >
                        Ep. 2 · She Came Back · 30s
                      </button>
                      <button onClick={() => selectShow(pilot.series)}>
                        View series
                      </button>
                    </div>
                  </div>
                </div>
                {recent && (
                  <div className="resume">
                    <div>
                      <small>
                        {dirty ? "UNSAVED EPISODE" : "CONTINUE EDITING"}
                      </small>
                      <h2>{recent.title}</h2>
                      <p>
                        {recent.series} · {recent.film.shots.length} shots
                      </p>
                    </div>
                    <button onClick={() => (draft ? go("Edit") : open(recent))}>
                      Resume →
                    </button>
                  </div>
                )}
                <div className="section-title">
                  <h2>Library</h2>
                  <button className="text-button" onClick={() => go("All")}>
                    Browse all →
                  </button>
                </div>
                <div className="shelf">
                  {assetTabs.slice(1).map((t, i) => (
                    <button key={t} onClick={() => go(t)}>
                      <b>{assetLabels[t]}</b>
                      <span>
                        {
                          [
                            cast.length,
                            availableThemes.length,
                            availableActions.length,
                            dialogue.length +
                              pool.filter((x) => x.s.line).length,
                            songs.length,
                          ][i]
                        }
                      </span>
                    </button>
                  ))}
                </div>
                <div className="section-title">
                  <h2>Recent episodes</h2>
                  <button className="text-button" onClick={() => go("Series")}>
                    All series →
                  </button>
                </div>
                <div className="cards">
                  {films.slice(0, 6).map(card)}
                  {!films.length && (
                    <div className="empty">
                      <h3>Your first episode starts here</h3>
                      <p>Start from a blank timeline or remix the pilot.</p>
                      <button
                        className="primary"
                        disabled={!ready}
                        onClick={() => fresh()}
                      >
                        Create an episode
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
            {tab === "Series" && (
              <>
                <details className="assetform">
                  <summary>Restore a project backup</summary>
                  <p>
                    Choose a trusted .rob file from Editing files. Restoring
                    creates a copy and keeps your original.
                  </p>
                  <input
                    type="file"
                    aria-label="Restore ROB project"
                    accept=".rob"
                    disabled={saving}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void restoreProject(file);
                    }}
                  />
                </details>
                <form
                  className="assetform inline-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void addSeries();
                  }}
                >
                  <label>
                    New series name
                    <input
                      value={seriesName}
                      required
                      maxLength={65}
                      placeholder="e.g. Midnight Stories"
                      onChange={(e) => setSeriesName(e.target.value)}
                    />
                  </label>
                  <button
                    className="primary"
                    disabled={!ready || !seriesName.trim() || saving}
                  >
                    Create series
                  </button>
                </form>
                <div className="cards series-cards">
                  {names.map((n) => (
                    <article className="episode-card" key={n}>
                      <div
                        className="episode-thumb"
                        style={{
                          backgroundImage:
                            n === pilot.series
                              ? "linear-gradient(0deg,#10131db0,transparent),url(" +
                                cover +
                                ")"
                              : undefined,
                        }}
                      >
                        <small>SERIES</small>
                      </div>
                      <div className="episode-info">
                        <h3>{n}</h3>
                        <p>
                          {films.filter((f) => f.series === n).length} episodes
                          · {videos.filter((v) => v.series === n).length}{" "}
                          exports
                        </p>
                        <button
                          className="primary"
                          onClick={() => selectShow(n)}
                        >
                          Open series →
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
            {tab === "Episodes" && (
              <>
                <div className="section-title">
                  <button className="text-button" onClick={() => go("Series")}>
                    ← All series
                  </button>
                  <span>
                    {films.filter((f) => f.series === selectedSeries).length}{" "}
                    drafts · {showVideos.length} exports
                  </span>
                </div>
                <div className="section-title">
                  <h2>Episodes</h2>
                  <input
                    aria-label="Search episodes"
                    placeholder="Search episodes"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                </div>
                <div className="cards">
                  {episodes.map(card)}
                  {!episodes.length && (
                    <div className="empty">
                      <h3>No episodes {query ? "match this search" : "yet"}</h3>
                      <button
                        className="primary"
                        disabled={!ready}
                        onClick={() => fresh()}
                      >
                        Create episode
                      </button>
                    </div>
                  )}
                </div>
                {selectedSeries === pilot.series && !query && (
                  <div className="pilot-card">
                    <small>STUDIO TEMPLATE</small>
                    <h3>See You Tomorrow</h3>
                    <p>43 seconds · Mia & Eli · 18 shots</p>
                    <button onClick={() => open(pilot)}>Remix pilot →</button>
                  </div>
                )}
                <div className="section-title">
                  <h2>Finished videos</h2>
                </div>
                <div className="cards">
                  {showVideos
                    .filter((v) => match(v.title))
                    .map((v) => (
                      <VideoCard key={v.id} video={v} />
                    ))}
                  {!showVideos.length && (
                    <div className="empty">
                      Export an episode to see it here.
                    </div>
                  )}
                </div>
              </>
            )}
            {tab === "New episode" && (
              <>
                <form
                  className="assetform new-episode"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!guided) void begin();
                  }}
                >
                  {guided && (
                    <div>
                      {" "}
                      {linkMode ? (
                        <FromLink
                          names={(previous ?? pilot).film.names}
                          accept={begin}
                          disabled={!ready || saving}
                          key={selectedSeries}
                        />
                      ) : (
                        <Prompt advanced={advanced}
                          series={selectedSeries}
                          key={selectedSeries+String(advanced)}
                          text={ideas[selectedSeries] ?? ""}
                          type={value=>setIdeas(old=>({...old,[selectedSeries]:value}))}
                          names={(previous ?? pilot).film.names}
                          disabled={!ready || saving}
                          accept={begin}
                        />
                      )}
                    </div>
                  )}
                  {guided && !linkMode && <button className="text-button prompt-tools" type="button" aria-expanded={advanced} onClick={()=>setAdvanced(!advanced)}>{advanced?"Back to simple prompt":"More tools"}</button>}
                  {(advanced || !guided || linkMode) && <>
                  {guided && !linkMode && (
                    <TrendsPanel disabled={!ready || saving}
                      start={(plan, brief, edit) => void begin(plan, brief, undefined, edit ? "edit" : "video")} />
                  )}
                  {guided && !linkMode && (
                    <FormatPicker disabled={!ready || saving}
                      start={(plan, brief, edit) => void begin(plan, brief, undefined, edit ? "edit" : "video")} />
                  )}
                  <details
                    className="episode-tools"
                    key={String(guided) + String(linkMode)}
                    open={!guided || linkMode}
                  >
                    <summary>Import a video or build manually</summary>{" "}
                    <div className="source-options modes">
                      <button
                        type="button"
                        aria-pressed={guided && !linkMode}
                        onClick={() => {
                          link(false);
                          guide(true);
                        }}
                      >
                        <b>Write a story</b>
                        <span>Describe your idea. Get a finished video.</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={linkMode}
                        onClick={() => {
                          link(true);
                          guide(true);
                        }}
                      >
                        <b>From a link</b>
                        <span>Inspect YouTube footage or a local video.</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={!guided}
                        onClick={() => {
                          link(false);
                          guide(false);
                        }}
                      >
                        <b>Build manually</b>
                        <span>
                          Pick your cast, setting and scenes yourself.
                        </span>
                      </button>
                    </div>
                  </details>
                  </>}
                  {!guided && (
                    <>
                      {" "}
                      <label>
                        Series
                        <select
                          value={selectedSeries}
                          onChange={(e) => {
                            selectSeries(e.target.value);
                            setSource("blank");
                          }}
                        >
                          {names.map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Episode title {guided ? "(optional)" : ""}
                        <input
                          value={episodeName}
                          required={!guided}
                          maxLength={62}
                          onChange={(e) => setEpisodeName(e.target.value)}
                          placeholder="Give your story a title"
                        />
                      </label>
                    </>
                  )}
                  {!guided && (
                    <>
                      <div className="step-kicker">Choose a starting point</div>
                      <div className="source-options">
                        {(
                          [
                            [
                              "blank",
                              "Blank story",
                              "An empty two-shot timeline",
                            ],
                            [
                              "reuse",
                              "Reuse previous setup",
                              "Keep the cast, theme and music; start a new story",
                            ],
                            [
                              "pilot",
                              "Remix the pilot",
                              "Start with the See You Tomorrow storyboard",
                            ],
                          ] as const
                        ).map(([id, name, desc]) => (
                          <button
                            type="button"
                            key={id}
                            disabled={
                              id === "reuse" &&
                              !films.some((f) => f.series === selectedSeries)
                            }
                            aria-pressed={source === id}
                            onClick={() => setSource(id)}
                          >
                            <b>{name}</b>
                            <span>{desc}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  <div className="card-actions">
                    {(!guided || linkMode) && <button type="button" onClick={()=>fresh()}>Back to Create</button>}
                    {!guided && (
                      <button
                        className="primary"
                        disabled={!ready || !episodeName.trim() || saving}
                      >
                        Create & open editor →
                      </button>
                    )}
                  </div>
                </form>
              </>
            )}
            {library && (
              <>
                <div className="finder">
                  <input
                    type="search"
                    aria-label="Search assets"
                    placeholder="Search names, words, moods, camera angles…"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                  <select
                    aria-label="Filter library"
                    value={filter}
                    onChange={(e) => filterBy(e.target.value)}
                  >
                    <option value="Any">All sources</option>
                    <option value="Mine">My assets</option>
                    <option>Starred</option>
                    <option value="Voiced">Voice clips</option>
                  </select>
                  <select
                    aria-label="Sort assets"
                    value={order}
                    onChange={(e) => sortBy(e.target.value)}
                  >
                    <option>Best match</option>
                    <option>Newest</option>
                    <option value="Name">A–Z</option>
                  </select>
                </div>
                <div
                  className="library-tabs"
                  role="group"
                  aria-label="Asset categories"
                >
                  {assetTabs.map((t) => (
                    <button
                      key={t}
                      aria-pressed={tab === t}
                      onClick={() => go(t)}
                    >
                      {assetLabels[t]} ·{" "}
                      {t === "All"
                        ? results.length
                        : results.filter((r) => r.category === t).length}
                    </button>
                  ))}
                </div>
                {draft ? (
                  <div className="context-note">
                    Applying assets to <b>{d.title}</b>{" "}
                    <button className="text-button" onClick={() => go("Edit")}>
                      Return to editor →
                    </button>
                  </div>
                ) : (
                  <p>
                    Save your assets here, then open an episode to use them.
                  </p>
                )}
                <div className="section-title">
                  <h2>{assetLabels[tab]}</h2>
                  <small>
                    {shown.length} {shown.length === 1 ? "result" : "results"}
                  </small>
                </div>
                {["Cast", "Themes", "Actions"].includes(tab) && (
                  <details className="asset-create" key={tab}>
                    <summary>
                      ＋ New{" "}
                      {tab === "Cast"
                        ? "character"
                        : tab === "Themes"
                          ? "theme"
                          : "action"}
                    </summary>
                    {tab === "Cast" && <CharacterForm add={add} />}
                    {tab === "Themes" && <ThemeForm save={saveTheme} />}
                    {tab === "Actions" && (
                      <ActionForm save={(n, s) => saveAsset("actions", n, s)} />
                    )}
                  </details>
                )}
                {tab === "Music" && (
                  <div className="assetform">
                    <label>
                      Upload music you own or can use
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => upload(e.target.files?.[0])}
                      />
                    </label>
                    <p>Saved locally, available in every episode.</p>
                  </div>
                )}
                {tab === "Dialogue" && (
                  <p>
                    Save a dialogue line with its voice from the editor, or
                    reuse a line from any saved episode.
                  </p>
                )}
                <div className="cards">
                  {shown.map((entry) => (
                    <div className="indexed" key={entry.id}>
                      <div className="tagrow">
                        <small>
                          {assetLabels[entry.category]} ·{" "}
                          {entry.owned ? "Saved" : "Studio"}
                        </small>
                        <button
                          aria-label={"Favourite " + entry.name}
                          aria-pressed={stars.includes(entry.id)}
                          onClick={() => star(entry.id)}
                        >
                          {stars.includes(entry.id) ? "★" : "☆"}
                        </button>
                      </div>
                      {entry.view()}
                    </div>
                  ))}
                  {!shown.length && (
                    <div className="empty">
                      <h3>No matches here</h3>
                      <button
                        onClick={() => {
                          T("All");
                          Q("");
                          filterBy("Any");
                        }}
                      >
                        Show all assets
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
            {tab === "Videos" && (
              <>
                <div className="section-title">
                  <h2>All exports</h2>
                  <input
                    aria-label="Search videos"
                    placeholder="Search by episode or series"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                </div>
                <div className="cards">
                  {visibleVideos.map((v) => (
                    <VideoCard key={v.id} video={v} />
                  ))}
                  {!visibleVideos.length && (
                    <div className="empty">
                      No exports {query ? "match this search" : "yet"}. Your
                      finished videos will appear here.
                    </div>
                  )}
                </div>
              </>
            )}
            <p className="storage-note">
              Your drafts, assets and videos are stored in this browser.
              Download finished videos before clearing site data.
            </p>
          </>
        )}
      </section>
    </div>
  );
}

