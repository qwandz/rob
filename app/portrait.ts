import * as T from "three";
// Build a shallow relief with a solid rim following the alpha silhouette.
// The front and back retain the original pixels and aspect ratio.
export function portrait(
  parent: T.Group,
  image: HTMLImageElement,
  size: number,
  y: number,
  disposals: (() => void)[],
) {
  parent.children.forEach((part) => (part.visible = false));
  const ratio = image.naturalWidth / image.naturalHeight,
    w = size * Math.min(1, ratio),
    h = size * Math.min(1, 1 / ratio);
  const root = new T.Group();
  root.position.y = y;
  parent.add(root);
  const map = new T.Texture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  const face = new T.MeshBasicMaterial({ map, alphaTest: 0.15 });
  const plane = new T.PlaneGeometry(w, h);
  const depth = size * 0.14;
  for (const side of [-1, 1]) {
    const m = new T.Mesh(plane, face);
    m.position.z = (side * depth) / 2;
    m.rotation.y = side === 1 ? 0 : Math.PI;
    root.add(m);
  }
  const canvas = document.createElement("canvas");
  const n = 64;
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0, n, n);
  const data = ctx.getImageData(0, 0, n, n).data;
  const opaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < n && y < n && data[(y * n + x) * 4 + 3] > 38;
  const sides: number[] = [];
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++) {
      if (!opaque(col, row)) continue;
      const x = (col / n - 0.5) * w,
        y = (0.5 - row / n) * h,
        r = x + w / n,
        b = y - h / n,
        z = depth / 2;
      function edge(a: number, b: number, c: number, d: number) {
        sides.push(a, b, z, a, b, -z, c, d, z, c, d, z, a, b, -z, c, d, -z);
      }
      if (!opaque(col - 1, row)) edge(x, y, x, b);
      if (!opaque(col + 1, row)) edge(r, y, r, b);
      if (!opaque(col, row - 1)) edge(x, y, r, y);
      if (!opaque(col, row + 1)) edge(x, b, r, b);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(sides, 3));
  geo.computeVertexNormals();
  const rim = new T.MeshStandardMaterial({
    color: 0x555071,
    side: T.DoubleSide,
  });
  root.add(new T.Mesh(geo, rim));
  disposals.push(() => {
    map.dispose();
    face.dispose();
    plane.dispose();
    geo.dispose();
    rim.dispose();
  });
}
