"use client";
import { useEffect, useRef, useState } from "react";
import { isRescue } from "./episode";
import { board } from "./planner";
import type { Plan } from "./bundle";
export function Preview({
  plan,
  close,
  flyingCap,
}: {
  flyingCap: boolean;
  plan: Plan;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [result, done] = useState<{ url: string; ext: string }>();
  const [progress, show] = useState(0);
  const [error, warn] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const el = dialog.current!;
    el.showModal();
    let url = "";
    async function make() {
      const parsed = board.safeParse(plan);
      if (!parsed.success)
        return warn(
          "Complete the title and all scene fields before rendering.",
        );
      try {
        const { render } = await import("./render");
        const file = await render(
          parsed.data,
          controller.signal,
          show,
          flyingCap,
        );
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(file.blob);
        done({ url, ext: file.ext });
      } catch {
        if (!controller.signal.aborted)
          warn(
            "Render failed. Use a recent desktop browser with WebGL 2, WebCodecs and hardware acceleration enabled.",
          );
      }
    }
    void make();
    return () => {
      controller.abort();
      el.close();
      if (url) URL.revokeObjectURL(url);
    };
  }, [plan, flyingCap]);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="m-auto max-w-md rounded-xl bg-slate-900 p-6 text-white backdrop:bg-black/80"
    >
      <small>LOCAL PREVIEW　 /　 #{plan.card}</small>
      <h2>
        {plan.night
          ? "Adventure"
          : flyingCap
            ? "Flying cap"
            : isRescue(plan)
              ? "Sky Rescue"
              : "Courier test"}{" "}
        · {plan.night ? 40 : 30} seconds
      </h2>
      <p>Press play to hear the soundtrack. Dialogue is captioned only.</p>
      {error ? (
        <p role="alert">{error}</p>
      ) : result ? (
        <video
          className="mx-auto max-h-[55vh]"
          controls

          playsInline
          src={result.url}
        />
      ) : (
        <div role="status">
          Rendering {progress}%
          <progress className="w-full" max="100" value={progress} />
        </div>
      )}
      <div className="bar">
        <button onClick={close}>{result || error ? "Close" : "Cancel"}</button>
        {result && (
          <a
            className="btn"
            href={result.url}
            download={"rob-draft-" + plan.card + "." + result.ext}
          >
            Download {result.ext.toUpperCase()}
          </a>
        )}
      </div>
    </dialog>
  );
}
