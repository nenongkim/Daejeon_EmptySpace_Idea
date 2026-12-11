// 첫 화면 안내: 화살표로 "여기를 눌러 보세요"를 차례로 짚어 준다.
// 링크로 접속할 때마다 자동으로 뜨고, 상단 "❓ 사용법" 버튼으로 다시 볼 수 있다.
const $ = id => document.getElementById(id);

// at: 말풍선이 대상의 어느 쪽에 놓이는지 (화살표는 반대쪽, 대상 방향을 가리킨다)
// until: 사용자가 실제로 이 동작을 하면 다음 단계로 넘어간다
const STEPS = [
  { el: () => $('seasons'), at: 'bottom', title: '먼저 계절을 눌러 보세요',
    body: '계절마다 체감온도와 특보, 오늘의 키트, 등장하는 이용자가 달라져요.',
    until: (go) => on($('seasons'), 'click', e => e.target.closest('button') && go()) },
  { el: () => $('deck'), at: 'top', title: '아래 역할 카드 중 하나를 눌러 보세요',
    body: '공사 노동자, 배달 라이더, 중고 구매자처럼 이용자를 고르면 캐릭터가 건물에 들어와 자기 문제를 해결해요.',
    until: (go) => on($('deck'), 'click', e => e.target.closest('.card:not(:disabled)') && go()) },
  { el: () => $('scenario'), at: 'left', title: '고른 이용자의 이야기가 여기 올라와요',
    body: '어떤 문제를 겪는지, 어느 구역에서 무엇을 해결하는지 보이고 캐릭터가 도착할 때마다 단계에 ✓ 표시가 붙어요.' },
  { el: () => $('stats'), at: 'left', title: '공간이 해낸 일이 숫자로 쌓여요',
    body: '쉼터 이용, 검수 완료, 나눔 접수, 키트 배포 횟수와, 나눔 물품이 다시 쓰인 순환 횟수예요.' },
  { el: () => $('shelf'), at: 'left', title: '나눔 선반과 재사용 비율',
    body: '나눔 시민이 맡긴 물품이 검수를 거쳐 여기 진열돼요. 그다음 배달 라이더나 노인을 배치하면 물품이 쉼터 비품으로 쓰이고 재사용 비율이 올라가요.',
    next: '시작하기' },
];

function card(key) {
  const c = document.querySelector(`#deck .card[data-key="${key}"]`);
  return c && !c.disabled ? c : document.querySelector('#deck .card:not(:disabled)');
}
let offs = [];
function on(el, ev, fn) { if (!el) return; el.addEventListener(ev, fn); offs.push(() => el.removeEventListener(ev, fn)); }
const visible = el => el && el.offsetParent !== null && el.getBoundingClientRect().width > 0;

// ---- DOM ----
const root = document.createElement('div'); root.id = 'guide'; root.hidden = true;
root.innerHTML = `
  <div class="g-ring"></div>
  <div class="g-arrow"><svg viewBox="0 0 48 64" aria-hidden="true"><path d="M24 62 4 36h12V2h16v34h12z"/></svg></div>
  <div class="g-tap"></div>
  <div class="g-bubble" role="dialog" aria-live="polite">
    <div class="g-step"></div><h4></h4><p></p>
    <div class="g-btns"><button class="g-skip">건너뛰기</button><button class="g-next">다음</button></div>
  </div>`;
document.body.appendChild(root);
const ring = root.querySelector('.g-ring'), arrow = root.querySelector('.g-arrow'), tap = root.querySelector('.g-tap'), bubble = root.querySelector('.g-bubble');

const helpBtn = document.createElement('button'); helpBtn.id = 'guideBtn'; helpBtn.textContent = '❓ 사용법'; helpBtn.title = '처음 사용법 안내를 다시 봐요';
const holder = $('splitBtn')?.parentElement; if (holder) holder.appendChild(helpBtn);
helpBtn.onclick = () => start();

let idx = -1, steps = [], timer = 0;
function start() { steps = STEPS; show(0); }
function end() {
  clear(); idx = -1; root.hidden = true; cancelAnimationFrame(timer);
}
function clear() { offs.forEach(f => f()); offs = []; }
function show(i) {
  clear();
  // 화면이 좁아 대상이 숨겨진 단계(예: 모바일의 오른쪽 패널)는 건너뛴다
  while (i < steps.length && !visible(steps[i].el())) i++;
  if (i >= steps.length) return end();
  idx = i; const s = steps[i];
  root.hidden = false;
  const real = steps.filter(x => visible(x.el()));
  bubble.querySelector('.g-step').textContent = `${real.indexOf(s) + 1} / ${real.length}`;
  bubble.querySelector('h4').textContent = s.title;
  bubble.querySelector('p').textContent = s.body;
  const nx = bubble.querySelector('.g-next');
  nx.textContent = s.next || '다음';
  root.className = 'at-' + s.at;
  let advanced = false;
  const go = () => { if (advanced) return; advanced = true; setTimeout(() => idx === i && show(i + 1), s.at === 'center' ? 900 : 450); };
  if (s.until) s.until(go);
  place(); loop();
}
bubble.querySelector('.g-next').onclick = () => show(idx + 1);
bubble.querySelector('.g-skip').onclick = end;
addEventListener('keydown', e => { if (idx >= 0 && e.key === 'Escape') end(); });

// 대상 위치가 바뀌어도(카드 다시 그리기, 창 크기 변경) 따라가도록 매 프레임 다시 잡는다
function loop() { cancelAnimationFrame(timer); const f = () => { if (idx < 0) return; place(); timer = requestAnimationFrame(f); }; timer = requestAnimationFrame(f); }
function place() {
  const s = steps[idx]; const el = s && s.el(); if (!visible(el)) return;
  const r = el.getBoundingClientRect(), pad = 6, W = innerWidth, H = innerHeight;
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight, gap = 78;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (s.at === 'center') {
    // 3D 화면: 테두리 대신 건물 가운데에 "탭" 표시를 두고 화살표가 그곳을 가리킨다
    ring.style.cssText = 'display:none';
    const cx = r.left + r.width * 0.46, cy = r.top + r.height * 0.56;
    tap.style.cssText = `display:block;left:${cx}px;top:${cy}px`;
    arrow.style.cssText = `left:${cx - 24}px;top:${cy - 64 - 18}px;--rot:0deg`;
    bubble.style.left = clamp(cx - bw / 2, 12, W - bw - 12) + 'px';
    bubble.style.top = clamp(cy - 64 - 30 - bh, 12, H - bh - 12) + 'px';
    return;
  }
  tap.style.display = 'none';
  // 화면 가장자리에 붙은 대상(아래 카드 줄 등)도 테두리가 잘리지 않게 화면 안으로 당긴다
  const L = Math.max(3, r.left - pad), T = Math.max(3, r.top - pad), R = Math.min(W - 3, r.right + pad), B = Math.min(H - 3, r.bottom + pad);
  ring.style.cssText = `display:block;left:${L}px;top:${T}px;width:${R - L}px;height:${B - T}px`;
  let ax, ay, rot, bx, by;
  if (s.at === 'bottom') { ax = r.left + r.width / 2 - 24; ay = r.bottom + pad + 8; rot = 180; bx = r.left + r.width / 2 - bw / 2; by = r.bottom + pad + gap; }
  else if (s.at === 'top') { ax = r.left + r.width / 2 - 24; ay = r.top - pad - 8 - 64; rot = 0; bx = r.left + r.width / 2 - bw / 2; by = r.top - pad - gap - bh; }
  else { ax = r.left - pad - 8 - 48 - 8; ay = r.top + Math.min(r.height / 2, 120) - 32; rot = -90; bx = r.left - pad - gap - 24 - bw; by = r.top + Math.min(r.height / 2, 120) - bh / 2; }
  arrow.style.cssText = `left:${ax}px;top:${ay}px;--rot:${rot}deg`;
  bubble.style.left = clamp(bx, 12, W - bw - 12) + 'px';
  bubble.style.top = clamp(by, 12, H - bh - 12) + 'px';
}

// 접속할 때마다 화면이 그려진 뒤 자동으로 시작한다
setTimeout(start, 900);
window.shidagashuGuide = { start, end };
