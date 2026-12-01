// Timeline film pendek Joseph Stalin (9:16 vertikal, 1080x1920, 30 fps): 21 shot disinkronkan dengan voice.wav
// (76.79 s -> 2306 frame = 76.87 s). Helper kamera (glide, pushK, dolly, zoom, run, kickAt, camAt, dofAt, layersAt)
// dipertahankan dari mesin 3d-stickman agar transisi dan kurva gerak mulus tanpa frame beku.
import { W as FW, H as FH, FORMAT } from "./format";

export const FPS = 30;
export const TOTAL = 2306; // 76.87 s (voice.wav = 76.79 s + ekor 0.08 s)
export const D0 = 2.2;     // tinggi permukaan kota/alun-alun di atas air (m)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- zona lokasi ----------------
export const GORI = { x: -240, z: -20 };     // Gori, Georgia 1878-1899 (shot 1, 4, 5, 6, 7)
export const BOLSHEVIK = { x: -90, z: -20 }; // Lapangan Bolshevik & Lenin (shot 8)
export const KREMLIN = { x: 0, z: 0 };       // Kremlin & Lapangan Merah (shot 2, 3, 9, 10, 11, 13, 18a)
export const STATUE = { x: 52, z: -20 };     // Alun-alun Monumen 1953 (shot 18b, 19, 20, 21)
export const INDUSTRY = { x: 160, z: -20 };  // Kompleks Pabrik Industri (shot 12)
export const GULAG = { x: 300, z: -20 };     // Dinding Propaganda, Kelaparan & Gulag (shot 14, 15)
export const FRONT = { x: 450, z: -20 };     // Medan Perang Dunia II & Benteng (shot 16, 17)

// ---------------- konstanta aksi cerita (sinkron dengan film_audio.py) ----------------
export const HAMMER_HITS = [16.55, 17.25, 17.95];
export const MANIFESTO_T = 23.1;
export const CLIMB_T0 = 29.9;
export const CLIMB_T1 = 33.05;
export const PURGE_T = [36.05, 36.75, 37.45];
export const WALL_FLIP_T = 46.8;
export const GULAG_BEATS = { labor: 49.27, exile: 50.33, purge: 51.2 };
export const CANNON_T = [53.65, 54.45, 55.2];
export const VICTORY_T = 55.73;

/** posisi (x, y, z) Stalin saat mendaki 6 anak tangga podium Kremlin pada shot 9 */
export const stalinClimb = (t: number): V3 => {
  const u = smooth((t - CLIMB_T0) / (CLIMB_T1 - CLIMB_T0));
  const stepCount = 6;
  const stepF = u * stepCount;
  const idx = Math.floor(stepF);
  const frac = stepF - idx;
  const bob = idx < stepCount ? Math.sin(frac * Math.PI) * 0.14 : 0;
  const z = -15.4 - u * 8.4;
  const y = D0 + Math.min(3.0, (idx + smooth(frac)) * (3.0 / stepCount)) + bob;
  return [0, y, z];
};

export type TankPose = { x: number; y: number; z: number; yaw: number; recoil: number; smoke: boolean };
/** posisi tank Soviet & lawan untuk parade militer (shot 13) dan pertempuran PD II (shot 16) */
export const tanksAt = (id: number, t: number): { soviet: TankPose[]; enemy: TankPose[] } => {
  if (id === 13) {
    const dt = t - 43.0;
    const base = -14 + dt * 4.2;
    return {
      soviet: [-12, 0, 12].map((dx) => ({ x: base + dx, y: D0, z: -8.5, yaw: 0, recoil: 0, smoke: false })),
      enemy: [],
    };
  }
  if (id === 16) {
    const u = smooth((t - 52.8) / 2.6);
    const rec = (ts: number) => {
      const dt = t - ts;
      return dt >= 0 && dt < 0.35 ? Math.sin((dt / 0.35) * Math.PI) * 0.45 : 0;
    };
    const r0 = rec(CANNON_T[0]), r1 = rec(CANNON_T[1]), r2 = rec(CANNON_T[2]);
    const sovX = FRONT.x - 16 + u * 8.5;
    const eneX = FRONT.x + 16 - u * 5.2;
    return {
      soviet: [
        { x: sovX - 1.5 - r0, y: D0, z: -21.5, yaw: 0.08, recoil: r0, smoke: false },
        { x: sovX - 5.2 - r1, y: D0, z: -26.0, yaw: -0.05, recoil: r1, smoke: false },
        { x: sovX - 7.8 - r2, y: D0, z: -17.5, yaw: 0.12, recoil: r2, smoke: false },
      ],
      enemy: [
        { x: eneX + 1.5, y: D0, z: -21.5, yaw: Math.PI - 0.08, recoil: 0, smoke: t > CANNON_T[0] + 0.1 },
        { x: eneX + 5.0, y: D0, z: -26.0, yaw: Math.PI + 0.06, recoil: 0, smoke: t > CANNON_T[1] + 0.1 },
        { x: eneX + 7.5, y: D0, z: -17.5, yaw: Math.PI - 0.1, recoil: 0, smoke: t > CANNON_T[2] + 0.1 },
      ],
    };
  }
  return { soviet: [], enemy: [] };
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd =
  | "gori_hook" | "dictator" | "gori_child" | "gori_father" | "gori_mother" | "seminary"
  | "bolshevik" | "climb" | "purge" | "dictator_top" | "industry" | "parade"
  | "famine" | "gulag" | "ww2_battle" | "ww2_victory" | "legacy_1953" | "superpower" | "suffering" | "finale";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number };
const T0 = (t: number) => t;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 158, light: "day", crowd: "gori_hook", tau: T0 },       // "Bayangin, ada seorang anak miskin dari Georgia... pendeta"
  { id: 2, a: 158, b: 304, light: "day", crowd: "dictator", tau: T0 },      // "tapi malah tumbuh menjadi salah satu diktator paling ditakuti"
  { id: 3, a: 304, b: 350, light: "day", crowd: "dictator", tau: T0 },      // "Namanya Joseph Stalin." + FLASH
  { id: 4, a: 350, b: 484, light: "day", crowd: "gori_child", tau: T0 },    // "Lahir pada 1878, Stalin punya masa kecil yang keras."
  { id: 5, a: 484, b: 554, light: "day", crowd: "gori_father", tau: T0 },   // "Ayahnya seorang tukang sepatu yang dikenal kasar,"
  { id: 6, a: 554, b: 636, light: "day", crowd: "gori_mother", tau: T0 },   // "sementara ibunya berharap dia menjadi pendeta."
  { id: 7, a: 636, b: 778, light: "day", crowd: "seminary", tau: T0 },      // "Tapi di tengah pendidikan agama... tertarik ide revolusi."
  { id: 8, a: 778, b: 896, light: "day", crowd: "bolshevik", tau: T0 },     // "Dia akhirnya bergabung dengan Bolshevik, bekerja bersama Lenin,"
  { id: 9, a: 896, b: 1018, light: "day", crowd: "climb", tau: T0 },        // "dan setelah Revolusi Rusia, perlahan naik ke puncak kekuasaan."
  { id: 10, a: 1018, b: 1146, light: "golden", crowd: "purge", tau: T0 },   // "Ketika Lenin meninggal, Stalin berhasil menyingkirkan pesaing..."
  { id: 11, a: 1146, b: 1204, light: "golden", crowd: "dictator_top", tau: T0 }, // "dan menguasai Uni Soviet."
  { id: 12, a: 1204, b: 1290, light: "day", crowd: "industry", tau: T0 },   // "Di bawah pemerintahannya, Uni Soviet berubah menjadi negara industri"
  { id: 13, a: 1290, b: 1362, light: "day", crowd: "parade", tau: T0 },     // "dan kekuatan militer besar."
  { id: 14, a: 1362, b: 1478, light: "golden", crowd: "famine", tau: T0 },  // "Tapi di balik kemajuan itu, ada jutaan korban kelaparan,"
  { id: 15, a: 1478, b: 1580, light: "golden", crowd: "gulag", tau: T0 },   // "kerja paksa, pengusiran, dan pembersihan politik."
  { id: 16, a: 1580, b: 1672, light: "golden", crowd: "ww2_battle", tau: T0 }, // "Stalin juga berperan besar dalam kemenangan melawan Nazi Jerman"
  { id: 17, a: 1672, b: 1730, light: "golden", crowd: "ww2_victory", tau: T0 }, // "di Perang Dunia II."
  { id: 18, a: 1730, b: 1888, light: "golden", crowd: "legacy_1953", tau: T0 }, // "Namun, ketika dia meninggal pada 1953, warisan kontroversial:"
  { id: 19, a: 1888, b: 1986, light: "day", crowd: "superpower", tau: T0 }, // "seorang pemimpin yang membawa negaranya menjadi superpower,"
  { id: 20, a: 1986, b: 2110, light: "golden", crowd: "suffering", tau: T0 }, // "sekaligus penguasa yang bertanggung jawab atas penderitaan luar biasa."
  { id: 21, a: 2110, b: TOTAL, light: "golden", crowd: "finale", tau: T0 }, // "Sejarah Stalin membuktikan, kekuasaan besar... jutaan kehidupan."
];
export const XFADE: Record<number, number> = { 8: 10, 10: 10, 12: 10, 16: 10, 18: 12, 21: 12 };
export const FLASH_AT = 344; // 11.47 s: tepat setelah "Namanya Joseph Stalin."

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- kamera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 38, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 32) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

const CAMS: Record<number, Key[]> = {
  // 1: Hook — anak miskin Georgia bercita-cita jadi pendeta
  1: [
    { f: 0, s: (f) => dolly([-239.3, D0 + 1.15, -22.1], [-240.0, D0 + 1.0, -25.5], pushK(f, 0, 0.0024), { fov: 34, roll: -0.025 }) },
    { f: 42, dur: 38, s: (f) => dolly([-237.8, D0 + 2.35, -18.2], [-240.0, D0 + 3.1, -31.5], pushK(f, 42, 0.0022), { fov: 48, roll: 0.025 }) },
  ],
  // 2: Diktator paling ditakuti — balkon megah Kremlin
  2: [
    { f: 158, s: (f) => dolly([1.5, D0 + 2.1, -18.4], [0, D0 + 4.1, -24.5], pushK(f, 158, 0.0025), { fov: 42, roll: -0.035 }) },
    { f: 228, dur: 28, s: (f) => dolly([0.8, D0 + 3.0, -19.2], [0, D0 + 4.5, -24.2], pushK(f, 228, 0.0026, 0.005, 28), { fov: 35, roll: 0.035 }) },
  ],
  // 3: Close-Up "Namanya Joseph Stalin."
  3: [
    { f: 304, s: (f) => dolly([0.45, D0 + 4.42, -21.7], [0, D0 + 4.44, -24.2], pushK(f, 304, 0.0022, 0.0065, 28), { fov: 32, roll: -0.04 }) },
  ],
  // 4: 1878 masa kecil keras di halaman tukang sepatu Gori
  4: [
    { f: 350, s: (f) => dolly([-220.8, D0 + 1.85, -17.0], [-223.0, D0 + 1.5, -25.6], pushK(f, 350, 0.0022), { fov: 44, roll: 0.02 }) },
    { f: 420, dur: 26, s: (f) => dolly([-221.5, D0 + 1.35, -20.8], [-222.4, D0 + 1.0, -25.2], pushK(f, 420, 0.0024), { fov: 38, roll: -0.025 }) },
  ],
  // 5: Ayahnya tukang sepatu yang kasar (palu menghantam meja)
  5: [
    { f: 484, s: (f) => dolly([-221.3, D0 + 1.48, -21.0], [-222.3, D0 + 1.15, -24.6], pushK(f, 484, 0.0026, 0.005, 24), { fov: 36, roll: 0.035 }) },
  ],
  // 6: Ibunya berharap dia jadi pendeta
  6: [
    { f: 554, s: (f) => dolly([-238.1, D0 + 1.4, -23.4], [-239.0, D0 + 1.4, -28.0], pushK(f, 554, 0.0022), { fov: 40, roll: -0.02 }) },
  ],
  // 7: Pendidikan agama -> tertarik ide revolusi (pamflet merah)
  7: [
    { f: 636, s: (f) => dolly([-253.3, D0 + 1.55, -20.8], [-254.0, D0 + 1.25, -25.8], pushK(f, 636, 0.002), { fov: 40 }) },
    { f: 690, dur: 22, s: (f) => dolly([-253.5, D0 + 1.42, -23.0], [-254.0, D0 + 1.32, -25.8], pushK(f, 690, 0.0024, 0.006, 28), { fov: 34, roll: 0.038 }) },
  ],
  // 8: Bergabung Bolshevik, bekerja bersama Lenin
  8: [
    { f: 773, s: (f) => dolly([-87.2, D0 + 1.8, -16.0], [-90.2, D0 + 1.5, -24.5], pushK(f, 773, 0.0022), { fov: 46 }) },
    { f: 850, cut: true, s: (f) => dolly([-88.8, D0 + 2.6, -23.2], [-89.9, D0 + 2.55, -28.8], pushK(f, 850, 0.0024, 0.005, 26), { fov: 36, roll: -0.03 }) },
  ],
  // 9: Perlahan naik ke puncak kekuasaan (mendaki tangga Kremlin)
  9: [
    { f: 896, s: (f) => { const [, sy, sz] = stalinClimb(T(f)); return dolly([3.2, sy + 1.4, sz + 5.2], [0, sy + 1.35, sz], pushK(f, 896, 0.0018), { fov: 42, roll: 0.025 }); } },
    { f: 965, dur: 32, s: (f) => { const [, sy, sz] = stalinClimb(T(f)); return dolly([1.8, sy + 1.7, sz + 4.4], [0, sy + 1.55, sz], pushK(f, 965, 0.0024), { fov: 38, roll: -0.03 }); } },
  ],
  // 10: Lenin meninggal, Stalin menyingkirkan pesaing politiknya (golden)
  10: [
    { f: 1013, s: (f) => dolly([0.2, D0 + 4.5, -17.6], [0.2, D0 + 4.2, -25.2], pushK(f, 1013, 0.002), { fov: 44 }) },
    { f: 1074, cut: true, s: (f) => dolly([1.0, D0 + 4.55, -19.2], [1.0, D0 + 4.2, -25.0], pushK(f, 1074, 0.0024, 0.005, 28), { fov: 42, roll: 0.035 }) },
  ],
  // 11: Menguasai Uni Soviet (sendirian di puncak)
  11: [
    { f: 1146, s: (f) => dolly([-1.3, D0 + 3.6, -19.8], [0, D0 + 4.35, -24.2], pushK(f, 1146, 0.0026, 0.006, 28), { fov: 36, roll: -0.04 }) },
  ],
  // 12: Negara industri (cerobong asap, derek, buruh)
  12: [
    { f: 1199, s: (f) => dolly([158.8, D0 + 2.3, -7.2], [160.0, D0 + 6.4, -30.0], pushK(f, 1199, 0.0022), { fov: 52, roll: 0.025 }) },
  ],
  // 13: Kekuatan militer besar (parade tank & pasukan)
  13: [
    { f: 1290, s: (f) => dolly([7.8, D0 + 2.4, 1.4], [-1.8, D0 + 2.3, -11.5], pushK(f, 1290, 0.0024), { fov: 46, roll: -0.03 }) },
  ],
  // 14: Di balik kemajuan itu -> kelaparan (trik dinding propaganda)
  14: [
    { f: 1362, s: (f) => dolly([300.0, D0 + 3.1, -9.8], [300.0, D0 + 3.4, -18.5], pushK(f, 1362, 0.0022), { fov: 46 }) },
    { f: 1404, cut: true, s: (f) => dolly([304.8, D0 + 1.8, -28.0], [298.8, D0 + 1.45, -21.5], pushK(f, 1404, 0.0024), { fov: 42, roll: -0.03 }) },
  ],
  // 15: Kerja paksa, pengusiran, dan pembersihan politik (3 potong cepat)
  15: [
    { f: 1478, s: (f) => dolly([327.0, D0 + 1.9, -18.2], [329.5, D0 + 2.2, -26.0], pushK(f, 1478, 0.0024), { fov: 46, roll: 0.03 }) },
    { f: 1510, cut: true, s: (f) => dolly([342.0, D0 + 1.5, -15.4], [343.0, D0 + 1.25, -22.0], pushK(f, 1510, 0.0024), { fov: 40, roll: -0.03 }) },
    { f: 1536, cut: true, s: (f) => dolly([355.3, D0 + 1.6, -19.2], [356.0, D0 + 1.45, -25.0], pushK(f, 1536, 0.0026, 0.005, 22), { fov: 38, roll: 0.035 }) },
  ],
  // 16: Perang Dunia II — tank Soviet vs musuh
  16: [
    { f: 1575, s: (f) => dolly([FRONT.x, D0 + 4.3, -4.5], [FRONT.x, D0 + 1.8, -22.5], pushK(f, 1575, 0.002), { fov: 50, roll: -0.025 }) },
    { f: 1626, dur: 24, s: (f) => dolly([FRONT.x - 4.0, D0 + 2.6, -11.8], [FRONT.x + 1.0, D0 + 1.8, -22.0], pushK(f, 1626, 0.0025), { fov: 44, roll: 0.03 }) },
  ],
  // 17: Kemenangan Soviet di benteng
  17: [
    { f: 1672, s: (f) => dolly([FRONT.x - 0.8, D0 + 3.3, -27.8], [FRONT.x, D0 + 5.7, -36.0], pushK(f, 1672, 0.0026, 0.006, 28), { fov: 46, roll: -0.035 }) },
  ],
  // 18: Meninggal 1953 -> warisan kontroversial (topi di podium -> patung raksasa & kerumunan terbelah)
  18: [
    { f: 1724, s: (f) => dolly([-4.3, D0 + 4.3, -21.5], [-4.6, D0 + 4.05, -25.4], pushK(f, 1724, 0.002), { fov: 38 }) },
    { f: 1824, cut: true, s: (f) => dolly([STATUE.x, D0 + 3.4, -7.2], [STATUE.x, D0 + 4.4, -23.5], pushK(f, 1824, 0.0024), { fov: 48, roll: 0.025 }) },
  ],
  // 19: Membawa negaranya menjadi superpower
  19: [
    { f: 1888, s: (f) => dolly([STATUE.x + 4.5, D0 + 1.8, -11.0], [STATUE.x + 6.5, D0 + 3.6, -24.5], pushK(f, 1888, 0.0024), { fov: 46, roll: -0.025 }) },
  ],
  // 20: Bertanggung jawab atas penderitaan luar biasa
  20: [
    { f: 1986, s: (f) => dolly([STATUE.x - 8.5, D0 + 1.7, -10.8], [STATUE.x - 5.5, D0 + 1.6, -22.5], pushK(f, 1986, 0.0024), { fov: 42, roll: 0.025 }) },
  ],
  // 21: Penutup — dua sisi sejarah, kamera crane ke langit senja
  21: [
    { f: 2104, s: (f) => dolly([STATUE.x, D0 + 3.6, -2.5], [STATUE.x, D0 + 4.0, -23.5], pushK(f, 2104, 0.0022), { fov: 52 }) },
    { f: 2205, dur: 96, s: () => zoom([STATUE.x + 5, 22, 34], [STATUE.x - 3, D0 + 5.0, -24], 48, 1.0, { roll: 0 }) },
  ],
};

const KICKS: [number, number][] = [
  [5.3, 0.65], [11.47, 0.8],
  [16.55, 0.6], [17.25, 0.65], [17.95, 0.7],
  [36.05, 0.75], [36.75, 0.75], [37.45, 0.85],
  [53.65, 0.85], [54.45, 0.9], [55.2, 0.85], [55.8, 0.6],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / (360 * FH / Math.min(FW, FH))) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lensa DOF ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 11, focus: () => [-240.0, D0 + 1.05, -25.5] },
  { f: 42, dur: 24, cInf: 4 },
  { f: 158, cInf: 10, focus: () => [0, D0 + 4.45, -24.2] },
  { f: 304, cInf: 14, focus: () => [0, D0 + 4.45, -24.2] },
  { f: 350, cInf: 6 },
  { f: 484, cInf: 10, focus: () => [-222.4, D0 + 1.25, -24.6] },
  { f: 554, cInf: 9, focus: () => [-239.0, D0 + 1.3, -27.6] },
  { f: 636, cInf: 10, focus: () => [-254.0, D0 + 1.35, -25.8] },
  { f: 778, cInf: 6 },
  { f: 850, cInf: 11, focus: () => [-89.9, D0 + 2.6, -28.8] },
  { f: 896, cInf: 7 },
  { f: 1018, cInf: 8 },
  { f: 1146, cInf: 12, focus: () => [0, D0 + 4.45, -24.2] },
  { f: 1204, cInf: 0 },
  { f: 1290, cInf: 4 },
  { f: 1362, cInf: 6 },
  { f: 1404, cInf: 10, focus: () => [298.6, D0 + 1.35, -23.0] },
  { f: 1478, cInf: 6 },
  { f: 1580, cInf: 0 },
  { f: 1672, cInf: 6 },
  { f: 1730, cInf: 11, focus: () => [-4.6, D0 + 4.0, -25.4] },
  { f: 1824, cInf: 0 },
  { f: 1888, cInf: 7 },
  { f: 1986, cInf: 10, focus: () => [STATUE.x - 5.5, D0 + 1.4, -18.5] },
  { f: 2110, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { FORMAT };
