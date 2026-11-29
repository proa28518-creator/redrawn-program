// Laennec — locked phrase cuts; actioncues follow the recorded words.
import type { LightName} from "./lights";
import {FPS, B, BE, W, LEADF, VOICE_END, clamp01, smooth, talkAt, wordFrames} from "./words";
import type{ V3, SetName } from "./layout";
import { BED_X, chestAt, bedsideAt, PATIENT_CHEST, PATIENT_POS, LAENNEC_BEDSIDE, CHILD_A, CHILD_B, BEAM_Y,
  BENCH_TOP, BENCH_DOCTOR, SPECIMEN_POINT, BINDERY_STACK, ROOM_CHEST,NEPHEW_POS,COVERLET_POINT} from "./layout";
export {FPS, B, BE, W, LEADF, VOICE_END, clamp01, smooth, talkAt, wordFrames };
export { easeOut } from "./words";
export { D0 } from "./layout";
export type { V3 } from "./layout";

export const TOTAL= 1953;
export const ROLL= B(1, "ورقة"), BORE = B(1, "أنبوبة"), CHEST1=B(1,"صدر");
export const EAR1=B(3,"بودانهم"), PRESS = B(4, "تعبان"), CHECK = B(5,"ما");
export const MEMORY=B(6, "فافتكر"), PIN= B(6, "دبوس"), WIDE_EYES = B(6,"واضح");
export const RIPPLE0 =B(7, "الصوت"), RIPPLE1 = B(7,"أوضح");
export const LISTEN=B(8, "فسمع"),TAP =B(8, "بالأنبوبة"), JOY = B(8, "أوضح");
export const ASSEMBLED = B(9, "أنبوبة"), TWIST = B(9,"بتتفك"), POCKET = B(9,"جيبه");
export const MATCH = B(10, "التشريح"), PLACE_BOOK = B(11, "كتابه");
export const SPREAD = B(12,"تنتشر"), COUGH = B(12,"السل");
export const DYING =B(13, "بيموت"), GUIDE = B(13, "بأنبوبته");
export const HEARD = B(14, "فسمع"),GAZE = B(14, "السل"), LOWER = B(15, "ومات"), GOLD0 = B(15, "الدنيا");

// ---------------- shots ----------------
export type Light = LightName;
export type ShotDef = { id: number; a:number;b: number; light: Light; tau: (t: number) => number; sunAz?: number;sunEl?: number; set: SetName };
const PLAN:[string, number,Light,SetName, number?, number?][]=[
 ["roll", 0,"day", "ward"],
["paris",133, "day", "ward"],
 ["ears", 255, "day", "ward"],
  ["patient", 406, "day", "ward"],
  ["refused", 480, "day", "ward"],
  ["memory",606,"golden", "court", 55, 38],
 ["sound",853,"golden","court", 55, 38],
["proof", 942,"day", "ward"],
 ["pocket", 1064, "day", "bench"],
  ["compare",1162, "day", "dissection"],
  ["book",1319, "golden", "bindery"],
  ["spread", 1405, "golden", "ward"],
  ["deathbed", 1616, "night", "room"],
 ["heard", 1746, "night", "room"],
["legacy", 1787, "night", "room"],
];
export const SH = Object.fromEntries(PLAN.map(([n], i) => [n,i+1])) as Record<string, number>;
export const SHOTS: ShotDef[] = PLAN.map(([, a,light,set,sunAz, sunEl], i) => ({ id: i + 1, a,b:i+1 < PLAN.length? PLAN[i +1][1] : TOTAL,light,set, sunAz,sunEl, tau:(t:number)=> t }));
const S0= (n: string)=>SHOTS[SH[n] - 1].a;
const S1= (n: string) => SHOTS[SH[n] - 1].b;
export const FLASH_AT = TOTAL+ 1000, BLACK_AT = TOTAL+1000, BLACK_FULL = TOTAL + 1020;
export const FLASHBACK = [SH.memory, SH.sound], GOLD_FROM = TOTAL + 1000;
export const NODIP: number[] = [];
export const XFADE: Record<number, number>=Object.fromEntries(SHOTS.slice(1).map((s) => [s.id, 12]));
export const blackoutAt = (_f: number) =>0;
export const shotAt = (f: number) =>SHOTS.find((s)=> f >= s.a &&f< s.b) ?? SHOTS[SHOTS.length- 1];
export const layersAt =(f: number): { id:number; alpha: number}[]=> {
  for (const s of SHOTS) {
  const x = XFADE[s.id];
    if (x &&f>= s.a - x / 2 && f< s.a+ x /2)return [{ id: s.id - 1,alpha: 1 }, {id:s.id, alpha:(f -(s.a- x / 2) + 1)/ (x + 1) }];
 }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- contact marks and prop cues----------------
const add =(a:V3,b:V3):V3=>[a[0]+b[0], a[1] +b[1],a[2]+b[2]];
const ear=(p: V3, h=1.52): V3 => [p[0] + 0.07,h, p[2]];
const heroEar = ear(LAENNEC_BEDSIDE), nephewEar = ear(NEPHEW_POS, 1.16);
export type TubeSpan= { shot: number;f0:number; f1: number; a: V3; b: V3; kind: "paper" | "wood"; lowerTo?: V3; lowerDur?: number };
export const TUBE_SPANS: TubeSpan[] =[
{shot: SH.roll, f0: BORE, f1:S1("roll"), a:PATIENT_CHEST, b: heroEar, kind:"paper" },
 { shot:SH.proof, f0:S0("proof"), f1:S1("proof"), a:PATIENT_CHEST, b: heroEar,kind:"paper"},
 { shot: SH.compare, f0: S0("compare"), f1: S1("compare"), a: [3999.0, 1.05, -1.6], b: [3999.3, 1.05, -1.6], kind: "wood" },
  ...BED_X.slice(1, 4).map((x, i): TubeSpan => ({ shot: SH.spread, f0: SPREAD + 24 * (i - 1), f1: S1("spread"), a: chestAt(x), b: ear(bedsideAt(x)), kind:"wood" })),
 {shot: SH.deathbed, f0: GUIDE, f1: S1("deathbed"), a: ROOM_CHEST, b: nephewEar, kind:"wood" },
 { shot:SH.heard, f0:S0("heard"), f1: S1("heard"), a: ROOM_CHEST, b: [nephewEar[0] + 0.12, nephewEar[1], nephewEar[2] + 0.10], kind:"wood" },
 {shot:SH.legacy, f0: S0("legacy"), f1: TOTAL, a: ROOM_CHEST, b: nephewEar, kind:"wood", lowerTo:COVERLET_POINT, lowerDur: 18 },
];
export const BENCH_KEYS = { twist: TWIST, pocket:POCKET,restA: add(BENCH_TOP, [-0.30, 0, 0.12]),pocketPos:add(BENCH_DOCTOR, [0.16, 1.02, 0.34]) };
export const RIPPLE={ f0: RIPPLE0, f1: RIPPLE1};
export const GOLD_TUBE= { f0: GOLD0, f1: GOLD0 + 45 };
export const BOOK_KEY = { place: PLACE_BOOK, stack: BINDERY_STACK };

// ---------------- camera ----------------
export type Cam = { pos:V3; look:V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) =>Shot };
export const glide = (u: number) => { const x =clamp01(u); return x * x*x * (x * (6 * x-15) + 10); };
const mixCam = (a: Cam, b:Cam, k: number): Cam => ({
 pos: a.pos.map((v,i)=> v+(b.pos[i] - v)* k) as V3,look: a.look.map((v, i)=>v + (b.look[i] -v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) *k,roll:a.roll + (b.roll -a.roll) * k,
});
const full = (c:Shot):Cam=> ({ fov: 40, roll: 0, ...c});
const run= (keys: Key[], f: number) => {
 let cur = full(keys[0].s(f));
 for (let i = 1; i< keys.length; i++) {
    const k =keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const R =(deg: number) => (deg * Math.PI) / 180;
type RK = Shot& { f: number; ease?: boolean};
const rail = (ks:RK[]) => (f: number):Shot =>{
 const n = ks.length,val =(k: RK) => [...k.pos, ...k.look, k.fov ?? 40, k.roll ?? 0];
  const out= (v: number[]): Shot => ({ pos: v.slice(0, 3)as V3, look: v.slice(3, 6)as V3,fov: v[6],roll: v[7]});
  if (f<= ks[0].f|| n === 1)return ks[0];
  if(f >=ks[n - 1].f) return ks[n - 1];
 let i =0; while (f >= ks[i + 1].f) i++;
 const a = ks[i], b =ks[i+1],h= b.f - a.f, u = (f - a.f) / h;
  if (a.ease && b.ease) return mixCam(full(a), full(b), glide(u));
  const tan = (j:number) =>{
    if (ks[j].ease)return val(ks[j]).map(()=>0);
  const p = ks[Math.max(0, j-1)], q= ks[Math.min(n - 1, j + 1)], vq =val(q);
   return val(p).map((x,m)=>(vq[m] - x) / (q.f - p.f));
  };
  const va = val(a), vb =val(b),ma = tan(i), mb = tan(i+ 1), u2 =u * u, u3= u2 * u;
 return out(va.map((x, m)=>(2* u3- 3 * u2 + 1) * x +(u3- 2* u2 +u)* h *ma[m]+(-2*u3 + 3 * u2) * vb[m] + (u3 - u2) * h * mb[m]));
};
/**Locked compositionshave one key. For a word settle, repeat the arrivalcomposition through the gap. */
const take =(name: string, pos: V3, look: V3, fov: number, degrees: number, endPos?: V3, endLook = look, settle?: number): Key[]=> {
  const start: RK= { f: S0(name), pos, look, fov,roll: R(degrees), ease:true };
  const keys = [start];
  if (endPos){
   const end = { ...start, f: S1(name), pos: endPos, look: endLook };
    if (settle !== undefined && settle > start.f && settle < end.f) keys.push({ ...end, f:settle });
    keys.push(end);
  }
  return[{f: start.f,s: rail(keys) }];
};
const CAMS: Record<number, Key[]>={
[SH.roll]: take("roll",[2.85, 1.32, 1.1],[-0.55, 1.02, -2.95], 46, -4),
[SH.paris]:take("paris",[-6.5,3.1,4.8],[0,0.9,-3.4],48,3, [5.5,3, 4.8], [0.35, 0.9, -3.4], B(2, "1816")),
[SH.ears]: take("ears", [-10.6, 1.45, -0.9],[-0.9, 0.98,-3.05],54,-3, [-9.7, 1.43, -0.85], [-0.3, 0.98, -3.05]),
 [SH.patient]:take("patient",[0.75, 1.32, -1.1], [0, 1.22, -3.25], 44, 3),
[SH.refused]: take("refused", [0.5, 1.45, 0.7], [-0.35, 1.08, -2.9], 48, -3),
 [SH.memory]:take("memory",[994.25, 1.32, 3.25], [999.4, 0.52, 1.0], 50, -3,[994.45, 1.31, 3.18], [1001.0, 0.55, -0.5], WIDE_EYES),
[SH.sound]: take("sound", [995.7, 0.92, 3.05], [1002.2, 0.5, -1.15], 44, 4),
[SH.proof]: take("proof", [2.2, 1.4, 0.75],[-0.6, 1.03,-2.95], 48, -3, [2.05, 1.36, 0.3]),
 [SH.pocket]:take("pocket",[2000.37,1.03, 0.66],[2000.37, 0.80, -0.6], 44, 4),
  [SH.compare]:take("compare",[3999.6, 1.5, 2.3], [4000.05,0.95,-1.35], 48,-3,[4000.5, 1.46, 2.3],[4000.3, 0.95, -1.35], MATCH),
[SH.book]:take("book",[4999.7, 1.5,2.1],[5000.05, 1.05, -1.1], 46, 3),
[SH.spread]: take("spread", [-10.8, 2.4, 3.0], [0.3, 1.0, -3.05], 56, -3, [-10.2, 2.35, 2.9], [0.5, 1.0, -3.05]),
 [SH.deathbed]:take("deathbed",[3001.55, 1.36,1.2],[3000.05,1,-1.85],48, 3, [3001.28, 1.31, 0.55]),
[SH.heard]:take("heard", [3001.7, 1.42, 0.75], [3000.5, 1.15, -1.35], 44, -3),
 [SH.legacy]:take("legacy", [3000.9, 1.25, 0.35], [3000.3, 0.9, -1.6], 48, 3, [3001.9, 1.7, 2.6], [3000.25, 0.85, -1.6], VOICE_END),
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);
export const zoomBlurAt = (_f: number)=> 0;

// ---------------- lens and painted light pools ----------------
const patientEyes =add(PATIENT_POS, [0, 0.76, 0]);
const childEar: V3= [CHILD_B[0], BEAM_Y, CHILD_B[2]];
export type Dof={ f: number; dur?:number;cInf:number;focus?: (f:number) =>V3};
export const DOF: Dof[]= [
  { f: S0("roll"), cInf: 11, focus:() => PATIENT_CHEST },
  { f: S0("paris"), cInf: 0, focus: () => heroEar },
 { f: S0("ears"), cInf:11, focus: () => chestAt(BED_X[1]) },
  { f: S0("patient"), cInf:14, focus: () => patientEyes },
  { f: S0("refused"), cInf: 11,focus: ()=> heroEar },
  { f:S0("memory"),cInf: 10, focus:(f) => [CHILD_A[0] + (CHILD_B[0]- CHILD_A[0])* smooth((f -PIN) / (WIDE_EYES-PIN)),BEAM_Y,CHILD_A[2]]},
  {f: S0("sound"), cInf:13, focus:()=> childEar},
  {f: S0("proof"), cInf: 11,focus: ()=> heroEar },
  { f: S0("pocket"), cInf: 10, focus: () => BENCH_KEYS.pocketPos },
  { f: S0("compare"), cInf: 11,focus: () => SPECIMEN_POINT },
  { f: S0("book"), cInf:13,focus:() => BINDERY_STACK},
  {f: S0("spread"), cInf: 0, focus: () => chestAt(BED_X[3])},
  { f:S0("deathbed"), cInf:11, focus: ()=> ROOM_CHEST},
 {f: S0("heard"), cInf: 15,focus: () => nephewEar },
  { f: S0("legacy"), cInf: 10, focus: () => COVERLET_POINT },
];
export const dofAt = (f: number) =>{
  let i = 0; while (i+1 < DOF.length && f >=DOF[i + 1].f)i++;
  const d =DOF[i], p = DOF[Math.max(0, i -1)];
 const k = d.dur? Math.min(1, (f- d.f) / d.dur): 1;
 return{cInf: p.cInf + (d.cInf- p.cInf) * k, focus:d.focus };
};
export const POOL: Record<number, [number, number,number,number]>={
[SH.roll]: [-0.4,1.2,-2.8,2.5],[SH.paris]:[0,1,-2,7.5],
  [SH.ears]: [-2, 1.1, -3.2, 3.6],[SH.patient]: [...patientEyes,1.5],
 [SH.refused]: [-0.45, 1.25,-2.75,2.4],[SH.memory]: [1000, BEAM_Y, 0.3, 4.5],
  [SH.sound]: [...childEar,2.5],[SH.proof]: [-0.4, 1.25, -2.8, 2.4],
  [SH.pocket]: [...BENCH_KEYS.restA, 1.8], [SH.compare]: [...SPECIMEN_POINT, 2.4],
[SH.book]: [...BINDERY_STACK,1.7],[SH.spread]: [0, 1.1, -3, 5.2],
[SH.deathbed]: [...ROOM_CHEST,2.5], [SH.heard]: [...nephewEar, 1.4],
[SH.legacy]: [...COVERLET_POINT, 2.2],
};
export type Fg = { a: number;b: number;kit: string; pos:V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];

