import * as THREE from "three";
import {getInputProps } from "remotion";
import { V, type Kit,type Ray, lam} from "./build";
import{ctex, cloudHD } from "./paint";
import { Pen} from"./toon";
import { LIGHTS, LOOK, type LightPreset,type LightName } from"./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor,Fx, stage, ghostBegin, ghostEnd, GHOST_LAG } from "./cast";
import { buildSets, type Parts,poseTubeBetween }from "./sets";
import {collide, groundAt, zfightReport, propReport} from"./solids";
import { FPS, SHOTS, SH, camAt, type ShotDef, clamp01, smooth, POOL, TUBE_SPANS,BENCH_KEYS, GOLD_TUBE,BOOK_KEY, LOWER } from "./story";

export const loadKit = () => Promise.resolve({} as Kit);
type Point = Parameters<typeof poseTubeBetween>[1];
const lerp3 = (a: Point, b:Point,k: number): Point=> [a[0]+ (b[0] - a[0]) *k, a[1]+ (b[1] - a[1])* k, a[2] + (b[2] - a[2]) * k];
const discTex = ()=> ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
g.fillStyle =gr;g.fillRect(0, 0, 128, 128);
});
const haloTex = ()=> ctex("sunHalo", 256, 256, (g) => {
  const im= g.createImageData(256,256);
  for (let y=0; y< 256; y++)for (let x = 0; x < 256; x++) {
 const u=Math.hypot(x - 127.5, y- 127.5) / 128;
   const a = (0.55 *Math.exp(-((u / 0.25)**2)) +0.35 * Math.exp(-((u/ 0.6) ** 2))) * (1-Math.min(1,Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x)* 4; im.data[i]= im.data[i + 1] = im.data[i + 2] = 255; im.data[i +3] = Math.round(255 * Math.min(1,a));
  }
  g.putImageData(im, 0, 0);
});
const starTex = () => ctex("stars", 1024,512,(g,r) => {
 g.clearRect(0,0, 1024,512);
  for (let i= 0; i < 260;i++) { const a = 0.35 +r()* 0.65;g.fillStyle=`rgba(235,240,255,${a.toFixed(2)})`;g.beginPath();g.arc(r()*1024,r() * 512, 0.8+ r() * 1.6, 0, 7); g.fill(); }
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
 private actors: Actor[]= [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private stars: THREE.Mesh;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite;private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightName, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private parts: Parts; private woods: THREE.Group[];
  private homePos = new Map<THREE.Group, THREE.Vector3>();
  private homeRot = new Map<THREE.Group, THREE.Quaternion>();
  private homeScale = new Map<THREE.Group, THREE.Vector3>();
  private woodBase = new THREE.Color("#a5763e"); private gold = new THREE.Color("#d9a441");
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit:Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0:{ value: new THREE.Color() }, c1:{ value: new THREE.Color() }, c2: { value:new THREE.Color() },
        c3:{ value: new THREE.Color() }, c4:{ value:new THREE.Color()}, e: {value: new THREE.Vector4() } },
   vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix *modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader:`uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0,1.0));
         vec3 c =mix(c0, c1, smoothstep(0.0, e.x, el));
         c = mix(c, c2, smoothstep(e.x, e.y, el));
         c = mix(c, c3, smoothstep(e.y, e.z, el));
         c = mix(c, c4, smoothstep(e.z, e.w, el));
      gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled =false; this.sky.layers.set(NOINK);
    R.add(this.sky);
   const st = starTex();st.wrapS = THREE.RepeatWrapping; st.repeat.set(4, 1);
    this.stars = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide }));
  this.stars.renderOrder = -0.8; this.stars.frustumCulled = false; this.stars.layers.set(NOINK);
    R.add(this.stars);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(),color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
     transparent: true, blending: THREE.AdditiveBlending }));
this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
   for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi =new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
   this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k,LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) =>cloudHD(k, LOOK.golden.cloud)),
     night: [0, 1, 2, 3].map((k) =>cloudHD(k, LOOK.night.cloud)) };
   for (let i = 0;i < 9; i++) {
    const a = (i / 9) * Math.PI *2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i%4],color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false,fog: false}));
    const w = 130 + (i % 4) * 30;
    m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38,Math.sin(a)* d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
     this.clouds.push(m); R.add(m);
   }
   this.parts = buildSets(R, kit, [] satisfies Ray[]);
    const P = this.parts;
    for (const o of [P.tubeWood, P.tubePaper, ...P.tubeHalves, P.book]) {
     o.removeFromParent(); R.add(o);
      this.homePos.set(o, o.position.clone()); this.homeRot.set(o, o.quaternion.clone()); this.homeScale.set(o, o.scale.clone());
    }
    const copyA = P.tubeWood.clone(), copyB = P.tubeWood.clone();
    copyA.visible =copyB.visible= false; P.groups.ward.add(copyA, copyB);
  this.woods = [P.tubeWood, copyA, copyB];
    if ((getInputProps() as { frameCheck?: boolean }).frameCheck) for (const l of [...zfightReport(), ...propReport()]) console.warn(l);
    const pen =(w: number, h: number, draw: (p: Pen) => void) => { const cv = document.createElement("canvas"); cv.width = w; cv.height =h; draw(new Pen(cv.getContext("2d")!));
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;return t; };
    void pen;
 }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
   let v =this.sunCache.get(id);
 if(v)return v;
    let fx =0, fz = 0;
   for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] -c.pos[0], z = c.look[2]- c.pos[2], n = Math.hypot(x, z) || 1;
     fx += x / n; fz += z / n;
  }
   const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
   const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el),hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light], night = s.light ==="night";
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
  cam.fov = c.fov;cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist =cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
   const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr= THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95);
    if (s.light=== "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
   sc.left =-Rr; sc.right =Rr; sc.top = Rr; sc.bottom =-Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
   this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
   const inside = s.set !== "court";
    if (inside)TONE.uShadeLift.value.set(0.06, 0.05, 0.045);
   if (inside) { const w = 0.45; TONE.uShadeCol.value.set(L.shade[0] +(0.5 -L.shade[0]) *w, L.shade[1] +(0.4 -L.shade[1]) *w, L.shade[2] + (0.58 - L.shade[2]) * w); }
    else if (s.light === "day") TONE.uShadeCol.value.set(L.shade[0] + 0.08,L.shade[1] + 0.07, L.shade[2] + 0.04);
    this.sun.shadow.radius= 4;
    const pool = POOL[id];
  if (pool) { const pv = V(pool[0], pool[1], pool[2]).applyMatrix4(cam.matrixWorldInverse);TONE.uPool.value.set(pv.x, pv.y, pv.z, pool[3]);}
else TONE.uPool.value.set(0, 0, 0, 0);
   TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
   CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    if (night) CHAR.uCharTint.value.set(L.charTint[0] + (1.05 - L.charTint[0]) * 0.4, L.charTint[1] + (0.8 - L.charTint[1]) * 0.4, L.charTint[2] + (0.58 - L.charTint[2]) * 0.4);
  const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) =>THREE.MathUtils.degToRad(deg));
  su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    this.stars.visible = night;
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light !== "day";
    this.sunDisc.visible =this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
    this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(night ? 1.3 : 1.7)));
      this.sunDisc.material.color.set(night? new THREE.Color(2.4,2.5,2.8) : new THREE.Color(6.0, 4.4, 2.4));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(night ? 9 : 24)));
      this.sunHalo.material.color.set(L.sunDisc).multiplyScalar(night ? 0.35: 1.3);
    }
   for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map =this.cloudMaps[s.light][i % 4];
  mat.color.setScalar(night ? 0.7 : 1.1);
    }
    // ---- parked props and shot-local contact marks ----
    const P = this.parts;
    for (const [name, group] of Object.entries(P.groups))group.visible = name === s.set;
    for (const m of P.lampMats) m.color.set(night ? new THREE.Color(2.6, 1.9,1.05): new THREE.Color(1.35, 1.15, 0.8));
   this.homePos.forEach((pos, o) => {
      o.position.copy(pos); o.quaternion.copy(this.homeRot.get(o)!); o.scale.copy(this.homeScale.get(o)!); o.visible = false;
   });
    for (const o of this.woods) o.visible = false;
    P.tubePaper.visible = s.set === "ward"; P.tubeWood.visible = s.set=== "bench" && id !== SH.pocket;
    P.book.visible = s.set === "desk"||id === SH.book;
    let wi = 0;
    for (const sp of TUBE_SPANS.filter(sp => sp.shot === id&& f >= sp.f0 && f <= sp.f1)) {
     const o = sp.kind === "paper" ?P.tubePaper : this.woods[wi++];
      o.visible = true;
     if (sp.lowerTo &&sp.lowerDur) {
       const [x, y, z] = sp.lowerTo, k = clamp01((f - LOWER) / sp.lowerDur);
       poseTubeBetween(o,lerp3(sp.a, [x - 0.14,y +0.02, z],k),lerp3(sp.b, [x + 0.14, y + 0.02, z], k));
     } else poseTubeBetween(o, sp.a, sp.b);
   }
    if (id === SH.pocket) {
    const { twist, pocket,restA, pocketPos } = BENCH_KEYS;
    const k = clamp01((f - twist) / 8), u = clamp01((f - pocket) / 10), end = V(...pocketPos);
      const a = V(...restA),b = a.clone().add(V(0.155, 0, 0.03 * k)), [A, B] = P.tubeHalves;
     A.position.lerpVectors(a, end, u); B.position.lerpVectors(b, end, u); B.rotation.x += 0.6 * k;
  A.visible = B.visible = u < 1;
    }
    if (id === SH.book){
    const { place, stack: [x, y, z] } = BOOK_KEY, u = smooth(clamp01((f - place) / 10));
      P.book.position.lerpVectors(V(x - 0.55,y -0.18, z + 0.05), V(x, y + 0.024, z),u);
  P.book.rotation.y = -0.2+ 0.3 * u;
    }
   const { f0,f1 } = GOLD_TUBE, k = id === SH.legacy ? Math.min(clamp01((f - LOWER) / Math.max(1, f0 - LOWER)), clamp01((f1 + 30 - f) / 30)) : 0;
    lam("stHeroWood", () => ({ color: "#a5763e" })).color.copy(this.woodBase).lerp(this.gold, 0.4 * k);
    // ---- cast + effects----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
   const ci ={ pos: cam.position, right, sun: sunDir, fov: cam.fov };
    ghostBegin();
    try{ stage(id, t - GHOST_LAG / FPS, ci); } catch{ /* the real pass reports */ }
    ghostEnd();
   const st = stage(id, t, ci);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
   for (const p of st.places){
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
     const a =this.actor(ai++);
      const[w,h,k] = p.size ?? [300, 500, 0.5];
    a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
     a.mesh.position.set(p.x, p.y,p.z);
      a.mesh.rotation.set(0, p.yaw ??Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
     a.mesh.scale.set(p.mirror ? -sc2: sc2, sc2 * (p.sy ?? 1), sc2);
      a.mesh.castShadow = L.actorShadow;
   }
    for (let i = ai; i< this.actors.length; i++) this.actors[i].mesh.visible = false;
    if ((getInputProps() as { frameCheck?: boolean }).frameCheck){
     if (f > SHOTS[id- 1].a) {
        const mk = (c: ReturnType<typeof camAt>) => {
          const k = new THREE.PerspectiveCamera(c.fov, 9 / 16, 0.05, 1500);
          k.position.set(...c.pos);k.up.set(0, 1, 0); k.lookAt(...c.look); k.rotateZ(c.roll); k.updateMatrixWorld(); k.updateProjectionMatrix();
          return k;
       };
     const c0 = camAt(id, f - 1), k0 = mk(c0), k1 = mk(camAt(id, f));
     const d =Math.hypot(c0.look[0] -c0.pos[0],c0.look[1] -c0.pos[1], c0.look[2] - c0.pos[2]);
       const fwd = new THREE.Vector3(), rt = new THREE.Vector3(), upv = new THREE.Vector3(), pt = new THREE.Vector3(), a0 = new THREE.Vector3();
        k0.getWorldDirection(fwd); rt.setFromMatrixColumn(k0.matrixWorld, 0); upv.setFromMatrixColumn(k0.matrixWorld, 1);
        const hy = Math.tan((c0.fov * Math.PI)/ 360) * d, hx = hy* (9 / 16);
        let sum=0;
        for (const dk of [1, 2]) for (const gx of [-0.6,0,0.6]) for (const gy of [-0.6, 0, 0.6]) {
          pt.copy(k0.position).addScaledVector(fwd, d * dk).addScaledVector(rt, gx * hx * dk).addScaledVector(upv, gy * hy * dk);
          a0.copy(pt).project(k0); const b = pt.clone().project(k1);
        sum += Math.hypot((b.x - a0.x) * 360, (b.y - a0.y) * 640);
       }
        console.warn(`CAMSPD|${f}|${id}|${(sum / 18).toFixed(1)}`);
      }
     for (const p of st.places) {
     const who = p.key.split("|")[1] ?? "?", sit = p.key.includes('"mode":"sit"'), sc = p.scale ?? 1;
       const hits = collide(p.x, p.y + (sit ?0.15 :0.06) * sc, p.y + (sit?0.95:1.5) * sc, p.z, (sit ? 0.12 :0.15) * sc)
         .filter((s) => !(sit && /chair|bench|deskWood/i.test(s.n) && (p.z <= s.a[2]+ 0.15 || /wagon/.test(s.n))));
        for (const s of hits) console.warn(`COLLIDE|${f}|${id}|${who}|${s.n}@${s.a.map((v) => v.toFixed(2))}`);
       const g = groundAt(p.x, p.z, p.y);
       if (!sit &&p.y < g- 0.002) console.warn(`FLOOR|${f}|${id}|${who}|sinks ${(g - p.y).toFixed(3)}`);
      }
     for (const p of st.places) {
       const sc2 = p.scale ?? 1,who = p.key.split("|")[1] ?? "?";
        let x0 = Infinity, x1 = -Infinity,y1 = -Infinity, behind = false;
     for (const sx of[-0.3,0.3]) for (const hy of [0.05, 1.85]) {
        this.v.set(p.x, p.y + hy *sc2, p.z).addScaledVector(right, sx * sc2).project(cam);
         if (this.v.z> 1) behind =true;
         x0 = Math.min(x0, this.v.x); x1 = Math.max(x1, this.v.x); y1 = Math.max(y1, this.v.y);
      }
    if (behind|| x1 < -1 || x0 > 1)continue;
       const cx = (x0 +x1) /2,cut = x0 < -1 || x1 > 1 || y1 > 1;
    if (cut || Math.abs(cx) >0.62) console.warn(`FRAMECHK|${f}|${id}|${who}|${x0.toFixed(2)}|${x1.toFixed(2)}|${y1.toFixed(2)}|${cut ? "CUT" : "EDGE"}`);
      }
    }
    let fi =0;
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z),Math.max(p.w, p.h)))) continue;
     const fxm = this.fx(fi++);
     fxm.r =this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      fxm.use(p.mode ?? "cut", p.tint ?? 1);
      fxm.mesh.visible = true;
     fxm.mesh.position.set(p.x,p.y, p.z);
      if (p.flat) fxm.mesh.rotation.set(-Math.PI / 2,0, p.rot ?? 0);
      else if (p.wallYaw !== undefined) fxm.mesh.rotation.set(0, p.wallYaw, p.rot ?? 0);
      else { fxm.mesh.quaternion.copy(cam.quaternion);fxm.mesh.rotateZ(p.rot ?? 0); }
   fxm.mesh.scale.set(p.w, p.h, 1);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible= false;
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (let i = 0; i < fi; i++) this.fxs[i].bind();
    return focus;
  }
}

