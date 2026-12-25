import * as T from "three";

// The City's linework locates each run. Heights, materials and detailing are illustrative.
const wallColors = [0x9e9182, 0x988a7d, 0x90877e, 0xa59885, 0x948779];
const brickColors = [0x99654d, 0x965845, 0x88533d, 0x93604c];
const leaves = [0x5c783f, 0x526e39, 0x647f42, 0x526538, 0x586c3d, 0x607949];
const woodColors = [0xddd6c1, 0xc6b493, 0xa58764, 0xe3dfd4];
const metalColors = [0x363c37, 0x434940, 0x2f3e38, 0x313638];
const up = new T.Vector3(0, 1, 0),
  tau = Math.PI * 2;
const cache = new WeakMap();
function boundsFor(data) {
  if (cache.has(data)) return cache.get(data);
  const rows = [];
  for (const [id, kind, width, path] of [...data.walls, ...data.fences]) {
    if (kind === "PLAZA-STRUCT" || path.length < 4) continue;
    let left = Infinity,
      right = -Infinity,
      bottom = Infinity,
      top = -Infinity;
    for (let i = 0; i < path.length; i += 2) {
      left = Math.min(left, path[i]);
      right = Math.max(right, path[i]);
      bottom = Math.min(bottom, path[i + 1]);
      top = Math.max(top, path[i + 1]);
    }
    rows.push([left / 10, right / 10, bottom / 10, top / 10, id, kind, width, path]);
  }
  cache.set(data, rows);
  return rows;
}
export function drawPerimeters(group, ancillaries, x, y, mats, omitRun) {
  if (!ancillaries?.walls || !ancillaries?.fences) return;
  const boxes = [],
    foliage = [];
  const radius = 355;
  const material = mats.solid.mat;
  function emit(batch, px, py, h, w, height, depth, angle, c) {
    const rotation = new T.Quaternion().setFromAxisAngle(up, angle);
    const matrix = new T.Matrix4().compose(
      new T.Vector3(px, h, -py),
      rotation,
      new T.Vector3(w, height, depth),
    );
    batch.push([matrix, c]);
  }
  for (const [left, right, bottom, top, id, kind, width, path] of boundsFor(ancillaries)) {
    if (left > x + radius || right < x - radius || bottom > y + radius || top < y - radius) continue;
    if (omitRun?.(id, kind, path)) continue;
    const timber = id % 7 < 2;
    const tint = timber ? woodColors[id % 4] : metalColors[id % 4];
    const H = timber ? 3.25 : 3.1;
    const postW = timber ? 0.29 : 0.17;
    for (let k = 2; k < path.length; k += 2) {
      const ax = path[k - 2] / 10,
        ay = path[k - 1] / 10;
      const dx = path[k] / 10 - ax,
        dy = path[k + 1] / 10 - ay;
      const len = Math.hypot(dx, dy);
      if (len < 0.18) continue;
      const u = dx / len,
        v = dy / len,
        angle = Math.atan2(dy, dx);
      const along = (x - ax) * u + (y - ay) * v;
      const near = Math.max(0, Math.min(len, along));
      const d = Math.hypot(x - ax - u * near, y - ay - v * near);
      if (d > radius) continue;
      const start = Math.max(0, along - radius),
        end = Math.min(len, along + radius);
      function box(t, h, w, height, depth, c, z = 0) {
        emit(boxes, ax + t * u - v * z, ay + t * v + u * z, h, w, height, depth, angle, c);
      }
      function rail(h, height, depth, c) {
        box((start + end) / 2, h, end - start + 0.05, height, depth, c);
      }
      // Divide whole runs first to keep posts stationary when the camera moves.
      function intervals(spacing, fn) {
        const count = Math.ceil(len / spacing),
          step = len / count;
        const begin = Math.floor(start / step),
          stop = Math.min(count, Math.ceil(end / step));
        for (let i = begin; i < stop; i++) fn((i + 0.5) * step, step, i);
      }
      if (kind === "FENCE" || kind === "GUARDRAIL") {
        const guard = kind === "GUARDRAIL",
          w = guard ? 0.41 : postW;
        function upright(t) {
          const topY = guard ? 2.69 : H + 0.36;
          box(t, topY / 2, w, topY, w, guard ? 0x868683 : tint);
          if (!guard && d < 165) box(t, topY + 0.025, w + 0.1, 0.09, w + 0.1, tint);
        }
        intervals(guard ? 6.3 : 7.3, (t, step) => upright(t - step / 2));
        if (k === path.length - 2 && end === len) upright(len);
        if (guard) {
          rail(2.26, 0.79, 0.22, 0x888f91);
          for (const h of [1.91, 2.61]) rail(h, 0.14, 0.34, 0xb0b6b3);
        } else {
          rail(0.96, 0.12, 0.14, tint);
          rail(H - 0.16, 0.14, 0.14, tint);
          if (d < 250) {
            intervals(timber ? 0.68 : 0.66, (t, step) => {
              if (step < 0.24) return;
              const z = timber ? 0.092 : 0;
              box(t, (H + 0.91) / 2, timber ? 0.28 : 0.065, H - 0.34, timber ? 0.085 : 0.066, tint, z);
            });
          }
        }
      } else if (kind === "HEDGE") {
        const h = 2.9 + 0.21 * (id % 5),
          depth = 2 + 0.19 * (id % 4);
        rail(h * 0.49, h * 0.95, depth * 0.68, 0x485d37);
        intervals(1.92, (t, step, i) => {
          const n = (id * 7 + i * 31 + k) % 73;
          const px = ax + t * u,
            py = ay + t * v;
          emit(
            foliage,
            px,
            py,
            h * 0.57,
            step * 1.84 + 0.34,
            h * (1.12 + 0.11 * Math.sin(n)),
            depth * 1.31,
            angle,
            leaves[n % leaves.length],
          );
          if (d < 190)
            for (const side of [-1, 1]) {
              const z = side * depth * 0.34;
              emit(
                foliage,
                px - v * z,
                py + u * z,
                h * 0.74,
                1.66,
                1.73,
                1.56,
                (n * tau) / 73,
                leaves[(n + side + 6) % 6],
              );
            }
        });
      } else if (["WALL", "STONEWALL", "RETWALL"].includes(kind)) {
        const retaining = kind === "RETWALL",
          brick = kind === "WALL" && id % 5 === 0;
        const depth = Math.max(0.58, Math.min(1.6, width || 0.84));
        const h = retaining ? 1.69 : 2.37;
        const palette = brick ? brickColors : wallColors;
        rail(h / 2, h, depth, retaining ? 0x908e87 : palette[id % palette.length]);
        rail(h + 0.1, 0.21, depth + 0.14, retaining ? 0xa7a69e : 0xb9ae9e);
        if (d < 190) {
          const levels = retaining ? 2 : 3;
          for (let j = 0; j < levels; j++) {
            const dh = (h - 0.31) / levels;
            intervals((brick ? 1.13 : 2.54) + 0.35 * (j % 2), (t, step, i) => {
              if (step > 0.18)
                box(
                  t,
                  0.31 + (j + 0.5) * dh,
                  step - 0.04,
                  dh - 0.037,
                  depth + 0.038,
                  palette[(i + id + j * 2) % palette.length],
                );
            });
          }
        }
      }
    }
  }
  function finish(rows, geometry, name) {
    if (!rows.length) return;
    if (material.vertexColors)
      geometry.setAttribute(
        "color",
        new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3),
      );
    const mesh = new T.InstancedMesh(geometry, material, rows.length);
    mesh.name = name;
    geometry.addEventListener("dispose", () => mesh.dispose());
    mesh.castShadow = mesh.receiveShadow = true;
    rows.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    group.add(mesh);
  }
  finish(boxes, new T.BoxGeometry(), "Mapped fences, hedges and walls");
  finish(foliage, new T.IcosahedronGeometry(0.5, 0), "Hedge foliage");
}
