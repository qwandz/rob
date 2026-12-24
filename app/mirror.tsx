// Chunky hand-lettered arcade titles. Text remains in the accessibility tree.
const letters: Record<string, string> = {
  A: "M0 16L3 0H12L15 16H9L8.6 13H6L5.5 16ZM6 9H9L7.5 3Z",
  B: "M0 0H10Q16 0 14 6L12 8Q16 9 14 14L12 16H0ZM6 4V7H9V4ZM6 10V13H9V10Z",
  C: "M14 0V5H6V11H14V16H3L0 13V3L3 0Z",
  D: "M0 0H11L15 4V12L11 16H0ZM6 5V11H9V5Z",
  E: "M0 0H14V4.5H6V6H12V10H6V11.5H14V16H0Z",
  H: "M0 0H6V6H9V0H15V16H9V10H6V16H0Z",
  I: "M0 0H7V16H0Z",
  L: "M0 0H6V11H14V16H0Z",
  M: "M0 16V0H6L9 6L12 0H18V16H13V8L10 14H8L5 8V16Z",
  N: "M0 16V0H6L10 8V0H15V16H9L5 8V16Z",
  O: "M3 0H12L15 3V13L12 16H3L0 13V3ZM6 5V11H9V5Z",
  R: "M0 0H12L15 3V8L12 10L16 16H9L6 11V16H0ZM6 4V7H9V4Z",
  S: "M3 0H14V4.5H6V6H12L15 9V13L12 16H0V11.5H9V10H3L0 7V3Z",
  T: "M0 0H15V5H10.5V16H4.5V5H0Z",
  Y: "M0 0H6L8 6L10 0H16L11 11V16H5V11Z",
};
export function ArcadeTitle({ label }: { label: string }) {
  let x = 0,
    second = false;
  const paths = Array.from(label.toUpperCase()).map((key, i) => {
    const left = x;
    x += key === " " ? 7 : key === "I" ? 8 : key === "M" ? 19 : 16;
    if (key === " ") second = true;
    return (
      <path
        key={i}
        transform={`translate(${left},0)`}
        d={letters[key]}
        fill={second ? "#fff13f" : "#fffdf4"}
        fillRule="evenodd"
      />
    );
  });
  return (
    <svg
      aria-hidden="true"
      className="arcadeTitle"
      viewBox={`-5 -3 ${x + 12} 27`}
    >
      <g transform="translate(3,0) skewX(-9)" strokeLinejoin="round">
        <g transform="translate(0,3)" stroke="#07091b" strokeWidth="4">
          {paths}
        </g>
        <g transform="translate(0,2)" stroke="#ff378c" strokeWidth="2">
          {paths}
        </g>
        <g stroke="#07091b" strokeWidth="1.6" paintOrder="stroke">
          {paths}
        </g>
      </g>
    </svg>
  );
}
export function Bot() {
  return (
    <svg
      aria-hidden="true"
      className="bot"
      viewBox="0 0 200 140"
      fill="none"
      stroke="#080b24"
      strokeWidth="5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g transform="rotate(9 100 70)">
        <path fill="#ffe72f" d="M45 73L32 15L83 41M118 41L169 15L156 72" />
        <path fill="#ff4798" d="M45 34L55 60L71 47ZM155 34L145 60L129 47Z" />
        <rect x="27" y="58" width="146" height="38" rx="12" fill="#ff428d" />
        <rect x="39" y="36" width="122" height="81" rx="33" fill="#ffdf31" />
        <rect x="50" y="49" width="100" height="55" rx="23" fill="#101831" />
        <path stroke="#fff8cb" strokeWidth="4" d="M63 44H96" />
        <path
          d="M72 71V80M122 69L132 77L122 82"
          stroke="#b4ff42"
          strokeWidth="8"
        />
        <path stroke="#fff" d="M91 83Q99 93 107 83" strokeWidth="4" />
        <path d="M64 88h10m49 0h10" stroke="#ff589e" strokeWidth="4" />
        <path d="M95 35L91 21" />
        <circle cx="90" cy="15" r="9" fill="#ff488f" />
        <path
          d="M54 119l-4-11q-4-10 6-9l6 7 1-10q7-9 11 1l2 14q13 4 4 16l-10 7q-19 4-20-11Z"
          fill="#fff"
        />
        <path d="M126 116q5-12 15-3 17-8 18 6t-27 14q-12-2-6-17Z" fill="#fff" />
      </g>
      <path
        d="M5 39l16 8M12 20l14 15M176 94l17-6"
        stroke="#fff49e"
        strokeWidth="5"
      />
    </svg>
  );
}
export function Skyline() {
  return (
    <svg className="skyline" viewBox="0 0 480 156" aria-hidden="true">
      <circle cx="294" cy="90" r="77" fill="#ff4b90" />
      {[44, 58, 72, 86, 100].map((y, i) => (
        <rect key={y} x="214" y={y} width="160" height={i + 1} fill="#142250" />
      ))}
      {Array.from({ length: 19 }, (_, i) => {
        const h = 28 + ((i * 49) % 83);
        return (
          <g key={i} transform={`translate(${i * 26} ${156 - h})`}>
            <path d="M12 0v-17" stroke="#ff6298" strokeWidth="2" />
            <rect
              width="26"
              height={h}
              fill={i % 2 ? "#101437" : "#23377d"}
              stroke="#060a22"
              strokeWidth="2"
            />
            <path
              stroke={i % 3 ? "#ff569e" : "#fff348"}
              strokeWidth="3"
              strokeDasharray="4 3"
              d="M5 10H23M5 17H23M5 24H23"
            />
          </g>
        );
      })}
    </svg>
  );
}
