// Convert the City's triangulated solids into ground-relative massing.
// Decorative siding and glazing are intentionally separate from the city geometry.
import * as T from "three";
import { facadeCanvas, FACADE_KINDS } from "./facades.js";
import { relief, frontageStyle } from "./frontage.js";
import { addEntry, planEntry } from "./entry.js";
import earcut from "earcut";
import manifest from "../walk/tiles/index.json";
const tiles = new Map(),
  models = new Map();
const limit = (n, a, b) => Math.max(a, Math.min(b, n));
async function loadTile(tile) {
  const res = await fetch("walk/tiles/" + tile.file);
  if (!res.ok) throw Error("Tile " + tile.id + " is unavailable");
  const data = await res.arrayBuffer();
  const u = new Uint32Array(data),
    f = new Float32Array(data);
  if (data.byteLength !== tile.bytes || u[0] !== tile.count) throw Error("Incomplete tile " + tile.id);
  let o = 1;
  const rows = [];
  for (let i = 0; i < u[0]; i++) {
    const row = u[o],
      floor = f[o + 1],
      n = u[o + 2],
      m = u[o + 3];
    o += 4;
    const vertices = f.subarray(o, o + 3 * n);
    o += 3 * n;
    const index = u.subarray(o, o + 3 * m);
    o += 3 * m;
    rows.push([row, { vertices, index, floor }]);
  }
  if (o !== u.length) throw Error("Bad geometry " + tile.id);
  for (const [id, obj] of rows) models.set(id, obj);
}
export async function ensureTiles(x, y) {
  const needed = manifest.tiles.filter(
    ({ bbox: [a, b, c, d] }) => a <= x + 1050 && b <= y + 1050 && c >= x - 1050 && d >= y - 1050,
  );
  const result = await Promise.allSettled(
    needed.map((t) => {
      if (!tiles.has(t.id))
        tiles.set(
          t.id,
          loadTile(t).catch((e) => {
            tiles.delete(t.id);
            throw e;
          }),
        );
      return tiles.get(t.id);
    }),
  );
  return result.filter((r) => r.status === "rejected").length;
}
export const hasModel = (row) => models.has(row);
const cache = new Map();
function wallMaterial(key, variant, plain) {
  let id = key + variant + plain;
  if (cache.has(id)) return cache.get(id);
  const c = facadeCanvas(key, variant, plain);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: true });
  mat.userData.shared = true;
  cache.set(id, mat);
  return mat;
}
function fallback(b) {
  const v = [],
    idx = [];
  for (let poly of b[3]) {
    const pts = [],
      holes = [];
    for (const r of poly) {
      if (pts.length) holes.push(pts.length / 2);
      for (let i = 0; i < r.length; i += 2) {
        let o = v.length / 3,
          j = (i + 2) % r.length;
        let x = r[i] / 10,
          y = r[i + 1] / 10,
          X = r[j] / 10,
          Y = r[j + 1] / 10,
          h = b[1] || 0.35;
        pts.push(x, y);
        v.push(x, y, 0, X, Y, 0, X, Y, h, x, y, h);
        idx.push(o, o + 1, o + 2, o + 2, o + 3, o);
      }
    }
    const o = v.length / 3;
    for (let i = 0; i < pts.length; i += 2) v.push(pts[i], pts[i + 1], b[1] || 0.35);
    for (const n of earcut(pts, holes)) idx.push(n + o);
  }
  return { vertices: v, index: idx, floor: 0 };
}
class Batch {
  constructor(mat) {
    this.mat = mat;
    this.xyz = [];
    this.uv = [];
    this.cols = [];
    this.owners = [];
  }
  face(points, row, colors, uv) {
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = points[i],
        c = colors[i];
      this.xyz.push(x, z, -y);
      this.cols.push(c[0], c[1], c[2]);
      this.uv.push(...uv[i]);
    }
    this.owners.push(row);
  }
  finish(group) {
    if (!this.xyz.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.cols, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    const m = new T.Mesh(g, this.mat);
    m.userData.rows = new Uint32Array(this.owners);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
}
const neutral = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
neutral.userData.shared = true;
const rgb = (v, t = 1) => [v * t, v * t, v * t];
export function houses(group, near, skip, mats, plain, streets, x, y, study) {
  const groups = new Map();
  function batch(mat) {
    if (!groups.has(mat)) groups.set(mat, new Batch(mat));
    return groups.get(mat);
  }
  const decoration = relief(group, mats);
  for (const b of near) {
    const replaceFront = !plain && study?.building === b;
    const row = b[4],
      official = models.get(row);
    if (skip.has(b[0])) continue;
    const { vertices: v, index: f, floor } = official || fallback(b);
    let max = -Infinity,
      min = Infinity;
    for (let n = 2; n < v.length; n += 3) {
      min = Math.min(min, v[n]);
      max = Math.max(max, v[n]);
    }
    // The ground plane is level. Some OBJ walls extend far below their catalog base.
    const base = min > floor + 0.5 ? min : floor,
      h = max - base;
    const verts = [];
    for (let n = 0; n < v.length; n += 3)
      verts.push([v[n], v[n + 1], Math.max(-0.15, v[n + 2] - base)]);
    const rec = b[7],
      type = rec?.[0],
      modern = type === "glass" || type === "metal";
    let key = FACADE_KINDS.includes(type)
      ? type
      : type === "concrete"
        ? "stone"
        : type
          ? "wood"
          : h > 61
            ? row % 4 === 0
              ? "glass"
              : "brick"
            : h > 38 && row % 3
              ? "brick"
              : "wood";
    if (FACADE_KINDS.includes(b[9]?.material)) key = b[9].material;
    const aux = b[2] !== "BLDG" || h < 7;
    const distance = Math.hypot(
      Math.max(b.box[0] - x, x - b.box[2], 0),
      Math.max(b.box[1] - y, y - b.box[3], 0),
    );
    b.detailed =
      !plain &&
      !aux &&
      distance < 210 &&
      h < 93 &&
      Math.max(b.box[2] - b.box[0], b.box[3] - b.box[1]) <= 175 &&
      key !== "glass";
    const style = frontageStyle(b, key);
    b.entryHint = { trim: style.trim, door: style.accent, ...b[9] };
    let wall = plain ? neutral : wallMaterial(key, row % 4, aux);
    const wood = key === "wood",
      brick = key === "brick";
    const body = b.detailed
      ? wood
        ? mats.boards.mat
        : brick
          ? mats.brick.mat
          : wallMaterial(key, row % 4, true)
      : null;
    const baseTint = wood || b[9]?.wall ? new T.Color(style.wall) : new T.Color(0xfefefe);
    const roof = plain ? neutral : mats.shingle.mat;
    const levels =
      rec?.[2] && rec[2] > 0
        ? Math.max(1, Math.floor(rec[2]))
        : b[8]?.[2] || Math.max(1, Math.round((h - (h < 50 ? 5 : 0)) / (h > 52 ? 12 : 10)));
    const normals = new Map(),
      faces = [];
    for (let i = 0; i < f.length; i += 3) {
      const p = verts[f[i]],
        q = verts[f[i + 1]],
        r = verts[f[i + 2]],
        pts = [p, q, r];
      // Only trim the old entrance in the illustrated copy of this mesh.
      if (replaceFront && pts.some(study.omitVertex)) continue;
      const a = q[0] - p[0],
        b1 = q[1] - p[1],
        c = q[2] - p[2],
        d = r[0] - p[0],
        e = r[1] - p[1],
        g = r[2] - p[2];
      let nx = b1 * g - c * e,
        ny = c * d - a * g,
        nz = a * e - b1 * d;
      const len = Math.hypot(nx, ny, nz);
      if (len < 0.0001) continue;
      nx /= len;
      ny /= len;
      nz /= len;
      if (Math.abs(nz) > 0.23) {
        if (Math.max(p[2], q[2], r[2]) < 0.5 && h > 1) continue;
        let tone = plain
          ? official
            ? [0.41, 0.49, 0.53]
            : [0.58, 0.51, 0.39]
          : rgb(Math.abs(nz) > 0.988 ? 0.53 : 0.33);
        batch(roof).face(
          pts,
          row,
          [tone, tone, tone],
          pts.map((t) => [t[0] / 10, t[1] / 8]),
        );
        continue;
      }
      const xy = Math.hypot(nx, ny);
      nx /= xy;
      ny /= xy;
      if (nx < -0.001 || (Math.abs(nx) <= 0.001 && ny < 0)) {
        nx = -nx;
        ny = -ny;
      }
      const plane = [
        Math.round(Math.atan2(ny, nx) * 500),
        Math.round((nx * p[0] + ny * p[1]) * 3),
      ].join("/");
      if (!normals.has(plane))
        normals.set(plane, { min: Infinity, max: -Infinity, hi: 0, lo: Infinity, nx, ny });
      const reg = normals.get(plane);
      const s = pts.map((t) => t[0] * reg.ny - t[1] * reg.nx);
      reg.min = Math.min(reg.min, ...s);
      reg.max = Math.max(reg.max, ...s);
      reg.hi = Math.max(reg.hi, ...pts.map((t) => t[2]));
      reg.lo = Math.min(reg.lo, ...pts.map((t) => t[2]));
      faces.push([pts, s, reg]);
    }
    // Find the eaves at either end of each plane. Clip the decorative
    // window pattern where a wall narrows to a gable. Geometry stays intact.
    for (const [pts, s, r] of faces)
      for (let i = 0; i < 3; i++) {
        if (s[i] - r.min < 0.3) r.left = Math.max(r.left || 0, pts[i][2]);
        if (r.max - s[i] < 0.3) r.right = Math.max(r.right || 0, pts[i][2]);
      }
    for (const r of normals.values()) {
      const eave = Math.min(r.left || 0, r.right || 0);
      const finish = eave > 7 && r.hi - eave > 1.4 ? eave : r.hi;
      const wallHeight = finish - Math.max(0, r.lo) - 0.6;
      const n = limit(
        levels,
        Math.max(1, Math.round(wallHeight / 14)),
        Math.max(1, Math.round(wallHeight / 8.25)),
      );
      r.band = limit(wallHeight / n, 6, 15);
      r.cut = finish;
    }
    for (const [pts, s, reg] of faces) {
      const w = reg.max - reg.min,
        count = Math.max(1, Math.round(w / (modern ? 6.4 : 8.3)));
      const blank = w < 4.5 || reg.hi - reg.lo < 6 || reg.lo > 4;
      function paint(tri, noWindows) {
        const material = b.detailed
          ? body
          : plain
            ? neutral
            : noWindows
              ? wallMaterial(key, row % 4, true)
              : wall;
        const uv = tri.map(([x, y, z]) => [
          ((x * reg.ny - y * reg.nx - reg.min) * count) / Math.max(w, 0.01),
          (z - 0.52) / reg.band,
        ]);
        batch(material).face(
          tri,
          row,
          tri.map((p) => {
            const l = 0.78 + limit(p[2] / 15, 0, 1) * 0.22;
            if (b.detailed) return [baseTint.r * l, baseTint.g * l, baseTint.b * l];
            return plain
              ? official
                ? [l * 0.66, l * 0.8, l * 0.85]
                : [l * 0.85, l * 0.66, l * 0.4]
              : rgb(l);
          }),
          uv,
        );
      }
      if (plain || blank || aux || reg.cut >= reg.hi) {
        paint(pts, blank);
        continue;
      }
      for (const top of [true, false]) {
        const poly = [];
        for (let i = 0; i < 3; i++) {
          const a = pts[i],
            b = pts[(i + 1) % 3],
            u = a[2] - reg.cut,
            v = b[2] - reg.cut;
          if (top ? u >= 0 : u <= 0) poly.push(a);
          if (u * v < 0) poly.push(a.map((x, k) => x + ((b[k] - x) * u) / (u - v)));
        }
        for (let j = 2; j < poly.length; j++) paint([poly[0], poly[j - 1], poly[j]], top);
      }
    }
    const site =
      !plain && !aux && b.residential && distance < 250 ? planEntry({ row, faces, b, streets }) : null;
    if (site) addEntry({ row, faces, b, group, streets, site });
    b.shop = null;
    b.windows = b.detailed ? decoration.building(b, faces, levels, site, style, distance, streets) : 0;
  }
  decoration.flush();
  for (const pair of groups.values()) pair.finish(group);
}
