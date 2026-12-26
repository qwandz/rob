import { useEffect, useRef, useState } from "react";
export function RecordLine({
  save,
  seconds = 3,
  start,
}: {
  save: (file: File) => void;
  seconds?: number;
  start: () => void;
}) {
  const [state, set] = useState("Record");
  const ref = useRef<MediaRecorder | null>(null);
  const active = useRef(false);
  function release() {
    ref.current?.stream.getTracks().forEach((t) => t.stop());
    ref.current = null;
  }
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      release();
    };
  }, []);
  async function begin() {
    if (ref.current) {
      if (ref.current.state === "recording") ref.current.stop();
      return;
    }
    let stream: MediaStream | undefined;
    try {
      start();
      set("Connecting…");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = (ref.current = new MediaRecorder(stream));
      const parts: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      r.onstop = () => {
        if (!active.current || ref.current !== r) return;
        release();
        set(parts.length ? "Record again" : "Retry recording");
        if (parts.length)
          save(
            new File(
              parts,
              "My take." + (r.mimeType.includes("mp4") ? "m4a" : "webm"),
              { type: r.mimeType },
            ),
          );
      };
      r.start();
      set("Stop recording");
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, seconds * 1000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      release();
      set("Mic unavailable · retry");
    }
  }
  return (
    <button type="button" disabled={state === "Connecting…"} onClick={begin}>
      {state}
    </button>
  );
}
