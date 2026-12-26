// 첫 화면 안내: 화살표로 "여기를 눌러 보세요"를 차례로 짚어 준다.
// 처음 접속한 브라우저에서 한 번 자동으로 뜨고, 상단 "❓ 사용법" 버튼(또는 주소 뒤 ?guide)으로 다시 볼 수 있다.
import { rectOf, viewSize } from './orient.js?v=20261227a';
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
  // 휴대폰에서만 보이는 버튼: 누르면 패널이 시트로 열리고, 아래 패널 단계들이 이어진다 (데스크톱에서는 숨겨져 건너뛴다)
  { el: () => $('hudMore'), at: 'top', title: '자세한 이야기는 여기',
    body: '이용자의 문제 상황과 해결 과정, 쌓인 숫자와 나눔 선반이 들어 있어요. 눌러서 열어 보세요.',
    until: (go) => on($('hudMore'), 'click', () => go()) },
  { el: () => $('scenario'), at: 'left', title: '고른 이용자의 이야기가 여기 올라와요',
    body: '어떤 문제를 겪는지, 어느 구역에서 무엇을 해결하는지 보이고 캐릭터가 도착할 때마다 단계에 ✓ 표시가 붙어요.' },
  { el: () => $('stats'), at: 'left', title: '공간이 해낸 일이 숫자로 쌓여요',
    body: '쉼터 이용, 검수 완료, 나눔 접수, 키트 배포 횟수와, 나눔 물품이 다시 쓰인 순환 횟수예요.' },
  { el: () => $('shelf'), at: 'left', title: '나눔 선반과 재사용 비율',
    body: '나눔 시민이 맡긴 물품이 검수를 거쳐 여기 진열돼요. 그다음 배달 라이더나 노인을 배치하면 물품이 쉼터 비품으로 쓰이고 재사용 비율이 올라가요.',
    next: '시작하기' },
];

let offs = [];
function on(el, ev, fn) { if (!el) return; el.addEventListener(ev, fn); offs.push(() => el.removeEventListener(ev, fn)); }
// 휴대폰(compact)에서 시트가 닫혀 있으면 패널 안 요소는 화면 밖에 있으므로 숨긴 것으로 본다
const H = document.documentElement;
const visible = el => el && el.offsetParent !== null && el.getBoundingClientRect().width > 0 && !(el.closest('#panel') && H.classList.contains('compact') && !H.classList.contains('sheet'));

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
const SEEN_KEY = 'shidagashu.guideSeen';
function start() { steps = STEPS; try { localStorage.setItem(SEEN_KEY, '1'); } catch {} show(0); }
function end() {
  clear(); idx = -1; root.hidden = true; cancelAnimationFrame(timer);
  if (H.classList.contains('compact')) H.classList.remove('sheet'); // 안내가 끝나면 3D가 보이게 시트를 닫는다
}
function clear() { offs.forEach(f => f()); offs = []; }
function show(i) {
  clear();
  // 화면이 좁아 대상이 숨겨진 단계(예: 모바일의 오른쪽 패널)는 건너뛴다
  while (i < steps.length && !visible(steps[i].el())) i++;
  if (i >= steps.length) return end();
  idx = i; const s = steps[i];
  root.hidden = false;
  s.el().scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); // 좁은 화면에서 패널 안에 숨어 있으면 끌어올린다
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
  const r = rectOf(el), pad = 6, { w: W, h: H } = viewSize(); // 휴대폰에서 돌린 화면이면 앱 좌표·크기
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight, gap = 78;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 왼쪽에 말풍선을 둘 자리가 없으면(패널이 화면 아래에 쌓인 좁은 화면) 위쪽에 둔다
  let at = s.at; if (at === 'left' && r.left < bw + gap + 40) at = 'top';
  root.className = 'at-' + at;
  if (at === 'center') {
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
  if (at === 'bottom') { ax = r.left + r.width / 2 - 24; ay = r.bottom + pad + 8; rot = 180; bx = r.left + r.width / 2 - bw / 2; by = r.bottom + pad + gap; }
  else if (at === 'top') { ax = r.left + r.width / 2 - 24; ay = r.top - pad - 8 - 64; rot = 0; bx = r.left + r.width / 2 - bw / 2; by = r.top - pad - gap - bh; }
  else { ax = r.left - pad - 8 - 48 - 8; ay = r.top + Math.min(r.height / 2, 120) - 32; rot = -90; bx = r.left - pad - gap - 24 - bw; by = r.top + Math.min(r.height / 2, 120) - bh / 2; }
  arrow.style.cssText = `left:${ax}px;top:${ay}px;--rot:${rot}deg`;
  bubble.style.left = clamp(bx, 12, W - bw - 12) + 'px';
  bubble.style.top = clamp(by, 12, H - bh - 12) + 'px';
}

// 처음 접속한 브라우저에서만 화면이 그려진 뒤 자동으로 시작한다 (다시 보려면 ❓ 사용법 버튼, 또는 주소 뒤에 ?guide)
let seen = false; try { seen = !!localStorage.getItem(SEEN_KEY); } catch {}
if (!seen || new URLSearchParams(location.search).has('guide')) setTimeout(start, 900);
window.shidagashuGuide = { start, end };
