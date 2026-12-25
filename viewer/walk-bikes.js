// Bike share stations in the street view, from the same live feed as the parcel map (viewer/bikes.js).
//
// What is reported: one point per station, its number of docks, and how many bikes are in them.
// What is assumed, because the feed does not say:
// - Direction. The row of docks runs along the nearest City street, with bikes on the side away from
//   it. A row reported in the roadway stands against the nearest curb, clear of side streets.
//   Where a building is in the way, the row slides along the street or turns to fit (placeRow).
// - Which docks are full. Bikes fill the row from the pillar end, bikes out of service last, in grey.
// - Shape. One plain dock, pillar and bike for every station, DOCK_FT apart, with no logo.
// A station that has not reported for an hour is drawn without bikes and with a "?" on its badge.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bikeFeed, reporting } from "./bikes.js";

export const DOCK_FT = 2.5;
const RANGE = 900, MOVED_FT = 60, ROW_DEPTH_FT = 6, STREET_FT = 400, ROAD_FT = 60, BADGE_FT = 3.4, BADGE_Y = 10.5;
const BLUE = "#1769aa", STEEL = "#8d9698", DARK = "#23282b", GREY = "#8b8f90";

// Whether a point is inside any of the City's road outlines, whose rings are in tenths of a foot.
export function roadway(polygons, cell = 200) {
  const grid = new Map();
  for (const rings of polygons) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < rings[0].length; i += 2) {
      x0 = Math.min(x0, rings[0][i] / 10);
      x1 = Math.max(x1, rings[0][i] / 10);
      y0 = Math.min(y0, rings[0][i + 1] / 10);
      y1 = Math.max(y1, rings[0][i + 1] / 10);
    }
    for (let i = Math.floor(x0 / cell); i <= x1 / cell; i++)
      for (let j = Math.floor(y0 / cell); j <= y1 / cell; j++) {
        const key = i + "," + j;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(rings);
      }
  }
  return (east, north) => {
    const x = east * 10, y = north * 10;
    return (grid.get(Math.floor(east / cell) + "," + Math.floor(north / cell)) || []).some(rings => {
      let odd = false;
      for (const r of rings)
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
          if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
      return odd;
    });
  };
}

// Where to draw a row of docks: its center, and its heading in radians clockwise from north with the
// street on its left. blocked and road say whether a point is inside a building or on a road.
export function placeRow(nav, at, docks, blocked = () => false, road = () => false) {
  const street = nav.nearest(at[0], at[1], { maxDist: STREET_FT });
  let along = [0, 1], side = [1, 0], center = [...at];
  if (street) {
    const s = nav.sample(street);
    if (s.dx || s.dy) {
      along = [s.dx, s.dy];
      side = [s.dy, -s.dx];
      const off = (at[0] - s.x) * side[0] + (at[1] - s.y) * side[1];
      if (off < 0) {
        along = [-s.dx, -s.dy];
        side = [-s.dy, s.dx];
      }
      // A row standing in the road moves until its far side reaches the nearest curb.
      search: for (let out = 0; out <= ROAD_FT; out++)
        for (const way of [1, -1]) {
          const reach = way * (out + ROW_DEPTH_FT / 2);
          if (road(at[0] + side[0] * reach, at[1] + side[1] * reach)) continue;
          if (!out && way < 0) continue;   // already beside the road, on its own side
          center = [at[0] + side[0] * out * way, at[1] + side[1] * out * way];
          if (way < 0) {
            along = along.map(v => -v);
            side = side.map(v => -v);
          }
          break search;
        }
    }
  }
  const half = (docks * DOCK_FT) / 2;
  let best = null;
  for (const turned of [false, true]) {
    const [u, v] = turned ? [side, [-along[0], -along[1]]] : [along, side];
    for (const slide of [0, 6, -6, 12, -12, 20, -20, 30, -30, 45, -45]) {
      const c = [center[0] + u[0] * slide, center[1] + u[1] * slide];
      let hits = 0;
      for (let d = -half; d <= half; d += DOCK_FT)
        for (const e of [-ROW_DEPTH_FT / 2, ROW_DEPTH_FT / 2]) {
          const x = c[0] + u[0] * d + v[0] * e, y = c[1] + u[1] * d + v[1] * e;
          // The far side of a row along the street stays on the curb, and a turned row off the road.
          // The curb bends, so allow it a little.
          const far = turned ? 0 : 2;
          if (blocked(x, y) || ((turned || e > 0) && road(x + v[0] * far, y + v[1] * far))) hits++;
        }
      const score = hits * 50 + Math.abs(slide) + (turned ? 25 : 0);
      if (!best || score < best.score) best = { at: c, heading: Math.atan2(u[0], u[1]), score, hits };
    }
  }
  return best;
}

// Geometry in feet. A row runs along local x; bikes sit toward local +z.
function builder() {
  const parts = [], color = new T.Color();
  const add = (geometry, hex, matrix) => {
    if (matrix) geometry.applyMatrix4(matrix);
    const n = geometry.attributes.position.count, c = new Float32Array(n * 3);
    color.set(hex);
    for (let i = 0; i < n; i++) c.set([color.r, color.g, color.b], i * 3);
    geometry.setAttribute("color", new T.BufferAttribute(c, 3));
    parts.push(geometry);
  };
  const up = new T.Vector3(0, 1, 0);
  return {
    add,
    box: (x, y, z, w, h, d, hex) => add(new T.BoxGeometry(w, h, d).translate(x, y, z), hex),
    rod(a, b, width, hex) {
      const p = new T.Vector3(...a), q = new T.Vector3(...b), way = q.clone().sub(p), length = way.length();
      add(new T.CylinderGeometry(width / 2, width / 2, length, 5, 1, true), hex, new T.Matrix4().compose(
        p.lerp(q, 0.5), new T.Quaternion().setFromUnitVectors(up, way.normalize()), new T.Vector3(1, 1, 1)));
    },
    done: () => mergeGeometries(parts),
  };
}
export function dockGeometry() {
  const g = builder();
  g.box(0, 0.3, 0, DOCK_FT, 0.6, ROW_DEPTH_FT, "#6f777a");   // plate, thick enough to clear a sidewalk
  g.box(0, 1.75, -2.5, 0.62, 2.3, 0.75, STEEL);
  g.box(0, 2.95, -2.5, 0.66, 0.14, 0.8, DARK);
  return g.done();
}
export function pillarGeometry() {
  const g = builder();
  g.box(0, 0.3, 0, 3, 0.6, ROW_DEPTH_FT, "#6f777a");
  g.box(0, 4.2, -1, 2.1, 7.2, 0.6, BLUE);
  g.box(0, 5, -0.68, 1.5, 1.9, 0.06, DARK);
  return g.done();
}
// Step-through bike, front wheel in the dock.
export function bikeGeometry(paint) {
  const g = builder(), y = 0.6, R = 1.06, front = -1.45, back = 2.05;
  for (const z of [front, back]) {
    g.add(new T.TorusGeometry(R - 0.09, 0.09, 4, 14).rotateY(Math.PI / 2).translate(0, y + R, z), DARK);
    g.rod([-0.12, y + R, z], [0.12, y + R, z], 0.22, STEEL);
  }
  const crank = [0, y + 0.95, 0.55], seat = [0, y + 2.75, 0.95], head = [0, y + 2.6, -0.95];
  g.rod(head, [0, y + 1.3, -0.35], 0.24, paint);
  g.rod([0, y + 1.3, -0.35], crank, 0.24, paint);
  g.rod(crank, seat, 0.16, paint);
  g.rod(crank, [0, y + R, back], 0.12, paint);
  g.rod([0, y + 1.9, 0.76], [0, y + R, back], 0.1, paint);
  g.rod([0, y + 3.45, -0.72], [0, y + R, front], 0.13, paint);
  g.box(0, y + 2.85, 1, 0.5, 0.18, 0.85, DARK);
  g.rod([-0.95, y + 3.5, -0.6], [0.95, y + 3.5, -0.6], 0.1, DARK);
  g.box(0, y + 2.95, -1.35, 1.15, 0.65, 0.75, DARK);          // basket
  g.box(0, y + 1.95, back + 0.25, 0.14, 0.75, 1.5, paint);    // rear guard
  return g.done();
}

export const badgeText = (s, now) => (reporting(s, now) ? String(s.bikes) : "?");
// Bikes to draw in a row: available, then out of service, never more than its docks.
export function docked(s, now) {
  const docks = Math.max(s.capacity, 1);
  if (!reporting(s, now)) return { docks, ready: 0, broken: 0 };
  const ready = Math.min(s.bikes, docks);
  return { docks, ready, broken: Math.min(s.broken, docks - ready) };
}

export function walkBikes(scene, nav, blocked, road) {
  const group = new T.Group();
  group.name = "Bike share stations";
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const kinds = { docks: dockGeometry(), pillars: pillarGeometry(), ready: bikeGeometry(BLUE), broken: bikeGeometry(GREY) };
  const meshes = {};
  group.visible = false;
  scene.add(group);

  // An instanced mesh that is replaced by a larger one when a block needs more of its kind.
  function fill(kind, matrices) {
    let mesh = meshes[kind];
    if (!mesh || mesh.instanceMatrix.count < matrices.length) {
      if (mesh) {
        group.remove(mesh);
        mesh.dispose();
      }
      mesh = meshes[kind] = new T.InstancedMesh(kinds[kind], material, Math.max(32, Math.ceil(matrices.length * 1.5)));
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.count = matrices.length;
    mesh.instanceMatrix.needsUpdate = true;
  }

  const badgeMaterials = new Map(), badges = [];
  function badgeMaterial(text) {
    if (!badgeMaterials.has(text)) {
      const c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = 128;
      c.height = 64;
      g.fillStyle = text === "?" ? "#6d7577" : BLUE;
      g.strokeStyle = "#fffefa";
      g.lineWidth = 5;
      g.beginPath();
      g.roundRect(4, 4, 120, 56, 28);
      g.fill();
      g.stroke();
      g.strokeStyle = g.fillStyle = "#fffefa";
      g.lineWidth = 3.5;
      g.lineJoin = "round";
      for (const x of [27, 53]) {      // a bicycle beside the count
        g.beginPath();
        g.arc(x, 39, 8.5, 0, 2 * Math.PI);
        g.stroke();
      }
      g.beginPath();
      for (const [i, [x, y]] of [[27, 39], [34, 25], [48, 25], [39, 39], [27, 39]].entries()) i ? g.lineTo(x, y) : g.moveTo(x, y);
      g.moveTo(53, 39);
      g.lineTo(46, 18);
      g.lineTo(52, 18);
      g.moveTo(39, 39);
      g.lineTo(32, 20);
      g.moveTo(28, 20);
      g.lineTo(37, 20);
      g.stroke();
      g.font = "800 38px system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 91, 34);
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      badgeMaterials.set(text, new T.SpriteMaterial({ map, fog: false }));
    }
    return badgeMaterials.get(text);
  }

  let stations = [], error = null, drawnAt = null, shown = [];
  const rows = new Map();   // a row keeps its place while its point and docks stay the same
  const feed = bikeFeed((next, failure) => {
    stations = next;
    error = failure;
    drawnAt = null;
  });
  function rowFor(s) {
    const key = s.at.join() + ":" + s.capacity, old = rows.get(s.id);
    if (old?.key === key) return old.row;
    const row = placeRow(nav, s.at, docked(s).docks, blocked, road);
    rows.set(s.id, { key, row });
    return row;
  }

  const up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
  // Draw the stations near (x, y). Returns whether anything was redrawn.
  function update(x, y) {
    if (drawnAt && Math.hypot(drawnAt[0] - x, drawnAt[1] - y) < MOVED_FT) return false;
    drawnAt = [x, y];
    const lists = { docks: [], pillars: [], ready: [], broken: [] };
    shown = [];
    for (const s of stations) {
      if (Math.hypot(s.at[0] - x, s.at[1] - y) > RANGE) continue;
      const row = rowFor(s), { docks, ready, broken } = docked(s), length = docks * DOCK_FT;
      const turn = new T.Quaternion().setFromAxisAngle(up, Math.PI / 2 - row.heading);
      const frame = new T.Matrix4().compose(new T.Vector3(row.at[0], 0, -row.at[1]), turn, one);
      const put = (kind, along) => lists[kind].push(frame.clone().multiply(new T.Matrix4().makeTranslation(along, 0, 0)));
      const pillar = -length / 2 - 1.5;
      put("pillars", pillar);
      for (let i = 0; i < docks; i++) {
        const along = -length / 2 + (i + 0.5) * DOCK_FT;
        put("docks", along);
        if (i < ready) put("ready", along);
        else if (i < ready + broken) put("broken", along);
      }
      const badge = (badges[shown.length] ??= Object.assign(new T.Sprite(), { raycast() {} }));
      if (!badge.parent) group.add(badge);
      badge.scale.set(BADGE_FT * 2, BADGE_FT, 1);
      badge.material = badgeMaterial(badgeText(s));
      badge.position.set(pillar, BADGE_Y, -1).applyMatrix4(frame);
      badge.visible = true;
      // The docks no taller than their bikes, and the pillar, so what is behind them stays selectable.
      const block = (from, to, height) => new T.Box3(new T.Vector3(from, 0, -ROW_DEPTH_FT / 2), new T.Vector3(to, height, ROW_DEPTH_FT / 2));
      shown.push({ station: s, inverse: frame.clone().invert(),
        boxes: [block(-length / 2, length / 2, 4.3), block(-length / 2 - 3, -length / 2, 7.8)] });
    }
    for (const [kind, matrices] of Object.entries(lists)) fill(kind, matrices);
    for (let i = shown.length; i < badges.length; i++) badges[i].visible = false;
    return true;
  }

  // The station under a ray and its distance, for hover and click.
  function pick(raycaster) {
    let best = null;
    const ray = new T.Ray(), point = new T.Vector3();
    for (const { station, inverse, boxes } of shown) {
      ray.copy(raycaster.ray).applyMatrix4(inverse);
      for (const box of boxes) {
        if (!ray.intersectBox(box, point)) continue;
        const distance = point.distanceTo(ray.origin);
        if (!best || distance < best.distance) best = { station, distance };
      }
    }
    return best;
  }

  return {
    group, update, pick,
    get error() { return error; },
    get count() { return shown.length; },
    get visible() { return group.visible; },
    set visible(on) {
      if (group.visible === on) return;
      group.visible = on;
      drawnAt = null;
      if (on) feed.start();
      else {
        feed.stop();
        stations = shown = [];
        error = null;
      }
    },
  };
}
