// Pemeran & efek 2D kartun film Joseph Stalin: kartu billboard dengan pool kanvas, shading kartu cardShade(),
// bayangan kontak lembut, serta penempatan per adegan yang disinkronkan ke waktu kata voice.wav.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, INK, SKINS, fxBurst, fxPuff, fxStars, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts } from "./toon";
import {
  FPS, D0, SHOTS, clamp01, smooth, GORI, BOLSHEVIK, STATUE, INDUSTRY, GULAG, FRONT,
  HAMMER_HITS, MANIFESTO_T, CLIMB_T0, CLIMB_T1, PURGE_T, WALL_FLIP_T, GULAG_BEATS, CANNON_T, VICTORY_T,
  stalinClimb, tanksAt,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- pool kanvas ----------------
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
export const SU = 0.00216;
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
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = rt ? Math.min(rt.width, rt.height) / 1080 : Math.min(r.domElement.width, r.domElement.height) / 1080;
    };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0;
    }
  }
}

export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; fwd: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : d < 45 ? [240, 400, 0.4] : [150, 250, 0.25];

// ---------------- kostum tokoh ----------------
const KID_STALIN: Outfit = { jacket: "#8c6d50", pants: "#463d38", boots: "#3a281d", hat: "hair", hair: "#2a201a", build: "kid" };
const TEEN_STALIN: Outfit = { jacket: "#28262e", pants: "#222127", boots: INK, hat: "hair", hair: "#2a201a", moustache: "#2a201a", buttons: "#3d3a45" };
const YOUNG_STALIN: Outfit = { jacket: "#3f3e46", pants: "#32343b", boots: "#241d19", hat: "flatcap", hatCol: "#36373e", moustache: "#2a201a", thickMoustache: true };
const STALIN_MARSHAL: Outfit = {
  jacket: "#6e735c", pants: "#464b3e", boots: "#221e1c", hat: "peaked", hatCol: "#5f6552", cap: "#a83232",
  collarCol: "#a83232", buttons: "#e8bc4c", belt: "#4a3222", moustache: "#2a201a", thickMoustache: true, build: "stout",
};
const BESO: Outfit = {
  jacket: "#8c6b4e", pants: "#453a32", boots: "#3a281d", hat: "hair", hair: "#2e241f", beard: "#2e241f",
  moustache: "#2e241f", belt: "#5a3b22", build: "stout", skin: SKINS[1],
};
const KEKE: Outfit = { jacket: "#6a4d5c", dress: "#4b4152", pants: "#3a3542", boots: "#3a281d", hat: "bonnet", skin: SKINS[0] };
const SEMINARIAN = (v: number): Outfit => ({ jacket: "#2a2932", pants: "#222127", boots: INK, hat: v % 2 ? "priest" : "hair", hair: "#3b2c22", skin: SKINS[v % 3] });
const LENIN: Outfit = {
  jacket: "#35343c", pants: "#2f2e36", boots: INK, hat: "bald", hair: "#4d382a", beard: "#4d382a",
  moustache: "#4d382a", buttons: "#4a4952", skin: SKINS[0],
};
const RIVALS: Outfit[] = [
  { jacket: "#444943", pants: "#333733", boots: INK, hat: "hair", hair: "#2e2824", beard: "#2e2824", moustache: "#2e2824", glasses: true, skin: SKINS[0] },
  { jacket: "#3a3c48", pants: "#2e3038", boots: INK, hat: "flatcap", hatCol: "#2c2d36", moustache: "#4a382c", build: "stout", skin: SKINS[1] },
  { jacket: "#4d3b38", pants: "#322d2c", boots: INK, hat: "hair", hair: "#5a463a", moustache: "#5a463a", skin: SKINS[2] },
];
const GENERAL = (v: number): Outfit => ({
  jacket: "#586048", pants: "#3f4436", boots: INK, hat: "peaked", hatCol: "#4f5642", cap: "#a83232",
  collarCol: "#a83232", buttons: "#e8bc4c", moustache: v % 2 ? "#4a382c" : undefined, skin: SKINS[v % 4],
});
const SOLDIER = (v: number): Outfit => ({
  jacket: "#5a6345", pants: "#434a35", boots: "#28221e", hat: v % 3 === 0 ? "ushanka" : "helmet",
  hatCol: v % 3 === 0 ? "#5a544a" : "#4d5c42", rifle: true, belt: "#4a3222", skin: SKINS[v % 4],
});
const WORKER = (v: number): Outfit => ({
  jacket: ["#6a4d3c", "#4d5563", "#7a4438", "#555c4a"][v % 4], pants: "#363842", boots: "#2c241e",
  hat: "flatcap", hatCol: "#363842", skin: SKINS[v % 4], ...(v % 3 === 0 ? { moustache: "#3b2c22" } : {}),
});
const PRISONER = (v: number): Outfit => ({
  jacket: ["#696864", "#5c5b58", "#706b62"][v % 3], pants: "#4c4b48", boots: "#2e2824",
  hat: "ushanka", hatCol: "#5a5752", skin: SKINS[v % 4],
});
const NKVD = (v: number): Outfit => ({
  jacket: "#2e3238", pants: "#24272c", boots: INK, hat: "peaked", hatCol: "#2e3238", cap: "#3a558c",
  belt: "#201c1a", rifle: v === 0, skin: SKINS[v % 3],
});
const PEASANT = (v: number): Outfit => {
  const coats = ["#6d5e4c", "#7a5344", "#545d4c", "#6a6056"];
  const o: Outfit = { jacket: coats[v % 4], pants: "#463f38", boots: "#382a20", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#857662", "#756054"][v % 2] } : { ...o, hat: "ushanka", hatCol: "#595248" };
};
const CITIZEN = (v: number): Outfit => {
  const coats = ["#5c6d8c", "#8c4a46", "#587854", "#9a7648", "#6b557d"];
  const o: Outfit = { jacket: coats[v % 5], pants: "#3b3f52", boots: "#3a2a22", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#b58d52", "#9a566a", "#52789a"][v % 3] } : { ...o, hat: "flatcap", hatCol: "#3e404a" };
};

// ---------------- cahaya & orientasi ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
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
  return { side: Math.abs(c) < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- utilitas hidup ----------------
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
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
const cue = <T,>(t: number, list: [number, T][]): T => { let e = list[0][1]; for (const [ts, x] of list) if (t >= ts - LEAD) e = x; return e; };

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1, roll = 0): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = (who.i * 5 + 3) % 7 + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror, roll, draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)), size: [w, h, k] };
};
const front = { side: false, mirror: false };

const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1, tail = true) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" && tail) {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- efek 2D tambahan ----------------
const fxSmoke = (p: Pen, t: number, dark = false) => {
  const a = Math.min(1, 1.4 * (1 - t) ** 0.6);
  const c0 = dark ? `rgba(110,104,108,${a.toFixed(3)})` : `rgba(236,232,226,${a.toFixed(3)})`;
  const c1 = dark ? `rgba(145,138,140,${a.toFixed(3)})` : `rgba(250,248,244,${a.toFixed(3)})`;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.4, d = 36 + 110 * t, r = (65 + 26 * (i % 3)) * (0.6 + 0.6 * t);
    p.ell(250 + d * Math.cos(ang), 260 + d * 0.6 * Math.sin(ang) - 70 * t, r, r * 0.82, c0, 0);
  }
  p.ell(250, 260 - 70 * t, 105 * (0.7 + 0.5 * t), 88 * (0.7 + 0.5 * t), c1, 0);
};
const fxPeakedCap = (p: Pen) => {
  p.poly([[70, 145], [330, 145], [355, 82], [200, 62], [45, 82]], "#5f6552", 9);
  p.poly([[70, 128], [330, 128], [330, 148], [70, 148]], "#a83232", 7);
  p.ell(200, 152, 130, 22, "#16171b", 8, 0, 180);
  p.ell(200, 102, 14, 14, "#d93b3b", 5);
};
const fxFlatCap = (p: Pen) => {
  p.ell(200, 122, 130, 44, "#3d3f47", 9, 180, 360);
  p.poly([[70, 122], [330, 122], [350, 136], [70, 136]], "#26282e", 8);
};
const fxPaper = (p: Pen, t: number) => {
  const a = 0.35 * Math.sin(t * 8);
  p.rot = [a, 150, 150];
  p.poly([[85, 65], [215, 65], [215, 235], [85, 235]], "#f5efe0", 8);
  for (let i = 0; i < 3; i++) p.stroke([[105, 100 + i * 28], [195, 100 + i * 28]], 6, "#6a6462");
  p.ell(170, 195, 26, 26, "#c93832", 6);
  p.rot = null;
};

// ---------------- pementasan tiap adegan ----------------
const goriHook = (t: number, cam: CamInfo, out: Stage) => {
  const gx = GORI.x;
  const expr = cue<Expr>(t, [[0, "smile_closed"], [1.4, "smile"], [3.6, "relief"]]);
  const phase = q((t * 1.2) % 1, 40);
  out.places.push(person(cam, { i: 1, o: KID_STALIN, okey: "kstal" }, gx, D0, -25.5, front,
    { mode: t < 1.2 ? "stroll" : "stand", phase, expr, prop: "book", look: 0, headTilt: -4, blink: lidAt(t, 1) }, {}, 0.85));
  blob(out, gx, D0, -25.5, 0.85);
};

const dictatorBalcony = (id: number, t: number, cam: CamInfo, out: Stage) => {
  const expr: Expr = id === 3 ? "stern" : cue<Expr>(t, [[5.2, "stern"], [8.2, "smile"]]);
  const arms = id === 3 ? undefined : cue<FrontOpts["arms"] | undefined>(t, [[5.2, "fist"], [8.4, "point"]]);
  out.places.push(person(cam, { i: 10, o: STALIN_MARSHAL, okey: "stalin" }, 0, D0 + 3.0, -24.2, front,
    { mode: "stand", expr, arms, wave: q(Math.sin(t * 8), 10), blink: lidAt(t, 10) }, {}));
  if (id === 2) {
    for (const [gx, k] of [[-1.15, 0], [1.15, 1]] as const) {
      out.places.push(person(cam, { i: 11 + k, o: GENERAL(k), okey: `gen${k}` }, gx, D0 + 3.0, -25.4, front,
        { mode: "stand", expr: "nervous", look: k ? -1 : 1, blink: lidAt(t, 11 + k) }, {}));
      blob(out, gx, D0 + 3.0, -25.4, 1);
    }
  }
  blob(out, 0, D0 + 3.0, -24.2, 1.1);
};

const goriChild = (t: number, cam: CamInfo, out: Stage) => {
  const gx = GORI.x + 17.5;
  out.places.push(person(cam, { i: 1, o: KID_STALIN, okey: "kstal" }, gx, D0, -25.2, front,
    { mode: "stand", expr: cue<Expr>(t, [[11.6, "neutral"], [13.8, "nervous"]]), arms: "shrug", blink: lidAt(t, 1) }, {}, 0.85));
  blob(out, gx, D0, -25.2, 0.85);
};

const goriFather = (t: number, cam: CamInfo, out: Stage) => {
  const bx = GORI.x + 17.0, kx = GORI.x + 18.4;
  let k = 0.05;
  for (const th of HAMMER_HITS) {
    const d = t - th;
    if (d >= -0.35 && d < 0.35) k = d < 0 ? 1 - smooth((d + 0.35) / 0.35) : smooth(d / 0.14);
    if (d >= 0 && d < 0.35) {
      const u = q(d / 0.35, 20);
      out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, "#ffe08a"), x: bx, y: D0 + 0.95, z: -23.9, w: 0.7, h: 0.7 });
      out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, u), x: bx, y: D0 + 1.0, z: -23.85, w: 0.8, h: 0.8, soft: true });
    }
  }
  out.places.push(person(cam, { i: 20, o: BESO, okey: "beso" }, bx, D0, -24.8, front,
    { mode: "stand", expr: "stern", prop: ["hammer", q(k, 24)], blink: lidAt(t, 20) }, {}));
  blob(out, bx, D0, -24.8, 1.05);
  const flinch = HAMMER_HITS.some((th) => t >= th && t < th + 0.35);
  out.places.push(person(cam, { i: 1, o: KID_STALIN, okey: "kstal" }, kx, D0, -24.3, front,
    { mode: "stand", expr: flinch ? "shock" : "nervous", arms: flinch ? "up" : undefined, tilt: flinch ? 6 : 2, blink: lidAt(t, 1) }, {}, 0.85));
  blob(out, kx, D0, -24.3, 0.85);
};

const goriMother = (t: number, cam: CamInfo, out: Stage) => {
  const mx = GORI.x + 0.5, kx = GORI.x + 1.6;
  out.places.push(person(cam, { i: 21, o: KEKE, okey: "keke" }, mx, D0, -28.0, front,
    { mode: "stand", expr: "smile", arms: "point", look: 1, blink: lidAt(t, 21) }, {}));
  blob(out, mx, D0, -28.0, 1);
  out.places.push(person(cam, { i: 1, o: KID_STALIN, okey: "kstal" }, kx, D0, -27.2, front,
    { mode: "stand", expr: cue<Expr>(t, [[18.4, "nervous"], [19.6, "smile_closed"]]), prop: "book", look: -1, blink: lidAt(t, 1) }, {}, 0.85));
  blob(out, kx, D0, -27.2, 0.85);
};

const seminaryScene = (t: number, cam: CamInfo, out: Stage) => {
  const sx = GORI.x - 14.0;
  const rev = t >= MANIFESTO_T - LEAD;
  const expr = cue<Expr>(t, [[21.2, "neutral"], [22.4, "smile"], [MANIFESTO_T, "grin"]]);
  const look = cue<number>(t, [[21.2, 0], [22.4, -1], [22.8, 1], [MANIFESTO_T, 0]]);
  out.places.push(person(cam, { i: 2, o: TEEN_STALIN, okey: "tstal" }, sx, D0, -25.8, front,
    { mode: "stand", expr, prop: rev ? "pamphlet" : "book", look, blink: lidAt(t, 2) }, {}));
  blob(out, sx, D0, -25.8, 1);
  if (rev && t < MANIFESTO_T + 0.6) {
    const u = q((t - MANIFESTO_T) / 0.6, 20);
    out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, clamp01(u), "#ffd84a"), x: sx, y: D0 + 1.95, z: -25.8, w: 0.9, h: 0.9 });
  }
  for (const [dx, k] of [[-1.6, 0], [1.6, 1]] as const) {
    out.places.push(person(cam, { i: 30 + k, o: SEMINARIAN(k), okey: `sem${k}` }, sx + dx, D0, -26.3, front,
      { mode: "stand", expr: rev ? "shock" : "neutral", look: k ? -1 : 1, blink: lidAt(t, 30 + k) }, {}));
    blob(out, sx + dx, D0, -26.3, 1);
  }
};

const bolshevikScene = (t: number, cam: CamInfo, out: Stage) => {
  const bx = BOLSHEVIK.x;
  const u = smooth((t - 26.2) / 2.2);
  const sx = bx - 6.0 + u * 5.2;
  const walking = u > 0 && u < 1 && t < 28.35;
  const phase = q((t * 2.2) % 1, 40);
  if (t < 28.33) {
    const view = walking ? viewOf(cam, sx, -23.5, 1, 0) : front;
    out.places.push(person(cam, { i: 3, o: YOUNG_STALIN, okey: "ystal" }, sx, D0, -23.5, view,
      { mode: "march", phase, expr: "grin", prop: "flag", blink: lidAt(t, 3) },
      { mode: "march", phase, expr: "grin", stride: 1.2 * ((view as { fs?: number }).fs ?? 1.0) }, 1));
    blob(out, sx, D0, -23.5, 1);
  }
  // Lenin di atas podium + Stalin di sampingnya
  out.places.push(person(cam, { i: 40, o: LENIN, okey: "lenin" }, bx - 0.5, D0 + 1.2, -28.8, front,
    { mode: "stand", expr: "stern", arms: "point", blink: lidAt(t, 40) }, {}));
  blob(out, bx - 0.5, D0 + 1.2, -28.8, 1);
  if (t >= 28.33) {
    out.places.push(person(cam, { i: 3, o: YOUNG_STALIN, okey: "ystal" }, bx + 0.65, D0 + 1.2, -29.0, front,
      { mode: "stand", expr: "grin", prop: "pamphlet", look: -1, blink: lidAt(t, 3) }, {}));
    blob(out, bx + 0.65, D0 + 1.2, -29.0, 1);
  }
  for (let i = 0; i < 8; i++) {
    const wx = bx - 3.6 + i * 1.05, wz = -22.2 - (i % 2) * 1.4;
    const hop = Math.max(0, Math.sin(t * 7 + i * 1.1)) * 0.1;
    out.places.push(person(cam, { i: 50 + i, o: WORKER(i), okey: `wrk${i}` }, wx, D0 + hop, wz, front,
      { mode: "stand", expr: i % 2 ? "grin" : "laugh", arms: i % 3 ? "cheer" : "fist", wave: q(Math.sin(t * 9 + i), 16), blink: lidAt(t, 50 + i) }, {}));
    blob(out, wx, D0, wz, 1);
  }
};

const climbScene = (t: number, cam: CamInfo, out: Stage) => {
  const [sx, sy, sz] = stalinClimb(t);
  const climbing = t >= CLIMB_T0 && t < CLIMB_T1;
  const phase = q((t * 2.1) % 1, 40);
  const expr = cue<Expr>(t, [[29.8, "stern"], [32.4, "smile"]]);
  out.places.push(person(cam, { i: 10, o: STALIN_MARSHAL, okey: "stalin" }, sx, sy, sz, front,
    { mode: climbing ? "march" : "stand", phase, expr, arms: !climbing ? "fist" : undefined, lift: 75, blink: lidAt(t, 10) }, {}, 1.05));
  blob(out, sx, sy, sz, 1, 1, false);
  for (let i = 0; i < 6; i++) {
    const gx = i < 3 ? -3.2 - (i % 3) * 1.1 : 3.2 + (i % 3) * 1.1, gz = -17.5 - (i % 3) * 1.8;
    out.places.push(person(cam, { i: 60 + i, o: SOLDIER(i), okey: `sol${i}` }, gx, D0, gz, front,
      { mode: "stand", expr: "grin", arms: "cheer", wave: q(Math.sin(t * 8 + i), 12), blink: lidAt(t, 60 + i) }, {}));
    blob(out, gx, D0, gz, 1);
  }
};

const purgeScene = (t: number, cam: CamInfo, out: Stage) => {
  // Topi flatcap Lenin di atas alas berkabung kiri (-4.6, D0+3.85, -25.4)
  out.fx.push({ key: "leninCap", cw: 400, ch: 200, draw: fxFlatCap, x: -4.6, y: D0 + 4.02, z: -25.4, w: 0.55, h: 0.28 });
  const pushNow = PURGE_T.some((tp) => t >= tp - 0.15 && t < tp + 0.3);
  const sx = -1.6 + smooth((t - 35.4) / 2.4) * 1.4;
  out.places.push(person(cam, { i: 10, o: STALIN_MARSHAL, okey: "stalin" }, sx, D0 + 3.0, -25.0, front,
    { mode: "stand", expr: pushNow ? "grin" : "stern", arms: pushNow ? "point" : "fist", blink: lidAt(t, 10) }, {}));
  blob(out, sx, D0 + 3.0, -25.0, 1.05);
  const rx0 = [0.6, 2.2, 3.8];
  rx0.forEach((bx, k) => {
    const tp = PURGE_T[k];
    const dt = t - tp;
    if (dt < 0) {
      out.places.push(person(cam, { i: 70 + k, o: RIVALS[k], okey: `riv${k}` }, bx, D0 + 3.0, -25.0 - (k % 2) * 0.4, front,
        { mode: "stand", expr: t > 35.4 ? "nervous" : "stern", arms: t > 35.4 ? "shrug" : undefined, blink: lidAt(t, 70 + k) }, {}));
      blob(out, bx, D0 + 3.0, -25.0 - (k % 2) * 0.4, 1);
    } else if (dt < 1.1) {
      const px = bx + dt * 6.5, py = D0 + 3.0 + dt * 2.0 - 9.0 * dt * dt;
      out.places.push(person(cam, { i: 70 + k, o: RIVALS[k], okey: `riv${k}` }, px, py, -25.0, front,
        { mode: "fall", expr: "shock", blink: 0 }, {}, 1, -dt * 1.4));
      if (dt < 0.45) {
        const u = q(dt / 0.45, 20);
        out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, u), x: bx, y: D0 + 4.1, z: -24.8, w: 1.2, h: 1.2, soft: true });
      }
    }
  });
};

const industryScene = (t: number, cam: CamInfo, out: Stage) => {
  const ix = INDUSTRY.x;
  out.places.push(person(cam, { i: 10, o: STALIN_MARSHAL, okey: "stalin" }, ix - 3.6, D0, -16.8, front,
    { mode: "stand", expr: "smile", arms: "point", look: 1, blink: lidAt(t, 10) }, {}));
  blob(out, ix - 3.6, D0, -16.8, 1.05);
  for (let i = 0; i < 8; i++) {
    const wx = ix - 6.0 + ((i * 2.1 + (t - 40.0) * 1.4) % 14.0), wz = -19.5 - (i % 3) * 1.8;
    const view = viewOf(cam, wx, wz, 1, 0), phase = q((t * 2.0 + hh(i)) % 1, 40);
    out.places.push(person(cam, { i: 80 + i, o: WORKER(i), okey: `wrk${i}` }, wx, D0, wz, view,
      { mode: "march", phase, expr: "neutral", prop: i % 2 ? ["hammer", 0.1] : null },
      { mode: "march", phase, expr: "neutral", stride: (view as { fs?: number }).fs || 1 }, 1));
    blob(out, wx, D0, wz, 1);
  }
  for (const [cx, cy, cz, k] of [[ix - 11, D0 + 26.8, -35, 0], [ix - 3, D0 + 31.8, -36, 1], [ix + 5, D0 + 28.8, -35, 2], [ix + 12, D0 + 24.8, -36, 3]] as const) {
    const u = q((t * 0.55 + k * 0.25) % 1, 24);
    out.fx.push({ key: `dsmoke${u}`, cw: 500, ch: 500, draw: (p) => fxSmoke(p, u, true), x: cx, y: cy + u * 6.5, z: cz, w: 5.5 + u * 4, h: 5.5 + u * 4, soft: true });
  }
};

const paradeScene = (t: number, cam: CamInfo, out: Stage) => {
  out.places.push(person(cam, { i: 10, o: STALIN_MARSHAL, okey: "stalin" }, 0, D0 + 3.0, -24.2, front,
    { mode: "stand", expr: "stern", arms: "up", blink: lidAt(t, 10) }, {}));
  blob(out, 0, D0 + 3.0, -24.2, 1.05);
  const dt = t - 43.0;
  for (let i = 0; i < 10; i++) {
    const sx = -10.5 + (i % 5) * 2.4 + dt * 2.6, sz = -5.2 - Math.floor(i / 5) * 1.4;
    const view = viewOf(cam, sx, sz, 1, 0), phase = q((t * 2.2) % 1, 40);
    out.places.push(person(cam, { i: 90 + i, o: SOLDIER(i), okey: `sol${i}` }, sx, D0, sz, view,
      { mode: "march", phase, expr: "stern", blink: 0 },
      { mode: "march", phase, expr: "stern", stomp: 1.25, stride: 1.1 * ((view as { fs?: number }).fs || 1) }, 1));
    blob(out, sx, D0, sz, 1);
  }
};

const famineScene = (t: number, cam: CamInfo, out: Stage) => {
  if (t < WALL_FLIP_T - LEAD) return;
  const gx = GULAG.x;
  for (let i = 0; i < 5; i++) {
    const px = gx - 2.6 + i * 1.25, pz = -22.8 - (i % 2) * 1.3;
    out.places.push(person(cam, { i: 110 + i, o: PEASANT(i), okey: `pes${i}` }, px, D0, pz, front,
      { mode: "stand", expr: i % 2 ? "pained" : "nervous", prop: "bowl", headTilt: 7, blink: lidAt(t, 110 + i) }, {}));
    blob(out, px, D0, pz, 1);
  }
};

const gulagScene = (t: number, cam: CamInfo, out: Stage) => {
  const gx = GULAG.x;
  if (t < GULAG_BEATS.exile) {
    for (let i = 0; i < 4; i++) {
      const px = gx + 28.0 + i * 1.1, pz = -24.8 - (i % 2) * 1.1;
      const k = q(0.5 + 0.5 * Math.sin(t * 7 + i * 1.5), 16);
      out.places.push(person(cam, { i: 120 + i, o: PRISONER(i), okey: `pri${i}` }, px, D0, pz, front,
        { mode: "stand", expr: "pained", prop: ["hammer", k], tilt: 4, blink: lidAt(t, 120 + i) }, {}));
      blob(out, px, D0, pz, 1);
    }
  } else if (t < GULAG_BEATS.purge) {
    const dt = t - GULAG_BEATS.exile;
    for (let i = 0; i < 5; i++) {
      const px = gx + 39.8 + i * 1.35 + dt * 1.5, pz = -21.8 - (i % 2) * 0.9, sc = i === 3 ? 0.78 : 1;
      const view = viewOf(cam, px, pz, 1, 0), phase = q((t * 1.6 + hh(i)) % 1, 40);
      out.places.push(person(cam, { i: 130 + i, o: PEASANT(i), okey: `pes${i}` }, px, D0, pz, view,
        { mode: "stroll", phase, expr: "nervous", prop: "suitcase" },
        { mode: "march", phase, expr: "nervous", stride: 0.75 * ((view as { fs?: number }).fs || 1) }, sc));
      blob(out, px, D0, pz, sc);
    }
  } else {
    const px = gx + 56.0;
    out.places.push(person(cam, { i: 140, o: RIVALS[1], okey: "riv1" }, px, D0, -24.5, front,
      { mode: "stand", expr: "shock", arms: "up", blink: lidAt(t, 140) }, {}));
    blob(out, px, D0, -24.5, 1);
    for (const [dx, k] of [[-1.15, 0], [1.15, 1]] as const) {
      out.places.push(person(cam, { i: 141 + k, o: NKVD(k), okey: `nkv${k}` }, px + dx, D0, -24.8, front,
        { mode: "stand", expr: "stern", blink: lidAt(t, 141 + k) }, {}));
      blob(out, px + dx, D0, -24.8, 1);
    }
    for (let k = 0; k < 4; k++) {
      const u = q(((t - GULAG_BEATS.purge) * 1.2 + k * 0.25) % 1, 20);
      out.fx.push({ key: `paper${u}`, cw: 300, ch: 300, draw: (p) => fxPaper(p, u), x: px - 0.8 + k * 0.55, y: D0 + 2.2 - u * 1.6, z: -23.6, w: 0.45, h: 0.45 });
    }
  }
};

const ww2BattleScene = (t: number, cam: CamInfo, out: Stage) => {
  const tp = tanksAt(16, t);
  tp.soviet.forEach((tk, i) => {
    const ts = CANNON_T[i], dt = t - ts;
    if (dt >= 0 && dt < 0.45) {
      const u = q(dt / 0.45, 18);
      out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, "#ffe08a"), x: tk.x + 3.2, y: D0 + 1.5, z: tk.z, w: 2.2, h: 2.2 });
    }
  });
  tp.enemy.forEach((tk, i) => {
    if (tk.smoke) {
      const u = q((t * 0.7 + i * 0.3) % 1, 20);
      out.fx.push({ key: `dsmoke${u}`, cw: 500, ch: 500, draw: (p) => fxSmoke(p, u, true), x: tk.x, y: D0 + 2.2 + u * 2.5, z: tk.z, w: 3.5 + u * 2, h: 3.5 + u * 2, soft: true });
      out.places.push(person(cam, { i: 150 + i, o: NKVD(1), okey: `enm${i}` }, tk.x, D0 + 1.85, tk.z, front,
        { mode: "stand", expr: "shock", arms: "up", blink: 0 }, {}, 0.85));
    }
  });
};

const ww2VictoryScene = (t: number, cam: CamInfo, out: Stage) => {
  const fx = FRONT.x;
  out.places.push(person(cam, { i: 160, o: SOLDIER(0), okey: "sol0" }, fx, D0 + 4.8, -36.0, front,
    { mode: "stand", expr: "laugh", prop: "flag", blink: lidAt(t, 160) }, {}));
  for (const [dx, k] of [[-1.3, 1], [1.3, 2]] as const) {
    out.places.push(person(cam, { i: 161 + k, o: SOLDIER(k), okey: `sol${k}` }, fx + dx, D0 + 4.8, -36.2, front,
      { mode: "stand", expr: "grin", arms: "cheer", wave: q(Math.sin(t * 10 + k), 14), blink: lidAt(t, 161 + k) }, {}));
  }
  const u = q(((t - VICTORY_T) * 1.1) % 1, 20);
  out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, "#ffe08a"), x: fx, y: D0 + 7.2, z: -36.2, w: 2.5, h: 2.5 });
};

const legacy1953Scene = (t: number, cam: CamInfo, out: Stage) => {
  if (t < 60.8) {
    // Topi pet Marshal Stalin sendirian di atas alas berkabung granit (-4.6, D0+3.85, -25.4)
    out.fx.push({ key: "stalinCap", cw: 400, ch: 200, draw: fxPeakedCap, x: -4.6, y: D0 + 3.99, z: -25.4, w: 0.65, h: 0.34 });
    for (const [gx, k] of [[-6.0, 0], [-3.1, 1]] as const) {
      out.places.push(person(cam, { i: 170 + k, o: GENERAL(k), okey: `gen${k}` }, gx, D0 + 3.0, -25.6, front,
        { mode: "stand", expr: "neutral", headTilt: 6, blink: lidAt(t, 170 + k) }, {}));
      blob(out, gx, D0 + 3.0, -25.6, 1);
    }
  } else {
    const sx = STATUE.x;
    for (let i = 0; i < 6; i++) {
      const rightSide = i >= 3;
      const cx = rightSide ? sx + 3.0 + (i - 3) * 1.3 : sx - 5.6 + i * 1.3, cz = -18.5 - (i % 2) * 1.2;
      out.places.push(person(cam, { i: 180 + i, o: CITIZEN(i), okey: `cit${i}` }, cx, D0, cz, front,
        { mode: "stand", expr: rightSide ? "smile" : "nervous", arms: rightSide ? "point" : "shrug", look: rightSide ? -1 : 1, blink: lidAt(t, 180 + i) }, {}));
      blob(out, cx, D0, cz, 1);
    }
  }
};

const superpowerScene = (t: number, cam: CamInfo, out: Stage) => {
  const sx = STATUE.x;
  for (let i = 0; i < 6; i++) {
    const cx = sx + 3.2 + i * 1.25, cz = -18.2 - (i % 2) * 1.5;
    out.places.push(person(cam, { i: 190 + i, o: i % 3 === 0 ? SOLDIER(i) : CITIZEN(i), okey: i % 3 === 0 ? `sol${i}` : `cit${i}` }, cx, D0, cz, front,
      { mode: "stand", expr: i % 2 ? "grin" : "smile", arms: i % 2 ? "cheer" : "point", wave: q(Math.sin(t * 7 + i), 12), blink: lidAt(t, 190 + i) }, {}));
    blob(out, cx, D0, cz, 1);
  }
};

const sufferingScene = (t: number, cam: CamInfo, out: Stage) => {
  const sx = STATUE.x;
  for (let i = 0; i < 6; i++) {
    const cx = sx - 11.0 + i * 1.35, cz = -18.5 - (i % 2) * 1.4;
    out.places.push(person(cam, { i: 200 + i, o: PEASANT(i), okey: `pes${i}` }, cx, D0, cz, front,
      { mode: "stand", expr: i % 2 ? "pained" : "nervous", headTilt: 8, blink: lidAt(t, 200 + i) }, {}));
    blob(out, cx, D0, cz, 1);
  }
  out.fx.push({ key: "flatcap", cw: 400, ch: 200, draw: fxFlatCap, x: sx - 7.5, y: D0 + 0.14, z: -22.2, w: 0.48, h: 0.24 });
};

const finaleScene = (t: number, cam: CamInfo, out: Stage) => {
  superpowerScene(t, cam, out);
  sufferingScene(t, cam, out);
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  switch (s.crowd) {
    case "gori_hook": goriHook(t, cam, out); break;
    case "dictator": dictatorBalcony(id, t, cam, out); break;
    case "gori_child": goriChild(t, cam, out); break;
    case "gori_father": goriFather(t, cam, out); break;
    case "gori_mother": goriMother(t, cam, out); break;
    case "seminary": seminaryScene(t, cam, out); break;
    case "bolshevik": bolshevikScene(t, cam, out); break;
    case "climb": climbScene(t, cam, out); break;
    case "purge": purgeScene(t, cam, out); break;
    case "dictator_top": dictatorBalcony(11, t, cam, out); break;
    case "industry": industryScene(t, cam, out); break;
    case "parade": paradeScene(t, cam, out); break;
    case "famine": famineScene(t, cam, out); break;
    case "gulag": gulagScene(t, cam, out); break;
    case "ww2_battle": ww2BattleScene(t, cam, out); break;
    case "ww2_victory": ww2VictoryScene(t, cam, out); break;
    case "legacy_1953": legacy1953Scene(t, cam, out); break;
    case "superpower": superpowerScene(t, cam, out); break;
    case "suffering": sufferingScene(t, cam, out); break;
    case "finale": finaleScene(t, cam, out); break;
  }
  return out;
};
export { FPS };
