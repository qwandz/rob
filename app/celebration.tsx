"use client";
import { useEffect } from "react";
import { Bot } from "./mirror";
export type Win = { title: string; detail: string };
export function Celebration({ win, close }: { win: Win; close: () => void }) {
  useEffect(() => {
    const timer = setTimeout(close, 1850);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", key);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", key);
    };
  }, [win, close]);
  return (
    <div className="victory" role="status" onClick={close}>
      <div className="rays" />
      <div className="burst">
        <Bot />
        <strong>{win.title}</strong>
        <span>{win.detail}</span>
      </div>
    </div>
  );
}
