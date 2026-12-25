"use client";
import { Bot, ArcadeTitle } from "./mirror";
import { useRef } from "react";
import { Lights } from "./lights";
const links = [
  [
    "Create character",
    "M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21v-2a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v2",
  ],
  ["Create theme", "M3 5h18v14H3zM3 17l6-7 6 7m-2-2 3-3 5 5M16 8h1"],
  ["Add action", "M14 2 4 14h7l-1 8 10-13h-7z"],
  ["Story library", "M3 4h4v16H3zM10 4h3v16h-3zM16 5l3-1 3 15-3 1z"],
  [
    "Characters",
    "M3 20v-2q0-5 6-5t6 5v2M6 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 4q6 3 0 6M17 13q5 1 4 7",
  ],
  ["Themes", "M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"],
  [
    "Quick adventure",
    "M9 3 7 9l-5 2 5 2 2 7 2-7 6-2-6-2zM18 2v5m-2.5-2.5h5M18 15v6m-3-3h6",
  ],
  ["Thumbnail grid", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
];
function Icon({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={d} />
    </svg>
  );
}
export function Sidebar({
  active,
  busy,
  go,
  counts,
}: {
  active: number;
  busy: boolean;
  go: (i: number) => void;
  counts: number[];
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const brand = (
    <strong aria-label="ROB" className="wordmark">
      <Bot />
      <ArcadeTitle label="ROB" />
    </strong>
  );
  const menu = (
    <>
      {!busy && (
        <section>
          <a href="/roblox" style={{ color: "#ffeb36" }}>
            <Icon d="M5 2l17 3-3 17L2 19zM11 9l4 1-1 4-4-1z" />
            ROBLOX
          </a>
        </section>
      )}
      {["Create", "Library", "Tools"].map((group, j) => (
        <section key={group}>
          <h2>{group}</h2>
          {links.slice(j * 3, j * 3 + 3).map(([label, path], k) => {
            const i = j * 3 + k;
            return i > 5 && !busy ? (
              <a key={label} href={i === 6 ? "/quick" : "/tools"}>
                <Icon d={path} />
                {label}
              </a>
            ) : (
              <button
                key={label}
                disabled={busy}
                aria-current={active === i ? "page" : undefined}
                onClick={() => {
                  drawer.current?.close();
                  go(i);
                }}
              >
                <Icon d={path} />
                {label}
                {j === 1 && <span>{counts[k]}</span>}
              </button>
            );
          })}
        </section>
      ))}
    </>
  );
  return (
    <>
      <aside className="rail">
        {brand}
        {menu}
      </aside>
      <div className="mobilebar">
        <button
          aria-label="Open menu"
          onClick={() => drawer.current?.showModal()}
        >
          <Icon d="M3 6h18M3 12h18M3 18h18" />
        </button>
        {brand}
      </div>
      <div className="lightDock">
        <Lights />
      </div>
      <dialog
        ref={drawer}
        className="rail drawer"
        onClick={(e) => {
          if (
            e.target === drawer.current &&
            e.clientX > e.currentTarget.offsetWidth
          )
            drawer.current.close();
        }}
      >
        <button aria-label="Close menu" onClick={() => drawer.current?.close()}>
          Close ×
        </button>
        {menu}
      </dialog>
    </>
  );
}
