// Orthographic projection of the mirror tiles, shaded once without a render loop.
export function Mirror() {
  const tiles = [];
  const point = (u: number, v: number) => {
    const a = (u * Math.PI) / 14,
      b = (v * Math.PI) / 14;
    return (
      (100 + 88 * Math.cos(b) * Math.sin(a)).toFixed(1) +
      "," +
      (
        100 +
        88 * (Math.sin(b) * 0.96 + Math.cos(a) * Math.cos(b) * 0.28)
      ).toFixed(1)
    );
  };
  for (let y = -7; y < 7; y++)
    for (let x = -7; x < 7; x++) {
      const shine = Math.cos(x * 76 + y * 93 + x * y * 19);
      const hue = x > 2 ? 318 + y * 3 : x < -2 ? 191 - y * 4 : 261 + y * 3;
      const lum =
        36 -
        3 * y +
        18 * shine +
        36 * Math.exp(-((x + 3) ** 2 + (y + 3) ** 2) / 7);
      tiles.push(
        <polygon
          key={x + ":" + y}
          fill={`hsl(${hue} 90% ${lum}%)`}
          points={[
            point(x, y),
            point(x + 1, y),
            point(x + 1, y + 1),
            point(x, y + 1),
          ].join(" ")}
        />,
      );
    }
  return (
    <svg className="mirror" viewBox="-30 -15 260 230" aria-hidden="true">
      <defs>
        <radialGradient id="rim" cx=".42" cy=".32" r=".69">
          <stop stopColor="#fff" stopOpacity=".05" />
          <stop offset=".78" stopColor="#150644" stopOpacity=".24" />
          <stop offset="1" stopColor="#fa9fff" stopOpacity=".72" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="88" fill="#32155a" />
      <g stroke="#1a1048" strokeWidth="1.45" transform="rotate(-18 100 100)">
        {tiles}
      </g>
      <circle
        cx="100"
        cy="100"
        r="88"
        fill="url(#rim)"
        stroke="#ddc1ff"
        strokeWidth="1.2"
      />
      {[
        [52, 64, 1.6],
        [175, 116, 1.1],
        [198, 28, 0.72],
        [6, 155, 0.6],
        [120, 178, 0.7],
      ].map(([x, y, k]) => (
        <path
          className="glint"
          key={x}
          transform={`translate(${x} ${y}) scale(${k})`}
          fill="white"
          d="M0 -22Q1 -1 19 0Q1 1 0 22Q-1 1 -19 0Q-1 -1 0 -22"
        />
      ))}
    </svg>
  );
}
