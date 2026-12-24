"use client";
import { useEffect, useState } from "react";
export function Lights() {
  const [on, toggle] = useState(true);
  useEffect(() => {
    try {
      toggle(localStorage.getItem("rob-lights") !== "off");
    } catch {}
  }, []);
  return (
    <button
      className="lights"
      aria-label="Studio lights"
      aria-pressed={on}
      onClick={() => {
        toggle(!on);
        try {
          localStorage.setItem("rob-lights", on ? "off" : "on");
        } catch {}
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path d="M10 3Q10 11 2 12Q10 12 10 21Q11 12 19 12Q11 11 10 3Z" />
        <path d="M19 1V8M15.5 4.5H22.5M19 16V22M16 19H22" />
      </svg>
      Lights {on ? "on" : "off"}
    </button>
  );
}
