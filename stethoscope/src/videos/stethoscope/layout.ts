// layout.ts — the stethoscope story's sets and marks (Paris, 1816).
// Five sets, far apart so nothing bleeds into another shot:
//   ward  — Neckerhospital ward(hero set; shots 1-5, 8, 10, 12)
//   court — Louvre courtyardflashback, the long beam(shots 6-7)
//   bench — Laennec's workbench corner (shot 9)
//  desk  — hisstudy desk, the 1819 book (shot 11)
//   room  — the deathbed bedroom (shots 13-15)
// Marks are absolute world coordinates. Beds runalongthe ward's back wall
// (z = -3.2); the camera alwaysworks from +z looking toward -z.
export type V3 = [number, number, number];
export type SetName = "ward" | "court" | "bench"| "desk" | "room" | "dissection" | "bindery";

/** ground level of every set (build.ts's house/town helpers defaultto it) */
export const D0 = 0;

export const SET_O: Record<SetName, V3> = {
ward: [0, 0, 0],
  court:[1000, 0, 0],
  bench:[2000, 0, 0],
  desk:[2400, 0, 0],
  room: [3000,0,0],
  dissection:[4000,0,0],
  bindery: [5000, 0, 0],
};
export const at = (set: SetName, x: number,y: number, z: number):V3 => {
  const o = SET_O[set];
return[o[0] + x, o[1] + y, o[2] + z];
};

// ---- the ward's bedrow (local x of each bed centre)----
export const BED_X = [-6.6, -3.3, 0, 3.3,6.6];
export const BED_Z = -3.2;
/** where a propped-up patient's chest sits (the tube's target point)*/
export const chestAt=(bedX: number): V3=> [bedX + 0.05, 1.04, BED_Z - 0.12];
/** where a standing doctor waits beside a bed (bedside mark) */
export const bedsideAt=(bedX: number):V3 =>[bedX - 0.95, 0, BED_Z + 1.05];

//---- hero bed (bed index 2, x = 0): the young patient----
export const HERO_BED = 2;
export const PATIENT_POS: V3 = [0, 0.62,BED_Z - 0.05]; // sit card base, torso out of the blanket
export const PATIENT_CHEST: V3 =chestAt(0);
export const LAENNEC_BEDSIDE:V3= bedsideAt(0); // [-0.95, 0, -2.15]

// ---- the courtyard beam (court-local via at())----
export const BEAM_Y = 0.52; // top surface height
export const CHILD_A: V3 = at("court", -3.19, 0, 2.77); // scratches the pin at the near end of the diagonal beam
export const CHILD_B: V3 = at("court", 3.79, 0, -1.85); // listens at the far end of the diagonal beam
export const PIN_POINT:V3 =at("court", -3.6, BEAM_Y + 0.02, 2.38); // pin contact at the near end of the diagonal beam

// ---- workbench / desk / bedroom marks ----
export const BENCH_TOP: V3 = at("bench", 0, 0.98, -1.15);
export const BENCH_DOCTOR: V3 = at("bench", 0.35, 0, -0.5); // east of where the tube halves rest onthe bench
export const DESK_TOP: V3 = at("desk",0, 1.0,-1.3);
export const DESK_DOCTOR: V3 = at("desk", 0.85, 0, -0.55);
export const ROOM_BED:V3 = at("room", -0.4, 0.55, -1.9);// dying Laennec, sit-cardbase
export const ROOM_CHEST:V3 = at("room", -0.35,1.06, -2.0);
export const NEPHEW_POS: V3 = at("room", 0.75, 0, -1.15); // kneeling at the bedside
export const COVERLET_POINT: V3 = at("room", 0.05, 0.82, -1.55);// where the tube is laiddown

// ---- dissection room (V2 shot10): table, folios, lung sketch, specimen ----
export const DISSECT_DOCTOR: V3= at("dissection", -0.05, 0, -0.5);
export const FOLIO_TOP: V3 =at("dissection", -0.75, 1.02, -1.6); //tube rests atop the foliostack
export const SKETCH_POINT:V3=at("dissection", -0.3, 1.0, -1.5); // dark patch on the plain lung sketch
export const SPECIMEN_POINT: V3 =at("dissection", 0.52, 1.03, -1.6); // matching site onthe specimen

// ---- bindery (V2 shot 11): bench, stack of identical plain volumes, press----
export const BINDER_POS:V3 = at("bindery", -0.35, 0, -0.3);
export const BINDERY_STACK:V3 = at("bindery", 0.38, 1.1, -1.2); // top of the finished-copy stack

