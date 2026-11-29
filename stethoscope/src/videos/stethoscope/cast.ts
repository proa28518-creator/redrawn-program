// Our cast as lit flat sprites in the 3D world (stethoscope story). Each frame every character asks for a drawing
// (a key + a draw call); the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by
// cardShade(); standing ones get a soft multiply contact blob. Effects are unlit cards. Cards, effects and blobs live
// on the NOINK layer (no world ink on their quads).
// FOUNDATION BUILD: the template's staging infrastructure is kept verbatim; the train cast/stage is replaced by the
// 1816 cast and the ten gap pose clips (poses.ts section below), parameterised by event frames so ANY storyboard
// can call them. Shot staging (stage()) arrives with the approved storyboard.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxPuff, fxCreak, fxContact, fxShadow, fxRing, Outfit, Expr, ExprIn, exprSnaps, FrontOpts, SideOpts, Prop, pullHand } from "./toon";
import { LAENNEC, LAENNEC_OLD, PATIENT, NEPHEW, doctor, child, wardPatient, fxPinHand, fxVibration, fxLedger } from "./stethofx";
import { fxGlowCol, fxSparkle } from "./diedfx";
import { FPS, B, LEADF, clamp01, smooth, talkAt, wordFrames } from "./words";
import type { V3 } from "./layout";
import { groundAt } from "./solids";
import { SH, SHOTS, ROLL, BORE, CHEST1, EAR1, PRESS, CHECK, MEMORY, PIN, WIDE_EYES, RIPPLE0, RIPPLE1,
  LISTEN, TAP, JOY, ASSEMBLED, TWIST, POCKET, MATCH, PLACE_BOOK, SPREAD, COUGH, DYING, GUIDE, HEARD, GAZE, LOWER, GOLD0,
  RIPPLE } from "./story";
import {BED_X, BED_Z, BEAM_Y,bedsideAt, chestAt, PATIENT_POS, LAENNEC_BEDSIDE, CHILD_A, CHILD_B, PIN_POINT,
  BENCH_DOCTOR, DISSECT_DOCTOR, SKETCH_POINT, SPECIMEN_POINT, BINDER_POS, ROOM_BED, NEPHEW_POS } from "./layout";
/** a mark between -0.5 and 0.3 m is relative to the ground under it (feet ON the floor, step or kerb); higher or deep
 *  underground (the tunnel) = absolute */
const onGround = (x: number, y: number, z: number) => (y < 0.3 && y > -0.5 ? Math.max(0, y) + groundAt(x, z) : y); // a crouch never pushes the feet into the floor
import type { LightName } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (glow, dust) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; add: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    // glows: additive and over-bright, so the bloom pass picks them up at night
    this.add = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, color: new THREE.Color(1.6, 1.6, 1.6) });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(mode: "cut" | "soft" | "add", tint = 1) {
    this.mesh.material = mode === "soft" ? this.soft : mode === "add" ? this.add : this.mat;
    this.mat.color.setScalar(tint);
    this.add.color.setScalar(1.6 * Math.max(1, tint)); // tint > 1: an HDR glow (lantern cores, sparks) that the bloom picks up
  }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.add.map = t; this.mesh.renderOrder = this.mesh.material === this.add ? 2 : 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
  /** vertical stretch of the card about the soles (breath, squash and stretch) */
  sy?: number;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; mode?: "cut" | "soft" | "add"; tint?: number;
  /** upright card fixed to a wall, facing world yaw (instead of facing the lens) */
  wallYaw?: number };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3; fov?: number };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: LightName = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
/** a blink across every expression swap (motion-camera.md): half / shut / shut / half around each swap frame */
const swapLid = (t: number, swaps?: number[]) => {
  if (!swaps) return undefined;
  const f = Math.round(t * FPS);
  for (const fs of swaps) { const k = f - (fs - 2); if (k >= 0 && k < 4) return LID[k]; }
  return undefined;
};
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
/** expression by time: [[from-word-time (s), expr], ...]; changes land LEAD before the word */
const exprAt = (t: number, seq: [number, Expr][]) => { let e = seq[0][1]; for (const [ts, x] of seq) if (t >= ts / FPS - LEAD) e = x; return e; };
/** default frames for a face to slide from one expression to the next (exprMorph) */
export const MORPH = 10;
const ease5 = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
/** expression by frame that SLIDES instead of cutting: [[frame, expr, dur?], ...] (first entry = the starting face).
 *  Each change eases (smootherstep) from the face before it over dur frames (MORPH = 10; 25-40 for a slow dawning
 *  smile), half-way LEADF frames before its key frame, so the face already reads on the word. A change interrupted by
 *  the next one starts from where it had got to. Spread into stand()/walk()/profile():
 *    stand(out, cam, t, who, at, { ...exprMorph(f, [[0, "neutral"], [at(3, "smiled"), "smile", 30]]), arm: ... })
 *  blinks = the half-way frames of changes with a part that cannot slide (exprSnaps): a blink hides the switch. */
export const exprMorph = (f: number, seq: [number, Expr, number?][]): { expr: ExprIn; blinks: number[] } => {
  let e: ExprIn = seq[0][1];
  const blinks: number[] = [];
  for (let i = 1; i < seq.length; i++) {
    const [fk, to, dur = MORPH] = seq[i], mid = fk - LEADF, f0 = mid - dur / 2;
    if (exprSnaps(seq[i - 1][1], to)) blinks.push(Math.round(mid));
    if (f < f0) continue;
    const k = ease5((f - f0) / dur);
    e = k >= 1 ? to : { from: e, to, k }; // an unfinished change carries on inside the next one (no jump)
  }
  return { expr: e, blinks };
};


type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1, dark = 0): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = (who.i % 7) + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const dk = q(dark, 20), key = (view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`) + (dk ? `|d${dk}` : "");
  const draw = (p: Pen) => {
    if (view.side) bodySide(p, who.o, s2); else bodyFront(p, who.o, f2);
    if (dk) { const g = p.g; g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(14,10,24,${dk})`; g.fillRect(0, 0, 600, 1000); g.restore(); }
  };
  return { key, x, y, z, scale, mirror, draw, size: [w, h, k] };
};

const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.12, 0.13, 0.24] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.075, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.08, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- key curves (references/reports/acting_gap.md) ----------------
/** a body key n frames after it starts: a 3 f anticipation (7 % the other way), fast out over d f, overshoot os of the
 *  move, settle over s f, then hold at 1 */
export const ANTIC = 3;
export const hit = (n: number, d = 4, os = 0.28, s = 8) =>
  n <= 0 ? (n > -ANTIC ? -0.08 * Math.sin((Math.PI * (n + ANTIC)) / ANTIC) : 0)
    : n < d ? 1 - (1 - n / d) ** 2 : n < d + s ? 1 + os * Math.sin((Math.PI * (n - d)) / s) * (1 - (n - d) / s) : 1;
/** go from a to b with hit() starting at frame f0 (chain keys: key(f, [[f0, v0], [f1, v1], ...])) */
export const keys = (f: number, ks: [number, number][]) => {
  let v = ks[0][1];
  for (let i = 1; i < ks.length; i++) if (f > ks[i][0] - ANTIC) { const prev = v; v = prev + (ks[i][1] - prev) * hit(f - ks[i][0]); } else break;
  return v;
};
/** a slow size change (someone swelling with pride or rage, shrinking with shame) that still lands alive:
 *  [[frame, scale, dur?], ...] (first = the starting size). Each change starts on its frame, eases in (smootherstep) to
 *  os past the target at 82 % of dur, then settles onto it over the rest plus 8 f. Feed it to stand()/walk()/profile()
 *  `scale`: the card grows from the soles, so the feet stay on the ground, and the ground shadow grows with it. */
export const sizeAt = (f: number, ks: [number, number, number?][], os = 0.06) => {
  let v = ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    const [f0, to, dur = 20] = ks[i];
    if (f < f0) break;
    const n = (f - f0) / dur, d = to - v, up = 0.82, rest = 1 - up + 8 / dur;
    v = v + d * (n <= up ? (1 + os) * ease5(n / up) : 1 + os * (1 - ease5((n - up) / rest)));
  }
  return v;
};
/** hauling on something that will not give (a locked door): from f0 the hands take the handle (grip over 5 f), then
 *  `tugs` yanks every `every` f, each a fast lean back with overshoot (hit()) and a part release, then a slump to 0.15.
 *  Pass the whole result as profile()'s `tug` (pose, grip, strain tremble, flush, sweat, squash) and to pullFx() (the
 *  door's strain ticks and dust). rattle (-1..1, damped, on every yank) shakes a knob / door mesh of the set a few mm.
 *  - squash: a 3 f squash before each yank, a stretch on it, a small squash on the recoil
 *  - flush: the face warms to red over the tugs (peak on the last), cools over 40 f after the slump
 *  - sweat: two drops fly off the head after each yank (0..1 over 10 f, undefined between)
 *  - yanks: the yank frames (SFX door_yank / effort grunts land on these) */
export const tugAt = (f: number, f0: number, tugs = 3, every = 12) => {
  const ks: [number, number][] = [[f0 - 99, 0], [f0 + 2, 0.15]];
  const yanks: number[] = [];
  for (let i = 0; i < tugs; i++) { const a = f0 + 7 + i * every; yanks.push(a); ks.push([a, 1], [a + Math.round(every * 0.55), 0.4]); }
  ks.push([f0 + 7 + tugs * every + 4, 0.15]);
  let rattle = 0, strain = 0, sq = 0, sweat: number | undefined;
  for (const [j, a] of yanks.entries()) {
    const n = f - a;
    if (n >= 0 && n < 12) rattle += Math.sin(n * 2.4) * Math.exp(-n / 3);
    if (n >= -2 && n < every) strain = Math.max(strain, (0.6 + 0.4 * (j / Math.max(1, tugs - 1))) * (n < 2 ? 1 : 1 - (n - 2) / every));
    if (n >= -3 && n < 0) sq = Math.max(sq, 0.45 * smooth((n + 3) / 3));
    if (n >= 0 && n < 14) sq += -0.9 * Math.exp(-n / 2.6) * Math.cos(n * 0.85);
    if (n >= 1 && n < 11) sweat = (n - 1) / 10;
  }
  const end = f0 + 7 + tugs * every + 4, last = yanks[yanks.length - 1] ?? f0;
  const flush = f < f0 ? 0 : f < last ? 0.25 + 0.75 * smooth((f - f0) / Math.max(1, last - f0)) : f < end ? 1 : 1 - smooth((f - end) / 40);
  return { pose: keys(f, ks), grip: clamp01(hit(f - f0, 5, 0.1, 6)), rattle: clampN(rattle, 1), strain: clamp01(strain),
    squash: clampN(sq, 1), flush: clamp01(flush) * clamp01((f - f0) / 6), sweat, yanks };
};
/** where the mode "pull" hands meet the handle, in metres from the feet: `fwd` ahead (the way the profile faces), `up`
 *  above the ground, and `hand` (canvas units) to pass as the pull `hand`. Give `up` (metres) for a handle at a set
 *  height (a door knob); scale is the card scale. */
export const pullReach = (o: Outfit, seed = 1, up?: number, scale = 1) => {
  const h = pullHand(o, seed, up === undefined ? undefined : 975 - up / (SU * scale));
  return { fwd: (h[0] - 300) * SU * scale, up: (975 - h[1]) * SU * scale, hand: h };
};
/** where to stand to pull a handle at world point `knob`, facing (dx, dz): the card turns to the camera, so the feet go
 *  on the card plane through the knob and the hands land on it from this camera. Returns the feet and the pull `hand`.
 *  Keep the camera still (or slow) in a pull shot: a camera that swings round slides the hands off the knob. */
export const pullSpot = (cam: CamInfo, knob: V3, who: Who, dx: number, dz: number, scale = 1): { at: V3; hand: [number, number] } => {
  const seed = (who.i % 7) + 1;
  let x = knob[0] - dx, z = knob[2] - dz, r = pullReach(who.o, seed, 1, scale);
  for (let k = 0; k < 4; k++) {
    const gy = onGround(x, 0, z), nx = cam.pos.x - x, nz = cam.pos.z - z, nl = Math.hypot(nx, nz) || 1;
    let rx = nz / nl, rz = -nx / nl; if (rx * dx + rz * dz < 0) { rx = -rx; rz = -rz; } // the card's sideways axis, toward the knob
    r = pullReach(who.o, seed, knob[1] - gy, scale); x = knob[0] - rx * r.fwd; z = knob[2] - rz * r.fwd;
  }
  return { at: [x, onGround(x, 0, z), z], hand: r.hand };
};
/** a laugh: the shoulders bounce about every 5 f (body up on each "ha"), the head jiggles, easing out over `dur` f */
export const laughAt = (f: number, f0: number, dur = 30) => {
  const n = f - f0;
  if (n < 0 || n > dur) return { sy: 0, roll: 0, head: 0 };
  const env = Math.min(1, n / 2) * (1 - (n / dur) ** 2), b = Math.abs(Math.sin((Math.PI * n) / 5));
  return { sy: 0.035 * b * env, roll: 0.02 * Math.sin((Math.PI * n) / 5) * env, head: 4 * Math.sin((Math.PI * n) / 10) * env };
};

// ---------------- motion memory (secondary motion, squash and stretch) ----------------
// world.ts runs the set's stage() a second time, 2 f earlier, into a throwaway stage first (the "ghost" pass); every
// person records how they were posed then, so this frame can tell how fast the body is moving: the hat and hair trail
// that motion (drag) and the card stretches a little along it. Pure: both passes are functions of the frame only.
type Motion = { x: number; z: number; ang: number; arm: number };
let GHOST: Map<string, Motion> | null = null;
let PREV = new Map<string, Motion>();
export const GHOST_LAG = 2;
export const ghostBegin = () => { GHOST = new Map(); };
export const ghostEnd = () => { PREV = GHOST ?? new Map(); GHOST = null; };
const motion = (who: Who, m: Motion) => {
  const k = `${who.okey}|${who.i}`;
  if (GHOST) { GHOST.set(k, m); return null; }
  return PREV.get(k) ?? null;
};
const clampN = (v: number, a: number) => Math.max(-a, Math.min(a, v));
/** drag (deg) and stretch (fraction) from the body's angular speed d (deg over GHOST_LAG frames) and arm speed */
const follow = (d: number, dArm: number) => ({ drag: Math.round(2 * clampN(-1.1 * d, 6)) / 2, stretch: Math.min(0.035, 0.0022 * Math.abs(d) + 0.03 * Math.abs(dArm)) });
/** a one-shot accent: out in 3 f, back with a damped swing over ~10 f (0 outside) */
const pulse = (n: number) => (n < 0 || n > 14 ? 0 : n < 3 ? 1 - (1 - n / 3) ** 2 : Math.exp(-(n - 3) / 4) * Math.cos((n - 3) * 0.45));

// ---------------- staging helpers ----------------
type Opt = { expr?: ExprIn; blinks?: number[]; prop?: Prop; arm?: FrontOpts["arm"]; mode?: FrontOpts["mode"]; wave?: number; look?: number; headTilt?: number; scale?: number; noBlob?: boolean; lid?: number;
  tilt?: number; reach?: number; swaps?: number[]; dark?: number; glassesDrop?: number; flare?: number; armK?: number; talk?: number; sy?: number; still?: boolean;
  /** whole-body lean (deg); armK already eased with hit() (may overshoot); talkBeat: the line this person is speaking (drives head nods/tilts) */
  lean?: number; armRaw?: boolean; talkBeat?: number;
  /** a laugh starting on this frame (shoulders bounce, head jiggles) for laughFor frames (30) */
  laugh?: number; laughFor?: number };
/** someone standing (or sitting) facing the lens */
const stand = (out: Stage, cam: CamInfo, t: number, who: Who, at: V3, o: Opt = {}) => {
  const fo: FrontOpts = { mode: o.mode ?? "stand", expr: o.expr ?? "neutral", prop: o.prop ?? null, arm: o.arm, wave: o.wave, look: o.look ?? 0,
    headTilt: o.headTilt ?? 0, tilt: o.tilt ?? 0, reach: o.reach, blink: o.lid ?? swapLid(t, o.swaps) ?? swapLid(t, o.blinks) ?? lidAt(t, who.i), glassesDrop: o.glassesDrop, flare: o.flare,
    armK: o.armK, talk: o.talk, lean: o.lean, armRaw: o.armRaw ?? o.armK !== undefined }; // hit()-eased arms keep their overshoot
  // nobody is ever frozen. Leads: a slow breath, a weight-shift sway, the head drifting, the eyes darting now and then.
  // Extras and held poses (still): a smaller breath and sway; extras also tip the head to a new angle every ~2.5 s.
  const f = Math.round(t * FPS), lead = !who.okey.startsWith("folk") && !o.still && fo.mode !== "fall", ph = who.i * 1.7;
  let sy = o.sy ?? 1, roll = 0;
  if (!lead && fo.mode !== "fall") {
    sy += 0.008 * Math.sin((2 * Math.PI * t) / 3.4 + ph);
    roll += 0.007 * Math.sin((2 * Math.PI * t) / 4.9 + ph);
    if (!o.still) {
      const P = 75, sl = Math.floor((f + 97 * hh(who.i, 4)) / P), f0 = Math.round(sl * P - 97 * hh(who.i, 4));
      const tgt = Math.round((hh(sl, who.i + 3) - 0.5) * 8), prev = Math.round((hh(sl - 1, who.i + 3) - 0.5) * 8);
      fo.headTilt = (fo.headTilt ?? 0) + Math.round(2 * (prev + (tgt - prev) * hit(f - f0, 6, 0.2, 8))) / 2;
    }
  }
  if (lead) {
    sy += 0.014 * Math.sin((2 * Math.PI * t) / 3.1 + ph);
    roll += 0.014 * Math.sin((2 * Math.PI * t) / 4.3 + ph);
    fo.headTilt = (fo.headTilt ?? 0) + Math.round(10 * Math.sin((2 * Math.PI * t) / 5.3 + ph)) / 2 + (who.i % 2 ? 4 : -4);
    if (o.tilt === undefined) fo.tilt = (who.i % 2 ? 5 : -5) + 2 * Math.sin((2 * Math.PI * t) / 6.1 + ph); // a stance, not a soldier at attention
    if (o.look === undefined) { const slot = Math.floor(t / 1.7 + hh(who.i, 3)); fo.look = [0, 0.35, 0, -0.35][Math.floor(hh(slot, who.i) * 4)]; }
  }
  // talk drive (reference: head moving in ~83 % of frames while speaking): a nod on every word onset with a dip before
  // it, and a new head-tilt target every 3 words reached with hit()
  if (lead && o.talkBeat !== undefined) {
    const on = wordFrames(o.talkBeat), last = on.filter((w) => w <= f + 2);
    if (last.length && f < on[on.length - 1] + 30) {
      const w0 = last[last.length - 1];
      sy += 0.012 * pulse(f - w0) - (f >= w0 - 2 && f < w0 ? 0.006 : 0);
      const ph3 = Math.floor((last.length - 1) / 3), fk = on[ph3 * 3];
      const tgt = (hh(ph3, who.i + 11) - 0.5) * 16, prev = ph3 ? (hh(ph3 - 1, who.i + 11) - 0.5) * 16 : 0;
      fo.headTilt = (fo.headTilt ?? 0) + prev + (tgt - prev) * hit(f - fk);
      fo.tilt = (fo.tilt ?? 0) + 2.5 * pulse(f - w0) * (last.length % 2 ? 1 : -1);
      // the hands talk too: a held pose beats on every word; empty hands open into a new gesture every 3 words
      if (fo.arm && fo.armK !== undefined) fo.armK += 0.12 * pulse(f - w0);
      else if (!fo.arm && !fo.prop) {
        const fe = (ph3 + 1) * 3 < on.length ? on[(ph3 + 1) * 3] - 5 : on[on.length - 1] + 14;
        fo.arm = (["chest", "reach", "shrug"] as const)[Math.floor(hh(ph3, who.i + 5) * 3)];
        fo.armK = 0.55 * (hit(f - fk, 4, 0.3, 8) - hit(f - fe, 5, 0.1, 6)) + 0.08 * pulse(f - w0); fo.armRaw = true;
      }
    }
  }
  // a laugh: the shoulders bounce
  if (o.laugh !== undefined) { const l = laughAt(f, o.laugh, o.laughFor); sy += l.sy; roll += l.roll; fo.headTilt = (fo.headTilt ?? 0) + l.head; }
  // secondary motion and stretch from how fast the body turned since the ghost pass (2 f ago)
  const ang = (fo.tilt ?? 0) + (fo.lean ?? 0) + 0.6 * (fo.headTilt ?? 0), mPrev = motion(who, { x: at[0], z: at[2], ang, arm: fo.armK ?? 0 });
  if (mPrev && fo.mode !== "fall") {
    const fl = follow(ang - mPrev.ang, (fo.armK ?? 0) - mPrev.arm);
    fo.drag = fl.drag; sy += fl.stretch;
  }
  // a pop on every change (reference: no body squash; the energy is a quick roll/position pop): 2 f of 1.5 % squash,
  // a 2 % stretch, and a 3 deg roll that swings back
  for (const fs of o.swaps ?? []) {
    const k = f - fs;
    if (k >= -2 && k < 0) sy -= 0.015 * (k + 3) / 3;
    else if (k >= 0 && k < 9) sy += 0.02 * Math.cos(k * 0.75) * (1 - k / 9);
    roll += 0.052 * pulse(k) * (who.i % 2 ? 1 : -1);
  }
  const gy = onGround(at[0], at[1], at[2]);
  out.places.push(person(cam, who, at[0], gy, at[2], { side: false, mirror: false }, fo, {}, o.scale ?? 1, o.dark ?? 0));
  const pl = out.places[out.places.length - 1]; pl.sy = sy; pl.roll = (pl.roll ?? 0) + roll;
  if (!o.noBlob && fo.mode !== "sit") blob(out, at[0], gy, at[2], o.scale ?? 1);
};
/** someone in profile facing world direction (dx, dz) (ears on the wall, pacing) */
const profile = (out: Stage, cam: CamInfo, t: number, who: Who, at: V3, dx: number, dz: number,
  so: SideOpts & { dark?: number; blinks?: number[]; scale?: number; strain?: number; tug?: ReturnType<typeof tugAt> } = {}) => {
  const mirror = dx * cam.right.x + dz * cam.right.z < 0, { dark, blinks, scale, tug, ...so3 } = so;
  // a tugAt() result fills the pull channels (explicit options still win)
  const { strain = tug?.strain, ...so2 } = so3;
  if (tug) Object.assign(so2, { pose: so2.pose ?? tug.pose, reach: so2.reach ?? tug.grip, flush: so2.flush ?? tug.flush,
    sweat: so2.sweat ?? tug.sweat, squash: so2.squash ?? tug.squash });
  const gy = onGround(at[0], at[1], at[2]), ph = who.i * 1.7, pull = so2.mode === "pull";
  // pull: the hands are fixed on the handle, so the breath and a strain tremble (strain 0..1, tugAt) rock the upper body
  // instead of the card (a card sway would slide the hands off the knob)
  if (pull) so2.shake = (so2.shake ?? 0) + 0.9 * Math.sin((2 * Math.PI * t) / 3.3 + ph) + 1.4 * (strain ?? 0) * Math.sin(t * FPS * 2.3);
  out.places.push(person(cam, who, at[0], gy, at[2], { side: true, mirror }, {}, { mode: "stand", blink: swapLid(t, blinks) ?? lidAt(t, who.i), ...so2 }, scale ?? 1, dark ?? 0));
  // never frozen: a breath and a slow sway
  const pl = out.places[out.places.length - 1];
  if (!pull) { pl.sy = 1 + 0.01 * Math.sin((2 * Math.PI * t) / 3.3 + ph); pl.roll = (pl.roll ?? 0) + 0.008 * Math.sin((2 * Math.PI * t) / 4.7 + ph); }
  blob(out, at[0], gy, at[2], scale ?? 1);
};
/** someone walking from a to b over [t0, t1] (s); front view when coming at the lens, profile otherwise */
const walk = (out: Stage, cam: CamInfo, t: number, who: Who, a: V3, b: V3, t0: number, t1: number, o: Opt = {}) => {
  const u = clamp01((t - t0) / (t1 - t0)), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u;
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, v = L / (t1 - t0);
  const phase = q(((t * v) / 1.4 + hh(who.i, 5)) % 1, 120), view = viewOf(cam, x, z, dx / L, dz / L), moving = u > 0 && u < 1;
  // the step: squash on each footfall, stretch through the passing pose (two per cycle); the hat bobs a beat behind
  const f = Math.round(t * FPS), st = moving ? Math.cos(4 * Math.PI * phase) : 0, drag = moving ? Math.round(2 * 2.5 * Math.sin(4 * Math.PI * phase - 1.2)) / 2 : 0;
  const lf = o.laugh !== undefined ? laughAt(f, o.laugh, o.laughFor) : { sy: 0, roll: 0, head: 0 };
  const fo: FrontOpts = { mode: moving ? "stroll" : "stand", phase, expr: o.expr ?? "neutral", look: 0, blink: swapLid(t, o.blinks) ?? lidAt(t, who.i), prop: o.prop ?? null, wave: o.wave, drag, headTilt: Math.round(2 * lf.head) / 2 };
  const so: SideOpts = { mode: moving ? "march" : "stand", phase, expr: o.expr ?? "neutral", stomp: 0.55, stride: 0.875 * view.fs, blink: swapLid(t, o.blinks) ?? lidAt(t, who.i), prop: o.prop ?? undefined, drag };
  const gy = onGround(x, y, z);
  out.places.push(person(cam, who, x, gy, z, view, fo, so, o.scale ?? 1, o.dark ?? 0));
  const pl = out.places[out.places.length - 1];
  pl.sy = 1 - 0.018 * st + lf.sy + 0.008 * Math.sin((2 * Math.PI * t) / 3.2 + who.i); pl.roll = (pl.roll ?? 0) + lf.roll;
  blob(out, x, gy, z, o.scale ?? 1); // no motion record: a stand() right after a walk starts without a drag pop
};
/** a flat card lying on a surface (letters, the map, coins, flowers) */
const flat = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, rot = 0) =>
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w, h: (w * ch) / cw, flat: true, rot });
/** warm glow at a lamp (night only; small by day) */
const glow = (out: Stage, at: V3, size: number, k = 1) =>
  out.fx.push({ key: "glow", cw: 256, ch: 256, draw: (p) => fxGlowCol(p, "255,190,110"), x: at[0], y: at[1], z: at[2], w: size, h: size, mode: "add", tint: k });
const puff = (out: Stage, t: number, t0: number, at: V3, size = 1.6) => {
  const u = (t - t0) / 0.5;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `puff${q(u, 20)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(u, 20)), x: at[0], y: at[1] + 0.9, z: at[2] + 0.05, w: size, h: size, mode: "soft" });
};


// ---------------- acting curves (motion-camera.md section 3) ----------------
/** an action landing on frame fw: 3-4 f wind-up, held ~7 f, a 1-frame strike on fw, then `after` frames since */
const action = (f: number, fw: number, up = 4, hold = 7) => {
  const s = fw - hold - up;
  if (f < s) return { wind: 0, struck: false, after: -1 };
  if (f < fw - hold) return { wind: smooth((f - s) / up), struck: false, after: -1 };
  if (f < fw) return { wind: 1, struck: false, after: -1 };
  return { wind: 1, struck: true, after: f - fw };
};
/** a startle on frame fa: 2 f crouch, a 6-8 f hop, landing; y offset in metres and a lean-back in degrees */
const startle = (f: number, fa: number, k = 1) => {
  const n = f - (fa - 2);
  if (n < 0 || n > 10) return { y: 0, tilt: 0 };
  if (n < 2) return { y: (-0.035 * k * (n + 1)) / 2, tilt: 2 * k };
  const u = (n - 2) / 8;
  return { y: 0.13 * k * 4 * u * (1 - u), tilt: -6 * k * Math.sin(Math.PI * u) };
};
/** a sip: the cup rises to the mouth over 6 f, stays `stay` f, comes down over 6 f */
const sip = (f: number, f0: number, stay = 14) => {
  const n = f - f0;
  return n < 0 ? 0 : n < 6 ? smooth(n / 6) : n < 6 + stay ? 1 : n < 12 + stay ? 1 - smooth((n - 6 - stay) / 6) : 0;
};


// ---------------- Paris cast ----------------
const castMember = (i: number, o: Outfit, okey: string): Who => ({ i,o, okey});
export const C = {
 laennec:castMember(3, LAENNEC, "laennec"),
  laennecOld: castMember(3, LAENNEC_OLD, "laennecOld"),
 patient:castMember(5, PATIENT, "patient"),
  nephew: castMember(7, NEPHEW, "nephew"),
};
export const docWho = (i: number) => castMember(i, doctor(i), `folkdoc${i}`);
export const patWho = (i: number) => castMember(i,wardPatient(i), `folkpat${i}`);
export const kidWho = (i: number) => castMember(i, child(i), `kid${i}`);
export const orderlyWho = castMember(9, doctor(2), "orderly");
const BINDER:Outfit ={ ...doctor(0), jacket: "#dfceb2", dress: "#815737", pants:"#544235", buttons: "#705237" };
export const binderWho = castMember(13, BINDER, "binder");

// ---------------- ink inserts ----------------
/** Folded linen, 240 x 160. */
export const fxLinen= (p:Pen) => {
  for (let i = 0; i < 3;i++){
   const x =16+ (i % 2) * 6,y = 100- i *25;
   p.poly([[x, y],[x + 34, y - 14], [x + 200, y - 12], [x + 201, y +15], [x + 170, y + 28], [x, y+ 25]], i=== 1 ? "#ede3cc" : "#faf4e4", 3);
   p.stroke([[x + 5, y + 6],[x +169,y + 9], [x+ 196, y - 2]], 2, "#cabfa8");
  }
};
/** Onebrush-loaded crescent, 160 x 96.*/
export const fxRippleSeg = (p: Pen,k: number) =>{
  const g = p.g, crown = 21 - 14 * Math.sin(k * Math.PI);
  g.fillStyle = "#50404a"; g.beginPath(); g.moveTo(12, 78);
 g.bezierCurveTo(43, crown, 103, crown - 8, 148, 68);
 g.bezierCurveTo(99, crown + 2, 55, crown + 10, 12, 78); g.fill();
};
/** One outlined lungon an unmarked sheet, 240 x 280. */
export const fxLungSketch=(p: Pen) =>{
  const g= p.g;
 p.poly([[8,10], [232,7], [230, 270], [10, 273]], "#f2e6cd", 2);
  g.beginPath(); g.moveTo(142,43);
  g.bezierCurveTo(108, 28, 58, 127,54,211);
  g.bezierCurveTo(52, 245, 96, 220, 139, 216);
 g.bezierCurveTo(177, 210, 174, 163, 152, 142);
 g.bezierCurveTo(138, 123, 162, 62, 142, 43); g.closePath();
  g.strokeStyle = "#645344"; g.lineWidth = 2; g.stroke();
  const wash =g.createRadialGradient(91, 182, 3, 91,182, 30);
  wash.addColorStop(0, "rgba(70,59,58,.52)"); wash.addColorStop(1, "rgba(70,59,58,0)");
  g.fillStyle = wash; g.fill();
};
/** Shallowenamel specimen dish, 280 x 200. */
export const fxLungSpecimen =(p:Pen) => {
  p.ell(140, 103,131,87,"#ada89c",3);
p.ell(140, 99, 119, 75, "#ddd5c2", 2);
const g = p.g; g.fillStyle = "#a67770"; g.beginPath(); g.moveTo(156,38);
 g.bezierCurveTo(122, 33, 68,94,68,145);
  g.bezierCurveTo(68, 169, 107, 150, 150, 149);
 g.bezierCurveTo(185, 147, 193, 121,168,99);
  g.bezierCurveTo(156, 86, 178, 46, 156, 38); g.closePath(); g.fill();
};

// The foundation's named stethofx import omits fxPaper. Keep this small hand insert local.
const paperInsert = (p: Pen, k: number) =>{
  const h = 66 - 45* k, dy = 22* k, rx = 13 * k;
  p.poly([[52, 150- h], [248, 150 - h- dy], [248, 150 + h -dy],[52, 150 +h]], "#f4ecd6", 5);
  if (rx > 0) {
 p.ell(248,150 -dy,rx,h, "#e7dcc0", 4);
  p.ell(248,150- dy,rx* 0.5,h * 0.58, "#cbbd97", 2);
  }
};

// ---------------- frame-driven pose clips ----------------
type FaceKeys= Parameters<typeof exprMorph>[1];
const lastPlace = (out: Stage) =>out.places[out.places.length - 1];
export const poseAuscultate = (out: Stage, cam: CamInfo, t:number, f: number, who: Who, at: V3,dirX: number, exprSeq: FaceKeys, fFrom = exprSeq[0][0])=> {
  profile(out, cam, t, who, at, dirX, 0,{ reach: clamp01(hit(f - fFrom, 12, 0)), ...exprMorph(f, exprSeq) });
  const pl = lastPlace(out);
  pl.roll=(pl.roll ?? 0) + (pl.mirror ? 0.05 : -0.05);
};
export const poseRollPaper = (out: Stage, cam: CamInfo, t:number, f:number, who: Who, at: V3) => {
  stand(out, cam, t, who, at, { prop:f < ROLL ? "letter" : null, arm: f < BORE ? "chest":"reach",
    armK: f < BORE ? 0.8 :hit(f - BORE), armRaw: true});
  if(f < ROLL || f >= BORE) return;
  const k= q(smooth(clamp01((f - ROLL) /12)), 24), pl = lastPlace(out);
  const dx = cam.pos.x - pl.x, dz = cam.pos.z -pl.z, d = Math.hypot(dx, dz) || 1;
  out.fx.push({key: `paper|${k}`, cw: 300, ch: 300, draw: p => paperInsert(p,k),
    x:pl.x+ 0.05 * dx/ d, y: pl.y+ 1.22, z: pl.z + 0.05 *dz / d, w: 0.34, h: 0.34 });
};
export const poseEarListen = (out: Stage, cam: CamInfo, t: number, f: number, who: Who, at: V3, leanK: number, exprSeq: FaceKeys) => {
  profile(out, cam, t, who, at, 1, 0, { reach: 0.85 * leanK, squash: 0.38 * leanK, ...exprMorph(f, exprSeq) });
  lastPlace(out).roll = (lastPlace(out).roll ?? 0) - 0.04 * leanK;
};
export const posePatientLying = (out: Stage, cam: CamInfo, t: number, who: Who, bedX: number) => {
  // Lying along the bed: stand() draws the upright card; a quarter-turn roll
  // on the placed card lays the figure along the bed— feet at the footboard
  // (+x end), head toward -x onto the pillow. y sits just above the mattress
  // top (0.63) so the mattress edge tucks the figure's lower edge.
 stand(out,cam, t, who, [bedX + 0.95, 0.78, BED_Z], { mode: "stand",still: true,noBlob: true, expr: "tired" });
  lastPlace(out).roll = (lastPlace(out).roll ?? 0) + Math.PI / 2;
};
export const poseEarBend = (
  out: Stage, cam: CamInfo, t: number, f: number,
  who: Who, bedX: number, leanK: number
) => {
  const k = clamp01(leanK);
  stand(out, cam, t, who, [bedX + 0.25, 0, -2.62], {
    still: true,
    tilt: 0,
    lean: -70 * k, // bodyFront: negative tips the head to screen left
    sy: 1 - 0.10 * k,
    ...exprMorph(f, [[0, "thinking"]])
  });
};
export const poseEarToChest = (out: Stage, cam: CamInfo, t:number, f:number,who: Who, at: V3,fLean: number, refused: boolean,
  exprSeq: FaceKeys = refused ? [[0,"neutral"], [CHECK, "sheepish"]] : [[0, "thinking"]]) => {
  // Stretch the checked gesture's clock andsuppress the overshoot: a pause, not a flinch.
  const lean = refused ?13* (clamp01(keys((f-CHECK +22) / 4, [[-20, 0], [0, 1]]))-
  clamp01(keys((f-CHECK + 2) / 5, [[-20, 0], [0,1]]))) : keys(f, [[fLean - 20, 0], [fLean- 4,26]]);
  stand(out, cam,t, who, at, { lean, headTilt:7,...exprMorph(f, exprSeq) });
};
export const posePinScratch = (out: Stage, cam: CamInfo, t:number, f:number, who:Who,at: V3, dx = -1,dz =0, pinAt: V3 =PIN_POINT)=> {
profile(out,cam, t, who,at,dx,dz, { scale: 0.72,reach:0.4 +0.55 *hit(f -PIN,4,0.08) });
  if (f< PIN)return;
const k = q(((f - PIN)%9) / 9, 9);
 out.fx.push({key:`pinHand|${k}`, cw: 300,ch: 300,draw: p=> fxPinHand(p, k),
  x:pinAt[0], y: pinAt[1], z: pinAt[2], w: 0.32, h: 0.32});
};
export const poseBeamListen = (out: Stage, cam: CamInfo, t:number, f:number, who:Who,at: V3, dx = -1,dz =0, crouch = 0.8)=> {
profile(out,cam, t, who, at, dx, dz, {scale: 0.72, ...exprMorph(f, [[0, "neutral"], [WIDE_EYES, "awe",14]]) });
 lastPlace(out).sy =crouch;
};
export const poseRipple = (
  out: Stage, _cam: CamInfo, _t: number, f: number,
  from: V3 = PIN_POINT, to: V3 = CHILD_B
) => {
  const { f0, f1 } = RIPPLE;
  if (f < f0 || f >= f1 + 10) return;

  const u = clamp01((f - f0) / Math.max(1, f1 - f0));
  const fade = 1 - clamp01((f - f1) / 10);
  for (let i = 2; i >= 0; --i) {
    const v = u - i * 0.035;
    if (v < 0) continue;
    const k = q(v, 32);
    const a = q(fade * (1 - 0.32 * i), 32);
    if (!a) continue;
    const w = 0.21 + 0.08 * v;
    out.fx.push({
      key: `beamArc|${k}|${a}`, cw: 160, ch: 96,
      draw: p => {
        p.g.save();
        p.g.globalAlpha = a;
        fxRippleSeg(p, k);
        p.g.restore();
      },
      x: from[0] + (to[0] - from[0]) * v,
      y: from[1] + (to[1] - from[1]) * v,
      z: from[2] + (to[2] - from[2]) * v,
      w, h: 0.6 * w, mode: "soft"
    });
  }
};
export const poseHeartbeatTap = (out: Stage, cam: CamInfo, t:number, f:number, who: Who, at: V3) =>{
 const n = f -TAP,armK= 0.2 + 0.35 * hit(n, 3, 0) - (n >=0 && n<=55 ? 0.26 *pulse(n% 24) : 0);
  stand(out, cam, t, who, at, { lean: 10, arm: "chest", armK, armRaw: true,
   ...exprMorph(f, [[0, "neutral"], [TAP - 2, "idea"], [JOY, "joy"]]) });
};
export const poseUnscrewPocket = (
  out: Stage, cam: CamInfo, t: number, f: number, who: Who, at: V3
) => {
  // BENCH_KEYS.restA in bench-local relation to BENCH_DOCTOR.
  const joint: V3 = [at[0] - 0.65, 0.98, at[2] - 0.53];
  const pocket: V3 = [at[0] + 0.16, 1.02, at[2] + 0.34];

  // Work on the actor side of the bench. A point on the lens-to-joint
  // ray reads as contact without putting Laennec's feet inside the bench.
  const nx = cam.pos.x - at[0], nz = cam.pos.z - at[2];
  const d2 = nx * nx + nz * nz;
  const ray = d2 / Math.max(0.01,
    (cam.pos.x - joint[0]) * nx + (cam.pos.z - joint[2]) * nz);
  const grip: V3 = [
    cam.pos.x + ray * (joint[0] - cam.pos.x),
    cam.pos.y + ray * (joint[1] - cam.pos.y),
    cam.pos.z + ray * (joint[2] - cam.pos.z)
  ];
  const dx = joint[0] - at[0], dz = joint[2] - at[2];
  const spot = pullSpot(cam, grip, who, dx, dz);
  const collect = smooth(clamp01((f - (POCKET - 8)) / 8));
  if (collect < 1) {
    const reach = clamp01(hit(f - (TWIST - 9), 8, 0)) * (1 - collect);
    const n = f - TWIST;
    const turn = n < 0 ? 0 : Math.sin(n * 0.62) * Math.exp(-n / 8);
    profile(out, cam, t, who, spot.at, dx, dz, {
      mode: "pull", hand: spot.hand, reach,
      pose: (1.2 - 0.12 * Math.abs(turn)) * reach,
      expr: "thinking"
    });
    // pullHand can clamp a requested handle height to the reachable arc.
    // Correct the residual about the soles, leaving its forward offset alone.
    const pl = lastPlace(out);
    pl.sy = (grip[1] - pl.y) / Math.max(0.01, (975 - spot.hand[1]) * SU);
  } else {
    stand(out, cam, t, who, at, {
      still: true, tilt: 0, headTilt: 6, arm: "chest", armRaw: true,
      armK: 1 - 0.32 * smooth(clamp01((f - POCKET) / 10)),
      expr: "content"
    });
  }

  // Only the turning fingers are an insert; leave the wooden joint visible
  // between them. Carry the grip to the coat and release on the pocket beat.
  if (f < TWIST || f > POCKET + 2) return;
  const twist = q(Math.sin((f - TWIST) * 0.62) *
    Math.exp(-(f - TWIST) / 8) * (1 - collect), 16);
  out.fx.push({
    key: `benchGrip|${twist}`, cw: 120, ch: 100,
    draw: p => {
      const g = p.g;
      g.save();
      g.translate(60, 50);
      g.rotate(0.38 * twist);
      p.ell(-5, -10, 16, 7, "#ddad88", 2);
      p.ell(5, 9, 14, 6, "#ddad88", 2);
      g.restore();
    },
    x: joint[0] + (pocket[0] - joint[0]) * collect,
    y: joint[1] + (pocket[1] - joint[1]) * collect,
    z: joint[2] + (pocket[2] - joint[2]) * collect + 0.025,
    w: 0.20, h: 1 / 6
  });
};
export const poseMatchFinding = (out: Stage, cam: CamInfo, t:number, f:number, who: Who, at: V3) =>{
  flat(out, "lungSketch", 240,280, fxLungSketch, SKETCH_POINT, 0.38, -0.1);
 flat(out, "lungSpecimen", 280, 200,fxLungSpecimen, SPECIMEN_POINT,0.46);
  stand(out,cam, t, who, at,{ look: keys(f,[[MATCH -40, -0.45], [MATCH - 4, 0.5]]),
    arm:"point",armK: hit(f -(MATCH - 34), 34,0.08), armRaw: true, headTilt: 6 });
};
export const poseBinderPlace = (out: Stage, cam: CamInfo, t:number, f:number, who: Who, at: V3) => {
  stand(out, cam,t, who, at, { arm: "reach", armK: hit(f -(PLACE_BOOK - 8)), armRaw:true, expr: "content", headTilt: 5 });
};
export const poseDeathbedListen = (out: Stage, cam: CamInfo, t: number, f: number, nephew: Who, nephewAt: V3, old: Who, oldAt: V3) =>{
  profile(out,cam, t, nephew, nephewAt, -1, 0, { reach: clamp01(hit(f - GUIDE))});
  lastPlace(out).sy= 0.8;
  stand(out, cam, t, old, oldAt, { mode: "sit", arm:"reach", armRaw: true,
   armK:0.45 * hit(f - (GUIDE- 10)) + 0.02 * Math.sin(f * 2.1), ...exprMorph(f, [[0, "tired"], [GUIDE + 20, "content"]]) });
};
export const poseCoughWeak = (out: Stage, cam: CamInfo, t:number, f:number, who: Who,at: V3)=> {
  const cough=(n: number) => clamp01(hit(n,3,0)) * (1 - clamp01(hit(n - 3, 8, 0)));
  const n = f - COUGH, k =cough(n) + 0.8 *cough(n- 13);
  stand(out, cam, t, who, at,{ mode: "sit", still: true,sy: 1- 0.05 * k, headTilt: 2 + 5 * k,
   expr: n>= -4? "pained" :"tired" });
  if (n >= 0 && n < 13) {
    const pl =lastPlace(out);
    puff(out, t, t - n / FPS, [pl.x + 0.1 * cam.right.x, pl.y + 0.37, pl.z + 0.1 * cam.right.z], 0.22);
  }
};

// ---------------- stage(): the 15 shots of STORYBOARD-V2 (Astra task 2b; cases 9-15 land at the marker) ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage =>{
  const out:Stage = { places: [], fx: [] };
  const s = SHOTS[id- 1], f = Math.round(t * FPS);
 LNAME= s.light;
  findSun(cam, SUN);
 const atB = (beat: number, word: string, k =1) => B(beat,word, k) - LEADF;
  void atB;

  const bedPatient = (i: number, still: boolean) =>
    stand(out,cam, t, patWho(i), [BED_X[i], 0.62, BED_Z -0.05], { mode: "sit", still });
  const wardDoctor = (i: number) =>
    stand(out, cam, t, docWho(i), bedsideAt(BED_X[i]),{ still: true });

 switch (id) {
    case SH.roll: {
     poseRollPaper(out, cam, t,f, C.laennec, LAENNEC_BEDSIDE);
     stand(out, cam, t, C.patient, PATIENT_POS, {
      mode: "sit", ...exprMorph(f, [[0, "neutral"], [CHEST1, "relief", 20]])
     });
      bedPatient(0, true);
      bedPatient(4, true);
    wardDoctor(3);
     break;
    }
    case SH.paris: {
      for (let i = 0; i < BED_X.length; i++) {
      if (i ===2) stand(out, cam, t, C.patient, PATIENT_POS, { mode: "sit", still: true });
       else bedPatient(i,true);
      }
     wardDoctor(1);
     wardDoctor(3);
    stand(out, cam, t, C.laennec, LAENNEC_BEDSIDE, { still:true });
     walk(out,cam, t,orderlyWho, [-5.6, 0, -1.1], [5.6, 0, -1.1], s.a / FPS, s.b /FPS);
    const u = clamp01((f - s.a) /(s.b- s.a));
     const x = -5.6 + 11.2 * u;
    out.fx.push({ key:"linen",cw: 240,ch: 160,draw: fxLinen, x,y: 1.05, z: -1.02, w: 0.42, h: 0.28 });
     break;
    }
   case SH.ears: {
  bedPatient(1, true);
  bedPatient(2, true);
  poseEarBend(out, cam, t, f, docWho(1), BED_X[1], clamp01(hit(f - EAR1, 14, 0)));
  poseEarBend(out, cam, t, f, docWho(2), BED_X[2], 1);
  break;
}
    case SH.patient: {
     stand(out, cam, t, C.patient, PATIENT_POS, {
      mode: "sit", arm: "chest", armK: hit(f - PRESS), armRaw: true,
       ...exprMorph(f, [[0, "tired"], [PRESS, "pained", 12]])
      });
      break;
    }
    case SH.refused:{
    poseEarToChest(out, cam, t, f, C.laennec, LAENNEC_BEDSIDE, CHECK, true);
     stand(out, cam, t, C.patient, PATIENT_POS, {
        mode: "sit",look: 0.35, ...exprMorph(f, [[0, "neutral"], [CHECK, "worried", 16]])
      });
     break;
    }
    case SH.memory:{
    posePinScratch(out,cam, t, f, kidWho(0), CHILD_A, 0.83, -0.55);
    poseBeamListen(out,cam, t, f, kidWho(1), CHILD_B, -0.83, 0.55);
     break;
    }
    case SH.sound: {
  const ear: V3 = [1003.51, 0.56, -2.31];
  posePinScratch(out, cam, t, f, kidWho(0), CHILD_A,
    PIN_POINT[0] - CHILD_A[0], PIN_POINT[2] - CHILD_A[2], PIN_POINT);
  lastPlace(out).sy = 0.75;

  // Face across the end grain, not along the beam. Intersect the
  // camera-to-ear ray with the listener card to get its contact in metres.
  const dx = ear[0] - CHILD_B[0], dz = ear[2] - CHILD_B[2];
  poseBeamListen(out, cam, t, f, kidWho(1), CHILD_B, dx, dz);
  const pl = lastPlace(out);
  const cx = cam.pos.x - pl.x, cz = cam.pos.z - pl.z;
  const d = Math.hypot(cx, cz) || 1;
  const nx = cx / d, nz = cz / d;
  const ray = d / Math.max(0.01, d - dx * nx - dz * nz);
  const side = ray * (dx * nz - dz * nx);
  const up = cam.pos.y + ray * (ear[1] - cam.pos.y) - pl.y;
  // Rotate about the planted soles. sy is applied before mesh roll.
  const earHeight = 1.52 * 0.72;
  pl.sy = Math.hypot(side, up) / earHeight;
  pl.roll = -Math.atan2(side, up);

  poseRipple(out, cam, t, f, PIN_POINT, ear);
  break;
}
    case SH.proof: {
    poseHeartbeatTap(out, cam, t,f, C.laennec, LAENNEC_BEDSIDE);
     stand(out, cam, t, C.patient, PATIENT_POS, {
      mode: "sit", ...exprMorph(f, [[0, "neutral"],[JOY, "relief", 24]])
      });
    break;
    }
  case SH.pocket: {
  poseUnscrewPocket(out, cam,t, f, C.laennec, BENCH_DOCTOR);
} break;

case SH.compare: {
 poseMatchFinding(out, cam, t,f, C.laennec, DISSECT_DOCTOR);
} break;

case SH.book:{
 poseBinderPlace(out, cam, t, f,binderWho, BINDER_POS);
} break;

case SH.spread: {
 for (let i = 1; i <= 3; i++) {
   const start =SPREAD + 24 *(i -1);
   poseAuscultate(out, cam, t, f,docWho(i), bedsideAt(BED_X[i]), 1,
     [[start, "neutral"], [start + 30, "content"]], start);
   if (i < 3) {
      stand(out,cam, t, patWho(i),[BED_X[i], 0.62, BED_Z - 0.05],
       { mode: "sit", still: true });
   }
  }
  poseCoughWeak(out, cam, t, f, patWho(3), [BED_X[3],0.62, BED_Z - 0.05]);
} break;

case SH.deathbed:{
 poseDeathbedListen(out, cam, t, f, C.nephew, NEPHEW_POS, C.laennecOld, ROOM_BED);
} break;

case SH.heard: {
  profile(out,cam, t, C.nephew,NEPHEW_POS, -1,0,{
    scale: 0.8,
   reach: 1,
   ...exprMorph(f, [[0, "content"], [GAZE, "gloom", 18]])
 });
} break;

case SH.legacy:{
 stand(out,cam, t,C.nephew,NEPHEW_POS, {
    arm: "reach",
 armK: 1- hit(f - LOWER,18, 0.05, 10),
    armRaw: true,
    ...exprMorph(f, [[0,"gloom"], [LOWER, "sad", 20]])
  });
} break;
  }
  return out;
};
