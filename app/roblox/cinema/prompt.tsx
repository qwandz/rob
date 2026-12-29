import { SceneBoard, restoreScenario } from "./scene-board";
import { scenarios, assemble, type Scenario } from "./scenarios";
import { gamePlan, stagePrompt } from "./prompt-direction";
import { levels } from "./worlds";
import { perform, missedCall, reunion } from "./performance";
import { directorPrompt, parseProduction } from "./production";
import {LiveSketch} from "./live-sketch";
import {blockStyle,illustrate} from "./illustrated";
import { useMemo, useEffect, useState } from "react";
import { story, quiet } from "./story";
import { direct, writeEpisode, browserWriter } from "./director";
import { PromptLimit, type Outline } from "./outline";
import { MAX_SHOTS, filmSchema } from "./script";
export function Prompt({
  text, type, series, advanced=false,
  names,
  accept,
  disabled,
}: {
  advanced?: boolean;
  series: string;
  text: string;
  type: (value:string)=>void;
  names: string[];
  accept: (plan: Outline, text: string) => Promise<void>;
  disabled: boolean;
}) {
  const [board,setBoard]=useState<Scenario>();

  const [mode, setMode] = useState("auto"),
    [available, availability] = useState(""),
    [writing, setWriting] = useState(false),
    [enabled, enable] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [gpu, setGpu] = useState(false),
    [progress, report] = useState(""),
    [job, setJob] = useState<AbortController>();
  useEffect(() => {
    setGpu("gpu" in navigator);
    browserWriter()
      ?.availability()
      .then(availability)
      .catch(() => {});
    fetch("/api/direct")
      .then((r) => r.json())
      .then((r) => enable(r.enabled === true))
      .catch(() => {});
  }, []);
  const [raw, paste] = useState(""),
    [manual, show] = useState(false),
    [copied, mark] = useState(false);
  let imported: Outline | undefined,
    problem = "";
  if (mode === "director" && raw.trim())
    try {
      imported = parseProduction(raw);
    } catch (e) {
      problem = e instanceof Error ? e.message : "Invalid plan";
    }
  const [selectedPreset,setPreset]=useState(false);
  const original=mode==="auto"&&!blockStyle(text)&&!selectedPreset;
  const sketch=useMemo(()=>{
    if(!original||!text.trim())return;
    try {return illustrate(text.trim(),names)}
    catch(e){return e instanceof PromptLimit?e.message:"Try a shorter description."}
  },[original,text,names]);
  const base=!original && mode==="auto" ? scenarios.find(s=>s.title.toLowerCase()===text.trim().toLowerCase()) : undefined;
  const chosen=base ? (board?.title===base.title ? board : restoreScenario(base,series)) : undefined;
  const request = directorPrompt(text, names);
  function change(value: string, preset=false) {
    setPreset(preset);
    type(value.slice(0,1200));
    mark(false);

    fail("");
  }
  function pick(name: string) {
    const [head,...rest] = text.split("\n");
    const body = levels.some(l=>l.name===head) ? rest.join("\n") : text;
    const next = head===name ? body : name + (body ? "\n"+body : "");
    if(next.length>1200){fail("Shorten your idea before adding a world.");return;}
    change(next,true);
  }
  async function generate() {
    if (busy || disabled || (mode !== "director" && !text.trim())) return;
    const submit = (plan:Outline) => accept(mode==="auto"?stagePrompt(plan,text):plan,text.trim());
    const ai = mode === "cloud";
    fail("");
    wait(true);
    try {
      if(original){
        if(!sketch||typeof sketch==="string")return;
        await accept(sketch,text.trim())
        return
      }
      if (chosen) {
        const selection=chosen;
        change(selection.title,true);
        await accept(assemble(selection),selection.title);
        return;
      }
      if (mode === "director") {
        if (imported) await accept(imported, text.trim() || imported.title);
        return;
      }
      if (mode === "web") {
        const ctrl = new AbortController();
        setJob(ctrl);
        report("Loading writer…");
        try {
          const plan = await (
            await import("./web-writer")
          ).webWriter(text.trim(), names, report, ctrl.signal);
          ctrl.signal.throwIfAborted();
          setJob(undefined);
          if (
            !quiet.test(text) &&
            !plan.shots.some((s) => s.line && s.speaker !== "Text")
          )
            throw Error();
          await accept(plan, text.trim());
        } catch {
          if (!ctrl.signal.aborted)
            fail(
              "Local AI could not finish a valid voiced script. Try Auto or a shorter brief.",
            );
        } finally {
          setJob(undefined);
        }
        return;
      }
      if (!ai) {
        const game = mode === "auto" && gamePlan(text, names);
        if(game) return await submit(game);
        const episode = mode === "auto" && !quiet.test(text) &&
          (missedCall(text.trim(), names) ?? reunion(text.trim(), names));
        if (episode) {
          await submit(episode);
          return;
        }
        const writer = browserWriter();
        const exact =
          /^\s*\[(School|Forest|Sunset|Midnight)\]\s*$/im.test(text) ||
          /["“]|^\s*[^:\n]+:/m.test(text);
        if (
          writer &&
          (mode === "device" ||
            (mode === "auto" && available === "available" && !exact))
        ) {
          setWriting(true);
          let plan: Outline;
          try {
            plan = await writeEpisode(
              writer,
              text.trim(),
              names,
              AbortSignal.timeout(120000),
            );
          } catch {
            if (mode === "auto") plan = story(text.trim(), names);
            else {
              fail(
                "On-device writing failed. Choose Local directions to stage your beats directly.",
              );
              return;
            }
          }
          setWriting(false);
          await submit(mode === "auto" ? perform(plan, text) : plan);
          return;
        }
        await submit(
          mode === "auto" ? perform(story(text.trim(), names), text) : direct(text.trim(), names),
        );
        return;
      }
      const response = await fetch("/api/direct", {
        method: "POST",
        headers: { "content-type": "application/json", "x-rob-direct": "1" },
        body: JSON.stringify({
          task: "film",
          text:
            "Left actor: " +
            names[0] +
            ". Right actor: " +
            names[1] +
            ". " +
            text,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        fail(data.error || "Try local planning.");
        return;
      }
      await accept(filmSchema.parse(data), text.trim());
    } catch (error) {
      fail(
        error instanceof PromptLimit
          ? error.message
          : ai
            ? "Could not generate a valid storyboard. Try local planning."
            : "Could not create the episode. Check the cast and try one action per sentence.",
      );
    } finally {
      setWriting(false);
      wait(false);
    }
  }
  return (
    <div className="briefbox">
      {advanced && mode==="auto" && <div className="story-picks">
        {scenarios.map((s,i)=><button type="button" key={s.title} disabled={busy}
          aria-pressed={chosen?.title===s.title} onClick={()=>{
            if(text.trim() && !chosen && !levels.some(l=>l.name===text) && !confirm("Replace the current idea with this story?")) return;
            change(s.title,true); setBoard(restoreScenario(s,series));
          }}><b>{s.title}</b><span>{s.hook}</span></button>)}
      </div>}
      {chosen ? <>
        <SceneBoard key={chosen.title} initial={chosen} series={series} names={names} disabled={busy} change={setBoard}/>
        <button type="button" disabled={busy} onClick={()=>change("")}>Write a different idea</button>
      </> : <label>
        What happens in your video?
        <textarea
          rows={5}
          onKeyDown={e=>{if(e.key==="Enter" && (e.ctrlKey||e.metaKey)){e.preventDefault();void generate()}}}
          disabled={busy}
          maxLength={1200}
          value={text}
          onChange={(e) => change(e.target.value)}
          placeholder="A starfighter chases through a neon city, then banks over a canyon, then boosts into space."
        />
      </label>}
      {advanced && mode==="auto" && !chosen && <div className="idea-picks">
        {Object.entries({"Gem Rush":"Gem Rush","Lava Rush":"Lava Rush","Sky Sprint":"Obby race","Hatch Plaza":"Pet hatch","Room Zero":"Escape"}).map(([name,label])=>(
          <button key={name} type="button" disabled={busy} aria-pressed={text.split("\n")[0]===name}
            onClick={()=>pick(name)}>{label}</button>
        ))}
      </div>}
      {original && !busy && (typeof sketch==="string"?<p role="status">{sketch}</p>:sketch?<LiveSketch plan={sketch}/>:<small>Try a starfighter, fox, rabbit, cat, robot, whale, rocket or people. Ask for Roblox style to use the block characters.</small>)}
      {!original && !advanced && <small>Roblox style · block characters</small>}
      <button
        className="primary"
        type="button"
        disabled={
          disabled || busy || typeof sketch==="string" || (mode === "director" ? !imported : !text.trim())
        }
        onClick={() => generate()}
      >
        {writing
          ? "Writing episode…"
          : busy
            ? "Creating video…"
            : "Create video →"}
      </button>
      {error && <p role="alert">{error}</p>}
      {chosen ? <small>Clean client export · Full HD · captions and effects · no music or watermark</small> : mode==="auto" && <small>{original?'Put spoken lines in quotes. Leave them out for a visual story.':'Voices, captions and music are automatic.'}</small>}
      {advanced && mode === "auto" && !chosen && (
        <details className="episode-tools">
          <summary>Browse all {levels.length} game worlds</summary>
          <p>Tap a world to set the first line. Add your script below it or leave it to play the challenge.</p>
          <div className="source-options">
            {levels.map(level => (
              <button key={level.id} type="button" disabled={busy} onClick={e=>{
                pick(level.name);
                const panel=e.currentTarget.closest("details");
                if(panel) panel.open=false;
                e.currentTarget.closest("form")?.querySelector("textarea")?.scrollIntoView({block:"center"});
              }}>
                <b>{level.name}</b><span>{level.goal}</span>
              </button>
            ))}
          </div>
        </details>
      )}
      {job && (
        <div role="status">
          {progress}
          <button type="button" onClick={() => job.abort()}>
            Cancel writer
          </button>
        </div>
      )}

      {advanced && <details className="episode-tools">
        <summary>
          {mode === "auto" ? "Writing tools" : "Writing tools · " + mode}
        </summary>
        <label>
          Direction
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            disabled={busy}
          >
            <option value="auto">Auto · free on this device</option>
            {gpu && <option value="web">Qwen · WebGPU · large download</option>}
            <option value="director">ChatGPT · import a director plan</option>
            <option value="local">Local directions · follow my beats</option>
            {["available", "downloadable", "downloading"].includes(
              available,
            ) && (
              <option value="device">
                Browser AI {available !== "available" ? "· large download" : ""}
              </option>
            )}
            {enabled && (
              <option value="cloud">Gemini · paid API usage possible</option>
            )}
          </select>
        </label>
        {mode === "director" ? (
          <div>
            <p>
              Write your idea above. Copy the brief into ChatGPT, then paste the
              reply here. The brief includes your idea, cast names and
              formatting instructions. No automatic account connection.
            </p>
            <button
              type="button"
              disabled={!text.trim() || busy}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(request);
                  mark(true);
                } catch {
                  show(true);
                }
              }}
            >
              {copied ? "Brief copied ✓" : "Copy director brief"}
            </button>
            {manual && (
              <textarea
                aria-label="Director brief"
                readOnly
                onFocus={(e) => e.target.select()}
                value={request}
              />
            )}
            <label>
              ChatGPT reply
              <textarea
                value={raw}
                maxLength={48000}
                placeholder="Paste the episode JSON here"
                disabled={busy}
                onChange={(e) => {
                  paste(e.target.value);
                  fail("");
                }}
              />
            </label>
            {problem && <p role="alert">{problem}</p>}
            {imported && (
              <details open>
                <summary>
                  {imported.title} · {imported.shots.length} shots ·{" "}
                  {Number(
                    imported.shots
                      .reduce((t, s) => t + s.seconds, 0)
                      .toFixed(2),
                  )}
                  s
                </summary>
                <p>
                  {(imported.design?.names ?? names).join(" & ")}
                  {imported.design ? " · New cast for this episode" : ""}
                </p>
                <ol>
                  {imported.shots.map((s, i) => (
                    <li key={i}>
                      {s.place} ·{" "}
                      {
                        (imported?.design?.names ?? names)[
                          s.blocking?.actor ?? 0
                        ]
                      }{" "}
                      · {s.blocking?.action} {s.blocking?.prop}{" "}
                      {s.line && (
                        <strong>
                          {s.speaker === "Text"
                            ? "Caption"
                            : (imported?.design?.names ?? names)[
                                Number(s.speaker === "Right")
                              ]}{" "}
                          — {s.line}
                        </strong>
                      )}
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </div>
        ) : (
          <p>
            {mode === "web"
              ? "Create video downloads around 1 GB on first use. Needs a capable GPU and several GB of free memory. Writing runs locally."
              : mode === "auto" && available !== "available"
                ? "Offline story beats for mysteries, escapes, school, love and loss. Use Local directions for an exact sequence."
                : mode === "cloud"
                  ? "Sends this brief and cast names to Gemini."
                  : mode === "device" ||
                      (mode === "auto" && available === "available")
                    ? "On-device writing expands ideas into dialogue and action. Auto preserves scripted lines."
                    : "Local directions follow your cast and locations. Try finding a key, passing a letter or dropping a phone. Unrecognised events stay captioned."}
          </p>
        )}
        {(mode === "local" || mode === "auto") && (
          <details>
            <summary>Change locations during an episode</summary>
            <p>
              Put [School], [Forest], [Sunset] or [Midnight] on its own line.
              Each location stays until the next heading.
            </p>
            <pre style={{ whiteSpace: "pre-wrap" }}>{`[School]
${names[0]} finds a letter.
${names[0]} whispers, “You kept it?”
[Forest]
${names[1]} nods.
${names[1]} says, “Every word.”`}</pre>
          </details>
        )}
        <details>
          <summary>Prompt tips</summary>
          <p>
            Up to {MAX_SHOTS} shots and 60 seconds. Write one beat per sentence.
            Name the actor or say “both”. Include a duration or put exact lines
            in double quotes. For a script, use one line per speaker starting
            with their name and a colon.
          </p>
        </details>
      </details>}
    </div>
  );
}
export function Finished({ blob }: { blob: Blob }) {
  const [url, set] = useState("");
  const [muted, markMuted] = useState(false);
  useEffect(() => {
    const src = URL.createObjectURL(blob);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [blob]);
  return url ? (
    <div className="watch-player">
      <video
        onVolumeChange={(e) => markMuted(e.currentTarget.muted)}
        src={url}
        playsInline
        controls
        onPlay={(e) => markMuted(e.currentTarget.muted)}
        onLoadedData={(e) => {
          const v = e.currentTarget;
          v.play().catch(() => {
            markMuted(true);
          });
        }}
      />
      {muted && (
        <button
          type="button"
          onClick={(e) => {
            const video =
              e.currentTarget.parentElement!.querySelector("video")!;
            video.muted = false;
            void video.play().catch(() => {});
          }}
        >
          Play with sound
        </button>
      )}
    </div>
  ) : null;
}
