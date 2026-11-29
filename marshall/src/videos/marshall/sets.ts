// sets.ts — Perth, 1979–2005: the nine sets of the Marshall story, built at
// gold-card density from the start (every set dressed, not bare). Follows the
// stethoscope sets.ts patterns. Every solid is registered in solids.ts so
// frame_check keeps its collision / z-fight / floor coverage. Ground layers
// step by 2 cm (lessons: no z-fighting).
// Hero pieces (world.ts poses them per frame): the beaker of cloudy culture
// ("tubeWood"), a rolled wall chart parked in the ward ("tubePaper"), the two
// petri dishes ("tubeHalves", slid together in shot 7), and Marshall's
// journal paper ("book", placed on its stack in shot 17).
import * as THREE from "three";
import { V, lam, Kit, Ray } from "./build";
import { planksHD, stoneHD, cobbleHD, beamHD } from "./paint";
import { addSolid, addPlate, label, resetSolids } from "./solids";
import { V3, SetName, SET_O, BENCH_TOP, DESK_TOP, DISH_A, DOOR_POS } from "./layout";

export type Parts = {
  groups: Record<SetName, THREE.Group>;
  /** emissive core materials (monitor screens, window panes); world.ts drives their HDR colour per frame */
  lampMats: THREE.MeshBasicMaterial[];
  tubeWood: THREE.Group;
  tubePaper: THREE.Group;
  tubeHalves: [THREE.Group, THREE.Group];
  book: THREE.Group;
};

type BoxOpts = { ry?: number; solid?: string; shadow?: boolean };
const box = (parent: THREE.Object3D, mat: THREE.Material, cx: number, cy: number, cz: number,
  sx: number, sy: number, sz: number, o: BoxOpts = {}) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  m.position.set(cx, cy, cz);
  if (o.ry) m.rotation.y = o.ry;
  m.castShadow = o.shadow !== false; m.receiveShadow = true;
  parent.add(m);
  if (o.solid && !o.ry) addSolid([cx - sx / 2, cy - sy / 2, cz - sz / 2], [cx + sx / 2, cy + sy / 2, cz + sz / 2], "box", o.solid);
  return m;
};
const cyl = (parent: THREE.Object3D, mat: THREE.Material, cx: number, cy: number, cz: number,
  rT: number, rB: number, h: number, seg = 14) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, seg), mat);
  m.position.set(cx, cy, cz);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
};
/** a floor slab whose top is exactly y=0 (the sets' ground), plus its plate */
const floor = (parent: THREE.Object3D, mat: THREE.Material, cx: number, cz: number, sx: number, sz: number) => {
  box(parent, mat, cx, -0.05, cz, sx, 0.1, sz, { shadow: false });
  addPlate(cx - sx / 2, cx + sx / 2, cz - sz / 2, cz + sz / 2, 0);
};
/** a thin ground layer (rug, runner) 2 cm above the floor — never coplanar */
const layer = (parent: THREE.Object3D, mat: THREE.Material, cx: number, cz: number, sx: number, sz: number) => {
  box(parent, mat, cx, 0.01, cz, sx, 0.02, sz, { shadow: false });
  addPlate(cx - sx / 2, cx + sx / 2, cz - sz / 2, cz + sz / 2, 0.02);
};

// ---------------- materials ----------------
const M = {
  floorWood: () => lam("mFloor", () => ({ color: "#9a7c5c", map: planksHD() })),
  wallPlaster: () => lam("mWall", () => ({ color: "#cfc0a4", map: stoneHD("mWallTex", ["#ddd2ba", "#d3c5ab", "#e6dac2", "#c9b998"], "#a89a80") })),
  stone: () => lam("mStone", () => ({ color: "#b7a888", map: stoneHD() })),
  cobble: () => lam("mCobble", () => ({ color: "#a89a84", map: cobbleHD() })),
  beamWood: () => lam("mBeam", () => ({ color: "#8a6a48", map: beamHD() })),
  darkWood: () => lam("mDarkWood", () => ({ color: "#5a4030" })),
  midWood: () => lam("mMidWood", () => ({ color: "#7d5c3c" })),
  paper: () => lam("mPaper", () => ({ color: "#f0e7cf" })),
  iron: () => lam("mIron", () => ({ color: "#3c3f46" })),
  brass: () => lam("mBrass", () => ({ color: "#c9a24e" })),
  clothWhite: () => lam("mClothW", () => ({ color: "#e8e0cc" })),
  pillow: () => lam("mPillow", () => ({ color: "#efe8d4" })),
  rugRed: () => lam("mRug", () => ({ color: "#7c3040" })),
  curtain: () => lam("mCurtain", () => ({ color: "#5d7052" })),
  bookCover: () => lam("mBookCover", () => ({ color: "#274b63" })),
  bookPages: () => lam("mBookPages", () => ({ color: "#eee3c2" })),
  glass: () => lam("mGlass", () => ({ color: "#b9cdd2" })),
  broth: () => lam("mBroth", () => ({ color: "#8a7a48" })),
  agar: () => lam("stHeroWood", () => ({ color: "#a5763e" })),
  mucosa: () => lam("mMucosa", () => ({ color: "#cf7d76", map: stoneHD("mMucosaTex", ["#d98a84", "#c96f6c", "#e09a90", "#bd6666"], "#a85656") })),
  acid: () => lam("mAcid", () => ({ color: "#a8b04c" })),
  screen: () => lam("mScreen", () => ({ color: "#9fc4ae" })),
};
const blanketMat = (i: number) => lam("mBlanket" + i, () => ({ color: ["#7a6a8a", "#5f7263", "#8a6a58", "#66707e", "#77683f"][i % 5] }));

// ---------------- the hero prop: the beaker of culture ----------------
/** A lab beaker, axis +Y from its base (y=0) to the lip (y=0.30): glass wall,
 *  the cloudy broth inside, a pouring spout flare at the rim. */
export const buildBeaker = (): THREE.Group => {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.092, 0.3, 20, 1, true), M.glass());
  glass.position.y = 0.15; glass.castShadow = true;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.098, 0.018, 20), M.glass());
  base.position.y = 0.009;
  const broth = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.086, 0.21, 18), M.broth());
  broth.position.y = 0.115; broth.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.008, 8, 22), M.glass());
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.3;
  g.add(glass, base, broth, rim);
  return g;
};
/** A petri dish, centred on its group origin: glass base, agar disc inside. */
export const buildPetriDish = (): THREE.Group => {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.024, 20), M.glass());
  base.castShadow = true;
  const agar = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.012, 20), M.agar());
  agar.position.y = 0.004;
  // colony specks on the agar
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 8), M.paper());
    const a = i * 2.4, r = 0.03 + (i % 3) * 0.025;
    s.position.set(Math.cos(a) * r, 0.011, Math.sin(a) * r);
    g.add(s);
  }
  g.add(base, agar);
  return g;
};
/** The journal paper: a thin printed copy (abstract strokes only, no text). */
export const buildJournal = (): THREE.Group => {
  const g = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.008, 0.42), M.bookCover());
  cover.position.y = 0.004; cover.castShadow = true;
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.01, 0.41), M.bookPages());
  pages.position.y = 0.013;
  g.add(cover, pages);
  return g;
};
/** A rolled wall chart (the ward's dressing; world.ts parks it visible there). */
const buildChart = (): THREE.Group => {
  const g = new THREE.Group();
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 12), M.paper());
  roll.rotation.z = Math.PI / 2; roll.castShadow = true;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.008, 6, 14), M.rugRed());
  band.rotation.y = Math.PI / 2;
  g.add(roll, band);
  return g;
};
export const poseTubeBetween = (g: THREE.Group, a: V3, b: V3) => {
  const dir = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length() || 1;
  g.position.set(a[0], a[1], a[2]);
  g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  g.scale.setScalar(Math.max(0.6, Math.min(1.25, len / 0.3)));
};

// ---------------- set builders ----------------
type L3 = (x: number, y: number, z: number) => V3;
const local = (set: SetName): L3 => {
  const [ox, , oz] = SET_O[set];
  return (x, y, z) => [ox + x, y, oz + z];
};
const pane = (parent: THREE.Object3D, lampMats: THREE.MeshBasicMaterial[], x: number, y: number, z: number, w: number, h: number, col = new THREE.Color(1.5, 1.65, 1.9)) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col }));
  m.position.set(x, y, z);
  parent.add(m); lampMats.push(m.material as THREE.MeshBasicMaterial);
  return m;
};

const buildCourt = (parent: THREE.Group) => {
  const L = local("court");
  floor(parent, M.cobble(), 0, 0, 26, 18);
  // hospital facade: a long pale block, window grid, entrance at DOOR_POS
  box(parent, M.wallPlaster(), ...L(0, 2.6, -4.2), 17, 5.2, 0.3, { solid: "wall" });
  box(parent, M.stone(), ...L(0, 5.45, -4.2), 17.4, 0.5, 0.5, { shadow: false });
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++)
    box(parent, M.glass(), ...L(-6.3 + i * 2.1, 2.1 + j * 1.9, -4.02), 1.1, 1.3, 0.06, { shadow: false });
  box(parent, M.darkWood(), ...L(0, 1.25, -4.0), 1.5, 2.5, 0.14, { solid: "door" });
  box(parent, M.stone(), ...L(0, 2.62, -3.95), 2.2, 0.24, 0.3, { shadow: false });
  box(parent, M.stone(), ...L(0, 0.09, -3.4), 3.0, 0.18, 1.4, { solid: "step" });
  // two gum trees and a bench: Perth shade
  for (const x of [-5.5, 5.8]) {
    cyl(parent, M.beamWood(), ...L(x, 1.1, -1.5), 0.14, 0.2, 2.2);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), M.curtain());
    crown.position.set(...L(x, 2.9, -1.5)); crown.castShadow = true; parent.add(crown);
    const crown2 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 10, 8), M.curtain());
    crown2.position.set(...L(x + 0.9, 2.4, -1.3)); crown2.castShadow = true; parent.add(crown2);
  }
  box(parent, M.midWood(), ...L(2.8, 0.45, 0.8), 1.8, 0.08, 0.45, { solid: "bench" });
  for (const dx of [-0.75, 0.75]) box(parent, M.iron(), ...L(2.8 + dx, 0.22, 0.8), 0.07, 0.45, 0.4);
  cyl(parent, M.iron(), ...L(-3.4, 1.5, 1.2), 0.05, 0.05, 3.0); // lamp post
};

const buildLab = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const L = local("lab");
  floor(parent, M.floorWood(), 1000, 0, 15, 11);
  box(parent, M.wallPlaster(), ...L(0, 2.3, -4), 15, 4.6, 0.24, { solid: "wall" });
  for (const x of [-7.38, 7.38]) box(parent, M.wallPlaster(), ...L(x, 2.3, 0.5), 0.24, 4.6, 9.2, { solid: "wall" });
  pane(parent, lampMats, ...L(-2.6, 2.6, -3.86), 1.9, 2.6);
  for (const x of [-3.45, -2.6, -1.75]) box(parent, M.darkWood(), ...L(x, 2.6, -3.82), 0.06, 2.7, 0.05, { shadow: false });
  // the microscope bench along the back wall
  box(parent, M.midWood(), ...L(-0.3, 0.96, -1.6), 4.6, 0.08, 1.1, { solid: "bench" });
  for (const x of [-2.4, 1.8]) for (const z of [-2.05, -1.15]) box(parent, M.darkWood(), ...L(x, 0.47, z), 0.1, 0.94, 0.1, { solid: "bench" });
  // the microscope: base, pillar, tilted tube, stage
  box(parent, M.iron(), ...L(-0.5, 1.03, -1.6), 0.24, 0.05, 0.3, { shadow: false });
  cyl(parent, M.iron(), ...L(-0.62, 1.22, -1.72), 0.03, 0.03, 0.36);
  const tube = cyl(parent, M.brass(), ...L(-0.5, 1.3, -1.58), 0.035, 0.045, 0.34);
  tube.rotation.x = 0.5;
  box(parent, M.iron(), ...L(-0.5, 1.1, -1.52), 0.2, 0.02, 0.2, { shadow: false });
  // slide trays and specimen jars on the bench
  for (let i = 0; i < 3; i++) box(parent, M.paper(), ...L(0.35 + i * 0.16, 1.015, -1.75), 0.13, 0.015, 0.05, { ry: (i - 1) * 0.14, shadow: false });
  for (let i = 0; i < 4; i++) {
    const jar = lam("mJar" + i, () => ({ color: ["#799790", "#8a9fad", "#90907c", "#a08a6a"][i] }));
    cyl(parent, jar, ...L(-1.7 + i * 0.34, 1.14, -1.85), 0.09, 0.085, 0.26).castShadow = false;
    cyl(parent, M.iron(), ...L(-1.7 + i * 0.34, 1.29, -1.85), 0.095, 0.095, 0.03).castShadow = false;
  }
  // Warren's stool + a second stool, shelves with bottles on the right wall
  cyl(parent, M.darkWood(), ...L(-0.5, 0.5, -1.28), 0.19, 0.19, 0.05);
  cyl(parent, M.iron(), ...L(-0.5, 0.25, -1.28), 0.04, 0.04, 0.5);
  cyl(parent, M.darkWood(), ...L(1.15, 0.5, -1.5), 0.19, 0.19, 0.05);
  cyl(parent, M.iron(), ...L(1.15, 0.25, -1.5), 0.04, 0.04, 0.5);
  for (let s = 0; s < 2; s++) {
    const y = 1.5 + s * 0.85;
    box(parent, M.midWood(), ...L(4.6, y, -3.6), 3.4, 0.06, 0.7, { solid: "shelf" });
    for (let j = 0; j < 5; j++) {
      const b = lam("mBottle" + ((s * 5 + j) % 3), () => ({ color: ["#587775", "#7a6a4a", "#5d7052"][(s * 5 + j) % 3] }));
      cyl(parent, b, ...L(3.3 + j * 0.62, y + 0.2, -3.6), 0.09, 0.1, 0.34).castShadow = false;
    }
  }
  box(parent, M.darkWood(), ...L(-4.6, 0.9, -2.8), 1.1, 1.8, 0.6, { solid: "cabinet" }); // specimen cabinet
};

const buildDesk = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const L = local("desk");
  floor(parent, M.floorWood(), 2000, 0, 15, 11);
  box(parent, M.wallPlaster(), ...L(0, 2.3, -4), 15, 4.6, 0.24, { solid: "wall" });
  for (const x of [-7.38, 7.38]) box(parent, M.wallPlaster(), ...L(x, 2.3, 0.5), 0.24, 4.6, 9.2, { solid: "wall" });
  pane(parent, lampMats, ...L(2.8, 2.6, -3.86), 1.9, 2.6);
  // the long common-room table — also Marshall's desk in shot 17
  box(parent, M.midWood(), ...L(0, 0.96, -1.3), 4.4, 0.08, 1.3, { solid: "deskWood" });
  for (const x of [-2.0, 2.0]) for (const z of [-1.85, -0.75]) box(parent, M.darkWood(), ...L(x, 0.47, z), 0.1, 0.94, 0.1, { solid: "deskWood" });
  // chairs round it
  for (const [x, z, ry] of [[-1.6, -0.45, 0], [1.6, -0.45, 0], [0, -2.25, Math.PI]] as [number, number, number][]) {
    box(parent, M.darkWood(), ...L(x, 0.48, z), 0.5, 0.05, 0.48, { ry, solid: "chair" });
    box(parent, M.darkWood(), ...L(x, 0.85, z + (ry ? -0.22 : 0.22)), 0.5, 0.8, 0.05, { ry, shadow: false });
    for (const dx of [-0.2, 0.2]) for (const dz of [-0.2, 0.2]) box(parent, M.darkWood(), ...L(x + dx, 0.24, z + dz), 0.05, 0.48, 0.05, { shadow: false });
  }
  // tea things: pot and cups (the establishment at ease)
  cyl(parent, M.brass(), ...L(-1.1, 1.1, -1.5), 0.09, 0.11, 0.2);
  for (const [x, z] of [[-0.75, -1.15], [1.05, -1.5], [0.4, -1.05]] as [number, number][])
    cyl(parent, M.paper(), ...L(x, 1.05, z), 0.045, 0.035, 0.09).castShadow = false;
  // side table under the chilli point + a notice board (abstract pins, no text)
  box(parent, M.darkWood(), ...L(1.6, 0.74, -0.95), 0.8, 0.05, 0.6, { solid: "table" });
  for (const dx of [-0.34, 0.34]) box(parent, M.darkWood(), ...L(1.6 + dx, 0.37, -0.95), 0.06, 0.74, 0.55, { shadow: false });
  box(parent, M.beamWood(), ...L(-3.4, 2.0, -3.85), 1.7, 1.15, 0.05, { shadow: false });
  for (let i = 0; i < 6; i++) box(parent, M.paper(), ...L(-3.95 + (i % 3) * 0.55, 2.25 - Math.floor(i / 3) * 0.5, -3.81), 0.34, 0.4, 0.02, { ry: (i % 2 ? 0.06 : -0.05), shadow: false });
  // shot 17 dressing on the same table: the printed-copies stack + pill bottle
  for (let i = 0; i < 4; i++) box(parent, M.paper(), ...L(0.48, 1.015 + i * 0.014, -1.3), 0.3, 0.013, 0.42, { ry: (i % 2 ? 0.05 : -0.04), shadow: false });
  cyl(parent, lam("mPillBottle", () => ({ color: "#c96a2c" })), ...L(-0.52, 1.09, -1.05), 0.05, 0.05, 0.17);
  cyl(parent, M.paper(), ...L(-0.52, 1.19, -1.05), 0.052, 0.052, 0.03).castShadow = false;
};

const buildStomach = (parent: THREE.Group) => {
  const L = local("stomach");
  // a fleshy chamber: floor and walls of mucosa, fold ridges, the acid pool
  floor(parent, M.mucosa(), 3000, -0.5, 16, 12);
  box(parent, M.mucosa(), ...L(0, 2.4, -4.2), 16, 4.8, 0.3, { solid: "wall" });
  for (const x of [-7.85, 7.85]) box(parent, M.mucosa(), ...L(x, 2.4, 0.5), 0.3, 4.8, 9.6, { solid: "wall" });
  for (let i = 0; i < 4; i++) {
    const ridge = cyl(parent, M.mucosa(), ...L(-3.5 + i * 2.3, 0.28, -3.4), 0.32, 0.32, 5.4);
    ridge.rotation.z = Math.PI / 2;
  }
  for (let i = 0; i < 3; i++) {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.85 - i * 0.15, 12, 10), M.mucosa());
    bump.position.set(...L(-4.6 + i * 4.4, 0.1, -3.6)); bump.scale.y = 0.55; bump.castShadow = true; parent.add(bump);
  }
  const pool = cyl(parent, M.acid(), ...L(0, 0.3, -1.2), 2.3, 2.5, 0.22, 26);
  pool.castShadow = false;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.09, 8, 30), M.mucosa());
  rim.rotation.x = Math.PI / 2; rim.position.set(...L(0, 0.42, -1.2)); parent.add(rim);
};

const buildBench = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const L = local("bench");
  floor(parent, M.floorWood(), 4000, 0, 15, 11);
  box(parent, M.wallPlaster(), ...L(0, 2.3, -4), 15, 4.6, 0.24, { solid: "wall" });
  for (const x of [-7.38, 7.38]) box(parent, M.wallPlaster(), ...L(x, 2.3, 0.5), 0.24, 4.6, 9.2, { solid: "wall" });
  pane(parent, lampMats, ...L(3.1, 2.6, -3.86), 1.9, 2.6);
  // the culture bench
  box(parent, M.midWood(), ...L(0, 0.94, -1.15), 4.8, 0.08, 1.25, { solid: "bench" });
  for (const x of [-2.25, 2.25]) for (const z of [-1.7, -0.6]) box(parent, M.darkWood(), ...L(x, 0.46, z), 0.1, 0.92, 0.1, { solid: "bench" });
  // a static beaker copy + dish stacks + bottles dress the bench (the hero
  // beaker itself is posed by world.ts; in shot 7 this copy carries the scene)
  const copy = buildBeaker(); copy.position.set(...L(1.15, 0.98, -1.35)); parent.add(copy);
  for (let s = 0; s < 2; s++) for (let i = 0; i < 3; i++) {
    const d = buildPetriDish();
    d.position.set(...L(-1.7 + s * 0.42, 0.995 + i * 0.028, -1.5));
    parent.add(d);
  }
  for (let i = 0; i < 3; i++) {
    const b = lam("mBrothJar" + i, () => ({ color: ["#8a7a48", "#799790", "#a08a6a"][i] }));
    cyl(parent, b, ...L(1.7 + i * 0.36, 1.12, -1.55), 0.09, 0.085, 0.26).castShadow = false;
  }
  // incubator cabinet + back shelves
  box(parent, M.iron(), ...L(-4.4, 1.0, -2.6), 1.5, 2.0, 0.8, { solid: "cabinet" });
  box(parent, M.glass(), ...L(-4.4, 1.25, -2.18), 1.1, 1.1, 0.04, { shadow: false });
  for (let s = 0; s < 2; s++) {
    const y = 1.6 + s * 0.85;
    box(parent, M.midWood(), ...L(3.9, y, -3.6), 3.2, 0.06, 0.7, { solid: "shelf" });
    for (let j = 0; j < 4; j++) {
      const d = buildPetriDish();
      d.position.set(...L(2.9 + j * 0.66, y + 0.045, -3.6));
      parent.add(d);
    }
  }
  cyl(parent, M.darkWood(), ...L(0.1, 0.5, -0.28), 0.19, 0.19, 0.05); // Marshall's stool (he stands)
};

const buildScope = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const L = local("scope");
  floor(parent, M.stone(), 5000, 0, 15, 11);
  box(parent, M.wallPlaster(), ...L(0, 2.3, -4), 15, 4.6, 0.24, { solid: "wall" });
  for (const x of [-7.38, 7.38]) box(parent, M.wallPlaster(), ...L(x, 2.3, 0.5), 0.24, 4.6, 9.2, { solid: "wall" });
  pane(parent, lampMats, ...L(-3.2, 2.6, -3.86), 1.7, 2.4, new THREE.Color(1.2, 1.3, 1.45));
  // the examination bed
  box(parent, M.iron(), ...L(0, 0.55, -1.9), 1.1, 0.14, 2.6, { solid: "bed" });
  box(parent, blanketMat(1), ...L(0, 0.66, -1.75), 1.04, 0.1, 2.2, { shadow: false });
  box(parent, M.pillow(), ...L(0, 0.72, -2.95), 0.7, 0.12, 0.5, { shadow: false });
  for (const dx of [-0.45, 0.45]) for (const dz of [-1.15, 1.15]) box(parent, M.iron(), ...L(dx, 0.27, -1.9 + dz), 0.06, 0.55, 0.06, { shadow: false });
  // the scope tower + monitor (screen material glows via lampMats)
  box(parent, M.iron(), ...L(1.45, 0.8, -2.5), 0.7, 1.6, 0.55, { solid: "tower" });
  const scr = pane(parent, lampMats, ...L(1.45, 1.48, -2.2), 0.58, 0.44, new THREE.Color(0.7, 1.5, 1.1));
  scr.rotation.x = -0.1;
  const cable = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 8, 22), M.iron());
  cable.position.set(...L(0.95, 1.15, -2.3)); cable.rotation.y = 0.5; parent.add(cable);
  // cabinet, stool, instrument tray
  box(parent, M.darkWood(), ...L(-4.4, 0.9, -2.8), 1.1, 1.8, 0.6, { solid: "cabinet" });
  cyl(parent, M.darkWood(), ...L(-1.15, 0.5, -1.2), 0.19, 0.19, 0.05);
  cyl(parent, M.iron(), ...L(-1.15, 0.25, -1.2), 0.04, 0.04, 0.5);
  box(parent, M.iron(), ...L(-0.95, 0.92, -2.2), 0.55, 0.04, 0.4, { solid: "tray" });
  for (let i = 0; i < 3; i++) cyl(parent, M.glass(), ...L(-1.1 + i * 0.16, 0.99, -2.2), 0.03, 0.03, 0.1).castShadow = false;
};

const buildRoom = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const L = local("room");
  floor(parent, M.floorWood(), 6000, 0, 14, 10);
  layer(parent, M.rugRed(), 6000, -0.6, 4.4, 3.0);
  box(parent, M.wallPlaster(), ...L(0, 2.3, -3.6), 14, 4.6, 0.24, { solid: "wall" });
  for (const x of [-6.88, 6.88]) box(parent, M.wallPlaster(), ...L(x, 2.3, 0.5), 0.24, 4.6, 8.4, { solid: "wall" });
  pane(parent, lampMats, ...L(2.4, 2.5, -3.46), 1.7, 2.3);
  box(parent, M.curtain(), ...L(1.45, 2.5, -3.4), 0.35, 2.5, 0.06, { shadow: false });
  box(parent, M.curtain(), ...L(3.35, 2.5, -3.4), 0.35, 2.5, 0.06, { shadow: false });
  // bed, basin stand, wardrobe, side table with a water jug
  box(parent, M.darkWood(), ...L(-2.6, 0.5, -2.2), 1.2, 0.25, 2.6, { solid: "bed" });
  box(parent, blanketMat(2), ...L(-2.6, 0.68, -2.1), 1.14, 0.14, 2.3, { shadow: false });
  box(parent, M.pillow(), ...L(-2.6, 0.76, -3.1), 0.75, 0.13, 0.5, { shadow: false });
  cyl(parent, M.iron(), ...L(-0.45, 0.36, -0.4), 0.05, 0.07, 0.72);
  const bowl = cyl(parent, M.paper(), ...L(-0.45, 0.76, -0.4), 0.3, 0.2, 0.14);
  bowl.castShadow = false;
  box(parent, M.darkWood(), ...L(3.9, 1.15, -2.9), 1.5, 2.3, 0.55, { solid: "wardrobe" });
  box(parent, M.midWood(), ...L(0.95, 0.55, -1.9), 0.6, 0.05, 0.5, { solid: "table" });
  cyl(parent, M.glass(), ...L(0.85, 0.68, -1.9), 0.06, 0.075, 0.22).castShadow = false;
  cyl(parent, M.paper(), ...L(1.1, 0.62, -1.8), 0.045, 0.035, 0.09).castShadow = false;
};

const buildWard = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const L = local("ward");
  floor(parent, M.floorWood(), 7000, 0, 15, 11);
  box(parent, M.wallPlaster(), ...L(0, 2.3, -4), 15, 4.6, 0.24, { solid: "wall" });
  for (const x of [-7.38, 7.38]) box(parent, M.wallPlaster(), ...L(x, 2.3, 0.5), 0.24, 4.6, 9.2, { solid: "wall" });
  pane(parent, lampMats, ...L(-2.8, 2.6, -3.86), 1.9, 2.6);
  // two clinic beds; the hero bed carries the patient
  for (const bx of [0, 3.6]) {
    box(parent, M.iron(), ...L(bx, 0.55, -2.0), 1.1, 0.14, 2.6, { solid: "bed" });
    box(parent, blanketMat(bx === 0 ? 0 : 3), ...L(bx, 0.66, -1.85), 1.04, 0.1, 2.2, { shadow: false });
    box(parent, M.pillow(), ...L(bx, 0.72, -3.05), 0.7, 0.12, 0.5, { shadow: false });
    for (const dx of [-0.45, 0.45]) for (const dz of [-1.15, 1.15]) box(parent, M.iron(), ...L(bx + dx, 0.27, -2.0 + dz), 0.06, 0.55, 0.06, { shadow: false });
  }
  // side table (the chart parks here), medicine cabinet, chair
  box(parent, M.darkWood(), ...L(-1.35, 0.4, -2.9), 0.55, 0.8, 0.45, { solid: "table" });
  box(parent, M.darkWood(), ...L(-4.4, 1.1, -3.2), 1.3, 2.2, 0.5, { solid: "cabinet" });
  for (let s = 0; s < 3; s++) for (let j = 0; j < 3; j++) {
    const b = lam("mWardJar" + ((s + j) % 3), () => ({ color: ["#c96a2c", "#587775", "#e8e0cc"][(s + j) % 3] }));
    cyl(parent, b, ...L(-4.75 + j * 0.35, 0.62 + s * 0.62, -3.15), 0.07, 0.07, 0.2).castShadow = false;
  }
  box(parent, M.darkWood(), ...L(1.9, 0.48, -0.9), 0.5, 0.05, 0.48, { solid: "chair" });
  box(parent, M.darkWood(), ...L(1.9, 0.85, -1.12), 0.5, 0.8, 0.05, { shadow: false });
};

const buildHall = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const L = local("hall");
  floor(parent, M.stone(), 8000, 0, 18, 13);
  layer(parent, M.rugRed(), 8000, -0.9, 5.2, 7.5);
  box(parent, lam("mHallWall", () => ({ color: "#8a6a48", map: stoneHD("mHallTex", ["#9a7c58", "#8a6c46", "#a8895f", "#7d6240"], "#6b5233") })), ...L(0, 3.1, -4.6), 18, 6.2, 0.3, { solid: "wall" });
  for (const x of [-8.85, 8.85]) box(parent, M.darkWood(), ...L(x, 3.1, 0.5), 0.3, 6.2, 10.4, { solid: "wall" });
  // tall glowing windows in the back wall
  for (const x of [-5.4, 0, 5.4]) pane(parent, lampMats, ...L(x, 3.3, -4.42), 2.0, 4.4, new THREE.Color(1.9, 1.6, 1.0));
  // columns and the two laureate chairs
  for (const x of [-4.2, 4.2]) {
    cyl(parent, M.stone(), ...L(x, 2.6, -2.6), 0.34, 0.4, 5.2, 18);
    box(parent, M.stone(), ...L(x, 5.3, -2.6), 1.0, 0.25, 1.0, { shadow: false });
    box(parent, M.stone(), ...L(x, 0.12, -2.6), 1.0, 0.24, 1.0, { shadow: false });
  }
  for (const x of [-0.55, 0.55]) {
    box(parent, M.rugRed(), ...L(x, 0.5, -1.75), 0.62, 0.06, 0.55, { solid: "chair" });
    box(parent, M.rugRed(), ...L(x, 1.05, -2.0), 0.62, 1.15, 0.07, { shadow: false });
    box(parent, M.brass(), ...L(x, 1.66, -2.0), 0.66, 0.07, 0.09, { shadow: false });
  }
  // candle-style wall lights (their cores glow via lampMats)
  for (const x of [-2.8, 2.8]) {
    cyl(parent, M.brass(), ...L(x, 2.9, -4.35), 0.035, 0.035, 0.5).castShadow = false;
    pane(parent, lampMats, ...L(x, 3.25, -4.33), 0.16, 0.22, new THREE.Color(2.6, 1.9, 1.05));
  }
};

export const buildSets = (root: THREE.Object3D, _kit: Kit, _rays: Ray[]): Parts => {
  void _kit; void _rays;
  resetSolids();
  const groups = {} as Record<SetName, THREE.Group>;
  const lampMats: THREE.MeshBasicMaterial[] = [];
  for (const name of Object.keys(SET_O) as SetName[]) {
    const g = new THREE.Group();
    root.add(g);
    groups[name] = g;
  }
  buildCourt(groups.court);
  buildLab(groups.lab, lampMats);
  buildDesk(groups.desk, lampMats);
  buildStomach(groups.stomach);
  buildBench(groups.bench, lampMats);
  buildScope(groups.scope, lampMats);
  buildRoom(groups.room, lampMats);
  buildWard(groups.ward, lampMats);
  buildHall(groups.hall, lampMats);
  // hero pieces, parked at their home marks until world.ts poses them
  const beaker = buildBeaker();
  beaker.position.set(BENCH_TOP[0] + 0.45, BENCH_TOP[1], BENCH_TOP[2]);
  groups.bench.add(beaker);
  const chart = buildChart();
  chart.position.set(7000 - 1.35, 0.86, -2.75); // on the ward side table, rolled
  chart.rotation.z = 0.04;
  groups.ward.add(chart);
  const dishA = buildPetriDish();
  dishA.position.set(...DISH_A);
  const dishB = buildPetriDish();
  dishB.position.set(DISH_A[0] + 0.155, DISH_A[1], DISH_A[2] + 0.03);
  groups.bench.add(dishA, dishB);
  const journal = buildJournal();
  journal.position.set(DESK_TOP[0] + 0.55, DESK_TOP[1] + 0.024, DESK_TOP[2] + 0.05);
  journal.rotation.y = -0.2;
  groups.desk.add(journal);
  return { groups, lampMats, tubeWood: beaker, tubePaper: chart, tubeHalves: [dishA, dishB], book: journal };
};
