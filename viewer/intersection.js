import * as T from "three";
import { drawFurniture } from "./furniture.js";
import { drawPerimeters } from "./perimeters.js";
import objects from "../walk/furniture.json";
// Local station and leftward offset in feet from the centerline junction.
export const atH = (s, t) => [3531.8 + 0.674 * s + 0.739 * t, -2085.4 - 0.739 * s + 0.674 * t];
export function streetscape(group, streets, x, y, mats, omitRun) {
  drawPerimeters(group, streets.perimeters, x, y, mats, omitRun);
  const control = drawFurniture(group, objects, x, y, mats);
  if (Math.hypot(x - 3531.8, y + 2085.4) > 680) return control;
  const post = [],
    paint = [];
  function rect(a, b, left, right, h, tint) {
    const [x, y] = atH((a + b) / 2, (left + right) / 2);
    paint.push([x, y, h, b - a, right - left, tint]);
  }
  const green = 0x15865c;
  // Traced coverage of green conflict paint and the flexpost groups on PM-02 and FP-02.
  // Keep the GIS stripes and crossing bars above the fill.
  for (const [a, b] of [
    [-399, -377],
    [-283, -259],
    [-211, -195],
    [-190, -148],
    [-148, -57],
    [-28, 15],
    [201, 233],
  ])
    rect(a, b, 16.8, 21.4, 0.015, green);
  for (const [a, b] of [
    [-313, -284],
    [-125, -104],
    [-71, -50],
    [-19, 29],
    [74, 93],
    [170, 186],
  ])
    rect(a, b, -21.6, -16.8, 0.015, green);
  // Use a double yellow centre line, changing offset near the stop bars.
  function stripe(a, b, u, v) {
    const [x, y] = atH((a + b) / 2, (u + v) / 2);
    paint.push([x, y, 0.055, Math.hypot(b - a, u - v), 0.44, 0xe6b438, Math.atan2(v - u, b - a)]);
  }
  for (const offset of [-0.6, 0.6]) {
    for (const [a, b, t, z] of [
      [-315, -44, 3.7, 4.15],
      [42, 94, 1.6, 1.6],
      [94, 142, 1.6, 3.85],
      [142, 282, 3.85, 3.65],
    ])
      stripe(a, b, t + offset, z + offset);
  }
  for (const [a, b, u] of [
    [-266, -152, -15.52],
    [-119, -109, -14],
    [-64, -50, -13.9],
    [-268, -235, 15.58],
    [-180, -156, 15.58],
    [-54, -44, 15.58],
    [40, 88, 14.55],
    [45, 74, -12.5],
    [98, 128, -14.5],
    [108, 263, 15.5],
    [146, 162, -15.25],
    [205, 248, -15.2],
  ]) {
    const n = Math.max(1, Math.round((b - a) / 16));
    for (let j = 0; j <= n; j++) post.push(atH(a + (j * (b - a)) / n, u));
  }
  const mat = mats.solid.mat;
  function place(geo, items, shadow = false) {
    const m = new T.InstancedMesh(geo, mat, items.length);
    const matrix = new T.Matrix4(),
      q = new T.Quaternion(),
      axis = new T.Vector3(0, 1, 0);
    for (let i = 0; i < items.length; i++) {
      const [x, y, z, w, d, col, rotation = 0, h = 0.008] = items[i];
      q.setFromAxisAngle(axis, Math.atan2(-0.739, 0.674) + rotation);
      matrix.compose(new T.Vector3(x, z, -y), q, new T.Vector3(w, h, d));
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, new T.Color(col));
    }
    m.receiveShadow = true;
    m.castShadow = shadow;
    group.add(m);
  }
  // The neutral batch material with vertex colors needs a white per-vertex attribute.
  const solid = (g) => {
    const c = new Float32Array(g.attributes.position.count * 3);
    c.fill(1);
    g.setAttribute("color", new T.BufferAttribute(c, 3));
    return g;
  };
  place(solid(new T.BoxGeometry()), paint);
  const items = [];
  for (const [x, y] of post) {
    for (const [w, z, h, color] of [
      [0.79, 0.09, 0.14, 0x373c3d],
      [0.26, 1.56, 2.88, 0xf5f0da],
      [0.275, 2.31, 0.18, 0xb7c6c9],
      [0.275, 2.72, 0.18, 0xb7c6c9],
    ])
      items.push([x, y, z, w, w, color, 0, h]);
  }
  place(solid(new T.CylinderGeometry(0.495, 0.5, 1, 8)), items, true);
  return control;
}
