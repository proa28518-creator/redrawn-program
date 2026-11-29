// Marshall & Warren — locked phrase cuts; action cues follow the recorded words.
// One shot per recorded phrase (Formula B). The hero prop is the beaker of
// cloudy culture: world.ts poses it through TUBE_SPANS (kind "wood"), runs the
// petri-dish scrape in SH.pocket (shot 7) through BENCH_KEYS, places the
// journal on its stack in SH.book (shot 17) through BOOK_KEY, and golds the
// hero material in SH.legacy (shot 18) through GOLD_TUBE / LOWER.
import type { LightName } from "./lights";
import { FPS, B, BE, W, LEADF, VOICE_END, clamp01, smooth, talkAt, wordFrames } from "./words";
import type { V3, SetName } from "./layout";
import { MARSHALL_BENCH, BEAKER_REST, BEAKER_HAND, BEAKER_LIP, BEAKER_MOUTH, DISH_A,
  MICROSCOPE_TOP, SLIDE_POINT, DESK_STACK, MONITOR_POINT, STOMACH_CENTER, WARD_INSERT,
  MEDAL_POINT, SCOPE_BED } from "./layout";
export { FPS, B, BE, W, LEADF, VOICE_END, clamp01, smooth, talkAt, wordFrames };
export { easeOut } from "./words";
export { D0 } from "./layout";
export type { V3 } from "./layout";

export const TOTAL = 1476; // 49.20 s @ 30 fps, the user's unedited recording
export const DRINK1 = B(1, "وبيشربها"), GLASS1 = B(1, "كوباية");
export const SAW = B(3, "لاحظ"), SPIRAL = B(3, "حلزونية");
export const JOIN = B(4, "وانضم");
export const STRESS = B(5, "التوتر"), SPICY = B(5, "الحار");
export const NOLIVE = B(6, "تعيش"), ACID = B(6, "حمض");
export const PROVE = B(7, "يثبت"), WORD = B(7, "كلامه");
export const SCOPE1 = B(8, "منظار"), HEALTHY = B(9, "سليمة");
export const DRANK = B(10, "شرب"), CULTURE = B(10, "مزرعة");
export const SICK = B(11, "غثيان"), VOMIT = B(11, "وقيء"), BREATH = B(11, "ورائحة");
export const SCOPE2 = B(12, "المنظار"), INFLAME = B(12, "التهاب");
export const NOULCER = B(13, "قرحة"), GASTRITIS = B(13, "التهاب");
export const BEFORE = B(14, "بيسبق");
export const PROOF = B(15, "دليل"), SICKEN = B(15, "تمرض");
export const TREAT = B(16, "علاج"), KILL = B(16, "القضاء");
export const ANTIBIO = B(17, "بالمضادات"), PUBLISH = B(17, "ونشر");
export const YEAR05 = B(18, "2005"), NOBEL = B(18, "نوبل");

// ---------------- shots ----------------
export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number; sunAz?: number; sunEl?: number; set: SetName };
const PLAN: [string, number, Light, SetName, number?, number?][] = [
  ["hook", 0, "day", "bench"],
  ["australia", 98, "day", "court"],
  ["warren", 157, "day", "lab"],
  ["joins", 284, "day", "lab"],
  ["dogma", 340, "day", "desk"],
  ["acid", 446, "day", "stomach"],
  ["prove", 503, "day", "bench"],
  ["scope1", 577, "day", "scope"],
  ["healthy", 629, "day", "scope"],
  ["drink", 658, "day", "bench"],
  ["sick", 782, "day", "room"],
  ["scope2", 877, "day", "scope"],
  ["gastritis", 1004, "day", "scope"],
  ["precedes", 1060, "day", "stomach"],
  ["proof", 1097, "day", "lab"],
  ["treatment", 1182, "day", "ward"],
  ["publish", 1282, "golden", "desk"],
  ["nobel", 1345, "golden", "hall"],
];
export const SH = Object.fromEntries(PLAN.map(([n], i) => [n, i + 1])) as Record<string, number>;
export const SHOTS: ShotDef[] = PLAN.map(([, a, light, set, sunAz, sunEl], i) => ({ id: i + 1, a, b: i + 1 < PLAN.length ? PLAN[i + 1][1] : TOTAL, light, set, sunAz, sunEl, tau: (t: number) => t }));
const S0 = (n: string) => SHOTS[SH[n] - 1].a;
const S1 = (n: string) => SHOTS[SH[n] - 1].b;
export const FLASH_AT = TOTAL + 1000, BLACK_AT = TOTAL + 1000, BLACK_FULL = TOTAL + 1020;
export const FLASHBACK: number[] = [], GOLD_FROM = S0("nobel");
export const NODIP: number[] = [];
export const XFADE: Record<number, number> = Object.fromEntries(SHOTS.slice(1).map((s) => [s.id, 12]));
export const blackoutAt = (_f: number) => 0;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- hero prop cues ----------------
// The beaker is world.ts's "wood" hero piece. At rest it stands on the bench
// (vertical span); for the drink it is posed hand -> mouth. The two petri
// dishes are the "halves" world.ts slides together in SH.pocket (shot 7):
// they converge over the beaker mouth and tilt — the scrape that loaded it.
const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
export type TubeSpan = { shot: number; f0: number; f1: number; a: V3; b: V3; kind: "paper" | "wood"; lowerTo?: V3; lowerDur?: number };
export const TUBE_SPANS: TubeSpan[] = [
  { shot: SH.hook, f0: S0("hook"), f1: DRINK1 - 10, a: BEAKER_REST, b: up(BEAKER_REST, 0.3), kind: "wood" },
  { shot: SH.hook, f0: DRINK1 - 10, f1: S1("hook"), a: BEAKER_HAND, b: BEAKER_LIP, kind: "wood" },
  { shot: SH.drink, f0: S0("drink"), f1: DRANK - 10, a: BEAKER_REST, b: up(BEAKER_REST, 0.3), kind: "wood" },
  { shot: SH.drink, f0: DRANK - 10, f1: S1("drink"), a: BEAKER_HAND, b: BEAKER_LIP, kind: "wood" },
];
export const BENCH_KEYS = { twist: PROVE, pocket: WORD, restA: DISH_A, pocketPos: BEAKER_MOUTH };
export const BOOK_KEY = { place: PUBLISH, stack: DESK_STACK };
export const LOWER = B(18, "خدوا");
export const GOLD_TUBE = { f0: NOBEL, f1: NOBEL + 45 };
export const MARSHALL_FACE: V3 = [MARSHALL_BENCH[0] + 0.02, 1.45, MARSHALL_BENCH[2] + 0.1];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const R = (deg: number) => (deg * Math.PI) / 180;
type RK = Shot & { f: number; ease?: boolean };
const rail = (ks: RK[]) => (f: number): Shot => {
  const n = ks.length, val = (k: RK) => [...k.pos, ...k.look, k.fov ?? 40, k.roll ?? 0];
  const out = (v: number[]): Shot => ({ pos: v.slice(0, 3) as V3, look: v.slice(3, 6) as V3, fov: v[6], roll: v[7] });
  if (f <= ks[0].f || n === 1) return ks[0];
  if (f >= ks[n - 1].f) return ks[n - 1];
  let i = 0; while (f >= ks[i + 1].f) i++;
  const a = ks[i], b = ks[i + 1], h = b.f - a.f, u = (f - a.f) / h;
  if (a.ease && b.ease) return mixCam(full(a), full(b), glide(u));
  const tan = (j: number) => {
    if (ks[j].ease) return val(ks[j]).map(() => 0);
    const p = ks[Math.max(0, j - 1)], q = ks[Math.min(n - 1, j + 1)], vq = val(q);
    return val(p).map((x, m) => (vq[m] - x) / (q.f - p.f));
  };
  const va = val(a), vb = val(b), ma = tan(i), mb = tan(i + 1), u2 = u * u, u3 = u2 * u;
  return out(va.map((x, m) => (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * ma[m] + (-2 * u3 + 3 * u2) * vb[m] + (u3 - u2) * h * mb[m]));
};
/** Locked compositions have one key. For a word settle, repeat the arrival composition through the gap. */
const take = (name: string, pos: V3, look: V3, fov: number, degrees: number, endPos?: V3, endLook = look, settle?: number): Key[] => {
  const start: RK = { f: S0(name), pos, look, fov, roll: R(degrees), ease: true };
  const keys = [start];
  if (endPos) {
    const end = { ...start, f: S1(name), pos: endPos, look: endLook };
    if (settle !== undefined && settle > start.f && settle < end.f) keys.push({ ...end, f: settle });
    keys.push(end);
  }
  return [{ f: start.f, s: rail(keys) }];
};
const CAMS: Record<number, Key[]> = {
  [SH.hook]: take("hook", [4001.6, 1.38, 1.25], [4000.0, 1.06, -0.6], 46, -3),
  [SH.australia]: take("australia", [-6.5, 3.1, 6.8], [0, 1.1, -3.2], 50, 2, [5.5, 2.9, 6.6], [0.3, 1.1, -3.2]),
  [SH.warren]: take("warren", [1001.7, 1.5, 0.9], [999.55, 1.02, -1.55], 46, -2),
  [SH.joins]: take("joins", [1002.1, 1.52, 1.1], [1000.0, 1.0, -1.4], 48, 2),
  [SH.dogma]: take("dogma", [2000.2, 1.62, 1.7], [2000.0, 1.08, -1.4], 52, 0),
  [SH.acid]: take("acid", [3000.4, 1.72, 1.9], [3000.0, 0.9, -2.0], 50, -2),
  [SH.prove]: take("prove", [4001.5, 1.46, 1.15], [3999.7, 1.0, -1.1], 46, -2),
  [SH.scope1]: take("scope1", [5002.0, 1.5, 0.95], [4999.8, 0.95, -1.8], 48, 2),
  [SH.healthy]: take("healthy", [5001.4, 1.42, 0.65], [5000.1, 1.05, -1.85], 44, -2),
  [SH.drink]: take("drink", [4001.35, 1.42, 1.2], [4000.05, 1.1, -0.5], 46, -3, [4001.2, 1.4, 0.85], [4000.05, 1.12, -0.5]),
  [SH.sick]: take("sick", [6001.8, 1.46, 1.25], [5999.8, 0.95, -0.7], 48, 2),
  [SH.scope2]: take("scope2", [5001.8, 1.46, 0.75], [5000.0, 1.0, -1.85], 46, -2),
  [SH.gastritis]: take("gastritis", [5001.5, 1.44, 0.7], [5000.05, 1.05, -1.8], 44, 2),
  [SH.precedes]: take("precedes", [3000.3, 1.62, 1.7], [3000.0, 1.0, -2.0], 48, 0),
  [SH.proof]: take("proof", [1001.9, 1.5, 1.05], [1000.0, 1.02, -1.5], 47, -2),
  [SH.treatment]: take("treatment", [7001.9, 1.5, 1.05], [7000.0, 1.05, -1.9], 48, 2),
  [SH.publish]: take("publish", [2001.5, 1.46, 1.05], [2000.1, 1.02, -1.25], 46, -2),
  [SH.nobel]: take("nobel", [8000.1, 1.52, 1.7], [8000.0, 1.15, -1.4], 44, 0, [8000.05, 1.46, 0.75], [8000.0, 1.18, -1.4], VOICE_END),
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);
export const zoomBlurAt = (_f: number) => 0;

// ---------------- lens and painted light pools ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: S0("hook"), cInf: 11, focus: () => MARSHALL_FACE },
  { f: S0("australia"), cInf: 0 },
  { f: S0("warren"), cInf: 12, focus: () => MICROSCOPE_TOP },
  { f: S0("joins"), cInf: 11, focus: () => SLIDE_POINT },
  { f: S0("dogma"), cInf: 0 },
  { f: S0("acid"), cInf: 10, focus: () => STOMACH_CENTER },
  { f: S0("prove"), cInf: 12, focus: () => BEAKER_MOUTH },
  { f: S0("scope1"), cInf: 11, focus: () => SCOPE_BED },
  { f: S0("healthy"), cInf: 13, focus: () => MONITOR_POINT },
  { f: S0("drink"), cInf: 11, focus: () => MARSHALL_FACE },
  { f: S0("sick"), cInf: 11 },
  { f: S0("scope2"), cInf: 12, focus: () => MONITOR_POINT },
  { f: S0("gastritis"), cInf: 13, focus: () => SCOPE_BED },
  { f: S0("precedes"), cInf: 10, focus: () => STOMACH_CENTER },
  { f: S0("proof"), cInf: 12, focus: () => SLIDE_POINT },
  { f: S0("treatment"), cInf: 11, focus: () => WARD_INSERT },
  { f: S0("publish"), cInf: 12, focus: () => DESK_STACK },
  { f: S0("nobel"), cInf: 10, focus: () => MEDAL_POINT },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const POOL: Record<number, [number, number, number, number]> = {
  [SH.hook]: [4000, 1.1, -0.6, 2.2], [SH.australia]: [0, 1, -2, 7.5],
  [SH.warren]: [999.6, 1.05, -1.5, 2.2], [SH.joins]: [1000, 1, -1.3, 2.6],
  [SH.dogma]: [2000, 1.1, -1.3, 3.4], [SH.acid]: [3000, 1, -1.5, 3.0],
  [SH.prove]: [3999.8, 1, -1.0, 2.4], [SH.scope1]: [5000, 1, -1.7, 2.6],
  [SH.healthy]: [5000, 1.05, -1.8, 2.2], [SH.drink]: [4000, 1.1, -0.5, 2.2],
  [SH.sick]: [5999.8, 1, -0.7, 2.6], [SH.scope2]: [5000, 1, -1.8, 2.6],
  [SH.gastritis]: [5000, 1.05, -1.8, 2.4], [SH.precedes]: [3000, 1, -1.5, 3.0],
  [SH.proof]: [1000, 1.02, -1.4, 2.6], [SH.treatment]: [7000, 1.05, -1.8, 2.8],
  [SH.publish]: [2000, 1.02, -1.2, 2.4], [SH.nobel]: [8000, 1.15, -1.4, 3.0],
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
