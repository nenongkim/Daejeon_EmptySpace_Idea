import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/CSS2DRenderer.js';
import * as F from './furnish.js';

// ---------------------------------------------------------------- data
const COLORS = { sh: 0x2457C5, tr: 0x0E8A6B, ci: 0xD98A0B, gy: 0x6b7a94 };
const FLOOR_Y = { B1: 0, '1F': 9 };
const W = 22, D = 18; // floor size (m)

// zones: x,z = centre in floor coords (origin at centre), w,d = size
const ZONES = [
  // 1F
  { id: 'rest',    floor: '1F', kind: 'sh', name: '휴식 좌석 존',       x: -5.4, z: -4.6, w: 10.6, d: 8.2, desc: '냉난방 휴식 좌석. 혼자 조용히 쉬는 1인 휴식 부스 5칸(칸막이·독서등·충전), 벽을 보고 앉는 1인 카운터 4석, 여럿이 앉는 테이블 6개, 소파와 편하게 기대는 빈백 4개. 작업복 차림 그대로 들어와 20분 쉬고 나간다. 출입 등록이 없다.' },
  { id: 'kit',     floor: '1F', kind: 'sh', name: '계절 키트 배부대',   x: 4.5,  z: -6.5, w: 8,   d: 3.5,desc: '계절별 대비 키트. 의약외품과 생활용품만 두고, 의약품이 필요한 사람은 약국·보건소로 안내한다.' },
  { id: 'aid',     floor: '1F', kind: 'sh', name: '정수기·충전·응급 코너', x: 4.5, z: -2.5, w: 8, d: 3.5,desc: '정수기, 휴대폰 충전, 구급함, 온열·한랭 증상 체크표, 119·서구보건소 연계 안내.' },
  { id: 'meet',    floor: '1F', kind: 'tr', name: '안심 만남존',       x: -6.5, z: 2.5,  w: 8,   d: 5,  desc: '운영 인력이 있는 실내 거래 테이블. 지하 검수를 마친 물건을 여기서 거래한다.' },
  { id: 'shelf',   floor: '1F', kind: 'ci', name: '나눔 선반',         x: 4.5,  z: 2.5,  w: 8,   d: 5,  desc: '검수·세척을 통과한 나눔 물품. 우산, 담요, 보조배터리 등을 쉼터 이용자가 자유롭게 쓴다.' },
  { id: 'desk',    floor: '1F', kind: 'gy', name: '안내 데스크',       x: -7,   z: 7,    w: 6,   d: 2.5,desc: '체감온도와 특보 안내판. 출입 등록 없이 이용한다.' },
  { id: 'elev1',   floor: '1F', kind: 'gy', name: '엘리베이터·계단',   x: 7,    z: 7,    w: 5,   d: 2.5,desc: '지하 1층 안심소로 이동한다.' },
  { id: 'entry',   floor: '1F', kind: 'en', name: '주출입구',          x: -1,   z: 8.6,  w: 4,   d: 0.6,desc: '건물 앞 쉼터 안내판. 출입 절차 없이 바로 들어온다.' },
  // B1
  { id: 'elev0',   floor: 'B1', kind: 'gy', name: '엘리베이터·계단',   x: -7.5, z: -6.5, w: 5,   d: 3,  desc: '1층 아트리움과 연결된다.' },
  { id: 'recv',    floor: 'B1', kind: 'tr', name: '접수·대기',         x: 2.5,  z: -6.5, w: 13,  d: 3,  desc: '검수 예약 확인과 나눔 물품 접수 창구. 순환 구조의 출발점.' },
  { id: 'check',   floor: 'B1', kind: 'tr', name: '전자기기 검수대',   x: -4.5, z: -1.5, w: 11,  d: 5.5,desc: '작동, 배터리 성능, 분실·도난 조회, 계정 잠금 해제 확인. 검수 확인서를 발급한다. 대학생 서포터즈가 운영한다.' },
  { id: 'locker',  floor: 'B1', kind: 'tr', name: '맡김 거래 보관함',  x: 5.5,  z: -1.5, w: 7,   d: 5.5,desc: '판매자가 맡기고 구매자가 찾아가는 잠금 보관함.' },
  { id: 'wash',    floor: 'B1', kind: 'ci', name: '나눔 물품 세척·정비', x: -4.5, z: 4.5, w: 11, d: 5,  desc: '세척, 작동 점검, 전기제품 안전 점검. 통과한 물품은 1층 나눔 선반으로 간다. 음식류는 받지 않는다.' },
  { id: 'store',   floor: 'B1', kind: 'gy', name: '키트·비품 창고',    x: 5.5,  z: 4.5,  w: 7,   d: 5,  desc: '계절 키트 재고와 나눔 물품 보관.' },
];

const SEASONS = {
  // bg: 하늘색, fog/fogD: 안개(꽃가루 뿌연 공기·한파 냉기), sunI/hemiI: 빛 세기, short: 안내 데스크 표지판 문구
  spring: { label: '봄',  temp: '18℃', alert: '꽃가루 농도 매우 높음 · 미세먼지 나쁨', short: '꽃가루 매우 높음', bg: 0xeee9c6, fog: 0xece2a6, fogD: 0.006, light: 0xfff3c8, sunI: 2.2, hemiI: 1.1, kit: ['KF94 마스크', '보호 안경', '물티슈', '손수건'], chars: ['rider', 'buyer', 'seller', 'donor'] },
  summer: { label: '여름', temp: '34℃', alert: '폭염경보 · 체감온도 33℃ 이상, 2시간마다 20분 휴식 의무', short: '폭염경보', bg: 0x6fbcff, fog: 0xd6ecff, fogD: 0.003, light: 0xfffbea, sunI: 3.6, hemiI: 1.25, kit: ['쿨링팩', '쿨토시', '넥쿨러', '얼음물', '이온음료', '포도당 캔디', '선크림'], chars: ['worker', 'rider', 'buyer', 'seller', 'donor', 'elder'] },
  // cycle: 배경이 아침(a)↔낮(b)을 period초마다 오가며 일교차를 보여준다
  autumn: { label: '가을', temp: '3~19℃', alert: '일교차 16℃ · 오후 강한 비', short: '일교차 16℃', bg: 0xf0d6ad, fog: 0xf0d6ad, fogD: 0.005, light: 0xffe2b8, sunI: 2.2, hemiI: 1.1,
    cycle: { period: 16,
      a: { name: '아침', icon: '🌫️', t: 3,  bg: 0x9fb2c6, fog: 0xcad5e0, fogD: 0.013, light: 0xc9d8ff, sunI: 1.1, hemiI: 0.85, sun: [-30, 10, 10] },
      b: { name: '낮',   icon: '☀️', t: 19, bg: 0xf4c784, fog: 0xf2d3a4, fogD: 0.004, light: 0xffd79a, sunI: 2.9, hemiI: 1.2,  sun: [18, 40, 12] } },
    kit: ['우비', '얇은 담요', '따뜻한 차'], chars: ['worker', 'rider', 'buyer', 'seller', 'donor'] },
  winter: { label: '겨울', temp: '-8℃', alert: '한파경보 · 한랭질환 주의', short: '한파경보', bg: 0xaebdd2, fog: 0xe2eaf5, fogD: 0.017, light: 0xcfe0ff, sunI: 1.3, hemiI: 1.0, kit: ['핫팩', '넥워머', '장갑', '따뜻한 음료'], chars: ['worker', 'rider', 'buyer', 'seller', 'donor', 'elder'] },
};
// 건물 바깥 날씨 입자. 실내에는 들어오지 않는다(쉼터 안은 깨끗하고 쾌적하다는 대비).
// n: 개수, vy: 오르내리는 속도(+ 상승, - 하강), sway: 흔들림, drift: 바람, add: 빛나는 효과
const WEATHER = {
  spring: [ { n: 2600, color: 0xd99a00, size: 0.3,  opacity: 0.95, vy: -0.12, sway: 0.7, drift: 0.5 },           // 꽃가루
            { n: 900,  color: 0xb8a000, size: 0.5,  opacity: 0.45, vy: 0.08,  sway: 0.9, drift: 0.4 },           // 떠다니는 꽃가루 뭉치
            { n: 320,  color: 0xff8fb8, size: 0.5,  opacity: 0.95, vy: -0.7,  sway: 1.3, drift: 0.8 },           // 꽃잎
            { n: 1500, color: 0x8c8270, size: 0.2,  opacity: 0.55, vy: 0.02,  sway: 0.4, drift: 0.3 } ],         // 미세먼지
  summer: [ { n: 380,  color: 0xffcf5a, size: 0.6,  opacity: 0.16, vy: 0.9,   sway: 0.4, drift: 0, add: true, y0: 4, y1: 18 },  // 강한 햇빛에 반짝이는 열기
            { n: 60,   color: 0xffd36b, size: 0.35, opacity: 0.5,  vy: 0.5,   sway: 0.3, drift: 0, add: true, y0: 6, y1: 20 } ], // 반짝이는 열기
  autumn: [ { n: 180,  color: 0xd9822b, size: 0.42, opacity: 0.9,  vy: -0.9,  sway: 1.4, drift: 0.6 },
            { n: 120,  color: 0xb5451b, size: 0.38, opacity: 0.9,  vy: -1.0,  sway: 1.2, drift: 0.6 } ],
  winter: [ { n: 2200, color: 0xffffff, size: 0.32, opacity: 0.95, vy: -1.5,  sway: 0.5, drift: -0.4 },          // 눈
            { n: 500,  color: 0xffffff, size: 0.55, opacity: 0.9,  vy: -2.2,  sway: 0.7, drift: -0.6 } ],        // 큰 눈송이
};

// scenario steps: {z: zone id, t: text, fx: side effect}
const CHARS = {
  worker: { ic: '👷', name: '트램 공사 노동자', color: 0xff8a3d, tag: '쉼터', sub: '체감온도 34℃, 휴식 의무 20분인데 쉴 곳이 없다',
    problem: s => s === 'winter' ? '한파 속 야간 작업. 손이 얼고 쉴 실내가 없다.' : s === 'autumn' ? '갑작스런 비. 젖은 채로 쉴 곳이 없다.' : '체감온도 34℃. 2시간마다 20분 휴식이 의무지만 공사장에 쉴 그늘이 없다.',
    steps: s => [
      { z: 'entry', t: '건물 앞 쉼터 안내판을 보고 들어온다 (출입 등록 없음)' },
      { z: 'desk',  t: '안내판에서 체감온도와 특보를 확인한다' },
      { z: 'kit',   t: s === 'winter' ? '계절 키트: 핫팩·넥워머를 받는다' : s === 'autumn' ? '계절 키트: 우비·따뜻한 차를 받는다' : '계절 키트: 쿨링팩·이온음료를 받는다' },
      { z: 'aid',   t: '온열·한랭 증상 체크표로 상태를 확인한다' },
      { z: 'rest',  t: '냉난방 좌석에서 20분 휴식 — 휴식 의무 이행', fx: 'rest', hold: 2.2 },
      { z: 'entry', t: '현장으로 복귀한다' },
    ], result: '법이 정한 휴식 20분을 보낼 장소가 생겼다.' },
  rider: { ic: '🛵', name: '배달 라이더', color: 0x3dd9c5, tag: '쉼터 + 순환', sub: '휴대폰 배터리 방전, 갑작스런 비',
    problem: () => '배달 앱이 켜진 휴대폰이 방전 직전이고, 비가 와서 젖었다.',
    steps: () => [
      { z: 'entry', t: '쉼터로 들어온다' },
      { z: 'aid',   t: '충전 코너에서 휴대폰을 충전한다' },
      { z: 'shelf', t: '나눔 선반에서 우비·수건을 가져간다', fx: 'useShelf', need: ['우비', '수건', '담요'] },
      { z: 'elev1', t: '지하 검수대로 내려간다' },
      { z: 'check', t: '보조배터리 무료 점검 (안심소 검수 인력)', fx: 'check' },
      { z: 'elev0', t: '다시 1층으로' },
      { z: 'rest',  t: '잠깐 휴식 후 배달 복귀', fx: 'rest', hold: 1.2 },
    ], result: '충전·점검·비품까지 한 곳에서 해결했다.' },
  buyer: { ic: '💻', name: '중고 구매자', color: 0x7a4bc4, tag: '안심소', sub: '노트북 직거래, 도난품·고장 의심',
    problem: () => '중고 노트북 직거래. 작동 여부와 도난 여부를 현장에서 확인할 방법이 없다.',
    steps: () => [
      { z: 'entry', t: '판매자와 안심소에서 만나기로 한다' },
      { z: 'elev1', t: '지하 1층으로 내려간다' },
      { z: 'recv',  t: '접수 창구에서 검수 예약을 확인한다' },
      { z: 'check', t: '검수대: 작동·배터리·도난 조회·계정 잠금 확인 → 검수 확인서 발급', fx: 'check', hold: 1.8 },
      { z: 'elev0', t: '1층으로 올라간다' },
      { z: 'meet',  t: '안심 만남존에서 운영 인력이 보는 가운데 거래 완료', hold: 1.2 },
    ], result: '검수 확인서가 있어 거래 뒤 분쟁이 줄어든다.' },
  seller: { ic: '📦', name: '중고 판매자', color: 0xe05a8a, tag: '안심소', sub: '시간이 안 맞아 못 만남',
    problem: () => '구매자와 시간이 맞지 않아 직거래가 계속 미뤄진다.',
    steps: () => [
      { z: 'entry', t: '물건을 들고 온다' },
      { z: 'elev1', t: '지하 1층으로 내려간다' },
      { z: 'recv',  t: '맡김 거래를 접수한다' },
      { z: 'check', t: '간단 검수 후 확인서를 붙인다', fx: 'check' },
      { z: 'locker',t: '잠금 보관함에 맡긴다 — 구매자가 나중에 찾아간다', hold: 1.4 },
      { z: 'elev0', t: '돌아간다' },
    ], result: '만나지 않아도 안전하게 거래가 이어진다.' },
  donor: { ic: '🎁', name: '나눔 시민', color: 0xffc83d, tag: '순환', sub: '쓰던 선풍기·우비·담요, 버리기 아깝다',
    problem: () => '멀쩡한 선풍기와 우비, 담요. 받을 사람을 못 찾으면 버려진다.',
    steps: s => [
      { z: 'entry', t: '나눔 물품을 들고 온다' },
      { z: 'elev1', t: '지하 1층으로 내려간다' },
      { z: 'recv',  t: '나눔 접수 창구에 맡긴다', fx: 'donate' },
      { z: 'wash',  t: '세척·작동 점검·전기제품 안전 점검', hold: 1.8 },
      { z: 'elev0', t: '물품이 1층으로 올라간다' },
      { z: 'shelf', t: '나눔 선반에 진열 — 쉼터 비품이 된다', fx: 'stock', items: s === 'summer' ? ['선풍기', '우비', '수건'] : s === 'winter' ? ['담요', '장갑', '우비'] : ['우비', '담요', '보조배터리'] },
    ], result: '버려질 물건이 쉼터 비품으로 순환한다.' },
  elder: { ic: '👵', name: '폭염 취약 노인', color: 0xb8b8ff, tag: '쉼터', sub: '어지러움, 장 보러 나왔다가 탈진',
    problem: s => s === 'winter' ? '한파 속 외출. 손발이 차갑고 어지럽다.' : '폭염 속 외출. 어지럽고 땀이 멈췄다.',
    steps: s => [
      { z: 'entry', t: '지나가다 쉼터 안내판을 보고 들어온다' },
      { z: 'rest',  t: '좌석에 앉아 쉰다', fx: 'rest' },
      { z: 'aid',   t: s === 'winter' ? '따뜻한 음료 · 증상 체크' : '얼음물 · 온열질환 증상 체크' },
      { z: 'shelf', t: '나눔 선반에서 담요를 빌린다', fx: 'useShelf', need: ['담요', '수건'] },
      { z: 'aid',   t: '증상이 이어지면 서구보건소·119로 연계한다', hold: 1.2 },
    ], result: '위험 신호를 빨리 잡고 보건소로 연결한다.' },
};

// ---------------------------------------------------------------- state
const state = { speed: 1, season: 'summer', floorView: 'all', shelf: [], stats: { visit: 0, check: 0, donate: 0, loop: 0 }, badges: new Set(), workerRests: 0, actors: [] };

// ---------------------------------------------------------------- three setup
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
stage.appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer();
Object.assign(labelRenderer.domElement.style, { position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 2 });
stage.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe6fb);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
camera.position.set(24, 19, 27);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 5, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;

const hemi = new THREE.HemisphereLight(0xffffff, 0x445577, 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(18, 40, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 120 });
scene.add(sun);

// 대리석 무늬: 흰 바탕 + 회색 결 + 1m 타일 줄눈 (캔버스 한 장 = 4m×4m, 반복해서 깐다)
let marbleCanvas = null;
function marbleTex(w, d) {
  if (!marbleCanvas) {
    const c = marbleCanvas = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
    x.fillStyle = '#efece6'; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 60; i++) { // 부드러운 얼룩
      const px = Math.random() * 1024, py = Math.random() * 1024, r = 60 + Math.random() * 180, gr = x.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, `rgba(${200 + Math.random() * 30 | 0},${198 + Math.random() * 30 | 0},${195 + Math.random() * 30 | 0},.25)`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    for (let v = 0; v < 22; v++) { // 결
      let px = Math.random() * 1024, py = Math.random() * 1024, a = Math.random() * Math.PI * 2;
      x.strokeStyle = `rgba(105,104,112,${0.3 + Math.random() * 0.35})`; x.lineWidth = 1.5 + Math.random() * 4; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 60; k++) { a += (Math.random() - 0.5) * 0.6; px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); }
      x.stroke();
    }
    x.strokeStyle = 'rgba(120,115,110,.8)'; x.lineWidth = 4; // 줄눈
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, 1024); x.stroke(); x.beginPath(); x.moveTo(0, i * 256); x.lineTo(1024, i * 256); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(marbleCanvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 4, d / 4);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
const floors = {};
const zoneMeshes = [];
function buildFloor(name) {
  const g = new THREE.Group();
  g.position.y = FLOOR_Y[name];
  const wh = name === '1F' ? 4.2 : 2.8;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.4, D + 0.6), new THREE.MeshStandardMaterial({ color: name === '1F' ? 0xe6e2da : 0xd9dde3, roughness: 0.95 }));
  slab.position.y = -0.2; slab.receiveShadow = true; g.add(slab);
  // 대리석 바닥
  const marble = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: marbleTex(W, D), color: name === '1F' ? 0xffffff : 0xeef1f5, roughness: 0.22, metalness: 0.05 }));
  marble.rotation.x = -Math.PI / 2; marble.position.y = 0.003; marble.receiveShadow = true; g.add(marble);
  // walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xcfd6e2, transparent: true, opacity: 0.28, roughness: 0.3 });
  const mkWall = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, wh, d), wallMat); m.position.set(x, wh / 2, z); g.add(m); };
  mkWall(W, 0.15, 0, -D / 2); mkWall(0.15, D, -W / 2, 0); mkWall(0.15, D, W / 2, 0);
  if (name === 'B1') { mkWall(W, 0.15, 0, D / 2); for (let i = -4; i <= 4; i++) F.box(g, 0.1, wh, 0.2, F.P.steel, i * W / 9, wh / 2, D / 2); }
  // floor tag
  const tag = document.createElement('div'); tag.className = 'zlabel'; tag.style.fontSize = '13px'; tag.style.background = name === '1F' ? '#2457C5' : '#0E8A6B';
  tag.textContent = name === '1F' ? '1F 아트리움 · 쉼터와 만남 (413㎡)' : 'B1 공실 · 안심소와 정비 (404㎡)';
  const tl = new CSS2DObject(tag); tl.position.set(-W / 2 + 1, wh + 0.6, -D / 2); g.add(tl);
  if (name === '1F') {
    for (const [x, z] of [[-10, -8], [10, -8], [-10, 8], [10, 8]]) F.pillar(g, x, z, wh);
    F.skylight(g, W, D, wh);
    F.glassDoor(g, -1, D / 2, 4, 2.6);
    F.plant(g, -4.2, 8.3, true); F.plant(g, 2.2, 8.3, true);
  } else {
    for (const x of [-7, 0, 7]) for (const z of [-5, 0, 5]) F.ceilingLight(g, x, z, wh);
    F.elevator(g, -9.3, -7.6, 2.4, 2.2, Math.PI);
    F.stairs(g, -6.6, -8.55, Math.PI); // 뒷벽에 붙여 검수대·대기 의자와 떨어뜨림 (계단 발치 z≈-6, 주변 비움)
  }
  scene.add(g); floors[name] = g; return g;
}
buildFloor('B1'); buildFloor('1F');

// zone furnishing ----------------------------------------------------------
const KITC = [F.P.water, F.P.white, F.P.fabricBlue, F.P.yellow, F.P.amber];
let deskSign = null;
const FURNISH = {
  rest(g, z) { // 휴식 좌석 존
    // 뒤쪽 벽: 1인 휴식 부스 5칸
    const boothC = [F.P.fabricGreen, F.P.fabricBlue, F.P.fabricOrange, F.P.fabricGreen, F.P.fabricBlue];
    for (let i = 0; i < 5; i++) F.privateBooth(g, -8.5 + i * 1.9, -7.9, 0, boothC[i]);
    // 왼쪽 벽: 벽을 보고 앉는 1인 카운터 4석
    F.soloCounter(g, -10.35, -4.3, Math.PI / 2, 4);
    // 가운데: 4인 테이블 3개 + 2인 원형 테이블 3개
    for (const x of [-7.6, -4.6, -1.6]) {
      F.table(g, x, -5.4, 1.2, 0.8);
      F.chair(g, x - 0.3, -6.1, 0); F.chair(g, x + 0.3, -6.1, 0); F.chair(g, x - 0.3, -4.7, Math.PI); F.chair(g, x + 0.3, -4.7, Math.PI);
      F.roundTable(g, x, -2.9, 0.5);
      F.chair(g, x - 0.75, -2.9, Math.PI / 2, F.P.fabricGreen); F.chair(g, x + 0.75, -2.9, -Math.PI / 2, F.P.fabricGreen);
    }
    // 앞쪽: 소파 + 빈백 라운지(러그 위 빈백 4개)
    F.sofa(g, -7.7, -1.2, Math.PI);
    F.box(g, 4.4, 0.02, 1.4, 0xf3dcb8, -3.8, 0.045, -1.2);
    const beanC = [F.P.fabricOrange, 0xe8799a, F.P.fabricGreen, F.P.fabricBlue];
    for (let i = 0; i < 4; i++) F.beanbag(g, -5.4 + i * 1.07, -1.2, Math.PI + (i - 1.5) * 0.2, beanC[i]);
    F.plant(g, -1.0, -1.2, true);
  },
  kit(g, z) { F.kitStand(g, z.x - 1.2, z.z, 0, KITC); F.signBoard(g, z.x + 2.6, z.z - 0.6, 0, '계절 키트 · 무료', F.P.blue, 1.5); F.cartons(g, z.x + 2.2, z.z + 0.8, 2); },
  aid(g, z) {
    F.waterDispenser(g, z.x - 3.2, z.z); F.waterDispenser(g, z.x - 2.5, z.z);
    F.table(g, z.x - 0.4, z.z, 2.0, 0.7); F.phoneRack(g, z.x - 0.4, z.z + 0.05, 0);
    F.counter(g, z.x + 2.5, z.z, 1.8, 0, F.P.white, 0.9); F.firstAid(g, z.x + 2.5, z.z - 0.1, 0);
    F.signBoard(g, z.x + 3.5, z.z - 1.2, 0, '온열·한랭 증상 체크', F.P.red, 1.4);
    // 밝은 조명 3개 + 천장에 매단 초록 응급 표지등
    for (const dx of [-2.8, -0.4, 2.4]) F.pendantLamp(g, z.x + dx, z.z + 0.2);
    F.box(g, 1.6, 0.42, 0.08, 0x19a974, z.x + 1.0, 3.35, z.z - 1.4, 0, { emissive: 0x19a974, emissiveIntensity: 1.4 });
    F.box(g, 0.02, 0.85, 0.02, F.P.black, z.x + 0.4, 3.78, z.z - 1.4); F.box(g, 0.02, 0.85, 0.02, F.P.black, z.x + 1.6, 3.78, z.z - 1.4);
    const el = document.createElement('div'); el.className = 'sign aidsign'; el.textContent = '✚ 응급 코너 · 구급함 · 119 연계';
    const lo = new CSS2DObject(el); lo.position.set(z.x + 1.0, 3.35, z.z - 1.34); g.add(lo);
  },
  meet(g, z) {
    for (let i = 0; i < 2; i++) { const x = z.x - 2 + i * 4; F.table(g, x, z.z, 1.6, 0.9); F.chair(g, x - 0.4, z.z - 0.8, 0); F.chair(g, x + 0.4, z.z - 0.8, 0); F.chair(g, x - 0.4, z.z + 0.8, Math.PI); F.chair(g, x + 0.4, z.z + 0.8, Math.PI); F.laptop(g, x, z.z, Math.PI); }
    F.signBoard(g, z.x + 3.5, z.z - 2, 0, '안심 만남존 · CCTV 운영', F.P.green, 1.6);
  },
  shelf(g, z) {
    F.shelfUnit(g, z.x - 2.0, z.z - 1.8, 0, 2.2); F.shelfUnit(g, z.x + 1.0, z.z - 1.8, 0, 2.2);
    F.shelfUnit(g, z.x - 2.0, z.z + 1.6, Math.PI, 2.2); F.cartons(g, z.x + 1.6, z.z + 1.2, 3);
    F.signBoard(g, z.x + 3.3, z.z, Math.PI / 2, '나눔 선반 · 자유롭게', F.P.amber, 1.4);
  },
  desk(g, z) { F.counter(g, z.x, z.z, 3.2); F.monitor(g, z.x - 0.8, z.z - 0.1, 0, 1.03); F.chair(g, z.x - 0.8, z.z - 0.9, 0); deskSign = F.signBoard(g, z.x + 2.4, z.z, 0, '체감온도 34℃ · 폭염경보', F.P.red, 1.8); },
  // 계단은 건물 안에 들어오게 하고, 계단 주변(약 1m 이상)에는 아무것도 두지 않는다
  elev1(g, z) { F.elevator(g, z.x + 0.6, z.z + 0.3, 2.4, 2.2, Math.PI); F.stairs(g, z.x - 2.0, 8.55, 0, 6); },
  elev0(g, z) { F.plant(g, -4.3, -8.4); },
  recv(g, z) {
    F.counter(g, z.x - 3.5, z.z, 3.0); F.monitor(g, z.x - 4.2, z.z - 0.1, 0, 1.03); F.chair(g, z.x - 4.2, z.z - 0.9, 0);
    F.signBoard(g, z.x - 1.3, z.z - 0.2, 0, '검수 접수 · 나눔 접수', F.P.green, 1.8);
    F.benchRow(g, z.x + 2.0, z.z + 0.6, 0, 4); F.benchRow(g, z.x + 2.0, z.z - 0.6, Math.PI, 4); F.plant(g, z.x + 5.6, z.z, true);
  },
  check(g, z) {
    for (let i = 0; i < 3; i++) { const x = z.x - 3.4 + i * 3.4; F.table(g, x, z.z - 1.2, 2.2, 0.9, 0, F.P.white); F.laptop(g, x - 0.5, z.z - 1.2, 0); F.monitor(g, x + 0.5, z.z - 1.35, 0); F.officeChair(g, x, z.z - 2.0, 0); F.officeChair(g, x, z.z - 0.4, Math.PI); } // 의자는 모두 검수 테이블을 향함
    F.shelfUnit(g, z.x - 2.5, z.z + 1.9, Math.PI, 3); F.trolley(g, z.x + 2.0, z.z + 1.6, 0.4);
    F.signBoard(g, z.x + 4.6, z.z + 1.5, Math.PI / 2, '전자기기 검수 · 확인서 발급', F.P.green, 1.8);
  },
  locker(g, z) { F.lockerBank(g, z.x - 1.6, z.z - 2.2, 0, 5, 3); F.lockerBank(g, z.x + 1.5, z.z - 2.2, 0, 5, 3); F.lockerBank(g, z.x + 2.9, z.z + 0.6, -Math.PI / 2, 4, 3); F.signBoard(g, z.x - 1.5, z.z + 1.6, 0, '맡김 거래 보관함', F.P.green, 1.5); },
  wash(g, z) {
    F.sink(g, z.x - 3.8, z.z - 1.5, 0); F.sink(g, z.x - 2.0, z.z - 1.5, 0);
    F.table(g, z.x + 1.5, z.z - 1.3, 3.0, 1.0, 0, F.P.white); F.box(g, 0.5, 0.3, 0.4, F.P.fabricBlue, z.x + 0.6, 0.93, z.z - 1.3); F.box(g, 0.4, 0.35, 0.4, F.P.white, z.x + 1.6, 0.95, z.z - 1.3); F.box(g, 0.6, 0.2, 0.4, F.P.amber, z.x + 2.5, 0.88, z.z - 1.3);
    F.cartons(g, z.x - 4.5, z.z + 1.2, 4); F.cartons(g, z.x - 2.4, z.z + 1.4, 2); F.trolley(g, z.x + 1.0, z.z + 1.4, 0);
    F.signBoard(g, z.x + 4.3, z.z + 1.0, Math.PI / 2, '세척 · 작동 점검 · 안전 점검', F.P.amber, 1.9);
  },
  store(g, z) { F.shelfUnit(g, z.x - 1.8, z.z - 1.9, 0, 2.6); F.shelfUnit(g, z.x + 1.2, z.z - 1.9, 0, 2.6); F.shelfUnit(g, z.x - 1.8, z.z + 1.7, Math.PI, 2.6); F.cartons(g, z.x + 1.0, z.z + 1.2, 6); },
};
const RUG = { sh: 0xd6e2f7, tr: 0xd3ece4, ci: 0xf7e8cc, gy: 0xe4e7ec };
for (const z of ZONES) {
  const g = floors[z.floor];
  if (z.kind === 'en') {
    F.mat_(g, z.x, z.z - 0.8, z.w, 1.6, 0x4b5668);
    const l = document.createElement('div'); l.className = 'zlabel'; l.textContent = '▲ ' + z.name; const lo = new CSS2DObject(l); lo.position.set(z.x, 3.2, z.z); g.add(lo); z.label = l;
    continue;
  }
  const rug = F.mat_(g, z.x, z.z, z.w - 0.3, z.d - 0.3, RUG[z.kind]); rug.userData.zone = z; zoneMeshes.push(rug);
  rug.material = new THREE.MeshStandardMaterial({ color: RUG[z.kind], transparent: true, opacity: 0.35, roughness: 0.4, depthWrite: false }); // 대리석이 비치는 구역 색
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(z.w - 0.3, z.d - 0.3)), new THREE.LineBasicMaterial({ color: COLORS[z.kind] })); edge.rotation.x = -Math.PI / 2; edge.position.set(z.x, 0.04, z.z); g.add(edge);
  FURNISH[z.id]?.(g, z);
  const l = document.createElement('div'); l.className = 'zlabel'; l.textContent = z.name;
  const lo = new CSS2DObject(l); lo.position.set(z.x, 2.3, z.z); g.add(lo); z.label = l; z.mesh = rug;
}
// 가벽: [x1, z1, x2, z2, 문 위치(시작점에서 잰 거리)]
const PARTITIONS = {
  '1F': [ // 응급 코너(정수기·충전·응급)와 나눔 선반을 각각 방으로 분리
    [0.4, -0.4, 8.75, -0.4], [8.75, -4.5, 8.75, 5.2],   // 계절 키트 쪽(북쪽)은 트여 있음
    [0.4, -4.5, 0.4, -0.4, [[2.9, 3.9]]],      // 응급 코너 출입문 (서쪽)
    [0.4, -0.4, 0.4, 5.2, [[2.2, 3.6]]],       // 나눔 선반 출입문 (서쪽)
    [0.4, 5.2, 8.75, 5.2, [[5.6, 7.0]]],        // 나눔 선반 출입문 (엘리베이터 쪽)
  ],
  'B1': [ // 키트·비품 창고 분리
    [1.9, 1.9, 11, 1.9], [1.9, 1.9, 1.9, 9, [[2.1, 3.3]]],
  ],
};
for (const [fl, list] of Object.entries(PARTITIONS)) for (const [x1, z1, x2, z2, gaps] of list) F.partition(floors[fl], x1, z1, x2, z2, 2.4, gaps || []);
const zoneById = Object.fromEntries(ZONES.map(z => [z.id, z]));const zonePos = id => { const z = zoneById[id]; return new THREE.Vector3(z.x, FLOOR_Y[z.floor], z.z); };

// ---------------------------------------------------------------- season weather
const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
const WXB = { x: 22, z: 18, y0: -4, y1: 22 }; // 입자가 움직이는 범위
const insideBldg = (x, y, z) => Math.abs(x) < W / 2 + 0.5 && Math.abs(z) < D / 2 + 0.5 && y > -0.6 && y < FLOOR_Y['1F'] + 4.7;
function wxSpawn(pos, i, c, edge) {
  const y0 = c.y0 ?? WXB.y0, y1 = c.y1 ?? WXB.y1; let x, y, z, k = 0;
  do {
    x = (Math.random() * 2 - 1) * WXB.x; z = (Math.random() * 2 - 1) * WXB.z;
    y = edge ? (c.vy < 0 ? y1 - Math.random() * 2 : y0 + Math.random() * 2) : y0 + Math.random() * (y1 - y0);
  } while (insideBldg(x, y, z) && ++k < 30);
  pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
}
const wxGroup = new THREE.Group(); scene.add(wxGroup);
let wxLayers = [], wxT = 0;
function setWeather(key) {
  for (const l of wxLayers) { wxGroup.remove(l.pts); l.pts.geometry.dispose(); l.pts.material.dispose(); }
  wxLayers = (WEATHER[key] || []).map(c => {
    const pos = new Float32Array(c.n * 3), ph = new Float32Array(c.n);
    for (let i = 0; i < c.n; i++) { wxSpawn(pos, i, c, false); ph[i] = Math.random() * Math.PI * 2; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: c.color, size: c.size, map: dotTex, transparent: true, opacity: c.opacity, depthWrite: false, blending: c.add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    pts.frustumCulled = false; wxGroup.add(pts);
    return { c, pts, pos, ph };
  });
}
function updateWeather(dt) {
  wxT += dt;
  for (const { c, pts, pos, ph } of wxLayers) {
    const y0 = c.y0 ?? WXB.y0, y1 = c.y1 ?? WXB.y1;
    for (let i = 0; i < c.n; i++) {
      const j = i * 3, p = ph[i];
      pos[j] += (c.drift + Math.sin(wxT * 1.1 + p) * c.sway) * dt;
      pos[j + 1] += c.vy * (0.7 + 0.6 * ((p * 7.3) % 1)) * dt;
      pos[j + 2] += Math.cos(wxT * 0.9 + p * 1.7) * c.sway * 0.6 * dt;
      const x = pos[j], y = pos[j + 1], z = pos[j + 2];
      if (y < y0 || y > y1 || insideBldg(x, y, z)) wxSpawn(pos, i, c, true);
      else if (Math.abs(x) > WXB.x || Math.abs(z) > WXB.z) wxSpawn(pos, i, c, false);
    }
    pts.geometry.attributes.position.needsUpdate = true;
  }
}

// 계절 장식: 겨울에는 지붕·벽 위에 쌓인 눈과 고드름, 봄에는 화분에 핀 꽃
const DECO = {};
{
  const g1 = floors['1F'], wh = 4.2;
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xd8ecff, roughness: 0.1, transparent: true, opacity: 0.85 });
  const win = new THREE.Group(); g1.add(win);
  const snow = (w, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), snowMat); m.position.set(x, y, z); win.add(m); };
  snow(W + 0.3, 0.4, 0, wh + 0.08, -D / 2); snow(0.4, D + 0.3, -W / 2, wh + 0.08, 0); snow(0.4, D + 0.3, W / 2, wh + 0.08, 0); // 벽 위
  for (let i = -1; i <= 1; i++) { snow(0.32, D, i * W / 3, wh + 0.17, 0); snow(W, 0.32, 0, wh + 0.17, i * D / 3); }         // 천창 골조 위
  for (let z = -D / 2 + 0.5; z < D / 2; z += 0.7) { // 오른쪽 벽 바깥 고드름
    const len = 0.35 + Math.random() * 0.55, m = new THREE.Mesh(new THREE.ConeGeometry(0.07, len, 6), iceMat);
    m.rotation.x = Math.PI; m.position.set(W / 2 + 0.12, wh - len / 2, z); win.add(m);
  }
  DECO.winter = win;
  const spr = new THREE.Group(); g1.add(spr);
  const petal = [0xffb3cf, 0xff8fb8, 0xfff0f5, 0xffe066].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  for (const [px, pz, top] of [[-4.2, 8.3, 1.4], [2.2, 8.3, 1.4], [-1.0, -1.2, 1.4]]) {
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2, r = 0.3 + Math.random() * 0.35;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.09 + Math.random() * 0.05, 8, 6), petal[k % 4]);
      m.position.set(px + Math.cos(a) * r, top + Math.random() * 0.6, pz + Math.sin(a) * r); spr.add(m);
    }
  }
  DECO.spring = spr;
}

// zone click → popup
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let downAt = null;
renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(zoneMeshes.filter(m => m.parent.visible))[0];
  if (hit) { const z = hit.object.userData.zone; document.getElementById('popupTitle').textContent = `${z.floor} · ${z.name}`; document.getElementById('popupBody').textContent = z.desc; document.getElementById('popup').hidden = false; }
});
document.getElementById('popupClose').onclick = () => document.getElementById('popup').hidden = true;

// ---------------------------------------------------------------- actors
function makeActor(ch) {
  const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 6, 14), new THREE.MeshStandardMaterial({ color: ch.color, roughness: 0.5, transparent: true }));
  body.position.y = 0.9; body.castShadow = true; inner.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe0c2, transparent: true }));
  head.position.y = 1.85; head.castShadow = true; inner.add(head);
  const el = document.createElement('div'); el.className = 'clabel'; el.innerHTML = `${ch.ic} ${ch.name} <span class="pb">⚠</span>`;
  const lo = new CSS2DObject(el); lo.position.y = 2.5; inner.add(lo);
  g.userData = { label: el, body, head, inner, ch, ghost: false, base: `${ch.ic} ${ch.name} <span class="pb">⚠</span>` };
  return g;
}
// when the actor's floor is hidden, show a translucent ghost at the visible floor's level
function updateGhost(a) {
  const u = a.actor.userData, onF = a.actor.position.y === FLOOR_Y['1F'] ? '1F' : 'B1';
  const hidden = !floors[onF].visible;
  a.actor.visible = true;
  if (hidden) { u.inner.position.y = FLOOR_Y[onF === '1F' ? 'B1' : '1F'] - FLOOR_Y[onF]; u.body.material.opacity = u.head.material.opacity = 0.3; u.body.castShadow = u.head.castShadow = false; }
  else { u.inner.position.y = 0; u.body.material.opacity = u.head.material.opacity = 1; u.body.castShadow = u.head.castShadow = true; }
  if (hidden !== u.ghost) { u.ghost = hidden; if (!a.done) u.label.innerHTML = hidden ? `${u.base} <span class="where">${onF}에 있음</span>` : u.base; }
}
function runScenario(key) {
  const ch = CHARS[key], s = state.season;
  const steps = ch.steps(s);
  const actor = makeActor(ch);
  actor.position.copy(zonePos('entry')); actor.position.z += 2.5;
  scene.add(actor);
  const a = { key, ch, steps, i: -1, actor, t: 0, from: actor.position.clone(), to: actor.position.clone(), hold: 0, done: false, log: [] };
  state.actors.push(a);
  renderScenario(a);
  nextStep(a);
  return a;
}
function nextStep(a) {
  a.i++;
  if (a.i >= a.steps.length) { finish(a); return; }
  const st = a.steps[a.i];
  const target = zonePos(st.z);
  const zf = zoneById[st.z].floor, cf = a.actor.position.y === FLOOR_Y['1F'] ? '1F' : 'B1';
  if (zf !== cf) { // elevator hop: teleport to other floor's elevator first
    const e = zonePos(zf === '1F' ? 'elev1' : 'elev0'); a.actor.position.copy(e);
  }
  a.from = a.actor.position.clone(); a.to = target.clone(); a.to.x += (Math.random() - 0.5) * 1.5; a.to.z += (Math.random() - 0.5) * 1.2;
  a.t = 0; a.hold = st.hold || 0.7; a.arrived = false;
  renderScenario(a);
}
function arrive(a) {
  const st = a.steps[a.i];
  if (st.fx) applyFx(a, st);
  renderScenario(a);
}
function applyFx(a, st) {
  const S = state.stats;
  if (st.fx === 'rest') { S.visit++; if (a.key === 'worker' && state.season === 'summer') { state.workerRests++; if (state.workerRests >= 2) badge('휴식 의무 이행 (2시간마다 20분)'); } }
  if (st.fx === 'check') S.check++;
  if (st.fx === 'donate') S.donate++;
  if (st.fx === 'stock') { state.shelf.push(...st.items); renderShelf(); badge('첫 나눔 → 선반 진열'); }
  if (st.fx === 'useShelf') {
    const idx = state.shelf.findIndex(x => st.need.includes(x));
    if (idx >= 0) { const item = state.shelf.splice(idx, 1)[0]; S.loop++; st.t += ` — 「${item}」 사용 (순환 +1)`; renderShelf(); badge('순환 1회 달성'); if (S.loop >= 3) badge('순환 3회 — 운영비 절감 효과'); }
    else st.t += ' — 선반이 비어 있어 비치 물품으로 대체 (나눔 시민을 먼저 배치하면 순환)';
  }
  renderStats();
}
function finish(a) {
  a.done = true; a.actor.userData.label.innerHTML = `${a.ch.ic} ${a.ch.name} <span class="ok">✓</span>`; updateGhost(a);
  renderScenario(a);
  setTimeout(() => { scene.remove(a.actor); state.actors = state.actors.filter(x => x !== a); document.querySelector(`.card[data-key="${a.key}"]`)?.classList.remove('busy'); }, 2500);
}

// ---------------------------------------------------------------- UI
const $ = id => document.getElementById(id);
function renderStats() { $('sVisit').textContent = state.stats.visit; $('sCheck').textContent = state.stats.check; $('sDonate').textContent = state.stats.donate; $('sLoop').textContent = state.stats.loop; }
function renderShelf() { const el = $('shelfItems'); el.innerHTML = state.shelf.length ? state.shelf.map(x => `<span>${x}</span>`).join('') : '<span class="empty">아직 비어 있어요. 나눔 시민을 배치해 보세요.</span>'; }
function badge(t) { if (state.badges.has(t)) return; state.badges.add(t); $('badgeList').innerHTML = [...state.badges].map(b => `<span>🏅 ${b}</span>`).join(''); }
function renderScenario(a) {
  const cur = state.actors.at(-1); if (a !== cur && !a.done) return;
  const li = a.steps.map((st, i) => `<li class="${i < a.i || a.done ? 'done' : i === a.i ? 'now' : ''}"><i></i><span>${st.t}</span></li>`).join('');
  $('scenarioBody').innerHTML = `<h4>${a.ch.ic} ${a.ch.name}</h4><div class="problem">⚠ ${a.ch.problem(state.season)}</div><ol>${li}</ol>${a.done ? `<div class="result">✓ ${a.ch.result}</div>` : ''}`;
}
function renderDeck() {
  const allowed = SEASONS[state.season].chars;
  $('deck').innerHTML = Object.entries(CHARS).map(([k, c]) => `<button class="card" data-key="${k}" ${allowed.includes(k) ? '' : 'disabled title="이 계절에는 등장하지 않아요"'}><div class="ic">${c.ic}</div><b>${c.name}</b><small>${c.sub}</small><span class="tag">${c.tag}</span></button>`).join('');
  $('deck').querySelectorAll('.card').forEach(b => b.onclick = () => { if (b.classList.contains('busy')) return; b.classList.add('busy'); runScenario(b.dataset.key); });
}
// 일교차 순환: 아침(쌀쌀·뿌연 푸른빛·낮은 해) ↔ 낮(따뜻한 금빛·높은 해). 체감온도 숫자와 막대도 함께 움직인다
let cycleT = 0, cycleText = '', cycleLast = performance.now();
const _ca = new THREE.Color(), _cb = new THREE.Color();
function updateCycle(dt) {
  const c = SEASONS[state.season].cycle; if (!c) return;
  const nowMs = performance.now(); cycleT += Math.min((nowMs - cycleLast) / 1000, 0.5) * state.speed; cycleLast = nowMs; // 화면 속도와 무관하게 실제 시간 기준
  const k = (1 - Math.cos(cycleT / c.period * Math.PI * 2)) / 2; // 0=아침, 1=낮
  const mix = (p, q) => _ca.set(p).lerp(_cb.set(q), k);
  scene.background.copy(mix(c.a.bg, c.b.bg)); $('stage').style.background = '#' + scene.background.getHexString();
  scene.fog.color.copy(mix(c.a.fog, c.b.fog)); scene.fog.density = c.a.fogD + (c.b.fogD - c.a.fogD) * k;
  sun.color.copy(mix(c.a.light, c.b.light)); hemi.color.copy(sun.color);
  sun.intensity = c.a.sunI + (c.b.sunI - c.a.sunI) * k; hemi.intensity = c.a.hemiI + (c.b.hemiI - c.a.hemiI) * k;
  sun.position.set(...c.a.sun.map((v, i) => v + (c.b.sun[i] - v) * k));
  const t = Math.round(c.a.t + (c.b.t - c.a.t) * k), now = k < 0.5 ? c.a : c.b;
  const txt = `${t}℃|${now.icon} 지금은 ${now.name}|${(k * 100).toFixed(0)}`;
  if (txt !== cycleText) {
    cycleText = txt; $('temp').textContent = `${t}℃`;
    $('cycle').innerHTML = `<div class="cyc-now">${now.icon} 지금은 ${now.name}</div><div class="cyc-bar"><span>${c.a.name} ${c.a.t}℃</span><i><b style="left:${(k * 100).toFixed(0)}%"></b></i><span>${c.b.name} ${c.b.t}℃</span></div>`;
  }
}
function applySeason(key) {
  state.season = key; const s = SEASONS[key];
  $('temp').textContent = s.temp; $('alert').textContent = s.alert; $('kitList').innerHTML = s.kit.map(k => `<span>${k}</span>`).join('');
  scene.background = new THREE.Color(s.bg); $('stage').style.background = '#' + scene.background.getHexString();
  scene.fog = new THREE.FogExp2(s.fog, s.fogD);
  sun.color.set(s.light); sun.intensity = s.sunI; hemi.color.set(s.light); hemi.intensity = s.hemiI;
  $('weatherFx').className = 'fx-' + key; $('board').className = 's-' + key;
  if (deskSign) deskSign.textContent = `체감온도 ${s.temp} · ${s.short}`;
  for (const [k, g] of Object.entries(DECO)) g.visible = k === key;
  sun.position.set(18, 40, 12); $('cycle').hidden = !s.cycle; cycleT = 0; cycleText = '';
  setWeather(key);
  document.querySelectorAll('#seasons button').forEach(b => b.classList.toggle('on', b.dataset.season === key));
  renderDeck();
}
function applyFloor(v) {
  state.floorView = v;
  floors['1F'].visible = v !== 'B1'; floors['B1'].visible = v !== '1F';
  document.querySelectorAll('#floors button').forEach(b => b.classList.toggle('on', b.dataset.floor === v));
  const tgt = v === 'B1' ? 0 : v === '1F' ? FLOOR_Y['1F'] : 5; controls.target.y = tgt;
  if (v === 'B1') { camera.position.set(20, 18, 26); } else if (v === '1F') { camera.position.set(20, 25, 27); } else camera.position.set(24, 19, 27);
}
document.querySelectorAll('#seasons button').forEach(b => b.onclick = () => applySeason(b.dataset.season));
document.querySelectorAll('#floors button').forEach(b => b.onclick = () => applyFloor(b.dataset.floor));
document.querySelectorAll('#speed button').forEach(b => b.onclick = () => { state.speed = +b.dataset.speed; document.querySelectorAll('#speed button').forEach(x => x.classList.toggle('on', x === b)); });
window.sim = state;

// ---------------------------------------------------------------- loop
function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h); labelRenderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); new ResizeObserver(resize).observe(stage); resize();
const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05) * state.speed;
  for (const a of state.actors) {
    if (a.done) continue;
    updateGhost(a);
    if (!a.arrived) {
      const dist = a.from.distanceTo(a.to); a.t += dt * 4.5 / Math.max(dist, 1);
      const k = Math.min(1, a.t), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      a.actor.position.lerpVectors(a.from, a.to, e);
      a.actor.userData.body.position.y = 0.9 + Math.abs(Math.sin(a.t * dist * 2.2)) * 0.12;
      if (k >= 1) { a.arrived = true; a.t = 0; arrive(a); }
    } else { a.t += dt; if (a.t >= a.hold) nextStep(a); }
  }
  updateWeather(dt); updateCycle(dt);
  controls.update(); renderer.render(scene, camera); labelRenderer.render(scene, camera);
  requestAnimationFrame(tick);
}
applySeason('summer'); applyFloor('all'); renderStats(); renderShelf(); tick();
