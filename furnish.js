import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/CSS2DRenderer.js';

// ------------------------------------------------------------ materials
const M = {};
const mat = (key, color, o = {}) => M[key] || (M[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o }));
const PAL = {
  wood: 0xd2b48c, dark: 0x7a5a3a, white: 0xf5f6f8, metal: 0x9aa3ad, steel: 0x6d7580, leaf: 0x3f9a4f, pot: 0x8b5a2b,
  blue: 0x2457C5, green: 0x0E8A6B, amber: 0xD98A0B, gray: 0x6b7a94, fabricBlue: 0x4f79d6, fabricGreen: 0x3aa58a, fabricOrange: 0xe0a04a,
  screen: 0x1f2a44, glass: 0xaecbe8, black: 0x2b3445, water: 0x4aa3ff, red: 0xd9534f, yellow: 0xffcc33,
};
const rand = (seed => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; })(7);

// ------------------------------------------------------------ primitives
export function box(g, w, h, d, color, x, y, z, ry = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color + JSON.stringify(o), color, o));
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
function cyl(g, r, h, color, x, y, z, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(color, color)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
}
function sphere(g, r, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat(color, color)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
}
const grp = (g, x, z, ry) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry || 0; g.add(s); return s; };

// ------------------------------------------------------------ furniture
export function sofa(g, x, z, ry, color = PAL.fabricBlue, len = 2.2) {
  const s = grp(g, x, z, ry);
  box(s, len, 0.25, 0.9, PAL.dark, 0, 0.18, 0);          // base
  box(s, len, 0.22, 0.85, color, 0, 0.42, 0.02);         // cushion
  box(s, len, 0.5, 0.25, color, 0, 0.72, -0.33);         // back
  box(s, 0.2, 0.42, 0.9, color, -len / 2 + 0.1, 0.6, 0); // arms
  box(s, 0.2, 0.42, 0.9, color, len / 2 - 0.1, 0.6, 0);
}
export function armchair(g, x, z, ry, color = PAL.fabricGreen) { sofa(g, x, z, ry, color, 1.1); }
export function chair(g, x, z, ry, color = PAL.white) {
  const s = grp(g, x, z, ry);
  box(s, 0.5, 0.06, 0.5, color, 0, 0.45, 0); box(s, 0.5, 0.45, 0.06, color, 0, 0.7, -0.22);
  for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) cyl(s, 0.025, 0.45, PAL.steel, a, 0.22, b, 6);
}
export function table(g, x, z, w, d, ry = 0, top = PAL.wood, h = 0.75) {
  const s = grp(g, x, z, ry);
  box(s, w, 0.06, d, top, 0, h, 0);
  for (const [a, b] of [[-w / 2 + 0.1, -d / 2 + 0.1], [w / 2 - 0.1, -d / 2 + 0.1], [-w / 2 + 0.1, d / 2 - 0.1], [w / 2 - 0.1, d / 2 - 0.1]]) cyl(s, 0.03, h, PAL.steel, a, h / 2, b, 6);
  return s;
}
export function roundTable(g, x, z, r = 0.45) { cyl(g, r, 0.05, PAL.wood, x, 0.72, z, 20); cyl(g, 0.04, 0.7, PAL.steel, x, 0.35, z, 8); cyl(g, 0.25, 0.04, PAL.steel, x, 0.02, z, 16); }
export function counter(g, x, z, w, ry = 0, color = PAL.white, h = 1.0) {
  const s = grp(g, x, z, ry);
  box(s, w, h, 0.7, color, 0, h / 2, 0); box(s, w + 0.1, 0.06, 0.8, PAL.wood, 0, h + 0.03, 0); return s;
}
export function plant(g, x, z, big = false) {
  const h = big ? 1.1 : 0.6; cyl(g, big ? 0.3 : 0.2, big ? 0.5 : 0.3, PAL.pot, x, (big ? 0.5 : 0.3) / 2, z, 10);
  sphere(g, big ? 0.55 : 0.35, PAL.leaf, x, h + (big ? 0.3 : 0.15), z);
  if (big) { sphere(g, 0.35, PAL.leaf, x + 0.3, h + 0.6, z - 0.1); sphere(g, 0.3, PAL.leaf, x - 0.3, h + 0.55, z + 0.15); }
}
export function waterDispenser(g, x, z) { box(g, 0.4, 1.0, 0.4, PAL.white, x, 0.5, z); cyl(g, 0.17, 0.45, PAL.water, x, 1.22, z, 12); }
export function laptop(g, x, z, ry = 0, y = 0.78) { const s = grp(g, x, z, ry); s.position.y = y; box(s, 0.38, 0.02, 0.26, PAL.steel, 0, 0.01, 0); box(s, 0.38, 0.26, 0.02, PAL.screen, 0, 0.14, -0.13, 0); }
export function monitor(g, x, z, ry = 0, y = 0.78) { const s = grp(g, x, z, ry); s.position.y = y; cyl(s, 0.1, 0.04, PAL.steel, 0, 0.02, 0, 10); box(s, 0.03, 0.2, 0.03, PAL.steel, 0, 0.14, 0); box(s, 0.6, 0.36, 0.03, PAL.screen, 0, 0.4, 0); }
// 튼튼한 스틸 선반: 굵은 기둥 4개, 바닥 받침, 뒤판·옆판, 두꺼운 선반판과 앞 보강대, 상판
export function shelfUnit(g, x, z, ry = 0, w = 2.0, items = true) {
  const s = grp(g, x, z, ry), d = 0.56, H = 2.0, frame = 0x3f4856, panel = 0x9aa4b1, board = 0xc9cfd6;
  for (const px of [-w / 2, w / 2]) for (const pz of [-d / 2 + 0.04, d / 2 - 0.04]) box(s, 0.09, H, 0.09, frame, px, H / 2, pz);
  box(s, w + 0.1, 0.14, d, frame, 0, 0.07, 0);                                      // 바닥 받침
  box(s, w + 0.1, 0.07, d, frame, 0, H, 0);                                         // 상판
  box(s, w, H - 0.1, 0.03, panel, 0, H / 2, -d / 2 + 0.02);                         // 뒤판
  for (const px of [-w / 2, w / 2]) box(s, 0.03, H - 0.1, d - 0.1, panel, px, H / 2, 0); // 옆판
  for (const y of [0.14, 0.6, 1.06, 1.52]) {
    if (y > 0.2) { box(s, w, 0.05, d - 0.04, board, 0, y, 0); box(s, w, 0.09, 0.04, PAL.amber, 0, y - 0.02, d / 2 - 0.02); } // 선반판 + 앞 보강대
    if (items) for (let i = 0; i < 4; i++) {
      const c = [PAL.amber, PAL.fabricBlue, PAL.yellow, PAL.white, PAL.fabricGreen][Math.floor(rand() * 5)], h = 0.2 + rand() * 0.16;
      box(s, 0.3 + rand() * 0.12, h, 0.32, c, -w / 2 + 0.3 + i * (w - 0.5) / 3.3, y + 0.03 + h / 2, 0);
    }
  }
  return s;
}
// 바퀴 달린 사무용 의자: 5발 받침 + 바퀴, 가스 실린더, 쿠션 좌판, 등받이, 팔걸이 (등받이 반대쪽 +z를 향함)
export function officeChair(g, x, z, ry = 0, color = 0x34425c) {
  const s = grp(g, x, z, ry);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    box(s, 0.05, 0.04, 0.3, PAL.steel, Math.sin(a) * 0.15, 0.09, Math.cos(a) * 0.15, a);
    sphere(s, 0.04, PAL.black, Math.sin(a) * 0.3, 0.04, Math.cos(a) * 0.3);
  }
  cyl(s, 0.035, 0.34, PAL.steel, 0, 0.27, 0, 10);
  box(s, 0.52, 0.1, 0.5, color, 0, 0.48, 0.02);                    // 좌판
  box(s, 0.05, 0.3, 0.05, PAL.black, 0, 0.6, -0.24);              // 등받이 지지대
  box(s, 0.5, 0.58, 0.08, color, 0, 0.98, -0.26);                 // 등받이
  box(s, 0.38, 0.14, 0.03, 0x5b6b88, 0, 0.82, -0.21);              // 허리 쿠션
  for (const sx of [-0.28, 0.28]) { box(s, 0.03, 0.2, 0.03, PAL.black, sx, 0.62, 0.02); box(s, 0.06, 0.04, 0.3, PAL.black, sx, 0.73, 0.02); } // 팔걸이
}
// 가벽:(x1,z1)→(x2,z2) 직선. 아래는 단단한 벽, 위는 반투명 유리라 안이 보인다. gaps: 시작점에서 잰 [문 시작, 문 끝] 거리(m)
export function partition(g, x1, z1, x2, z2, h = 2.4, gaps = []) {
  const len = Math.hypot(x2 - x1, z2 - z1), s = grp(g, x1, z1, Math.atan2(-(z2 - z1), x2 - x1)), solid = 1.1;
  const cuts = [0, ...gaps.flat(), len], wallC = 0xe9e4da, frosted = { transparent: true, opacity: 0.4, roughness: 0.15 };
  for (let i = 0; i < cuts.length; i += 2) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2, l = b - a; if (l <= 0.01) continue;
    box(s, l, solid, 0.14, wallC, m, solid / 2, 0);                                  // 아래 벽
    box(s, l, h - solid, 0.05, 0xdfe8f2, m, solid + (h - solid) / 2, 0, 0, frosted); // 위 반투명 유리
    box(s, l, 0.06, 0.16, PAL.steel, m, solid, 0); box(s, l, 0.07, 0.16, PAL.steel, m, h, 0);
    for (let p = a; p <= b + 0.001; p += Math.max(1.2, l / Math.ceil(l / 1.5))) box(s, 0.07, h, 0.16, PAL.steel, Math.min(p, b), h / 2, 0);
  }
  for (const [a, b] of gaps) box(s, b - a, h - 2.1, 0.14, wallC, (a + b) / 2, 2.1 + (h - 2.1) / 2, 0); // 문 위 상인방
}
export function lockerBank(g, x, z, ry = 0, cols = 5, rows = 3) {
  const s = grp(g, x, z, ry); const cw = 0.45, ch = 0.5;
  box(s, cols * cw + 0.06, rows * ch + 0.06, 0.55, 0xb9c2cf, 0, rows * ch / 2 + 0.03, 0);
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    box(s, cw - 0.06, ch - 0.06, 0.03, c === 1 && r === 1 ? PAL.green : PAL.white, -cols * cw / 2 + cw / 2 + c * cw, ch / 2 + r * ch, 0.28);
    box(s, 0.05, 0.05, 0.03, PAL.black, -cols * cw / 2 + cw / 2 + c * cw + 0.14, ch / 2 + r * ch, 0.3);
  }
}
export function sink(g, x, z, ry = 0) { const s = grp(g, x, z, ry); box(s, 1.6, 0.85, 0.7, PAL.white, 0, 0.43, 0); box(s, 1.6, 0.05, 0.7, PAL.metal, 0, 0.88, 0); box(s, 0.9, 0.16, 0.45, PAL.steel, 0, 0.88, 0); cyl(s, 0.025, 0.35, PAL.steel, 0, 1.05, -0.28, 8); box(s, 0.025, 0.025, 0.25, PAL.steel, 0, 1.22, -0.17); }
export function signBoard(g, x, z, ry, text, color = PAL.blue, w = 1.6) {
  const s = grp(g, x, z, ry);
  box(s, w, 0.7, 0.05, color, 0, 1.55, 0, 0, { transparent: true, opacity: 0.75 }); cyl(s, 0.025, 1.2, PAL.steel, -w / 3, 0.6, 0, 6); cyl(s, 0.025, 1.2, PAL.steel, w / 3, 0.6, 0, 6);
  const el = document.createElement('div'); el.className = 'sign'; el.textContent = text; const lo = new CSS2DObject(el); lo.position.set(0, 1.55, 0.05); s.add(lo); return el;
}
export function mat_(g, x, z, w, d, color) { const m = box(g, w, 0.03, d, color, x, 0.015, z, 0, { roughness: 1 }); m.castShadow = false; return m; }
export function kitStand(g, x, z, ry, kitColors) {
  const s = grp(g, x, z, ry); counter(s, 0, 0, 2.4);
  for (let i = 0; i < 5; i++) { const c = kitColors[i % kitColors.length]; box(s, 0.32, 0.24, 0.3, c, -0.95 + i * 0.47, 1.18, 0); box(s, 0.3, 0.02, 0.28, PAL.white, -0.95 + i * 0.47, 1.31, 0); }
}
export function firstAid(g, x, z, ry) { const s = grp(g, x, z, ry); box(s, 0.5, 0.35, 0.3, PAL.white, 0, 1.05, 0); box(s, 0.22, 0.06, 0.02, PAL.red, 0, 1.05, 0.16); box(s, 0.06, 0.22, 0.02, PAL.red, 0, 1.05, 0.16); }
export function phoneRack(g, x, z, ry) { const s = grp(g, x, z, ry); box(s, 0.9, 0.5, 0.25, PAL.black, 0, 1.0, 0); for (let i = 0; i < 4; i++) box(s, 0.12, 0.22, 0.03, PAL.screen, -0.32 + i * 0.21, 1.0, 0.14); }
export function elevator(g, x, z, w, h, ry = 0) {
  const s = grp(g, x, z, ry); const glassy = { transparent: true, opacity: 0.35, roughness: 0.2 };
  box(s, w, h, 2.0, 0xd5dce6, 0, h / 2, 0, 0, glassy);                       // shaft, translucent
  box(s, w, 0.12, 2.0, PAL.metal, 0, h, 0); box(s, w, 0.12, 2.0, PAL.metal, 0, 0.06, 0);
  box(s, 0.9, h - 0.4, 0.05, 0xc9d1dc, -0.5, (h - 0.4) / 2, 1.03); box(s, 0.9, h - 0.4, 0.05, 0xc9d1dc, 0.5, (h - 0.4) / 2, 1.03);
  box(s, 0.03, h - 0.4, 0.07, PAL.steel, 0, (h - 0.4) / 2, 1.04); box(s, 0.5, 0.18, 0.04, PAL.yellow, 0, h - 0.2, 1.03);
}
export function stairs(g, x, z, ry = 0, steps = 7) { const s = grp(g, x, z, ry); for (let i = 0; i < steps; i++) box(s, 1.6, 0.25, 0.35, PAL.metal, 0, 0.125 + i * 0.25, -i * 0.35); box(s, 0.05, 0.9, steps * 0.35, PAL.steel, 0.82, 1.2, -(steps - 1) * 0.35 / 2); }
export function glassDoor(g, x, z, w, h, ry = 0) {
  const s = grp(g, x, z, ry);
  box(s, w, 0.12, 0.15, PAL.steel, 0, h, 0); box(s, 0.1, h, 0.15, PAL.steel, -w / 2, h / 2, 0); box(s, 0.1, h, 0.15, PAL.steel, w / 2, h / 2, 0); box(s, 0.06, h, 0.15, PAL.steel, 0, h / 2, 0);
  box(s, w, h, 0.04, PAL.glass, 0, h / 2, 0, 0, { transparent: true, opacity: 0.35, roughness: 0.1 });
}
export function pillar(g, x, z, h) { cyl(g, 0.35, h, PAL.metal, x, h / 2, z, 16); cyl(g, 0.45, 0.1, PAL.steel, x, 0.05, z, 16); }
export function skylight(g, w, d, h) {
  const s = grp(g, 0, 0, 0); s.position.y = h;
  for (let i = -1; i <= 1; i++) box(s, 0.08, 0.18, d, PAL.metal, i * w / 3, 0, 0);
  for (let i = -1; i <= 1; i++) box(s, w, 0.18, 0.08, PAL.metal, 0, 0, i * d / 3);
  box(s, w, 0.03, d, PAL.glass, 0, 0.12, 0, 0, { transparent: true, opacity: 0.07, roughness: 0.05 });
}
export function ceilingLight(g, x, z, h) { box(g, 1.2, 0.06, 0.3, 0xfff7dd, x, h - 0.05, z, 0, { emissive: 0xfff2c0, emissiveIntensity: 0.9 }); }
export function benchRow(g, x, z, ry, n = 3) { const s = grp(g, x, z, ry); for (let i = 0; i < n; i++) chair(s, i * 0.65 - (n - 1) * 0.325, 0, 0, PAL.fabricGreen); }
export function cartons(g, x, z, n = 4) { for (let i = 0; i < n; i++) box(g, 0.5, 0.4, 0.5, PAL.amber, x + (i % 2) * 0.55, 0.2 + Math.floor(i / 2) * 0.42, z + Math.floor(i / 2) * 0.1 - (i % 2) * 0.05, rand() * 0.3); }
export function trolley(g, x, z, ry) { const s = grp(g, x, z, ry); box(s, 0.9, 0.05, 0.55, PAL.steel, 0, 0.3, 0); box(s, 0.9, 0.05, 0.55, PAL.steel, 0, 0.8, 0); for (const [a, b] of [[-0.4, -0.22], [0.4, -0.22], [-0.4, 0.22], [0.4, 0.22]]) cyl(s, 0.02, 0.85, PAL.steel, a, 0.42, b, 6); box(s, 0.5, 0.3, 0.4, PAL.fabricBlue, 0, 0.47, 0); }
export function stool(g, x, z, color = PAL.fabricOrange, h = 0.75) { cyl(g, 0.2, 0.07, color, x, h, z, 14); cyl(g, 0.03, h, PAL.steel, x, h / 2, z, 6); cyl(g, 0.18, 0.03, PAL.steel, x, 0.015, z, 12); }
// 1인 휴식 부스: 3면 칸막이 + 1인 소파 + 사이드 테이블 + 독서등 + 충전 콘센트 (앞쪽이 열려 있음)
export function privateBooth(g, x, z, ry = 0, color = PAL.fabricGreen) {
  const s = grp(g, x, z, ry), w = 1.7, d = 1.6, h = 1.55;
  box(s, w, 0.03, d, 0xeadfca, 0, 0.03, 0);                                  // 바닥 매트
  box(s, w, h, 0.08, PAL.wood, 0, h / 2, -d / 2);                            // 뒤 칸막이
  box(s, 0.08, h, d, PAL.wood, -w / 2, h / 2, 0); box(s, 0.08, h, d, PAL.wood, w / 2, h / 2, 0); // 옆 칸막이
  box(s, w - 0.2, 0.9, 0.04, color, 0, 1.0, -d / 2 + 0.06);                  // 흡음 패널
  armchair(s, -0.2, -0.25, 0, color);
  cyl(s, 0.2, 0.04, PAL.wood, 0.55, 0.58, 0.25, 14); cyl(s, 0.03, 0.58, PAL.steel, 0.55, 0.29, 0.25, 6); // 사이드 테이블
  cyl(s, 0.05, 0.1, PAL.white, 0.55, 0.65, 0.25, 10);                         // 컵
  box(s, 0.24, 0.06, 0.12, 0xfff2c0, 0.4, 1.35, -d / 2 + 0.12, 0, { emissive: 0xfff2c0, emissiveIntensity: 1 }); // 독서등
  box(s, 0.14, 0.08, 0.03, PAL.black, -0.6, 0.7, -d / 2 + 0.06);              // 충전 콘센트
}
// 1인 카운터: 벽을 보고 앉는 긴 테이블, 자리마다 반투명 칸막이
export function soloCounter(g, x, z, ry = 0, seats = 4, gap = 1.25) {
  const s = grp(g, x, z, ry), len = seats * gap;
  box(s, len, 0.06, 0.6, PAL.wood, 0, 1.02, 0);
  box(s, len, 1.0, 0.08, PAL.dark, 0, 0.5, -0.26);
  for (let i = 0; i <= seats; i++) box(s, 0.04, 0.5, 0.6, 0xc9d6e6, -len / 2 + i * gap, 1.3, 0, 0, { transparent: true, opacity: 0.7 });
  for (let i = 0; i < seats; i++) {
    const cx = -len / 2 + gap / 2 + i * gap;
    stool(s, cx, 0.6); box(s, 0.14, 0.06, 0.03, PAL.black, cx, 1.08, -0.24);
  }
}
// 밝은 펜던트 조명: 천장에서 내려오는 등 + 실제 빛 + 바닥에 비치는 빛 웅덩이
export function pendantLamp(g, x, z, ceil = 4.2, drop = 1.4, color = 0xfff6e0, power = 18, reach = 6) {
  const y = ceil - drop;
  cyl(g, 0.012, drop, PAL.black, x, ceil - drop / 2, z, 4);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 0.28, 20, 1, true), mat('shade', PAL.white, { side: THREE.DoubleSide, roughness: 0.4 }));
  shade.position.set(x, y, z); g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 3 }));
  bulb.position.set(x, y - 0.1, z); g.add(bulb);
  const L = new THREE.PointLight(color, power, reach, 1.3); L.position.set(x, y - 0.3, z); g.add(L);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.2, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.05, z); g.add(pool);
}
// 빈백: 납작한 몸통 + 뒤로 볼록한 등받이
export function beanbag(g, x, z, ry = 0, color = PAL.fabricOrange) {
  const s = grp(g, x, z, ry), geo = new THREE.SphereGeometry(0.5, 20, 14), m = mat('bean' + color, color, { roughness: 0.95 });
  for (const [py, pz, sx, sy, sz] of [[0.26, 0, 1, 0.55, 1], [0.46, -0.24, 0.85, 0.6, 0.45]]) {
    const o = new THREE.Mesh(geo, m); o.position.set(0, py, pz); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; s.add(o);
  }
}
export const P = PAL;
