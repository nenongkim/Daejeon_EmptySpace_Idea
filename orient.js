// 휴대폰처럼 세로로 긴 터치 화면에서는 화면 전체를 90도 돌려 게임 화면처럼 가로로 보여 준다.
// - html.rotated: body를 CSS로 회전한 상태. 포인터 좌표(clientX/Y)를 돌린 화면 기준으로 바꿔 3D 드래그·클릭이 맞게 한다.
// - html.compact: 가로로 긴 작은 화면(휴대폰 가로) 전용 압축 레이아웃
// - html.narrow:  터치가 아닌 좁은 창(데스크톱 창을 줄인 경우) 전용 세로 쌓기 레이아웃
// app.js와 guide.js는 getBoundingClientRect 대신 rectOf(), innerWidth/innerHeight 대신 viewSize()를 쓴다.
const html = document.documentElement;
const isTouch = () => matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0; // 매번 다시 본다 (개발자 도구 기기 모드 전환 대응)
const view = { rotated: false, w: innerWidth, h: innerHeight, sw: innerWidth, sh: innerHeight };

function apply() {
  const sw = innerWidth, sh = innerHeight;
  const coarse = isTouch();
  const rotated = coarse && sh > sw && sw < 900;          // 터치 기기 세로 화면 → 돌린다
  const w = rotated ? sh : sw, h = rotated ? sw : sh;    // 돌린 뒤 실제로 쓰는 가로·세로
  Object.assign(view, { rotated, w, h, sw, sh });
  html.style.setProperty('--sw', sw + 'px'); html.style.setProperty('--sh', sh + 'px');
  html.classList.toggle('rotated', rotated);
  const compact = h < 520 || (w < 900 && w > h);
  html.classList.toggle('compact', compact);
  html.classList.toggle('narrow', !compact && w <= 900);
}
apply();
addEventListener('resize', apply);
addEventListener('orientationchange', () => setTimeout(apply, 50));

export function viewSize() { return view; }
// 화면(스크린) 좌표 → 돌린 화면(앱) 좌표. body가 translateX(sw) rotate(90deg)로 놓여 있으므로 역변환은 (sy, sw - sx)
export function toApp(sx, sy) { return view.rotated ? [sy, view.sw - sx] : [sx, sy]; }
export function rectOf(el) {
  const r = el.getBoundingClientRect();
  if (!view.rotated) return r;
  const left = r.top, top = view.sw - r.right;
  return { left, top, width: r.height, height: r.width, right: left + r.height, bottom: top + r.width };
}

// 포인터 좌표 보정: OrbitControls와 구역 클릭은 clientX/Y만 보므로, 돌린 화면에서는 앱 좌표로 바꿔 끼운다
for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mousemove', 'mouseup', 'wheel']) {
  addEventListener(type, e => {
    if (!view.rotated) return;
    const [x, y] = toApp(e.clientX, e.clientY);
    Object.defineProperty(e, 'clientX', { value: x, configurable: true });
    Object.defineProperty(e, 'clientY', { value: y, configurable: true });
  }, true);
}

// 터치 기기에서는 첫 터치 때 전체 화면 + 가로 고정을 시도한다 (안드로이드 크롬에서 동작, 안 되는 기기는 조용히 넘어가고 CSS 회전으로 대신한다)
if (isTouch()) {
  const tryLock = async () => {
    removeEventListener('pointerdown', tryLock);
    try {
      if (!document.fullscreenElement && html.requestFullscreen) await html.requestFullscreen({ navigationUI: 'hide' });
      if (screen.orientation?.lock) await screen.orientation.lock('landscape');
    } catch { /* 지원하지 않는 기기: CSS 회전 유지 */ }
    setTimeout(apply, 300);
  };
  addEventListener('pointerdown', tryLock);
}
