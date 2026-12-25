// Free movement for held keys. Coordinates are local east/north feet, and yaw
// runs clockwise from grid north, matching the Walk camera.
const SOLID = new Set(["BLDG", "OUTBLDG", "MOBILE"]);
const BODY = 2; // ft kept between the eye and a footprint edge
const STRIDE = 1; // ft per collision step. Must stay below BODY.

const TURN = 0.0015; // radians per pixel of captured mouse travel

// First-person look. Right turns right and up looks up.
export function look({ yaw, tilt }, dx, dy) {
  return { yaw: yaw + dx * TURN, tilt: Math.min(1.32, Math.max(-1.05, tilt - dy * TURN)) };
}

// Unit direction for the pressed keys, or null when they cancel out.
export function bearing(held, yaw) {
  const on = (...keys) => (keys.some((k) => held.has(k)) ? 1 : 0);
  const ahead = on("w", "ArrowUp") - on("s", "ArrowDown"),
    right = on("d") - on("a");
  if (!ahead && !right) return null;
  const n = Math.hypot(ahead, right),
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  return [(ahead * s + right * c) / n, (ahead * c - right * s) / n];
}

// On a scenic walk the camera faces a landmark, sometimes across a bend.
// Use its authored heading for forward/back, and the overall path for strafing.
export function alongPath(path, d, [dx, dy]) {
  const { yaw } = path.sample(d),
    forward = dx * Math.sin(yaw) + dy * Math.cos(yaw);
  if (Math.abs(forward) > 0.15) return Math.sign(forward);
  const a = path.sample(0), b = path.sample(path.length),
    x = b.x - a.x, y = b.y - a.y,
    dot = (x * dx + y * dy) / (Math.hypot(x, y) || 1);
  return Math.abs(dot) < 0.15 ? 0 : Math.sign(dot);
}

// Spend the step getting back to the street before advancing along it.
// Sweep the entire return, even when a single button press spans a building.
export function rejoin(walls, foot, rail, feet) {
  const dx = rail.x - foot[0], dy = rail.y - foot[1],
    dist = Math.hypot(dx, dy), budget = Math.abs(feet),
    t = dist ? Math.min(1, budget / dist) : 0,
    next = walls.move(...foot, dx * t, dy * t),
    remaining = Math.hypot(rail.x - next[0], rail.y - next[1]);
  if (remaining < 1e-5)
    return { foot: null, feet: Math.sign(feet) * Math.max(0, budget - dist) };
  return { foot: next, feet: 0, blocked: remaining >= dist - 1e-5 };
}

// Footprint records use rings of alternating east/north tenths of a foot.
export function createWalls(footprints, cell = 100) {
  const grid = new Map();
  for (const f of footprints) {
    if (!SOLID.has(f[2])) continue;
    const [x0, y0, x1, y1] = f.box.map((v, i) => Math.floor((v + (i < 2 ? -BODY : BODY)) / cell));
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++) {
        const id = x + "," + y;
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push(f);
      }
  }
  const around = (x, y) => grid.get(Math.floor(x / cell) + "," + Math.floor(y / cell)) ?? [];

  // Nearest edge point, plus whether the location is inside any footprint.
  function probe(x, y) {
    let dist = Infinity,
      px = x,
      py = y,
      inside = false;
    for (const f of around(x, y)) {
      const b = f.box;
      if (x < b[0] - BODY || x > b[2] + BODY || y < b[1] - BODY || y > b[3] + BODY) continue;
      for (const polygon of f[3]) {
        let odd = false;
        for (const r of polygon)
          for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
            const ax = r[j] / 10,
              ay = r[j + 1] / 10,
              ux = r[i] / 10 - ax,
              uy = r[i + 1] / 10 - ay;
            if (ay > y !== ay + uy > y && x < ax + (ux * (y - ay)) / uy) odd = !odd;
            const t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)));
            const ex = ax + t * ux,
              ey = ay + t * uy,
              e = Math.hypot(x - ex, y - ey);
            if (e < dist) [dist, px, py] = [e, ex, ey];
          }
        inside ||= odd;
      }
    }
    return { dist, px, py, inside };
  }

  function stride(x, y, dx, dy) {
    const from = probe(x, y);
    let u = x + dx,
      v = y + dy;
    // Mapped streets pass beneath some buildings. Never trap a walker there.
    if (from.inside) return [u, v];
    let hit = probe(u, v);
    // Push out of the nearest wall. A second pass settles inside corners.
    for (let i = 0; i < 3 && !hit.inside && hit.dist > 0 && hit.dist < BODY; i++) {
      const push = (BODY - hit.dist) / hit.dist;
      u += (u - hit.px) * push;
      v += (v - hit.py) * push;
      hit = probe(u, v);
    }
    return hit.inside || hit.dist < Math.min(BODY, from.dist) - 0.01 ? [x, y] : [u, v];
  }

  function move(x, y, dx, dy) {
    const n = Math.ceil(Math.hypot(dx, dy) / STRIDE);
    for (let i = 0; i < n; i++) [x, y] = stride(x, y, dx / n, dy / n);
    return [x, y];
  }
  return { move, inside: (x, y) => probe(x, y).inside };
}
