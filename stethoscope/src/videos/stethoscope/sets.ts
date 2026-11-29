// sets.ts — Paris 1816: the five sets of the stethoscope story, built at
// gold-card density from the start (ward props_interior >= 12; every set
// dressed, not bare). Replaces the template's buildRail(). Every solid is
// registered in solids.ts so frame_check keeps its collision / z-fight /
// floor coverage. Ground layers step by 2 cm (lessons: no z-fighting).
// Animated hero pieces (the tubes, the book) are built here and parked at
// their home marks; world.ts poses them per frame in the build phase.
import * as THREE from "three";
import { V, lam, Kit, Ray } from "./build";
import { planksHD, stoneHD, cobbleHD, beamHD } from "./paint";
import { addSolid, addPlate, label, resetSolids } from "./solids";
import { V3, SetName, SET_O, BED_X, BED_Z, BEAM_Y, BENCH_TOP, DESK_TOP } from "./layout";

export type Parts = {
  groups: Record<SetName, THREE.Group>;
  /** candle / lantern core materials; world.ts drives their HDR colour per frame */
  lampMats: THREE.MeshBasicMaterial[];
  /** the hero wooden tube (one piece), the rolled-paper tube, the two
   *  screw-apart halves, and the 1819 book — posed per frame by world.ts */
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
  floorWood: () => lam("stFloor", () => ({ color: "#9a7c5c", map: planksHD() })),
  wallPlaster: () => lam("stWall", () => ({ color: "#cfc0a4", map: stoneHD("stWallTex", ["#ddd2ba", "#d3c5ab", "#e6dac2", "#c9b998"], "#a89a80") })),
  stone: () => lam("stStone", () => ({ color: "#b7a888", map: stoneHD() })),
  cobble: () => lam("stCobble", () => ({ color: "#a89a84", map: cobbleHD() })),
  beamWood: () => lam("stBeam", () => ({ color: "#8a6a48", map: beamHD() })),
  darkWood: () => lam("stDarkWood", () => ({ color: "#5a4030" })),
  midWood: () => lam("stMidWood", () => ({ color: "#7d5c3c" })),
  heroWood: () => lam("stHeroWood", () => ({ color: "#a5763e" })),
  heroWoodDark: () => lam("stHeroWoodD", () => ({ color: "#7d5527" })),
  paper: () => lam("stPaper", () => ({ color: "#f0e7cf" })),
  iron: () => lam("stIron", () => ({ color: "#3c3f46" })),
  brass: () => lam("stBrass", () => ({ color: "#c9a24e" })),
  clothWhite: () => lam("stClothW", () => ({ color: "#e8e0cc" })),
  pillow: () => lam("stPillow", () => ({ color: "#efe8d4" })),
  rugRed: () => lam("stRug", () => ({ color: "#7c3040" })),
  curtain: () => lam("stCurtain", () => ({ color: "#5d7052" })),
  bookCover: () => lam("stBookCover", () => ({ color: "#5e2f28" })),
  bookPages: () => lam("stBookPages", () => ({ color: "#eee3c2" })),
};
const blanketMat = (i: number) => lam("stBlanket" + i, () => ({ color: ["#7a6a8a", "#5f7263", "#8a6a58", "#66707e", "#77683f"][i % 5] }));

// ---------------- the hero prop: Laennec's wooden tube ----------------
/** Lathe profile of the 1819 monaural tube, axis +Y from the chest end (y=0,
 *  the wide listening bell) to the ear end (y=len). Real build, ~30 cm. */
export const buildTubeMesh = (mat: THREE.Material, len = 0.3): THREE.Group => {
  const pts: THREE.Vector2[] = [];
  const prof: [number, number][] = [
    [0.001, 0], [0.034, 0], [0.036, 0.008], [0.03, 0.02], [0.021, 0.05], [0.0185, 0.1],
    [0.018, len * 0.55], [0.0185, len * 0.8], [0.016, len * 0.92], [0.02, len * 0.97], [0.021, len], [0.012, len], [0.011, len * 0.96],
  ];
  for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 26), mat);
  body.castShadow = true; body.receiveShadow = true;
  const g = new THREE.Group();
  g.add(body);
  // the screw thread ring where the two halves join (mid-body)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0028, 8, 26), M.heroWoodDark());
  ring.rotation.x = Math.PI / 2; ring.position.y = len * 0.55; ring.castShadow = true;
  g.add(ring);
  return g;
};
/** one screw-apart half of the tube (for the workbench beat) */
export const buildTubeHalf = (mat: THREE.Material, top: boolean): THREE.Group => {
  const len = 0.155;
  const pts: THREE.Vector2[] = top
    ? [[0.011, 0], [0.017, 0.004], [0.0185, 0.05], [0.016, len * 0.75], [0.02, len * 0.94], [0.021, len], [0.012, len], [0.011, len * 0.9]].map(([r, y]) => new THREE.Vector2(r, y))
    : [[0.001, 0], [0.034, 0], [0.036, 0.008], [0.03, 0.02], [0.021, 0.05], [0.0185, 0.1], [0.019, len], [0.013, len]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 26), mat);
  body.castShadow = true; body.receiveShadow = true;
  const g = new THREE.Group();
  g.add(body);
  return g;
};
/** the rolled-paper tube of the first beat: a pale cylinder, slightly tapered */
export const buildPaperTube = (): THREE.Group => {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.021, 0.024, 0.3, 18, 1, true);
  geo.translate(0, 0.15, 0); // base at origin, axis +Y like the wooden tube
  const body = new THREE.Mesh(geo, M.paper());
  body.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0022, 8, 22), M.paper());
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.3;
  g.add(body, rim);
  return g;
};
/** aim a tube group (built along +Y from its base) from point a to point b */
export const poseTubeBetween = (g: THREE.Group, a: V3, b: V3) => {
  const dir = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length() || 1;
  g.position.set(a[0], a[1], a[2]);
  g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  g.scale.setScalar(Math.max(0.6, Math.min(1.25, len / 0.3)));
};

// ---------------- a hospital bed (frame, mattress, blanket, pillow) ----------------
const bed = (parent: THREE.Object3D, cx: number, cz: number, i: number, dressed = true) => {
  const g = new THREE.Group(); parent.add(g);
  const prev = label("bed");
  for (const dx of [-0.98, 0.98]) for (const dz of [-0.44, 0.44]) cyl(g, M.darkWood(), cx + dx, 0.27, cz + dz, 0.045, 0.05, 0.54);
  box(g, M.darkWood(), cx, 0.3, cz - 0.44, 2.0, 0.09, 0.05);
  box(g, M.darkWood(), cx, 0.3, cz + 0.44, 2.0, 0.09, 0.05);
  box(g, M.darkWood(), cx - 0.98, 0.62, cz, 0.05, 0.78, 0.92); // headboard
  box(g, M.darkWood(), cx + 0.98, 0.5, cz, 0.05, 0.55, 0.92); // footboard
  box(g, M.clothWhite(), cx, 0.56, cz, 1.96, 0.14, 0.88); // mattress, top 0.63
  if (dressed) {
    box(g, blanketMat(i), cx + 0.28, 0.6, cz, 1.36, 0.1, 0.9); // blanket over the lower two thirds
    box(g, M.pillow(), cx - 0.78, 0.68, cz, 0.42, 0.11, 0.62, { ry: 0.04 }); // pillow at the head (-x)
  }
  addSolid([cx - 1.0, 0, cz - 0.47], [cx + 1.0, 0.66, cz + 0.47], "box", "bed");
  label(prev);
  return g;
};
/** a small bottle + cup dressing pair on a table top at height y */
const bottleSet = (parent: THREE.Object3D, x: number, y: number, z: number, seed: number) => {
  cyl(parent, lam("stGlass" + (seed % 3), () => ({ color: ["#5d7263", "#71604a", "#54626e"][seed % 3] })), x, y + 0.07, z, 0.028, 0.034, 0.14);
  cyl(parent, M.brass(), x + 0.02, y + 0.155, z, 0.008, 0.008, 0.03);
  cyl(parent, M.clothWhite(), x + 0.11, y + 0.03, z + 0.05, 0.035, 0.028, 0.06);
};

// ---------------- the sets ----------------
const buildWard = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const [ox, , oz] = SET_O.ward;
  const L = (x: number, y: number, z: number): [number, number, number] => [ox + x, y, oz + z];
  floor(parent, M.floorWood(), ox, oz, 30, 19);
  layer(parent, M.rugRed(), ox, oz - 1.1, 17, 1.7); // the runner between the bed rows
  // back + side walls
  box(parent, M.wallPlaster(), ...L(0, 2.6, -7.15), 30, 5.2, 0.3, { solid: "wall" });
  box(parent, M.wallPlaster(), ...L(-14.85, 2.6, 0), 0.3, 5.2, 19, { solid: "wall" });
  box(parent, M.wallPlaster(), ...L(14.85, 2.6, 0), 0.3, 5.2, 19, { solid: "wall" });
  // ceiling beams
  for (let i = -3; i <= 3; i++) box(parent, M.darkWood(), ...L(i * 4, 4.72, -1), 0.28, 0.3, 15.4, { shadow: false });
  // three tall windows on the back wall: bright planes + frames + muntins
  const winGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.05, 1.65) });
  for (const wx of [-7, 0, 7]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.8), winGlow);
    p.position.set(...L(wx, 2.5, -6.98)); parent.add(p);
    box(parent, M.darkWood(), ...L(wx, 3.98, -6.95), 1.9, 0.14, 0.08, { shadow: false });
    box(parent, M.darkWood(), ...L(wx, 1.02, -6.95), 1.9, 0.14, 0.08, { shadow: false });
    box(parent, M.darkWood(), ...L(wx - 0.92, 2.5, -6.95), 0.12, 3.1, 0.08, { shadow: false });
    box(parent, M.darkWood(), ...L(wx + 0.92, 2.5, -6.95), 0.12, 3.1, 0.08, { shadow: false });
    box(parent, M.darkWood(), ...L(wx, 2.5, -6.94), 0.07, 2.8, 0.05, { shadow: false });
    box(parent, M.darkWood(), ...L(wx, 2.5, -6.94), 1.7, 0.07, 0.05, { shadow: false });
  }
  // the bed row + a near foreground bed (frame-edge dressing)
  BED_X.forEach((bx, i) => bed(parent, ox + bx, oz + BED_Z, i));
  bed(parent, ox + 4.4, oz + 2.6, 1, false);
  // side tables with bottles between the beds
  [-4.95, -1.65, 1.65, 4.95].forEach((tx, i) => {
    box(parent, M.midWood(), ox + tx, 0.36, oz + BED_Z, 0.62, 0.06, 0.5, { solid: "table" });
    for (const dx of [-0.26, 0.26]) for (const dz of [-0.19, 0.19]) cyl(parent, M.darkWood(), ox + tx + dx, 0.18, oz + BED_Z + dz, 0.025, 0.025, 0.36);
    bottleSet(parent, ox + tx - 0.12, 0.39, oz + BED_Z, i);
  });
  // stools
  for (const [sx, sz] of [[-2.2, -1.2], [2.4, -1.4], [-5.8, -1.0]] as const) {
    cyl(parent, M.midWood(), ox + sx, 0.46, oz + sz, 0.19, 0.19, 0.05);
    cyl(parent, M.darkWood(), ox + sx, 0.22, oz + sz, 0.03, 0.04, 0.44);
  }
  // privacy screen (frame + cloth) near the far beds
  const scr = new THREE.Group(); scr.position.set(ox + 6.1, 0, oz - 1.3); scr.rotation.y = 0.5; parent.add(scr);
  box(scr, M.curtain(), 0, 1.05, 0, 1.7, 1.9, 0.04);
  box(scr, M.darkWood(), -0.87, 1.05, 0, 0.06, 2.1, 0.06);
  box(scr, M.darkWood(), 0.87, 1.05, 0, 0.06, 2.1, 0.06);
  // washstand + basin
  box(parent, M.midWood(), ...L(-8.6, 0.4, -5.6), 0.9, 0.05, 0.55, { solid: "table" });
  cyl(parent, M.clothWhite(), ox - 8.6, 0.52, oz - 5.6, 0.24, 0.15, 0.16);
  cyl(parent, M.iron(), ox - 8.25, 0.5, oz - 5.5, 0.05, 0.065, 0.2);
  // wall cross (Necker was a religious hospital)
  box(parent, M.darkWood(), ...L(11, 3.5, -6.96), 0.09, 0.62, 0.04, { shadow: false });
  box(parent, M.darkWood(), ...L(11, 3.58, -6.96), 0.4, 0.09, 0.04, { shadow: false });
  // the covered autopsy table + the ledger desk at the far end
  box(parent, M.darkWood(), ...L(9.2, 0.42, -4.8), 2.2, 0.08, 0.95, { solid: "table" });
  for (const dx of [-1.0, 1.0]) for (const dz of [-0.4, 0.4]) cyl(parent, M.darkWood(), ox + 9.2 + dx, 0.2, oz - 4.8 + dz, 0.035, 0.035, 0.4);
  const drape = box(parent, M.clothWhite(), ...L(9.2, 0.56, -4.8), 2.05, 0.2, 0.85);
  drape.scale.set(1, 1, 1);
  const headBump = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), M.clothWhite());
  headBump.position.set(...L(8.45, 0.62, -4.8)); headBump.scale.set(1.25, 0.62, 0.95); headBump.castShadow = true; parent.add(headBump);
  box(parent, M.midWood(), ...L(6.4, 0.39, -5.6), 1.3, 0.06, 0.7, { solid: "deskWood" });
  for (const dx of [-0.58, 0.58]) for (const dz of [-0.28, 0.28]) cyl(parent, M.darkWood(), ox + 6.4 + dx, 0.19, oz - 5.6 + dz, 0.03, 0.03, 0.38);
  // wall lanterns (cores driven by world.ts at night)
  for (const lx of [-11, 11]) {
    box(parent, M.iron(), ...L(lx, 3.1, -6.9), 0.2, 0.3, 0.16, { shadow: false });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.35, 0.75) }));
    core.position.set(...L(lx, 3.1, -6.82)); parent.add(core); lampMats.push(core.material as THREE.MeshBasicMaterial);
  }
};

const buildCourt = (parent: THREE.Group) => {
  const [ox, , oz] = SET_O.court;
  const L = (x: number, y: number, z: number): [number, number, number] => [ox + x, y, oz + z];
  floor(parent, M.cobble(), ox, oz, 26, 22);
  // the arcade backdrop: a stone wall, five dark arch insets, columns
  box(parent, M.stone(), ...L(0, 3.4, -9.4), 26, 6.8, 0.6, { solid: "wall" });
  for (let i = -2; i <= 2; i++) {
    box(parent, lam("stArch", () => ({ color: "#4c4238" })), ...L(i * 4.4, 2.2, -9.05), 2.6, 4.4, 0.1, { shadow: false });
    cyl(parent, M.stone(), ox + i * 4.4 + 2.2, 2.6, oz - 8.7, 0.32, 0.38, 5.2);
  }
  box(parent, M.stone(), ...L(-12.6, 3.0, -3), 0.6, 6.0, 13, { solid: "wall" });
  box(parent, M.stone(), ...L(12.6, 3.0, -3), 0.6, 6.0, 13, { solid: "wall" });
  // THE BEAM: 8.4 m of oak on two trestles, top at BEAM_Y
  box(parent, M.beamWood(), ...L(0, BEAM_Y - 0.09, 0), 8.4, 0.18, 0.26, { solid: "beam" });
  for (const tx of [-2.9, 2.9]) {
    box(parent, M.darkWood(), ...L(tx, 0.22, 0), 0.9, 0.07, 0.5);
    const legL = box(parent, M.darkWood(), ...L(tx - 0.18, 0.22, 0), 0.09, 0.5, 0.09); legL.rotation.z = 0.22;
    const legR = box(parent, M.darkWood(), ...L(tx + 0.18, 0.22, 0), 0.09, 0.5, 0.09); legR.rotation.z = -0.22;
  }
  // dressing: a stone bench, a bucket, spare planks, a low wall block
  box(parent, M.stone(), ...L(-6.4, 0.28, -3.4), 2.2, 0.14, 0.55, { solid: "benchStone" });
  for (const dx of [-0.95, 0.95]) box(parent, M.stone(), ...L(-6.4 + dx, 0.11, -3.4), 0.24, 0.22, 0.5);
  cyl(parent, M.iron(), ox + 5.6, 0.17, oz + 1.8, 0.17, 0.13, 0.34);
  const pl1 = box(parent, M.beamWood(), ...L(4.6, 0.05, 2.6), 2.4, 0.07, 0.3); pl1.rotation.y = 0.4;
  const pl2 = box(parent, M.beamWood(), ...L(4.75, 0.13, 2.55), 2.4, 0.07, 0.3); pl2.rotation.y = 0.33;
  box(parent, M.stone(), ...L(-5.2, 0.3, 3.2), 1.4, 0.6, 0.7, { solid: "block" });
};

const buildBench = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const [ox, , oz] = SET_O.bench;
  const L = (x: number, y: number, z: number): [number, number, number] => [ox + x, y, oz + z];
  floor(parent, M.floorWood(), ox, oz, 9, 8);
  box(parent, M.wallPlaster(), ...L(0, 2.2, -2.9), 9, 4.4, 0.3, { solid: "wall" });
  box(parent, M.wallPlaster(), ...L(-3.4, 2.2, 0.4), 0.3, 4.4, 7, { solid: "wall" });
  // window glow on the left wall
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.9, 1.5) }));
  win.position.set(...L(-3.22, 2.0, -1.2)); win.rotation.y = Math.PI / 2; parent.add(win);
  // the workbench: top at BENCH_TOP y (0.98), a lower shelf, tools and jars
  box(parent, M.midWood(), ...L(0, 0.94, -1.15), 2.6, 0.08, 0.95, { solid: "benchWood" });
  for (const dx of [-1.2, 1.2]) for (const dz of [-0.4, 0.4]) box(parent, M.darkWood(), ...L(dx, 0.45, -1.15 + dz), 0.09, 0.9, 0.09);
  box(parent, M.midWood(), ...L(0, 0.3, -1.15), 2.4, 0.05, 0.8);
  for (let i = 0; i < 3; i++) cyl(parent, lam("stJar" + i, () => ({ color: ["#6e5a44", "#5d7263", "#71604a"][i] })), ox - 0.8 + i * 0.35, 0.42, oz - 1.2, 0.075, 0.085, 0.2);
  // tools on the top: a small saw block, a mallet, a clamp, wood shavings
  box(parent, M.darkWood(), ...L(-0.95, 1.03, -1.3), 0.34, 0.05, 0.12);
  cyl(parent, M.midWood(), ox + 0.72, 1.06, oz - 0.95, 0.035, 0.035, 0.22).rotation.z = Math.PI / 2.3;
  cyl(parent, M.darkWood(), ox + 0.86, 1.1, oz - 0.9, 0.05, 0.055, 0.1);
  box(parent, M.iron(), ...L(1.05, 1.04, -1.35), 0.16, 0.09, 0.1);
  for (let i = 0; i < 5; i++) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M.paper());
    sh.position.set(...L(-0.3 + i * 0.16, 0.99, -1.0 + (i % 2) * 0.14)); sh.scale.set(1.4, 0.3, 0.8); parent.add(sh);
  }
  // stool + a bench lamp (core driven at night)
  cyl(parent, M.midWood(), ...L(1.5, 0.48, 0.3), 0.2, 0.2, 0.05);
  cyl(parent, M.darkWood(), ox + 1.5, 0.24, oz + 0.3, 0.03, 0.04, 0.46);
  cyl(parent, M.brass(), ox - 1.35, 1.06, oz - 1.5, 0.05, 0.07, 0.16);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.4, 0.8) }));
  core.position.set(...L(-1.35, 1.2, -1.5)); parent.add(core); lampMats.push(core.material as THREE.MeshBasicMaterial);
};

const buildDesk = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const [ox, , oz] = SET_O.desk;
  const L = (x: number, y: number, z: number): [number, number, number] => [ox + x, y, oz + z];
  floor(parent, M.floorWood(), ox, oz, 10, 8.5);
  layer(parent, M.rugRed(), ox, oz - 0.4, 3.6, 2.6);
  box(parent, M.wallPlaster(), ...L(0, 2.3, -3.1), 10, 4.6, 0.3, { solid: "wall" });
  box(parent, M.wallPlaster(), ...L(3.6, 2.3, 0.2), 0.3, 4.6, 7, { solid: "wall" });
  // the bookcase: uprights, four shelves, a row of bound books per shelf
  box(parent, M.darkWood(), ...L(-1.9, 1.7, -2.85), 0.08, 3.4, 0.5, { solid: "shelf" });
  box(parent, M.darkWood(), ...L(0.5, 1.7, -2.85), 0.08, 3.4, 0.5, { solid: "shelf" });
  const bookCols = ["#5e2f28", "#2f4457", "#6e5a2e", "#3d5238", "#59334d", "#71563a"];
  for (let s = 0; s < 4; s++) {
    const sy = 0.35 + s * 0.82;
    box(parent, M.darkWood(), ...L(-0.7, sy, -2.85), 2.5, 0.06, 0.5);
    let bx = -1.78;
    for (let i = 0; i < 9 && bx < 0.3; i++) {
      const bw = 0.09 + ((i * 37 + s * 13) % 5) * 0.016, bh = 0.42 + ((i * 23 + s * 7) % 4) * 0.05;
      const bk = box(parent, lam("stShelfBook" + ((i + s) % 6), () => ({ color: bookCols[(i + s) % 6] })), ox + bx + bw / 2, sy + 0.03 + bh / 2, oz - 2.85, bw, bh, 0.32);
      if (i === 7) bk.rotation.z = 0.13;
      bx += bw + 0.012;
    }
  }
  // the desk: top at DESK_TOP y (1.0), drawer front, chair behind
  box(parent, M.midWood(), ...L(0, 0.965, -1.3), 2.0, 0.07, 0.9, { solid: "deskWood" });
  box(parent, M.darkWood(), ...L(-0.55, 0.82, -0.92), 0.95, 0.2, 0.06);
  for (const dx of [-0.92, 0.92]) for (const dz of [-0.38, 0.38]) box(parent, M.darkWood(), ...L(dx, 0.46, -1.3 + dz), 0.08, 0.92, 0.08);
  box(parent, M.darkWood(), ...L(0, 0.24, -2.15), 0.55, 0.05, 0.45);
  box(parent, M.darkWood(), ...L(0, 0.62, -2.32), 0.55, 0.8, 0.05);
  for (const dx of [-0.24, 0.24]) cyl(parent, M.darkWood(), ox + dx, 0.12, oz - 2.15, 0.025, 0.025, 0.24);
  // on the desk: inkwell, quill, loose papers, the candle
  cyl(parent, M.iron(), ox - 0.62, 1.04, oz - 1.45, 0.045, 0.055, 0.08);
  const quill = cyl(parent, M.clothWhite(), ox - 0.5, 1.06, oz - 1.35, 0.004, 0.016, 0.3, 8);
  quill.rotation.z = 1.1; quill.rotation.x = 0.4;
  box(parent, M.paper(), ...L(-0.25, 1.005, -1.15), 0.42, 0.008, 0.3, { ry: 0.18, shadow: false });
  box(parent, M.paper(), ...L(0.42, 1.005, -1.5), 0.36, 0.008, 0.26, { ry: -0.3, shadow: false });
  cyl(parent, M.brass(), ox + 0.78, 1.05, oz - 1.55, 0.05, 0.07, 0.1);
  cyl(parent, M.clothWhite(), ox + 0.78, 1.16, oz - 1.55, 0.016, 0.018, 0.13);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.5, 0.85) }));
  core.position.set(...L(0.78, 1.27, -1.55)); parent.add(core); lampMats.push(core.material as THREE.MeshBasicMaterial);
};

const buildRoom = (parent: THREE.Group, lampMats: THREE.MeshBasicMaterial[]) => {
  const [ox, , oz] = SET_O.room;
  const L = (x: number, y: number, z: number): [number, number, number] => [ox + x, y, oz + z];
  floor(parent, M.floorWood(), ox, oz, 9.5, 8.5);
  layer(parent, M.rugRed(), ox - 0.2, oz - 1.2, 2.8, 1.9);
  box(parent, M.wallPlaster(), ...L(0, 2.1, -3.55), 9.5, 4.2, 0.3, { solid: "wall" });
  box(parent, M.wallPlaster(), ...L(-3.6, 2.1, 0.2), 0.3, 4.2, 7.8, { solid: "wall" });
  // a shuttered window with a cold moonlight pane
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.68, 1.05) }));
  win.position.set(...L(1.9, 2.2, -3.38)); parent.add(win);
  box(parent, M.darkWood(), ...L(1.9, 2.2, -3.36), 0.06, 1.7, 0.04, { shadow: false });
  box(parent, M.darkWood(), ...L(1.9, 2.2, -3.36), 1.1, 0.06, 0.04, { shadow: false });
  // the bed (mattress top 0.555; the dying man sits propped at its head)
  const prev = label("bed");
  for (const dx of [-0.95, 0.95]) for (const dz of [-0.42, 0.42]) cyl(parent, M.darkWood(), ox - 0.4 + dx, 0.22, oz - 1.9 + dz, 0.045, 0.05, 0.44);
  box(parent, M.darkWood(), ...L(-1.38, 0.55, -1.9), 0.06, 0.85, 0.9);
  box(parent, M.darkWood(), ...L(0.58, 0.42, -1.9), 0.06, 0.6, 0.9);
  box(parent, M.clothWhite(), ...L(-0.4, 0.49, -1.9), 1.92, 0.13, 0.86);
  box(parent, lam("stRoomBlanket", () => ({ color: "#5d6472" })), ...L(-0.12, 0.52, -1.9), 1.3, 0.09, 0.88);
  box(parent, M.pillow(), ...L(-1.05, 0.6, -1.9), 0.4, 0.1, 0.6, { ry: -0.05 });
  addSolid([ox - 1.4, 0, oz - 2.37], [ox + 0.6, 0.58, oz - 1.43], "box", "bed");
  label(prev);
  // bedside table + candle + a cup
  box(parent, M.midWood(), ...L(1.35, 0.34, -2.2), 0.56, 0.05, 0.45, { solid: "table" });
  for (const dx of [-0.23, 0.23]) for (const dz of [-0.17, 0.17]) cyl(parent, M.darkWood(), ox + 1.35 + dx, 0.17, oz - 2.2 + dz, 0.022, 0.022, 0.34);
  cyl(parent, M.brass(), ox + 1.25, 0.41, oz - 2.25, 0.045, 0.06, 0.09);
  cyl(parent, M.clothWhite(), ox + 1.25, 0.51, oz - 2.25, 0.014, 0.016, 0.12);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.5, 0.85) }));
  core.position.set(...L(1.25, 0.61, -2.25)); parent.add(core); lampMats.push(core.material as THREE.MeshBasicMaterial);
  cyl(parent, M.clothWhite(), ox + 1.5, 0.4, oz - 2.1, 0.032, 0.026, 0.06);
  // a chair, a wardrobe, and the door frame at the room's edge (foreground dressing)
  box(parent, M.darkWood(), ...L(-2.5, 0.24, -0.6), 0.5, 0.05, 0.42);
  box(parent, M.darkWood(), ...L(-2.5, 0.66, -0.79), 0.5, 0.85, 0.05);
  for (const dx of [-0.21, 0.21]) for (const dz of [-0.17, 0.17]) cyl(parent, M.darkWood(), ox - 2.5 + dx, 0.12, oz - 0.6 + dz, 0.022, 0.022, 0.24);
  box(parent, M.darkWood(), ...L(-3.0, 1.05, -2.9), 0.9, 2.1, 0.55, { solid: "wardrobe" });
  box(parent, M.iron(), ...L(-2.62, 1.05, -2.9), 0.03, 0.16, 0.03, { shadow: false });
  box(parent, M.darkWood(), ...L(2.9, 1.15, -0.4), 0.1, 2.3, 0.12, { shadow: false });
  box(parent, M.darkWood(), ...L(2.9, 2.32, -0.4), 0.1, 0.12, 1.1, { shadow: false });
  box(parent, M.darkWood(), ...L(2.9, 1.15, 0.12), 0.1, 2.3, 0.12, { shadow: false });
};

// ---------------- the 1819 book (hero prop of the desk beat) ----------------
export const buildBook = (): THREE.Group => {
  const g = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.045, 0.35), M.bookCover());
  cover.castShadow = true; cover.receiveShadow = true;
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.036, 0.335), M.bookPages());
  pages.position.x = 0.006;
  // abstract gilt bands on the spine (no legible lettering, per the no-text rule)
  const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.252, 0.006, 0.03), M.brass());
  band1.position.set(0, 0.024, -0.1);
  const band2 = band1.clone(); band2.position.z = 0.1;
  g.add(cover, pages, band1, band2);
  return g;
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
  buildWard(groups.ward, lampMats);
  buildCourt(groups.court);
  buildBench(groups.bench, lampMats);
  buildDesk(groups.desk, lampMats);
  buildRoom(groups.room, lampMats);
  // hero pieces, parked at their home marks until world.ts poses them
  const tubeWood = buildTubeMesh(M.heroWood());
  tubeWood.position.set(BENCH_TOP[0] + 0.45, BENCH_TOP[1], BENCH_TOP[2]);
  tubeWood.rotation.z = Math.PI / 2 - 0.06; // lying on the workbench
  groups.bench.add(tubeWood);
  const tubePaper = buildPaperTube();
  tubePaper.position.set(-1.62, 0.42, BED_Z + 0.02); // on the hero bed's side table
  tubePaper.rotation.z = Math.PI / 2;
  groups.ward.add(tubePaper);
  const halfA = buildTubeHalf(M.heroWood(), false);
  const halfB = buildTubeHalf(M.heroWood(), true);
  halfA.position.set(BENCH_TOP[0] - 0.3, BENCH_TOP[1], BENCH_TOP[2] + 0.12);
  halfA.rotation.z = Math.PI / 2;
  halfB.position.set(BENCH_TOP[0] - 0.3 + 0.155, BENCH_TOP[1], BENCH_TOP[2] + 0.12);
  halfB.rotation.z = Math.PI / 2;
  groups.bench.add(halfA, halfB);
  const book = buildBook();
  book.position.set(DESK_TOP[0] + 0.55, DESK_TOP[1] + 0.024, DESK_TOP[2] + 0.05);
  book.rotation.y = -0.2;
  groups.desk.add(book);
  return { groups, lampMats, tubeWood, tubePaper, tubeHalves: [halfA, halfB], book };
};
