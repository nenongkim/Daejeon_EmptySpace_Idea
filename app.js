import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/CSS2DRenderer.js';
import * as F from './furnish.js?v=20261226';
import { rectOf } from './orient.js?v=20261227b';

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
  { id: 'shelf',   floor: '1F', kind: 'ci', name: '나눔 선반',         x: 4.5,  z: 2.5,  w: 8,   d: 5,  desc: '검수·세척을 통과한 나눔 물품. 우비, 담요, 보조배터리 등을 쉼터 이용자가 자유롭게 쓰고, 빌린 물품은 다시 선반으로 돌아온다.' },
  { id: 'desk',    floor: '1F', kind: 'gy', name: '안내 데스크',       x: -7,   z: 7,    w: 6,   d: 2.5,desc: '체감온도와 특보 안내판. 출입 등록 없이 이용한다. 운영 시간은 쉼터 평일 07:00~19:00, 안심소 평일 10:00~20:00이며(19시 이후 1층은 안심 만남존만 연다), 주말은 지하 1층만 사전 예약제로 연다.' },
  { id: 'elev1',   floor: '1F', kind: 'gy', name: '엘리베이터·계단',   x: 7,    z: 7,    w: 5,   d: 2.5,desc: '지하 1층 안심소로 이동한다.' },
  { id: 'entry',   floor: '1F', kind: 'en', name: '주출입구',          x: -1,   z: 8.6,  w: 4,   d: 0.6,desc: '건물 앞 쉼터 안내판. 출입 절차 없이 바로 들어온다.' },
  // B1
  { id: 'elev0',   floor: 'B1', kind: 'gy', name: '엘리베이터·계단',   x: -7.5, z: -6.5, w: 5,   d: 3,  desc: '1층 아트리움과 연결된다.' },
  { id: 'recv',    floor: 'B1', kind: 'tr', name: '접수·대기',         x: 2.5,  z: -6.5, w: 13,  d: 3,  desc: '검수 예약 확인과 나눔 물품 접수 창구. 순환 구조의 출발점.' },
  { id: 'check',   floor: 'B1', kind: 'tr', name: '전자기기 검수대',   x: -4.5, z: -1.5, w: 11,  d: 5.5,desc: '작동, 배터리 성능, 계정 잠금 해제 확인. 휴대폰은 IMEI로 분실·도난 여부까지 조회한다. 검수 확인서를 발급한다. 대학생 서포터즈가 운영한다. 확인서는 검수 시점의 상태만 기록하며 거래를 보증하지 않는다.' },
  { id: 'locker',  floor: 'B1', kind: 'tr', name: '맡김 거래 보관함',  x: 5.5,  z: -1.5, w: 7,   d: 5.5,desc: '판매자가 맡기고 구매자가 찾아가는 잠금 보관함. 접수할 때 상태를 사진으로 기록하고, 보관 기한은 7일이다.' },
  { id: 'wash',    floor: 'B1', kind: 'ci', name: '나눔 물품 세척·정비', x: -4.5, z: 4.5, w: 11, d: 5,  desc: '세척, 작동 점검, 전기제품 안전 점검. 통과한 물품은 1층 나눔 선반으로 간다. 음식류는 받지 않는다.' },
  { id: 'store',   floor: 'B1', kind: 'gy', name: '키트·비품 창고',    x: 5.5,  z: 4.5,  w: 7,   d: 5,  desc: '계절 키트 재고와 나눔 물품 보관.' },
];

const SEASONS = {
  // bg: 하늘색, fog/fogD: 안개(꽃가루 뿌연 공기·한파 냉기), sunI/hemiI: 빛 세기, short: 안내 데스크 표지판 문구
  spring: { label: '봄',  temp: '18℃', alert: '꽃가루 농도 매우 높음 · 미세먼지 나쁨', short: '꽃가루 매우 높음', bg: 0xe6eadc, fog: 0xe6e8d2, fogD: 0.0025, light: 0xfff8e6, sunI: 2.2, hemiI: 1.1, kit: ['KF94 마스크', '물티슈', '손수건'], chars: ['worker', 'rider', 'buyer', 'seller', 'donor'] },
  summer: { label: '여름', temp: '34℃', alert: '폭염경보 · 체감온도 33℃ 이상, 2시간마다 20분 휴식 의무', short: '폭염경보', bg: 0x6fbcff, fog: 0xd6ecff, fogD: 0.003, light: 0xfffbea, sunI: 3.6, hemiI: 1.25, kit: ['쿨링팩', '쿨토시', '넥쿨러', '얼음물', '이온음료', '포도당 캔디', '선크림'], chars: ['worker', 'rider', 'buyer', 'seller', 'donor', 'elder'] },
  // cycle: 배경이 아침(a)↔낮(b)을 period초마다 오가며 일교차를 보여준다
  autumn: { label: '가을', temp: '3~19℃', alert: '일교차 16℃ · 오후 강한 비', short: '일교차 16℃', bg: 0xe8dfcf, fog: 0xe8dfcf, fogD: 0.003, light: 0xffeed6, sunI: 2.2, hemiI: 1.1,
    cycle: { period: 16,
      a: { name: '아침', icon: '🌫️', t: 3,  bg: 0xc0cad4, fog: 0xd8dee6, fogD: 0.006, light: 0xdbe3f4, sunI: 1.4, hemiI: 0.95, sun: [-30, 10, 10] },
      b: { name: '낮',   icon: '☀️', t: 19, bg: 0xecdcc0, fog: 0xeee3d0, fogD: 0.0025, light: 0xffe9c8, sunI: 2.4, hemiI: 1.15, sun: [18, 40, 12] } },
    kit: ['우비', '얇은 담요', '따뜻한 차'], chars: ['worker', 'rider', 'buyer', 'seller', 'donor'] },
  winter: { label: '겨울', temp: '-8℃', alert: '한파경보 · 한랭질환 주의', short: '한파경보', bg: 0xaebdd2, fog: 0xe2eaf5, fogD: 0.017, light: 0xcfe0ff, sunI: 1.3, hemiI: 1.0, kit: ['핫팩', '넥워머', '장갑', '따뜻한 음료'], chars: ['worker', 'rider', 'buyer', 'seller', 'donor', 'elder'] },
};
// 건물 바깥 날씨 입자. 실내에는 들어오지 않는다(쉼터 안은 깨끗하고 쾌적하다는 대비).
// n: 개수, vy: 오르내리는 속도(+ 상승, - 하강), sway: 흔들림, drift: 바람, add: 빛나는 효과
const WEATHER = {
  spring: [ { n: 650,  color: 0xd99a00, size: 0.24, opacity: 0.45, vy: -0.12, sway: 0.7, drift: 0.5 },           // 꽃가루
            { n: 180,  color: 0xb8a000, size: 0.45, opacity: 0.22, vy: 0.08,  sway: 0.9, drift: 0.4 },           // 떠다니는 꽃가루 뭉치
            { n: 160,  color: 0xff8fb8, size: 0.5,  opacity: 0.8,  vy: -0.7,  sway: 1.3, drift: 0.8 },           // 꽃잎
            { n: 350,  color: 0x8c8270, size: 0.2,  opacity: 0.28, vy: 0.02,  sway: 0.4, drift: 0.3 } ],         // 미세먼지
  summer: [ { n: 380,  color: 0xffcf5a, size: 0.6,  opacity: 0.16, vy: 0.9,   sway: 0.4, drift: 0, add: true, y0: 4, y1: 18 },  // 강한 햇빛에 반짝이는 열기
            { n: 60,   color: 0xffd36b, size: 0.35, opacity: 0.5,  vy: 0.5,   sway: 0.3, drift: 0, add: true, y0: 6, y1: 20 } ], // 반짝이는 열기
  autumn: [ { n: 110,  color: 0xd9822b, size: 0.42, opacity: 0.85, vy: -0.9,  sway: 1.4, drift: 0.6 },
            { n: 70,   color: 0xb5451b, size: 0.38, opacity: 0.85, vy: -1.0,  sway: 1.2, drift: 0.6 },
            { n: 900,  color: 0xa9bfd8, size: 0.16, opacity: 0.55, vy: -9,    sway: 0.05, drift: 0.9 },          // 오후 강한 비
            { n: 300,  color: 0xc4d6ea, size: 0.22, opacity: 0.35, vy: -7,    sway: 0.05, drift: 0.8 } ],
  winter: [ { n: 2200, color: 0xffffff, size: 0.32, opacity: 0.95, vy: -1.5,  sway: 0.5, drift: -0.4 },          // 눈
            { n: 500,  color: 0xffffff, size: 0.55, opacity: 0.9,  vy: -2.2,  sway: 0.7, drift: -0.6 } ],        // 큰 눈송이
};

// scenario steps: {z: zone id, t: text, fx: side effect}
const CHARS = {
  worker: { ic: '👷', name: '트램 공사 노동자', color: 0xff8a3d, speed: 1, tag: '쉼터', sub: s => s === 'winter' ? '한파 속 야간 작업, 쉴 실내가 없다' : s === 'autumn' ? '갑작스런 비, 젖은 채로 쉴 곳이 없다' : s === 'summer' ? '체감온도 34℃, 휴식 의무 20분인데 쉴 곳이 없다' : s === 'spring' ? '꽃가루·미세먼지 속 장시간 옥외 작업, 마스크 갈아 낄 곳이 없다' : '공사장 근처에 쉴 곳이 없다',
    problem: s => s === 'winter' ? '한파 속 야간 작업. 손이 얼고 쉴 실내가 없다.' : s === 'autumn' ? '갑작스런 비. 젖은 채로 쉴 곳이 없다.' : s === 'spring' ? '꽃가루 농도 매우 높음, 미세먼지 나쁨. 종일 바깥에서 일하는데 마스크를 갈아 끼우고 숨 돌릴 실내가 없다.' : '체감온도 34℃. 2시간마다 20분 휴식이 의무지만 공사장에 쉴 그늘이 없다.',
    steps: s => [
      { z: 'entry', t: '건물 앞 쉼터 안내판을 보고 들어온다 (출입 등록 없음)' },
      { z: 'desk',  t: '안내판에서 체감온도와 특보를 확인한다' },
      { z: 'kit',   t: s === 'winter' ? '계절 키트: 핫팩·넥워머를 받는다' : s === 'autumn' ? '계절 키트: 우비·따뜻한 차를 받는다' : s === 'spring' ? '계절 키트: KF94 마스크·물티슈를 받아 마스크를 갈아 낀다' : '계절 키트: 쿨링팩·이온음료를 받는다', fx: 'kit' },
      { z: 'aid',   t: s === 'spring' ? '정수기 물로 목을 축이고 물티슈로 먼지를 닦아 낸다' : '온열·한랭 증상 체크표로 상태를 확인한다' },
      { z: 'rest',  t: s === 'spring' ? '깨끗한 실내 좌석에서 마스크를 벗고 20분 숨을 돌린다' : '냉난방 좌석에서 20분 휴식 — 휴식 의무 이행', fx: 'rest', hold: 2.2 },
      { z: 'entry', t: '현장으로 복귀한다' },
    ], result: s => s === 'spring' ? '마스크를 갈아 끼우고 숨 돌릴 깨끗한 실내가 생겼다.' : '법이 정한 휴식 20분을 보낼 장소가 생겼다.' },
  rider: { ic: '🛵', name: '배달 라이더', color: 0x35506b, accent: 0x3dd9c5, speed: 1.5, tag: '쉼터 + 순환', sub: '휴대폰 배터리 방전, 갑작스런 비',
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
  buyer: { ic: '💻', name: '중고 구매자', color: 0x7a4bc4, speed: 1, tag: '안심소', sub: '노트북 직거래, 고장·계정 잠금 의심',
    problem: () => '중고 노트북 직거래. 작동 여부와 계정 잠금 여부를 현장에서 확인할 방법이 없다.',
    steps: () => [
      { z: 'entry', t: '판매자와 안심소에서 만나기로 한다' },
      { z: 'elev1', t: '지하 1층으로 내려간다' },
      { z: 'recv',  t: '접수 창구에서 검수 예약을 확인한다' },
      { z: 'check', t: '검수대: 작동·배터리·계정 잠금 확인 → 검수 확인서 발급', fx: 'check', hold: 1.8 },
      { z: 'elev0', t: '1층으로 올라간다' },
      { z: 'meet',  t: '안심 만남존에서 운영 인력이 보는 가운데 거래 완료', hold: 1.2 },
    ], result: '검수 확인서가 있어 거래 뒤 분쟁이 줄어든다.' },
  seller: { ic: '📦', name: '중고 판매자', color: 0xe05a8a, speed: 0.85, tag: '안심소', sub: '시간이 안 맞아 못 만남',
    problem: () => '구매자와 시간이 맞지 않아 직거래가 계속 미뤄진다.',
    steps: () => [
      { z: 'entry', t: '물건을 들고 온다' },
      { z: 'elev1', t: '지하 1층으로 내려간다' },
      { z: 'recv',  t: '맡김 거래를 접수한다' },
      { z: 'check', t: '간단 검수 후 확인서를 붙인다', fx: 'check' },
      { z: 'locker',t: '잠금 보관함에 맡긴다 — 구매자가 나중에 찾아간다', hold: 1.4, drop: 'box' },
      { z: 'elev0', t: '돌아간다' },
    ], result: '만나지 않아도 안전하게 거래가 이어진다.' },
  donor: { ic: '🎁', name: '나눔 시민', color: 0xffc83d, speed: 1, tag: '순환', sub: '쓰던 선풍기·우비·담요, 버리기 아깝다',
    problem: () => '멀쩡한 선풍기와 우비, 담요. 받을 사람을 못 찾으면 버려진다.',
    steps: s => [
      { z: 'entry', t: '나눔 물품을 들고 온다' },
      { z: 'elev1', t: '지하 1층으로 내려간다' },
      { z: 'recv',  t: '나눔 접수 창구에 맡긴다', fx: 'donate', drop: 'bag' },
      { z: 'wash',  t: '세척·작동 점검·전기제품 안전 점검', hold: 1.8 },
      { z: 'elev0', t: '물품이 1층으로 올라간다' },
      { z: 'shelf', t: '나눔 선반에 진열 — 쉼터 비품이 된다', fx: 'stock', items: s === 'summer' ? ['선풍기', '우비', '수건'] : s === 'winter' ? ['담요', '장갑', '우비'] : ['우비', '담요', '보조배터리'] },
    ], result: '버려질 물건이 쉼터 비품으로 순환한다.' },
  elder: { ic: '👵', name: '더위·추위 취약 노인', color: 0xb8b8ff, speed: 0.6, scale: 0.85, lean: 0.12, tag: '쉼터', sub: s => s === 'winter' ? '손발이 차고 어지러움, 장 보러 나왔다가 탈진' : '어지러움, 장 보러 나왔다가 탈진',
    problem: s => s === 'winter' ? '한파 속 외출. 손발이 차갑고 어지럽다.' : '폭염 속 외출. 어지럽고 땀이 멈췄다.',
    steps: s => [
      { z: 'entry', t: '지나가다 쉼터 안내판을 보고 들어온다' },
      { z: 'rest',  t: '좌석에 앉아 쉰다', fx: 'rest' },
      { z: 'aid',   t: s === 'winter' ? '따뜻한 음료 · 증상 체크' : '얼음물 · 온열질환 증상 체크' },
      { z: 'shelf', t: '나눔 선반에서 담요나 수건을 빌린다', fx: 'useShelf', need: ['담요', '수건'], back: true },
      { z: 'aid',   t: '증상이 이어지면 서구보건소·119로 연계한다', hold: 1.2 },
    ], result: '위험 신호를 빨리 잡고 보건소로 연결한다.' },
};

// ---------------------------------------------------------------- state
// shelf: 선반 위 물품 {name, id}. reused: 한 번이라도 다시 쓰인 물품 id (재사용 비율의 분자, 같은 물품을 여러 번 빌려도 1로 센다)
// history: 끝난 시나리오 (패널에서 다시 볼 수 있게 최근 4개 보관), focus: 패널에 보여 줄 시나리오
const state = { speed: 1, season: 'summer', floorView: 'all', shelf: [], itemSeq: 0, reused: new Set(), stats: { visit: 0, check: 0, donate: 0, loop: 0, kit: 0, stocked: 0 }, badges: new Set(), workerRests: 0, actors: [], history: [], focus: null };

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

const floors = {};
const zoneMeshes = [];
function buildFloor(name) {
  const g = new THREE.Group();
  g.position.y = FLOOR_Y[name];
  const wh = name === '1F' ? 4.2 : 2.8;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.4, D + 0.6), new THREE.MeshStandardMaterial({ color: name === '1F' ? 0xe6e2da : 0xd9dde3, roughness: 0.95 }));
  slab.position.y = -0.2; slab.receiveShadow = true; g.add(slab);
  // tile pattern
  const grid = new THREE.GridHelper(W, W / 2, 0xcfcac0, 0xd8d3ca); grid.position.y = 0.005; grid.scale.z = D / W; g.add(grid);
  // walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xcfd6e2, transparent: true, opacity: 0.28, roughness: 0.3 });
  const mkWall = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, wh, d), wallMat); m.position.set(x, wh / 2, z); g.add(m); };
  mkWall(W, 0.15, 0, -D / 2); mkWall(0.15, D, -W / 2, 0); mkWall(0.15, D, W / 2, 0);
  if (name === 'B1') { mkWall(W, 0.15, 0, D / 2); for (let i = -4; i <= 4; i++) F.box(g, 0.1, wh, 0.2, F.P.steel, i * W / 9, wh / 2, D / 2); }
  // floor tag
  const tag = document.createElement('div'); tag.className = 'zlabel ftitle'; tag.style.fontSize = '13px'; tag.style.background = name === '1F' ? '#2457C5' : '#0E8A6B';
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
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(z.w - 0.3, z.d - 0.3)), new THREE.LineBasicMaterial({ color: COLORS[z.kind] })); edge.rotation.x = -Math.PI / 2; edge.position.set(z.x, 0.04, z.z); g.add(edge);
  FURNISH[z.id]?.(g, z);
  const l = document.createElement('div'); l.className = 'zlabel'; l.textContent = z.name;
  const lo = new CSS2DObject(l); lo.position.set(z.x, 2.3, z.z); g.add(lo); z.label = l; z.mesh = rug;
}
const zoneById = Object.fromEntries(ZONES.map(z => [z.id, z]));
const zonePos = id => { const z = zoneById[id]; return new THREE.Vector3(z.x, FLOOR_Y[z.floor], z.z); };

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
  const r = rectOf(renderer.domElement); // 휴대폰에서 화면을 돌렸을 때도 앱 좌표 기준
  const mw = mainWidth(r.width); if (e.clientX - r.left > mw) return; // 1인칭 영역 클릭은 무시
  ptr.set(((e.clientX - r.left) / mw) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(zoneMeshes.filter(m => m.parent.visible))[0];
  if (hit) { const z = hit.object.userData.zone; document.getElementById('popupTitle').textContent = `${z.floor} · ${z.name}`; document.getElementById('popupBody').textContent = z.desc; document.getElementById('popup').hidden = false; }
});
document.getElementById('popupClose').onclick = () => document.getElementById('popup').hidden = true;

// ---------------------------------------------------------------- actors
// --- character looks ---------------------------------------------------------
// Each character = capsule body + head, plus a few primitive props that read from the
// high overview camera: something on the head, one big carried item, and body size/gait.
// Local +z is the direction the character faces. `op` = base opacity (ghost mode scales it).
function part(parent, geo, color, x, y, z, { op = 1, rx = 0, ry = 0, rz = 0, rough = 0.55 } = {}) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough, transparent: true, opacity: op }));
  m.material.userData.op = op; m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = op === 1; parent.add(m); return m;
}
const halfSphere = r => new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const CYL = (rt, rb, h, n = 20) => new THREE.CylinderGeometry(rt, rb, h, n);
const pompom = (p, color, y) => part(p, new THREE.SphereGeometry(0.09, 10, 8), color, 0, y, 0);
const LOOKS = {
  worker(r, s) { // 노란 안전모 + 주황 조끼의 형광 반사띠 2줄 (겨울엔 넥워머)
    part(r, halfSphere(0.37), 0xffc400, 0, 1.93, 0, { rough: 0.35 });
    part(r, CYL(0.47, 0.47, 0.04, 24), 0xffc400, 0, 1.94, 0, { rough: 0.35 });
    part(r, BOX(0.08, 0.06, 0.72), 0xffc400, 0, 2.26, 0, { rough: 0.35 });
    for (const y of [1.05, 1.3]) part(r, CYL(0.435, 0.435, 0.07), 0xdfff3a, 0, y, 0, { rough: 0.2 });
    if (s === 'winter') part(r, CYL(0.3, 0.37, 0.16), 0x2b3a55, 0, 1.6, 0);
  },
  rider(r, s) { // 흰 오토바이 헬멧 + 검은 바이저 + 등에 민트색 배달통 (가을·겨울엔 노란 우비)
    part(r, new THREE.SphereGeometry(0.42, 18, 14), 0xf4f4f4, 0, 1.88, -0.02, { rough: 0.25 });
    part(r, BOX(0.5, 0.17, 0.12), 0x15181f, 0, 1.86, 0.36, { rough: 0.1 });
    const box = new THREE.Group(); box.position.set(0, 1.25, -0.66); r.add(box);
    part(box, BOX(0.72, 0.62, 0.52), 0x3dd9c5, 0, 0, 0, { rough: 0.4 });
    part(box, BOX(0.74, 0.07, 0.54), 0xffffff, 0, 0.3, 0);
    part(box, BOX(0.3, 0.12, 0.02), 0x15181f, 0, 0.05, -0.27);
    if (s === 'autumn' || s === 'winter') part(r, CYL(0.48, 0.58, 1.15), 0xffe14d, 0, 0.95, 0, { op: 0.55 });
  },
  buyer(r) { // 보라 야구모자(챙 앞) + 손에 휴대폰 + 크로스백
    part(r, halfSphere(0.36), 0x4b2390, 0, 1.9, 0);
    part(r, BOX(0.36, 0.03, 0.28), 0x4b2390, 0, 1.93, 0.4);
    part(r, BOX(0.14, 0.24, 0.02), 0x15181f, 0.22, 1.38, 0.47, { rx: -0.6, rough: 0.2 });
    part(r, BOX(0.1, 0.24, 0.1), 0xffe0c2, 0.22, 1.22, 0.42, { rx: -0.9 }); // 손목
    part(r, new THREE.TorusGeometry(0.47, 0.025, 6, 28), 0x3a2a20, 0, 1.15, 0, { rx: Math.PI / 2, rz: 0.55 });
    part(r, BOX(0.14, 0.26, 0.32), 0x5a3d2b, -0.46, 0.85, 0.05);
  },
  seller(r) { // 짧은 머리 + 두 팔로 품에 안은 택배 상자 (보관함에 맡기면 빈손)
    part(r, halfSphere(0.355), 0x2b211b, 0, 1.88, -0.01);
    const box = new THREE.Group(); box.name = 'box'; r.add(box);
    part(box, BOX(0.66, 0.5, 0.46), 0xc69a5b, 0, 1.15, 0.6, { rough: 0.9 });
    part(box, BOX(0.11, 0.02, 0.47), 0xeadcae, 0, 1.41, 0.6);
    for (const x of [-0.36, 0.36]) part(box, CYL(0.08, 0.08, 0.5, 10), 0xe05a8a, x, 1.2, 0.32, { rx: Math.PI / 2 });
  },
  donor(r, s) { // 빨간 비니 + 옆구리에 종이 쇼핑백 (담요·우산이 삐죽, 접수 창구에서 내려놓음)
    part(r, halfSphere(0.37), 0xd9534f, 0, 1.9, 0, { rough: 0.9 });
    part(r, CYL(0.37, 0.37, 0.1), 0xb8403c, 0, 1.92, 0, { rough: 0.9 });
    pompom(r, 0xffffff, 2.3);
    const bag = new THREE.Group(); bag.name = 'bag'; r.add(bag);
    part(bag, BOX(0.24, 0.55, 0.48), 0xd8b47a, 0.62, 0.8, 0, { rough: 0.9 });
    part(bag, new THREE.TorusGeometry(0.13, 0.02, 6, 16, Math.PI), 0x8a6a3a, 0.62, 1.07, 0, { ry: Math.PI / 2 });
    part(bag, BOX(0.18, 0.2, 0.2), s === 'winter' ? 0xa9c3ff : 0x4f7fd9, 0.62, 1.12, 0.1, { rough: 0.9 });
    part(bag, CYL(0.025, 0.025, 0.55, 8), 0xd94b5f, 0.62, 1.2, -0.12, { rz: 0.15 });
  },
  elder(r, s) { // 작은 키 + 흰 머리 + 밀짚모자(겨울엔 털모자) + 지팡이
    part(r, halfSphere(0.355), 0xeeeeee, 0, 1.87, -0.02);
    if (s === 'winter') {
      part(r, halfSphere(0.38), 0x8b2f3c, 0, 1.92, 0, { rough: 0.95 });
      part(r, CYL(0.38, 0.38, 0.12), 0x6e2430, 0, 1.94, 0, { rough: 0.95 });
      pompom(r, 0xf3e6d0, 2.32);
    } else {
      part(r, CYL(0.62, 0.62, 0.03, 28), 0xe8cf8a, 0, 2.02, 0, { rough: 0.9 });
      part(r, CYL(0.3, 0.33, 0.24, 20), 0xe8cf8a, 0, 2.14, 0, { rough: 0.9 });
      part(r, CYL(0.335, 0.335, 0.06, 20), 0x8b5a2b, 0, 2.06, 0);
    }
    part(r, CYL(0.03, 0.03, 1.05, 8), 0x6b4423, 0.52, 0.52, 0.3);
    part(r, BOX(0.22, 0.05, 0.05), 0x6b4423, 0.45, 1.04, 0.3);
  },
};
function makeActor(ch, key, season) {
  const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
  const rig = new THREE.Group(); inner.add(rig); // bobs and leans; label stays steady on `inner`
  rig.scale.setScalar(ch.scale || 1); rig.rotation.x = ch.lean || 0;
  const body = part(rig, new THREE.CapsuleGeometry(0.42, 0.9, 6, 14), ch.color, 0, 0.9, 0, { rough: 0.5 });
  const head = part(rig, new THREE.SphereGeometry(0.34, 16, 12), 0xffe0c2, 0, 1.85, 0);
  LOOKS[key]?.(rig, season);
  const tag = `#${(ch.accent ?? ch.color).toString(16).padStart(6, '0')}`;
  const el = document.createElement('div'); el.className = 'clabel'; el.style.borderColor = tag; el.style.boxShadow = `inset 3px 0 0 ${tag}`;
  el.innerHTML = `${ch.ic} ${ch.name} <span class="pb">⚠</span>`;
  const lo = new CSS2DObject(el); lo.position.y = 2.5 * (ch.scale || 1) + 0.1; inner.add(lo);
  g.userData = { label: el, body, head, inner, rig, ch, ghost: false, base: `${ch.ic} ${ch.name} <span class="pb">⚠</span>` };
  return g;
}
// when the actor's floor is hidden, show a translucent ghost at the visible floor's level
function updateGhost(a) {
  const u = a.actor.userData, onF = a.actor.position.y === FLOOR_Y['1F'] ? '1F' : 'B1';
  const hidden = !floors[onF].visible;
  a.actor.visible = true;
  u.inner.position.y = hidden ? FLOOR_Y[onF === '1F' ? 'B1' : '1F'] - FLOOR_Y[onF] : 0;
  u.inner.traverse(m => { if (m.isMesh) { const op = m.material.userData.op ?? 1; m.material.opacity = op * (hidden ? 0.3 : 1); m.castShadow = !hidden && op === 1; } });
  if (hidden !== u.ghost) { u.ghost = hidden; if (!a.done) u.label.innerHTML = hidden ? `${u.base} <span class="where">${onF}에 있음</span>` : u.base; }
}
function runScenario(key) {
  const ch = CHARS[key], s = state.season;
  const steps = ch.steps(s);
  const actor = makeActor(ch, key, s);
  actor.position.copy(zonePos('entry')); actor.position.z += 2.5;
  scene.add(actor);
  const a = { key, ch, season: s, steps, i: -1, actor, t: 0, from: actor.position.clone(), to: actor.position.clone(), hold: 0, done: false, log: [] };
  state.actors.push(a); state.focus = a; // 새로 배치한 캐릭터를 패널에 보여 준다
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
  a.actor.userData.rig.position.y = 0;
  if (st.drop) { const prop = a.actor.userData.rig.getObjectByName(st.drop); if (prop) prop.visible = false; } // 상자·쇼핑백을 내려놓는다
  if (st.fx) applyFx(a, st);
  renderScenario(a);
}
function applyFx(a, st) {
  const S = state.stats;
  if (st.fx === 'rest') { S.visit++; if (a.key === 'worker' && a.season === 'summer') { state.workerRests++; if (state.workerRests >= 2) badge('휴식 의무 이행 (2시간마다 20분)'); } }
  if (st.fx === 'check') S.check++;
  if (st.fx === 'donate') S.donate++;
  if (st.fx === 'kit') S.kit++;
  if (st.fx === 'stock') { state.shelf.push(...st.items.map(name => ({ name, id: ++state.itemSeq }))); S.stocked += st.items.length; renderShelf(); badge('첫 나눔 → 선반 진열'); }
  if (st.fx === 'useShelf') {
    // 필요한 물품 순서대로 찾는다 (선반에 놓인 순서가 아니라 시나리오가 말하는 물품을 먼저 가져간다)
    let idx = -1;
    for (const name of st.need) { idx = state.shelf.findIndex(x => x.name === name); if (idx >= 0) break; }
    if (idx >= 0) { const item = state.shelf.splice(idx, 1)[0]; S.loop++; state.reused.add(item.id); if (st.back) a.borrowed = item; st.t += ` — 「${item.name}」 ${st.back ? '대여' : '사용'} (순환 +1)`; renderShelf(); badge('순환 1회 달성'); if (S.loop >= 3) badge('순환 3회 — 운영비 절감 효과'); }
    else st.t += ' — 선반이 비어 있어 비치 물품으로 대체 (나눔 시민을 먼저 배치하면 순환)';
  }
  renderStats();
}
// scene.remove() alone leaves the CSS2D name tag in the DOM (three only cleans it up when the
// label object itself is removed), so take the tag out and free the meshes too.
function removeActor(a) {
  scene.remove(a.actor);
  a.actor.traverse(o => {
    if (o.isCSS2DObject) o.element.remove();
    if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); }
  });
}
function finish(a) {
  a.done = true; a.doneAt = performance.now(); setTimeout(renderHud, HUD_DONE_MS + 100); a.actor.userData.label.innerHTML = `${a.ch.ic} ${a.ch.name} <span class="ok">✓</span>`; updateGhost(a);
  if (a.borrowed) { state.shelf.push(a.borrowed); renderShelf(); a.note = ` 빌린 「${a.borrowed.name}」 반납 — 선반으로 돌아가 다음 이용자가 쓴다.`; }
  state.history.unshift(a); state.history.splice(4); // 끝난 뒤에도 패널에서 결과를 다시 볼 수 있다
  renderScenario(a);
  setTimeout(() => { if (a.cancelled) return; removeActor(a); state.actors = state.actors.filter(x => x !== a); document.querySelector(`.card[data-key="${a.key}"]`)?.classList.remove('busy'); renderScenario(); }, 2500);
}

// ---------------------------------------------------------------- UI
const $ = id => document.getElementById(id);
function renderStats() {
  const S = state.stats;
  $('sVisit').textContent = S.visit; $('sCheck').textContent = S.check; $('sDonate').textContent = S.donate; $('sKit').textContent = S.kit; $('sLoop').textContent = S.loop;
  $('hVisit').textContent = S.visit; $('hDonate').textContent = S.donate; $('hLoop').textContent = S.loop; // 휴대폰 HUD 미니 통계
  // 기획서 대표 지표: 나눔 물품의 쉼터 재사용 비율 = 한 번이라도 다시 쓰인 물품 수 / 선반에 올라간 물품 수 (최대 100%)
  const n = state.reused.size;
  $('reuse').textContent = S.stocked ? `재사용 비율 ${n}/${S.stocked} (${Math.round(n / S.stocked * 100)}%)` : '재사용 비율 —';
  $('reuse').title = '한 번이라도 쉼터 비품으로 다시 쓰인 물품 수 ÷ 선반에 진열된 물품 수. 같은 물품을 여러 번 빌려도 1개로 센다 (횟수는 순환 횟수에 쌓인다).';
}
function renderShelf() { const el = $('shelfItems'); el.innerHTML = state.shelf.length ? state.shelf.map(x => `<span>${x.name}</span>`).join('') : '<span class="empty">아직 비어 있어요. 나눔 시민을 배치해 보세요.</span>'; }
function badge(t) { if (state.badges.has(t)) return; state.badges.add(t); $('badgeList').innerHTML = [...state.badges].map(b => `<span>🏅 ${b}</span>`).join(''); }
const EMPTY_SCENARIO = '<p class="empty">아래 카드에서 이용자를 골라 배치하면 문제 상황과 해결 과정이 재생돼요.</p>';
// 패널에 보여 줄 시나리오: 1인칭 분할 중이면 지금 보고 있는 캐릭터, 아니면 사용자가 고른(또는 가장 최근) 캐릭터
function scenarioList() { return [...state.actors, ...state.history.filter(h => !state.actors.includes(h))]; }
function scenarioTarget() {
  if (state.split && fp.who) return fp.who;
  if (state.focus && scenarioList().includes(state.focus)) return state.focus;
  return state.actors.at(-1) || state.history[0];
}
// 휴대폰 HUD: 배치한 역할마다 지금 단계를 한 줄씩 쌓아 보여 준다 (끝난 역할은 ✓ 결과). 줄을 누르면 그 역할의 시나리오 시트가 열린다
const resultOf = a => typeof a.ch.result === 'function' ? a.ch.result(a.season) : a.ch.result; // 결과 문구는 계절에 따라 달라질 수 있다
const HUD_DONE_MS = 3000; // 끝난 역할의 ✓ 결과 줄은 이만큼만 보여 주고 지운다 (시트의 기록은 남는다)
function renderHud() {
  const list = scenarioList().filter(x => !x.done || performance.now() - x.doneAt < HUD_DONE_MS), el = $('hudStep');
  if (!list.length) { el.innerHTML = '<div class="row empty">아래 카드에서 이용자를 골라 배치해 보세요</div>'; return; }
  el.innerHTML = list.map((x, i) => `<div class="row${x.done ? ' fin' : ''}" data-i="${i}">${x.ch.ic} ${x.ch.name} · ${x.done ? '✓ ' + resultOf(x) : `${x.i + 1}/${x.steps.length} ${x.steps[Math.max(x.i, 0)].t}`}</div>`).join('');
  el.querySelectorAll('.row').forEach(r => r.onclick = e => { e.stopPropagation(); state.focus = list[+r.dataset.i]; renderScenario(); sheet(true); });
}
function renderScenario(a) {
  renderHud();
  const t = scenarioTarget();
  if (a && t && a !== t) return; // 다른 캐릭터의 진행은 지금 보는 패널과 무관
  if (!t) { $('scenarioBody').innerHTML = EMPTY_SCENARIO; return; }
  // 여러 캐릭터가 있으면 위에 이름표를 두고 눌러서 바꿔 본다 (끝난 캐릭터의 결과도 남는다)
  const list = scenarioList();
  const chips = list.length > 1 ? `<div class="who">${list.map((x, i) => `<button data-i="${i}" class="${x === t ? 'on' : ''}${x.done ? ' fin' : ''}">${x.ch.ic} ${x.ch.name}${x.done ? ' ✓' : ''}</button>`).join('')}</div>` : '';
  const li = t.steps.map((st, i) => `<li class="${i < t.i || t.done ? 'done' : i === t.i ? 'now' : ''}"><i></i><span>${st.t}</span></li>`).join('');
  $('scenarioBody').innerHTML = `${chips}<h4>${t.ch.ic} ${t.ch.name}</h4><div class="problem">⚠ ${t.ch.problem(t.season)}</div><ol>${li}</ol>${t.done ? `<div class="result">✓ ${resultOf(t)}${t.note || ''}</div>` : ''}`;
  $('scenarioBody').querySelectorAll('.who button').forEach(b => b.onclick = () => { state.focus = list[+b.dataset.i]; renderScenario(); });
}
function renderDeck() {
  const allowed = SEASONS[state.season].chars;
  $('deck').innerHTML = Object.entries(CHARS).map(([k, c]) => `<button class="card" data-key="${k}" ${allowed.includes(k) ? '' : 'disabled title="이 계절에는 등장하지 않아요"'}><div class="ic">${c.ic}</div><b>${c.name}</b><small>${typeof c.sub === 'function' ? c.sub(state.season) : c.sub}</small><span class="tag">${c.tag}</span></button>`).join('');
  // 계절을 바꿔 카드를 다시 그려도, 아직 화면에 있는 캐릭터의 카드는 진행 중(busy) 표시를 유지한다
  for (const a of state.actors) $('deck').querySelector(`.card[data-key="${a.key}"]`)?.classList.add('busy');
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
const SEASON_ICON = { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' };
function applySeason(key) {
  state.season = key; const s = SEASONS[key];
  $('temp').textContent = s.temp; $('alert').textContent = s.alert; $('kitList').innerHTML = s.kit.map(k => `<span>${k}</span>`).join('');
  $('hudWx').textContent = `${SEASON_ICON[key]} ${s.temp} · ${s.short}`; // 휴대폰 HUD 한 줄 상황판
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
// reset: clear stats, shelf, badges and send every actor away so a demo can start over
function resetSim() {
  for (const a of state.actors) { a.cancelled = true; removeActor(a); }
  state.actors = []; state.history = []; state.focus = null; fp.pick = null;
  state.shelf = []; state.reused.clear(); state.stats = { visit: 0, check: 0, donate: 0, loop: 0, kit: 0, stocked: 0 }; state.badges.clear(); state.workerRests = 0;
  renderStats(); renderShelf(); renderDeck();
  $('badgeList').innerHTML = '<span class="empty">없음</span>';
  renderScenario(); // 빈 안내문 (HUD 포함)
}
$('reset').onclick = resetSim;
// 휴대폰: 📋 자세히(또는 상황 한 줄)를 누르면 패널이 오른쪽 시트로 열리고, × 나 바깥을 누르면 닫힌다
const sheet = open => document.documentElement.classList.toggle('sheet', open);
$('hudMore').onclick = () => sheet(!document.documentElement.classList.contains('sheet'));
$('panelClose').onclick = () => sheet(false);
addEventListener('pointerdown', e => { if (document.documentElement.classList.contains('sheet') && !e.target.closest('#panel,#hudMore,#hudStep,#guide')) sheet(false); }, true);
$('splitBtn').onclick = () => {
  state.split = !state.split;
  $('splitBtn').classList.toggle('on', state.split); stage.classList.toggle('split', state.split); $('fpView').hidden = !state.split;
  fp.who = undefined; $('fpMenu').hidden = true; resize();
  if (!state.split) renderScenario(); // 분할을 끄면 다시 고른(또는 최근) 캐릭터
};
window.sim = state;

// ---------------------------------------------------------------- loop
// split view: main overview on the left 2/3, first-person camera on the right 1/3
function mainWidth(w) { return state.split ? Math.round(w * 2 / 3) : w; }
const fpCam = new THREE.PerspectiveCamera(72, 1, 0.1, 200);
const fp = { dir: new THREE.Vector3(0, 0, -1), who: undefined, pick: null, n: -1 };
// 1인칭 시점 대상 고르기: 표시를 누르면 진행 중인 캐릭터 목록이 열린다.
// 고른 캐릭터의 시나리오가 끝나면 pick을 비워 가장 최근 캐릭터로 자동 전환한다.
function renderFpMenu() {
  const active = state.actors.filter(x => !x.done);
  $('fpMenu').innerHTML = active.length
    ? active.map((x, i) => `<button data-i="${i}" class="${x === fp.who ? 'on' : ''}">${x.ch.ic} ${x.ch.name}</button>`).join('')
    : '<span class="empty">진행 중인 캐릭터가 없어요</span>';
  $('fpMenu').querySelectorAll('button').forEach(b => b.onclick = e => {
    // 고른 항목을 바로 파란색으로 표시하고, 목록은 열어 둔다 (바깥이나 표시를 누르면 닫힘)
    e.stopPropagation(); fp.pick = active[+b.dataset.i];
    $('fpMenu').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  });
}
$('fpTag').onclick = e => { e.stopPropagation(); const m = $('fpMenu'); m.hidden = !m.hidden; if (!m.hidden) renderFpMenu(); };
addEventListener('pointerdown', e => { if (!e.target.closest('#fpView')) $('fpMenu').hidden = true; });
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight, mw = mainWidth(w);
  renderer.setSize(w, h); labelRenderer.setSize(mw, h);
  // 세로로 긴 화면에서는 시야를 넓혀 건물이 다 들어오게 하고, 가로 휴대폰(compact)은 패널이 없어 넓으니 조금 당겨 건물을 크게 보여 준다
  camera.aspect = mw / h; camera.fov = camera.aspect < 0.9 ? 64 : document.documentElement.classList.contains('compact') ? 40 : 42; camera.updateProjectionMatrix();
  fpCam.aspect = Math.max(w - mw, 1) / h; fpCam.updateProjectionMatrix();
}
function renderFirstPerson(x, w, h, dt) {
  const active = state.actors.filter(x => !x.done);
  if (fp.pick && !active.includes(fp.pick)) fp.pick = null; // 고른 캐릭터가 끝나면 자동 전환
  const a = fp.pick || active.at(-1);
  if (fp.who !== a || fp.n !== active.length) { // 대상이나 인원이 바뀌면 표시·목록 갱신
    fp.who = a; fp.n = active.length;
    $('fpTag').textContent = (a ? `1인칭 시점 · ${a.ch.ic} ${a.ch.name}` : '1인칭 시점') + (active.length > 1 ? ' ▾' : '');
    $('fpTag').title = active.length > 1 ? '눌러서 다른 캐릭터의 시점으로 바꿀 수 있어요' : '';
    $('fpEmpty').hidden = !!a;
    renderScenario(a); // 시나리오 패널도 보고 있는 캐릭터로 전환
    if (!$('fpMenu').hidden) renderFpMenu();
  }
  if (a) {
    const d = new THREE.Vector3().subVectors(a.to, a.from); d.y = 0;
    if (d.lengthSq() > 1e-4) fp.dir.lerp(d.normalize(), Math.min(1, dt * 5)).normalize();
    const p = a.actor.position;
    fpCam.position.set(p.x, p.y + 1.75 * (a.ch.scale || 1), p.z).addScaledVector(fp.dir, 0.4);
    fpCam.lookAt(fpCam.position.x + fp.dir.x, fpCam.position.y - 0.12, fpCam.position.z + fp.dir.z);
    // 엘리베이터 안(층 이동 직후)에서는 벽만 보이므로 이동 중 안내를 덮는다
    const inLift = ['elev0', 'elev1'].some(id => { const z = zoneById[id]; return p.y === FLOOR_Y[z.floor] && Math.abs(p.x - z.x) < z.w / 2 + 0.3 && Math.abs(p.z - z.z) < z.d / 2 + 0.3; });
    if (inLift !== fp.lift) { fp.lift = inLift; $('fpMove').hidden = !inLift; if (inLift) $('fpMove').textContent = `🛗 엘리베이터 · ${p.y === FLOOR_Y['1F'] ? '1F' : 'B1'}에서 이동 중`; }
  } else { // 대기 화면: 주출입구에서 아트리움 안쪽을 바라본다
    const e = zonePos('entry'); fpCam.position.set(e.x, e.y + 1.7, e.z - 1.2); fpCam.lookAt(e.x - 1.5, e.y + 1.3, e.z - 8);
    if (fp.lift) { fp.lift = false; $('fpMove').hidden = true; }
  }
  // 1인칭 화면에서는 층 필터와 상관없이 현재 층을 보이게 하고, 자기 몸은 숨긴다
  const vis = { '1F': floors['1F'].visible, B1: floors.B1.visible };
  floors['1F'].visible = floors.B1.visible = true;
  if (a) a.actor.visible = false;
  renderer.setViewport(x, 0, w, h); renderer.setScissor(x, 0, w, h); renderer.render(scene, fpCam);
  floors['1F'].visible = vis['1F']; floors.B1.visible = vis.B1;
  if (a) a.actor.visible = true;
}
addEventListener('resize', resize); new ResizeObserver(resize).observe(stage); resize();
let lastMs = performance.now();
function tick() {
  const nowMs = performance.now(), raw = Math.min((nowMs - lastMs) / 1000, 0.05), dt = raw * state.speed; lastMs = nowMs;
  // 전체 보기에서 멀리서 볼 때는 표지판 글씨를 숨겨 구역 이름과 겹치지 않게 한다 (확대하거나 층을 고르면 보인다)
  const far = state.floorView === 'all' && camera.position.distanceTo(controls.target) > 27;
  if (far !== labelRenderer.domElement.classList.contains('far')) labelRenderer.domElement.classList.toggle('far', far);
  for (const a of state.actors) {
    if (a.done) continue;
    updateGhost(a);
    if (!a.arrived) {
      const dist = a.from.distanceTo(a.to); a.t += dt * 4.5 * (a.ch.speed || 1) / Math.max(dist, 1);
      const k = Math.min(1, a.t), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      a.actor.position.lerpVectors(a.from, a.to, e);
      a.actor.userData.rig.position.y = Math.abs(Math.sin(a.t * dist * 2.2)) * 0.12;
      // 걷는 방향을 바라보도록 부드럽게 회전
      const dx = a.to.x - a.from.x, dz = a.to.z - a.from.z;
      if (dx * dx + dz * dz > 1e-4) { const yaw = Math.atan2(dx, dz); let dy = yaw - a.actor.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.actor.rotation.y += dy * Math.min(1, raw * 10); }
      if (k >= 1) { a.arrived = true; a.t = 0; arrive(a); }
    } else { a.t += dt; if (a.t >= a.hold) nextStep(a); }
  }
  updateWeather(dt); updateCycle(dt);
  controls.update();
  if (state.split) {
    const w = stage.clientWidth, h = stage.clientHeight, mw = mainWidth(w);
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, mw, h); renderer.setScissor(0, 0, mw, h); renderer.render(scene, camera);
    renderFirstPerson(mw, w - mw, h, raw);
    renderer.setScissorTest(false);
  } else { renderer.setViewport(0, 0, stage.clientWidth, stage.clientHeight); renderer.render(scene, camera); }
  labelRenderer.render(scene, camera);
  requestAnimationFrame(tick);
}
applySeason('summer'); applyFloor('all'); renderStats(); renderShelf(); tick();
