// Pembangun seluruh set 3D dunia Stalin: Gori Georgia 1878, Alun-alun Bolshevik, Kremlin & Menara Spasskaya,
// Tangga Kekuasaan, Monumen 1953, Kompleks Industri, Dinding Propaganda & Gulag, Medan Perang PD II + Benteng,
// serta properti Tank prosedural yang dapat digerakkan per frame.
import * as THREE from "three";
import { Batch, V, lam, quad, tri, boxGeo, house, prop, Kit, Ray, setSight, roofMat } from "./build";
import { rng, ctex, rep, facadeHD, stoneHD, brick, beamHD, planksHD } from "./paint";
import { NOINK } from "./ink";
import { D0, GORI, BOLSHEVIK, KREMLIN, STATUE, INDUSTRY, GULAG, FRONT, TankPose } from "./story";

const cylBetween = (a: THREE.Vector3, c: THREE.Vector3, rad: number) => {
  const g = new THREE.CylinderGeometry(rad, rad, a.distanceTo(c), 8);
  return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize()), V(1, 1, 1)));
};

const clockTex = () => ctex("stalinClock", 256, 256, (g) => {
  g.fillStyle = "#f7f1e1"; g.strokeStyle = "#221f2e"; g.lineWidth = 12;
  g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.fill(); g.stroke();
  g.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    g.lineWidth = 8; g.beginPath();
    g.moveTo(128 + 80 * Math.cos(a), 128 + 80 * Math.sin(a));
    g.lineTo(128 + 96 * Math.cos(a), 128 + 96 * Math.sin(a));
    g.stroke();
  }
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 58); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(182, 148); g.stroke();
});

const chapelTex = () => ctex("goriChapel", 512, 512, (g) => {
  g.fillStyle = "#e4d2b4"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(80,60,40,.08)";
  for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 512, 2);
  for (const cx of [140, 372]) {
    g.fillStyle = "#3f507a"; g.strokeStyle = "rgba(40,30,40,.85)"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(cx - 34, 420); g.lineTo(cx - 34, 210); g.arc(cx, 210, 34, Math.PI, 0); g.lineTo(cx + 34, 420); g.closePath(); g.fill(); g.stroke();
  }
  // arched timber door in middle
  g.fillStyle = "#6e4228"; g.strokeStyle = "rgba(40,25,15,.85)"; g.lineWidth = 6;
  g.beginPath(); g.moveTo(212, 512); g.lineTo(212, 340); g.arc(256, 340, 44, Math.PI, 0); g.lineTo(300, 512); g.closePath(); g.fill(); g.stroke();
});

/** spanduk merah bergaya grafis geometris (tanpa simbol bendera negara nyata) */
const redBannerTex = () => ctex("sovBanner", 256, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#b8362c"); gr.addColorStop(1, "#982820");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 24) {
    g.fillStyle = x % 48 ? "rgba(255,215,170,0.08)" : "rgba(40,10,10,0.1)";
    g.fillRect(x, 0, 12, 512);
  }
  g.strokeStyle = "#e8bc4c"; g.lineWidth = 10; g.strokeRect(18, 24, 220, 464);
  // bintang geometris emas bergaya poster konstruktivis
  const cx = 128, cy = 190;
  g.fillStyle = "#e8bc4c"; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? 24 : 58, a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i) g.lineTo(cx + rad * Math.cos(a), cy + rad * Math.sin(a));
    else g.moveTo(cx + rad * Math.cos(a), cy + rad * Math.sin(a));
  }
  g.closePath(); g.fill();
});

/** poster dinding propaganda konstruktivis tanpa teks: matahari, roda gigi, siluet pabrik & bintang emas */
const propagandaWallTex = () => ctex("propWall", 1024, 768, (g) => {
  g.fillStyle = "#d9c298"; g.fillRect(0, 0, 1024, 768);
  // sunbeams
  const cx = 512, cy = 440;
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 0.5) / 16) * Math.PI * 2;
    g.fillStyle = i % 2 ? "#c44232" : "#e8a848";
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 900 * Math.cos(a0), cy + 900 * Math.sin(a0)); g.lineTo(cx + 900 * Math.cos(a1), cy + 900 * Math.sin(a1)); g.closePath(); g.fill();
  }
  // big golden gear wheel
  g.fillStyle = "#3a3438"; g.beginPath(); g.arc(cx, cy, 180, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.save(); g.translate(cx + Math.cos(a) * 185, cy + Math.sin(a) * 185); g.rotate(a);
    g.fillRect(-20, -24, 40, 48); g.restore();
  }
  g.fillStyle = "#f2c445"; g.beginPath(); g.arc(cx, cy, 118, 0, Math.PI * 2); g.fill();
  // factory silhouette inside gear
  g.fillStyle = "#b8362c";
  g.fillRect(cx - 75, cy + 10, 150, 75);
  for (const sx of [-50, -10, 30]) g.fillRect(cx + sx, cy - 65, 22, 80);
  g.strokeStyle = "#241726"; g.lineWidth = 14; g.strokeRect(18, 18, 988, 732);
});

const addBanner = (b: Batch, x: number, y: number, z: number, h = 5.2, w = 1.4, bh = 3.2) => {
  const pole = lam("stPole", () => ({ color: "#6e4b33" })), gold = lam("stGold", () => ({ color: "#e8bc4c" }));
  const bmat = lam("stBanner", () => ({ map: redBannerTex(), side: THREE.DoubleSide }));
  const m = new THREE.Matrix4().makeTranslation(x, y, z);
  b.add(new THREE.CylinderGeometry(0.06, 0.08, h, 8).translate(0, h / 2, 0), pole, m);
  b.add(new THREE.SphereGeometry(0.14, 10, 8), gold, new THREE.Matrix4().makeTranslation(x, y + h + 0.08, z));
  b.add(new THREE.CylinderGeometry(0.04, 0.04, w + 0.25, 8).rotateZ(Math.PI / 2), pole, new THREE.Matrix4().makeTranslation(x, y + h - 0.25, z + 0.08));
  b.add(quad(V(-w / 2, h - 0.28 - bh, 0.12), V(w / 2, h - 0.28 - bh, 0.12), V(w / 2, h - 0.28, 0.12), V(-w / 2, h - 0.28, 0.12)), bmat, m);
};

export type WorldGroups = { monument: THREE.Group; gulag: THREE.Group; front: THREE.Group };

export const buildSets = (root: THREE.Object3D, kit: Kit, rays: Ray[] = []): WorldGroups => {
  const b = new Batch(), r = rng(1878);
  setSight(rays);
  const stoneM = lam("stStone", () => ({ map: stoneHD("tstoneHD") }));
  const wallBrick = lam("stBrick", () => ({ map: rep(brick(), 4, 2) }));
  const darkStone = lam("stDarkStone", () => ({ map: stoneHD("wallHD") }));
  const woodM = lam("stWood", () => ({ map: beamHD() }));
  const plankM = lam("stPlank", () => ({ map: planksHD() }));
  const slate = roofMat("#8f97a8");
  const terra = roofMat("#b8644f");
  const gold = lam("stGold", () => ({ color: "#e8bc4c" }));
  const copper = lam("stCopper", () => ({ color: "#5f9a82" }));
  const iron = lam("stIron", () => ({ color: "#3d414c" }));
  const redTrim = lam("stRed", () => ({ color: "#b8362c" }));
  const dirtM = lam("stDirt", () => ({ color: "#b89f7c" }));

  // =========================================================================
  // 1. GORI, GEORGIA (x ~ -240)
  // =========================================================================
  const gx = GORI.x;
  // Kapel Ortodoks batu Georgia di z = -46..-34
  b.add(boxGeo(V(gx - 6, D0, -45), V(gx + 6, D0 + 7.5, -34.2), 4), lam("goriCh", () => ({ map: chapelTex() })));
  b.add(quad(V(gx - 6.4, D0 + 7.3, -33.8), V(gx + 6.4, D0 + 7.3, -33.8), V(gx + 6.4, D0 + 10.6, -39.5), V(gx - 6.4, D0 + 10.6, -39.5), 4, 2), terra);
  b.add(quad(V(gx + 6.4, D0 + 7.3, -45.4), V(gx - 6.4, D0 + 7.3, -45.4), V(gx - 6.4, D0 + 10.6, -39.5), V(gx + 6.4, D0 + 10.6, -39.5), 4, 2), terra);
  b.add(boxGeo(V(gx - 2.3, D0 + 7.5, -41.8), V(gx + 2.3, D0 + 14.5, -37.2), 3), stoneM);
  const gDome = new THREE.ConeGeometry(3.2, 5.2, 8);
  b.add(gDome, copper, new THREE.Matrix4().makeTranslation(gx, D0 + 14.5 + 2.6, -39.5));
  b.add(boxGeo(V(gx - 0.1, D0 + 19.6, -39.6), V(gx + 0.1, D0 + 21.4, -39.4)), gold);
  b.add(boxGeo(V(gx - 0.55, D0 + 20.6, -39.6), V(gx + 0.55, D0 + 20.8, -39.4)), gold);
  // Tangga depan kapel
  b.add(boxGeo(V(gx - 2.8, D0, -34.2), V(gx + 2.8, D0 + 0.45, -32.8), 2), stoneM);
  // Rumah tukang sepatu ayah Stalin + bangku kerja di x = -223
  house(b, gx + 17, -30.5, 0, 8, 7, 5.6, 3);
  b.add(boxGeo(V(gx + 15.8, D0, -24.5), V(gx + 18.2, D0 + 0.84, -23.4), 1), woodM); // meja tukang sepatu
  b.add(boxGeo(V(gx + 16.4, D0 + 0.84, -24.2), V(gx + 16.85, D0 + 1.05, -23.75)), lam("shoeBrown", () => ({ color: "#4e301c" })));
  b.add(boxGeo(V(gx + 17.2, D0 + 0.84, -24.1), V(gx + 17.65, D0 + 1.05, -23.65)), lam("shoeBrown", () => ({ color: "#4e301c" })));
  // Pelataran seminari (lengkungan batu + meja baca di x = -254)
  b.add(boxGeo(V(gx - 20, D0, -31.5), V(gx - 8, D0 + 4.8, -30.2), 3), stoneM);
  b.add(boxGeo(V(gx - 15.6, D0, -25.4), V(gx - 12.4, D0 + 0.78, -24.5), 1), woodM);
  b.add(boxGeo(V(gx - 15.2, D0 + 0.78, -25.2), V(gx - 14.5, D0 + 1.12, -24.7)), lam("bookStack", () => ({ color: "#5c3c28" })));
  b.add(boxGeo(V(gx - 14.3, D0 + 0.78, -25.1), V(gx - 13.7, D0 + 0.86, -24.7)), redTrim); // pamflet di meja
  // Pohon dan rumah desa di belakang Gori
  for (let i = 0; i < 8; i++) {
    const hx = gx - 48 + i * 13;
    if (Math.abs(hx - gx) > 10 && Math.abs(hx - (gx + 17)) > 7) house(b, hx, -48 - (i % 2) * 8, 0, 7 + (i % 3), 7, 5.6 + (i % 2) * 2.8, i);
  }
  const trees = ["tree_oak", "tree_default", "tree_detailed", "tree_cone"];
  for (let i = 0; i < 24; i++) prop(b, kit, trees[i % 4], gx - 55 + r() * 115, D0, -54 - r() * 35, 7 + r() * 5, r() * 6);

  // =========================================================================
  // 2. LAPANGAN BOLSHEVIK & LENIN (x ~ -90)
  // =========================================================================
  const bx = BOLSHEVIK.x;
  b.add(boxGeo(V(bx - 3.2, D0, -30.8), V(bx + 3.2, D0 + 1.2, -27.2), 1), woodM); // podium kayu
  b.add(quad(V(bx - 3.25, D0 + 0.1, -27.16), V(bx + 3.25, D0 + 0.1, -27.16), V(bx + 3.25, D0 + 1.15, -27.16), V(bx - 3.25, D0 + 1.15, -27.16)), redTrim);
  for (const dx of [-3.4, -2.0, 2.0, 3.4]) addBanner(b, bx + dx, D0 + 1.2, -30.4, 4.0, 1.1, 2.4);
  for (const dx of [-24, -14, -4, 6, 16, 26]) house(b, bx + dx, -40 - Math.abs(dx) * 0.15, 0, 8, 8, 9.8, Math.abs(dx) + 2);

  // =========================================================================
  // 3. KREMLIN & LAPANGAN MERAH (x ~ 0)
  // =========================================================================
  // Tembok Kremlin bata merah panjang
  b.add(boxGeo(V(-54, D0, -39), V(54, D0 + 7.5, -36), 4), wallBrick);
  for (let mx = -52; mx <= 52; mx += 2.6) b.add(boxGeo(V(mx - 0.8, D0 + 7.5, -38.8), V(mx + 0.8, D0 + 8.8, -36.2), 1), wallBrick);
  // Menara Spasskaya Kremlin di tengah (x = 0, z = -40)
  b.add(boxGeo(V(-4.4, D0, -44), V(4.4, D0 + 17.0, -35.2), 4), wallBrick);
  b.add(boxGeo(V(-4.7, D0 + 16.5, -44.3), V(4.7, D0 + 17.5, -34.9), 2), stoneM);
  b.add(boxGeo(V(-3.4, D0 + 17.5, -43), V(3.4, D0 + 25.0, -36.2), 3), stoneM);
  b.add(quad(V(-1.7, D0 + 19.4, -36.12), V(1.7, D0 + 19.4, -36.12), V(1.7, D0 + 22.8, -36.12), V(-1.7, D0 + 22.8, -36.12)),
    lam("kClock", () => ({ map: clockTex(), alphaTest: 0.5 })));
  const spire = new THREE.ConeGeometry(4.2, 11.5, 4); spire.rotateY(Math.PI / 4);
  b.add(spire, copper, new THREE.Matrix4().makeTranslation(0, D0 + 25.0 + 5.75, -39.6));
  b.add(new THREE.OctahedronGeometry(0.95, 0), gold, new THREE.Matrix4().makeTranslation(0, D0 + 37.3, -39.6));
  // Podium / Mausoleum Granit Bertingkat + 6 Anak Tangga di depan (x = -7..+7, z = -29..-23)
  const gran = lam("granite", () => ({ color: "#8c3d38" }));
  const granD = lam("graniteDark", () => ({ color: "#522526" }));
  b.add(boxGeo(V(-7.2, D0, -29.2), V(7.2, D0 + 3.0, -23.0), 3), gran);
  b.add(boxGeo(V(-7.4, D0 + 2.95, -23.4), V(-2.2, D0 + 3.82, -22.9), 2), granD); // langkan kiri
  b.add(boxGeo(V(2.2, D0 + 2.95, -23.4), V(7.4, D0 + 3.82, -22.9), 2), granD);  // langkan kanan
  b.add(boxGeo(V(-2.2, D0 + 2.95, -23.4), V(2.2, D0 + 3.65, -22.9), 2), granD);  // langkan tengah rendah agar wajah/badan jelas
  // 6 anak tangga di tengah (x = -2.2..2.2, z = -15..-23)
  for (let i = 0; i < 6; i++) {
    const z1 = -15.0 - (i / 6) * 8.0, y1 = D0 + ((i + 1) / 6) * 3.0;
    b.add(boxGeo(V(-2.2, D0, -23.0), V(2.2, y1, z1), 2), gran);
  }
  // Alas berkabung Lenin / Stalin pada podium kiri (-4.6, D0+3.0, -25.4)
  b.add(boxGeo(V(-5.3, D0 + 3.0, -26.0), V(-3.9, D0 + 3.85, -24.8)), granD);
  for (const bx2 of [-6.4, -3.5, 3.5, 6.4]) addBanner(b, bx2, D0 + 3.0, -28.6, 5.0, 1.3, 3.0);
  // Barisan gedung kota di kanan-kiri belakang Kremlin
  for (const [cx, cz, w, h, s] of [[-40, -50, 10, 11.2, 0], [-28, -52, 9, 12.6, 2], [24, -50, 10, 11.2, 4], [36, -52, 9, 9.8, 6]] as const)
    house(b, cx, cz, 0, w, 9, h, s);

  // =========================================================================
  // 4. KOMPLEKS INDUSTRI (x ~ 160)
  // =========================================================================
  const ix = INDUSTRY.x;
  const facMat = lam("indFac", () => ({ map: facadeHD("indFac", 28, 10, { wall: "#b5543c", shutter: "#3b3f52", brick: true }) }));
  b.add(boxGeo(V(ix - 16, D0, -40), V(ix + 16, D0 + 10.5, -28), 0), facMat);
  for (let s = -12; s <= 12; s += 8) {
    b.add(tri(V(ix + s - 4, D0 + 10.5, -28), V(ix + s + 4, D0 + 10.5, -28), V(ix + s, D0 + 13.5, -28)), wallBrick);
    b.add(quad(V(ix + s - 4, D0 + 10.5, -28), V(ix + s, D0 + 13.5, -28), V(ix + s, D0 + 13.5, -40), V(ix + s - 4, D0 + 10.5, -40), 3, 2), slate);
    b.add(quad(V(ix + s + 4, D0 + 10.5, -40), V(ix + s, D0 + 13.5, -40), V(ix + s, D0 + 13.5, -28), V(ix + s + 4, D0 + 10.5, -28), 3, 2), slate);
  }
  const soot = lam("sootTop", () => ({ color: "#4a3442" }));
  for (const [cx, cz, ch] of [[ix - 11, -35, 25], [ix - 3, -36, 30], [ix + 5, -35, 27], [ix + 12, -36, 23]] as const) {
    b.add(new THREE.CylinderGeometry(0.9, 1.35, ch, 12), wallBrick, new THREE.Matrix4().makeTranslation(cx, D0 + ch / 2, cz));
    b.add(new THREE.CylinderGeometry(1.05, 1.0, 1.1, 12), soot, new THREE.Matrix4().makeTranslation(cx, D0 + ch + 0.3, cz));
  }
  // Derek baja kuning di depan pabrik
  const craneY = lam("craneY", () => ({ color: "#dfa23a" }));
  for (const cx of [ix - 6, ix + 6]) for (const cz of [-25, -21]) b.add(boxGeo(V(cx - 0.3, D0, cz - 0.3), V(cx + 0.3, D0 + 10.5, cz + 0.3)), craneY);
  b.add(boxGeo(V(ix - 7.5, D0 + 10.2, -25.4), V(ix + 7.5, D0 + 11.2, -20.6)), craneY);
  b.add(cylBetween(V(ix, D0 + 10.2, -23), V(ix, D0 + 4.8, -23), 0.1), iron);
  b.add(boxGeo(V(ix - 3.2, D0 + 4.4, -23.35), V(ix + 3.2, D0 + 5.0, -22.65)), iron); // balok baja terangkat

  // =========================================================================
  // HORIZON: bukit lembah, dermaga Sungai Moskva & rumah jauh
  // =========================================================================
  const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const hm = [lam("hillA", () => ({ color: "#78b257" })), lam("hillB", () => ({ color: "#6aa24e" })), lam("hillC", () => ({ color: "#8bbf63" }))];
  ([
    [-290, -210, 190, 56, 120, 0], [-140, -260, 220, 50, 130, 1], [60, -280, 240, 54, 140, 2],
    [260, -260, 210, 48, 120, 0], [490, -240, 230, 52, 130, 1],
    [-200, 280, 220, 48, 120, 1], [60, 290, 240, 52, 130, 0], [320, 270, 210, 44, 120, 2],
  ] as const).forEach(([x, z, sx, sy, sz, m]) =>
    b.add(hill, hm[m], new THREE.Matrix4().compose(V(x, D0 - 2, z), new THREE.Quaternion(), V(sx, sy, sz))));

  b.build(root);

  // =========================================================================
  // 5. GRUP DINAMIS: MONUMEN 1953 (id >= 18), GULAG (id 14-15), MEDAN PERANG (id 16-17)
  // =========================================================================
  const monument = new THREE.Group();
  {
    const mb = new Batch();
    const sx = STATUE.x, sz = STATUE.z - 4; // (52, D0, -24)
    const statStone = lam("statStone", () => ({ color: "#c2b6a0" }));
    const statDark = lam("statDark", () => ({ color: "#7f7a74" }));
    // Alas batu bertingkat
    mb.add(boxGeo(V(sx - 2.6, D0, sz - 2.6), V(sx + 2.6, D0 + 0.8, sz + 2.6), 2), darkStone);
    mb.add(boxGeo(V(sx - 1.7, D0 + 0.8, sz - 1.7), V(sx + 1.7, D0 + 3.4, sz + 1.7), 2), stoneM);
    // Patung Stalin batu bergaya kartun: mantel panjang, kepala, topi pet, lengan kanan menunjuk ke atas-depan
    mb.add(boxGeo(V(sx - 0.85, D0 + 3.4, sz - 0.55), V(sx + 0.85, D0 + 6.9, sz + 0.55)), statStone); // mantel
    mb.add(new THREE.SphereGeometry(0.65, 16, 12), statStone, new THREE.Matrix4().makeTranslation(sx, D0 + 7.6, sz)); // kepala
    mb.add(new THREE.CylinderGeometry(0.68, 0.58, 0.35, 16), statDark, new THREE.Matrix4().makeTranslation(sx, D0 + 8.22, sz)); // topi pet
    mb.add(boxGeo(V(sx - 0.52, D0 + 8.02, sz + 0.4), V(sx + 0.52, D0 + 8.12, sz + 0.9)), statDark); // lidah topi
    mb.add(boxGeo(V(sx - 0.35, D0 + 7.35, sz + 0.55), V(sx + 0.35, D0 + 7.52, sz + 0.72)), statDark); // kumis patung
    mb.add(cylBetween(V(sx + 0.8, D0 + 6.5, sz), V(sx + 1.9, D0 + 8.2, sz + 1.2), 0.24), statStone); // lengan menunjuk
    mb.add(cylBetween(V(sx - 0.8, D0 + 6.5, sz), V(sx - 1.0, D0 + 4.4, sz + 0.2), 0.24), statStone); // lengan kiri
    // Sisi kanan ("superpower"): Monumen Roket Antariksa + menara baja
    const rx = sx + 10.5, rz = -32;
    mb.add(boxGeo(V(rx - 2.0, D0, rz - 2.0), V(rx + 2.0, D0 + 1.4, rz + 2.0), 2), stoneM);
    mb.add(cylBetween(V(rx, D0 + 1.4, rz), V(rx, D0 + 13.5, rz), 0.55), lam("rocketBody", () => ({ color: "#e8e4da" })));
    mb.add(new THREE.ConeGeometry(0.6, 2.2, 12), redTrim, new THREE.Matrix4().makeTranslation(rx, D0 + 14.6, rz));
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      mb.add(cylBetween(V(rx + Math.cos(a) * 1.4, D0 + 1.4, rz + Math.sin(a) * 1.4), V(rx + Math.cos(a) * 0.4, D0 + 4.6, rz + Math.sin(a) * 0.4), 0.14), redTrim);
    }
    addBanner(mb, sx + 5.5, D0, -27.5, 5.2, 1.3, 3.0);
    // Sisi kiri ("penderitaan luar biasa"): Tembok Peringatan batu gelap + lilin hangat menyala (bloom!)
    mb.add(boxGeo(V(sx - 15.0, D0, -28.0), V(sx - 5.2, D0 + 3.4, -26.8), 2), darkStone);
    const candleW = lam("candleW", () => ({ color: "#f6efe2" }));
    const flameM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.0, 0.7), toneMapped: false });
    for (let k = 0; k < 9; k++) {
      const cx = sx - 13.6 + k * 1.0, cz = -25.8 + (k % 2) * 0.4;
      mb.add(new THREE.CylinderGeometry(0.06, 0.07, 0.28, 8), candleW, new THREE.Matrix4().makeTranslation(cx, D0 + 0.14, cz));
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), flameM);
      fl.position.set(cx, D0 + 0.34, cz);
      fl.layers.set(NOINK);
      monument.add(fl);
    }
    mb.build(monument);
  }
  monument.visible = false;
  root.add(monument);

  const gulag = new THREE.Group();
  {
    const gb = new Batch();
    const gx0 = GULAG.x;
    // Dinding Propaganda dua muka di (300, D0, -18.5)
    gb.add(quad(V(gx0 - 4.2, D0, -18.3), V(gx0 + 4.2, D0, -18.3), V(gx0 + 4.2, D0 + 6.4, -18.3), V(gx0 - 4.2, D0 + 6.4, -18.3)),
      lam("propFront", () => ({ map: propagandaWallTex() })));
    gb.add(quad(V(gx0 + 4.2, D0, -18.55), V(gx0 - 4.2, D0, -18.55), V(gx0 - 4.2, D0 + 6.4, -18.55), V(gx0 + 4.2, D0 + 6.4, -18.55), 3, 2), plankM);
    gb.add(boxGeo(V(gx0 - 4.2, D0, -18.54), V(gx0 + 4.2, D0 + 6.4, -18.32), 2), woodM);
    for (const sx of [-3.2, 0, 3.2]) {
      gb.add(cylBetween(V(gx0 + sx, D0 + 4.6, -18.55), V(gx0 + sx, D0, -21.2), 0.16), woodM); // penyangga kayu belakang
    }
    // Lahan gersang + peti kayu kosong di belakang dinding
    gb.add(quad(V(gx0 - 12, D0 + 0.02, -18.5), V(gx0 + 64, D0 + 0.02, -18.5), V(gx0 + 64, D0 + 0.02, -36), V(gx0 - 12, D0 + 0.02, -36), 12, 4), dirtM);
    gb.add(boxGeo(V(gx0 - 2.6, D0, -24.5), V(gx0 - 1.4, D0 + 0.85, -23.4), 1), plankM);
    gb.add(boxGeo(V(gx0 + 1.8, D0, -25.2), V(gx0 + 2.8, D0 + 0.75, -24.2), 1), plankM);
    // Menara pengawas Gulag & tumpukan batu (x = 330, z = -30)
    const tx = gx0 + 30;
    for (const dx of [-1.2, 1.2]) for (const dz of [-1.2, 1.2]) gb.add(cylBetween(V(tx + dx * 1.35, D0, -30 + dz * 1.35), V(tx + dx, D0 + 6.8, -30 + dz), 0.16), woodM);
    gb.add(boxGeo(V(tx - 1.4, D0 + 6.6, -31.4), V(tx + 1.4, D0 + 8.8, -28.6), 2), plankM);
    gb.add(quad(V(tx - 1.7, D0 + 8.7, -28.3), V(tx + 1.7, D0 + 8.7, -28.3), V(tx + 1.7, D0 + 9.9, -30), V(tx - 1.7, D0 + 9.9, -30), 2, 1), slate);
    gb.add(quad(V(tx + 1.7, D0 + 8.7, -31.7), V(tx - 1.7, D0 + 8.7, -31.7), V(tx - 1.7, D0 + 9.9, -30), V(tx + 1.7, D0 + 9.9, -30), 2, 1), slate);
    // Pagar kawat berduri + tumpukan batu tambang
    for (let px = tx - 8; px <= tx + 8; px += 2.6) {
      gb.add(boxGeo(V(px - 0.1, D0, -27.2), V(px + 0.1, D0 + 2.6, -27.0)), woodM);
      if (px < tx + 8) for (const yw of [1.2, 1.8, 2.4]) gb.add(cylBetween(V(px, D0 + yw, -27.1), V(px + 2.6, D0 + yw, -27.1), 0.03), iron);
    }
    const rock = new THREE.DodecahedronGeometry(0.95, 0);
    for (let i = 0; i < 6; i++) gb.add(rock, darkStone, new THREE.Matrix4().makeTranslation(tx - 2.0 + i * 0.75, D0 + 0.45 + (i % 2) * 0.25, -24.4 + (i % 2) * 0.6));
    // Tembok batu pembersihan politik (x = 356, z = -27.5)
    gb.add(boxGeo(V(gx0 + 50, D0, -28.2), V(gx0 + 62, D0 + 4.4, -27.0), 3), darkStone);
    gb.build(gulag);
  }
  gulag.visible = false;
  root.add(gulag);

  const front = new THREE.Group();
  {
    const fb = new Batch();
    const fx = FRONT.x;
    const earthM = lam("earthBattle", () => ({ color: "#8c7252" }));
    fb.add(quad(V(fx - 36, D0 + 0.02, -6), V(fx + 36, D0 + 0.02, -6), V(fx + 36, D0 + 0.02, -46), V(fx - 36, D0 + 0.02, -46), 14, 10), earthM);
    for (const [hx, hz, sx, sy, sz] of [[fx - 18, -36, 14, 4.2, 8], [fx + 18, -38, 16, 4.8, 8], [fx, -44, 24, 5.5, 9]] as const)
      fb.add(hill, earthM, new THREE.Matrix4().compose(V(hx, D0 - 0.5, hz), new THREE.Quaternion(), V(sx, sy, sz)));
    // Rintangan anti-tank
    for (const hx of [fx - 4, fx + 4, fx - 1, fx + 7]) {
      const hz = hx % 2 ? -24.5 : -19.0;
      fb.add(cylBetween(V(hx - 0.7, D0, hz - 0.7), V(hx + 0.7, D0 + 1.3, hz + 0.7), 0.1), iron);
      fb.add(cylBetween(V(hx + 0.7, D0, hz - 0.7), V(hx - 0.7, D0 + 1.3, hz + 0.7), 0.1), iron);
    }
    // Benteng batu reruntuhan untuk adegan kemenangan Soviet (x = 450, z = -36)
    fb.add(boxGeo(V(fx - 8, D0, -37.8), V(fx + 8, D0 + 4.8, -35.0), 3), darkStone);
    for (let mx = fx - 7; mx <= fx + 7; mx += 2.8) fb.add(boxGeo(V(mx - 0.7, D0 + 4.8, -35.6), V(mx + 0.7, D0 + 5.7, -35.0)), darkStone);
    fb.build(front);
  }
  front.visible = false;
  root.add(front);

  return { monument, gulag, front };
};

/** Tank kartun 3D prosedural: Soviet (zaitun) vs Lawan (abu-abu gelap); laras berhentak saat menembak */
export class Tank {
  group = new THREE.Group();
  private barrel: THREE.Mesh;
  constructor(kind: "soviet" | "enemy") {
    const bodyCol = kind === "soviet" ? "#4e633c" : "#44484f";
    const treadCol = "#26252a";
    const mBody = lam("tankBody_" + kind, () => ({ color: bodyCol }));
    const mDark = lam("tankDark_" + kind, () => ({ color: "#323832" }));
    const mTread = lam("tankTread", () => ({ color: treadCol }));
    const b = new Batch();
    // Badan bawah & rantai roda kiri/kanan (arah depan = +x)
    b.add(boxGeo(V(-2.0, 0.35, -0.85), V(2.0, 1.15, 0.85)), mBody);
    b.add(boxGeo(V(1.6, 0.55, -0.82), V(2.3, 0.95, 0.82)), mBody); // moncong miring
    for (const sz of [-1.05, 1.05]) {
      b.add(boxGeo(V(-2.1, 0.15, sz - 0.28), V(2.1, 0.82, sz + 0.28)), mTread);
      for (let wx = -1.6; wx <= 1.6; wx += 0.8) {
        b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.32, 12).rotateX(Math.PI / 2), mDark, new THREE.Matrix4().makeTranslation(wx, 0.34, sz));
      }
    }
    // Kubah turret
    b.add(boxGeo(V(-0.9, 1.15, -0.68), V(0.85, 1.85, 0.68)), mBody);
    b.add(new THREE.CylinderGeometry(0.35, 0.38, 0.25, 10), mDark, new THREE.Matrix4().makeTranslation(-0.2, 1.96, 0));
    // Tanda geometris pembeda (bintang emas/merah di Soviet, garis putih-hitam di lawan)
    if (kind === "soviet") {
      const mStar = lam("tankStar", () => ({ color: "#c93832" }));
      b.add(boxGeo(V(-0.25, 1.32, -0.71), V(0.25, 1.68, 0.71)), mStar);
    } else {
      const mStripe = lam("tankStripe", () => ({ color: "#e8e4da" }));
      b.add(boxGeo(V(-0.35, 1.38, -0.71), V(0.35, 1.54, 0.71)), mStripe);
      b.add(boxGeo(V(-0.08, 1.24, -0.71), V(0.08, 1.68, 0.71)), mStripe);
    }
    b.build(this.group);
    // Laras meriam terpisah agar bisa mundur (recoil) saat tembakan
    this.barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 2.3, 10).rotateZ(Math.PI / 2), mDark);
    this.barrel.position.set(1.9, 1.5, 0);
    this.barrel.castShadow = true; this.barrel.receiveShadow = true;
    this.group.add(this.barrel);
  }
  pose(p: TankPose) {
    this.group.visible = true;
    this.group.position.set(p.x, p.y, p.z);
    this.group.rotation.set(0, p.yaw, 0);
    this.barrel.position.x = 1.9 - p.recoil;
  }
}
