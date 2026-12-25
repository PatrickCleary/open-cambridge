// The Foundry, 101 Rogers Street. See walk/FOUNDRY.md for sources and limits.
// The 2018 City mesh still has a projecting vestibule. In Illustrated mode
// keep its roof, side walls and rear, and dress only the Rogers Street face.
import * as T from "three";
import { facadeCanvas, FACADE_SIZE } from "./facades.js";

export const foundryRow = 14586;
export const foundryLot = "F_768942_2958957";
export const foundryPhoto = "https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/awards_2023_slides_sm.pdf#page=3";

export function isFoundry(b) {
  return b?.[4] === foundryRow && b[0] === "569-3" && b[2] === "BLDG" &&
    b[6]?.[0] === "2018-04-12" && b[6][3] === "G-3" && b.address === "101 Rogers St";
}

// Local feet, east and north. Face the doorway rather than the parcel center.
export const foundryDoor = [7923, -4122];
const slope = 0.161;
export function oldVestibule([east, north]) {
  return foundryDoor[1] - north - slope * (east - foundryDoor[0]) > 5;
}

// This individual mapped run crosses the approach to the renovated doors.
// Keep the source, other perimeters and Geometry independent of the study.
export function oldFence(id, kind, path) {
  return id === 3124 && kind === "FENCE" && path[0] === 78604 && path[1] === -41278;
}

function image(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A single instanced batch for the piers, arches, muntins, entrance and trim.
// Avoid individual draw calls for the small masonry and metal pieces.
function boxes(root, material) {
  const items = [];
  function add(x, y, z, w, h, d, color, angle = 0) {
    const matrix = new T.Matrix4().makeRotationZ(angle);
    matrix.scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    items.push({ matrix, color });
  }
  function finish() {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, items.length);
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  return { add, finish };
}

export function createFoundryFront() {
  const root = new T.Group();
  root.name = "The Foundry · illustrated Rogers Street entrance";
  root.position.set(foundryDoor[0], 0, -foundryDoor[1]);
  root.rotation.y = -Math.atan(slope);

  // Trace the gable and the lower wings against the existing tile, in feet.
  const profile = new T.Shape();
  profile.moveTo(-61.3, 0);
  for (const [x, y] of [[61.3, 0], [61.3, 23.3], [34, 23.3], [34, 40.6],
    [0.4, 49], [-34, 41.3], [-34, 23.3], [-61.3, 23.3]]) profile.lineTo(x, y);
  const wall = new T.ShapeGeometry(profile);
  const uv = wall.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / FACADE_SIZE.feetWide, uv.getY(i) / FACADE_SIZE.feetHigh);
  const brick = new T.CanvasTexture(facadeCanvas("brick", 1, true));
  brick.wrapS = brick.wrapT = T.RepeatWrapping;
  brick.colorSpace = T.SRGBColorSpace;
  brick.anisotropy = 4;
  // Soft spill from the lamps keeps the dark lettering legible after rain.
  const wallMesh = new T.Mesh(wall, new T.MeshLambertMaterial({
    map: brick, emissiveMap: brick, emissive: 0x674732, side: T.DoubleSide,
  }));
  wallMesh.receiveShadow = true;
  root.add(wallMesh);

  const trim = boxes(root, new T.MeshLambertMaterial());
  const box = trim.add;
  const panes = boxes(root, new T.MeshBasicMaterial({
    map: image(64, 128, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#9aaec4");
      sky.addColorStop(0.55, "#4a5265");
      sky.addColorStop(1, "#212632");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffffff45";
      g.fillRect(0, 25, w, 3);
    }),
  }));
  const steel = 0x241f26, terra = 0x9e513e;
  function windowBay(x, y, w, h) {
    box(x, y, 0.12, w + 0.42, h + 0.5, 0.3, steel);
    panes.add(x, y, 0.33, w, h, 0.16, 0xfffaff);
    for (let a = 1; a < 4; a++) box(x - w / 2 + w * a / 4, y, 0.46, 0.09, h, 0.08, steel);
    for (let a = 1; a < 8; a++) box(x, y - h / 2 + h * a / 8, 0.47, w, a === 4 ? 0.25 : 0.1, 0.08, steel);
    box(x, y - h / 2 - 0.28, 0.4, w + 0.95, 0.38, 0.84, 0xa79682);
    arch(x, y + h / 2 + 0.45, w + 1, 0.65);
  }
  function arch(x, y, width, rise) {
    const half = Math.ceil(width / 0.9);
    for (let i = -half; i <= half; i++) {
      const t = i / half;
      box(x + width * t / 2, y + rise * (1 - t * t), 0.38, width / (2 * half) * 0.96, 0.78, 0.54,
        i % 2 ? terra : 0x90432f, -Math.atan(4 * rise * t / width));
    }
  }

  for (let i = -3; i <= 3; i++) windowBay(i * 8.8, 31, 4.15, 10.2);
  for (let i = -4; i <= 3; i++) box(8.8 * i + 4.4, 31.4, 0.26, 2, 15.1, 0.68, terra);
  for (const sign of [-1, 1]) {
    for (const x of [15, 25, 40, 48, 56]) windowBay(sign * x, 10, 5.5, 12);
    for (const x of [33, 60]) box(sign * x, 11.5, 0.29, 1.75, 23, 0.72, terra);
    box(sign * 17, sign > 0 ? 44.8 : 45.1, 0.27, 35.5, 0.76, 1.28, steel, sign > 0 ? -0.245 : 0.22);
    box(sign * 47.6, 23.3, 0.33, 27.6, 0.58, 1.1, steel);
  }
  box(0, 39.1, 0.25, 67, 0.78, 0.86, terra);
  const letters = image(1024, 112, (g) => {
    g.fillStyle = "#161523";
    g.font = "900 94px Arial, sans-serif";
    g.textAlign = "center";
    [..."FOUNDRY 101"].forEach((c, i) => g.fillText(c, 47 + 93 * i, 92, 74));
  });
  const name = new T.Mesh(new T.PlaneGeometry(32.5, 4.25),
    new T.MeshBasicMaterial({ map: letters, alphaTest: 0.38 }));
  name.position.set(0, 21.2, 0.64);
  root.add(name);

  // Recessed double doors, gold surround and warm inner edge.
  box(0, 8.4, 0.35, 14.6, 16.8, 0.55, steel);
  panes.add(0, 7.5, 0.67, 12, 15, 0.38, 0xffc67c);
  const light = boxes(root, new T.MeshBasicMaterial());
  for (const sign of [-1, 1]) {
    box(sign * 6.3, 7.5, 1.43, 0.65, 15, 3, 0xcf9241);
    light.add(sign * 5.92, 7.5, 2.64, 0.18, 15, 0.18, 0xffe7ad);
    box(sign * 3.5, 6.3, 1, 0.32, 12.6, 0.45, steel);
    box(sign * 0.49, 5, 1.2, 0.15, 2.6, 0.22, 0xe6a659);
  }
  box(0, 6.3, 0.96, 0.3, 12.6, 0.33, steel);
  box(0, 12.6, 0.96, 12, 0.39, 0.3, steel);
  box(0, 15.3, 1.5, 13.3, 0.86, 3.1, 0xcf9241);
  light.add(0, 14.8, 2.72, 12, 0.21, 0.19, 0xffe7ad);
  arch(0, 16.8, 15, 1.12);
  // Paved forecourt and the two slender lamps on the approach.
  box(0, 0.22, 9, 25, 0.44, 18, 0xc6b49f);
  for (const sign of [-1, 1]) {
    box(sign * 15.5, 0.32, 9, 6, 0.64, 14, 0x897f74);
    box(sign * 15.5, 0.79, 9, 5.6, 0.36, 13.7, 0x5e703f);
    box(sign * 15.5, 5.8, 11.5, 0.22, 11.6, 0.28, steel);
    box(sign * 15.5, 11.6, 11.5, 0.76, 0.26, 0.83, steel);
    light.add(sign * 15.5, 11.32, 11.5, 0.67, 0.36, 0.73, 0xffecbd);
  }
  trim.finish();
  panes.finish();
  light.finish();
  for (const mesh of root.children) mesh.userData.landmarkRow = foundryRow;
  return root;
}
