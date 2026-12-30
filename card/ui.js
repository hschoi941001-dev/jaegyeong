// 화면 공통, 전투, 문제 풀이. 판 밖의 화면은 hub.js
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/㈜/g, '㈜\u2060').replace(/\)(?=[가-힣])/g, ')\u2060').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store = {
  get(k, d){ try { const v = localStorage.getItem('jgcard:' + k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('jgcard:' + k, JSON.stringify(v)); return true; } catch(e){ return false; } }
};
let prog = store.get('prog', {}), G, E, S = store.get('run2', null), sel = -1, who = null, dealt = false, busy = false;
function boot(meta){ G = makeMeta(fixMeta(meta), QS, prog); E = makeEngine(QS, prog, G); }
boot(store.get('meta', null));
// 옛 판은 엔진이 지금 모양으로 바꿔 줌. 과목 문항 파일을 못 받아 못 여는 판이면 저장본을 지우지 않고 둠
let kept = null; { const was = S; if (S) S = E.fixRun(S); if (was && !S && STAGES[was.stage] && !G.ready(chOf(was.stage))) kept = was; }
const save = () => { if (S) kept = null; store.set('run2', S || kept); store.set('prog', prog); store.set('meta', G.M); };
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/* 아이콘은 그림 파일로 부름. 문서 안에 벡터로 그리면 삼성 인터넷이 어두운 화면을 강제할 때 색이 파스텔로 뒤바뀜. 그림 파일은 어두워지기만 함
   decoding="sync"와 icoPic은 다시 그릴 때 한순간 비어 보이지 않게 하려는 것 */
const gi = (n, c = '') => `<img class="gi ${c}" src="ui/i/${n}.webp" width="64" height="64" alt="" decoding="sync">`, eu = gi;   // eu: 효과와 화면 단추 그림
const icoPic = [], icoWarm = () => { icoPic.length = 0; for (const n of ICONS){ const i = new Image(); i.fetchPriority = 'low'; i.src = `ui/i/${n}.webp`; icoPic.push(i); } };
const fmt = n => Number(n).toLocaleString('ko-KR', {maximumFractionDigits:6});
const CIRC = ['①','②','③','④'], SLIP = {atk:'공격', def:'방어', skill:'보조'};
const gtag = g => `<span class="g g${g}">${GRADE[g]}</span>`;
const stars = n => `<span class="stars" aria-label="별 ${n}개">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
const starOf = c => G.M.stars[c]?.s || 0;
const tail = w => (w.charCodeAt(w.length - 1) - 44032) % 28;                // 마지막 글자의 받침. 0이면 없음
const ro = w => w + (tail(w) && tail(w) !== 8 ? '으로' : '로'), wa = w => w + (tail(w) ? '과' : '와');
const iya = w => w + (/[가-힣]$/.test(w) && tail(w) ? '이에요' : '예요');       // %, kwh는 받침 없이 읽음
const pct = n => Math.round(n * 100) + '%';

/* 소리: 기본 꺼짐 */
let snd = store.get('snd', false), ac;
function tone(f, t, type = 'triangle', v = .18, slide = .5, at = 0){
  if (!snd) return;
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
  const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), n + t);
  g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t);
  o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t);
}
function thud(t, v, freq, at = 0){                                    // 잡음을 걸러 만든 타격음
  if (!snd || !ac) return;
  const n = ac.sampleRate * t | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v; s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + at);
}
const sfx = {
  stamp(){ tone(150, .16, 'square', .22, .3); buzz(35); }, no(){ tone(190, .3, 'sawtooth', .12, .45); buzz([25, 50, 25]); },
  hit(){ tone(150, .2, 'sine', .4, .3); thud(.2, .5, 2600); buzz(30); }, crit(){ tone(110, .45, 'sine', .55, .3); thud(.4, .8, 3800); tone(1250, .5, 'triangle', .1, .7, .03); buzz([40, 30, 90]); },
  block(){ tone(520, .22, 'triangle', .2, .6); thud(.12, .3, 5200); buzz(20); }, die(){ tone(90, .7, 'sawtooth', .2, .35); thud(.7, .6, 900, .05); buzz([60, 40, 120]); },
  hurt(){ tone(95, .3, 'sawtooth', .2, .5); thud(.25, .6, 1500); buzz(80); }, card(){ tone(620, .05, 'triangle', .07, .8); },
  door(){ thud(.34, .34, 700); tone(74, .32, 'sawtooth', .05, .7); thud(.1, .5, 1700, .27); buzz(14); }, ding(){ tone(1318, .7, 'sine', .12, 1); tone(1976, .5, 'sine', .05, 1, .01); },
  win(){ [523, 659, 784].forEach((f, i) => tone(f, .24, 'triangle', .16, 1, i * .11)); }
};
function buzz(p){ if (navigator.vibrate) try { navigator.vibrate(p); } catch(e){} }


const qtype = q => q.kind === 'num' ? '계산' : q.seg ? '거짓 찾기' : '고르기';
function effText(c){
  const d = CARDS[c.c], k = (c.up ? 1.3 : 1) * (1 + .1 * starOf(c.c)), r = n => Math.round(n * k), a = [];
  if (d.dmg || c.fix) a.push(`${d.all ? '모두 ' : ''}공격 ${r((d.dmg || 0) + (c.fix ? 6 : 0))}${d.times ? ` × ${d.times}` : ''}`); if (d.block) a.push(`방어 ${r(d.block)}`);
  if (d.burn) a.push(`상각 ${r(d.burn)}`); if (d.cut) a.push(`경감 ${r(d.cut)}`); if (d.heal) a.push(`회복 ${r(d.heal)}`);
  if (d.energy) a.push(`기력 ${d.energy}`); if (d.draw) a.push(`${d.draw}장 뽑기`); if (d.charge) a.push(`기술 충전 ${d.charge}`);
  return a;
}
function effLong(c){
  const d = CARDS[c.c], a = effText(c).filter(x => !/상각|경감/.test(x));
  if (d.over) a.push(`적 체력이 절반보다 많으면 공격 ${d.over} 추가`); if (d.finish) a.push(`적 체력이 절반 이하이면 공격 ${d.finish} 추가`);
  if (d.grudge) a.push(`저주가 있으면 공격 ${d.grudge} 추가`); if (d.pierce) a.push('적의 방어 무시'); if (d.all) a[0] = a[0].replace('모두', '모든 적');
  if (d.burn) a.push(`상각: 턴마다 피해를 주고 1씩 감소`); if (d.cut) a.push(`경감: 적의 다음 공격 감소`);
  return a.join(', ');
}
/* 카드 앞면의 효과는 그림과 숫자만. 뜻은 effText, effLong이 글로 알려 줌 */
function effIcons(c){
  const d = CARDS[c.c], k = (c.up ? 1.3 : 1) * (1 + .1 * starOf(c.c)), r = n => Math.round(n * k), a = [];
  if (d.dmg || c.fix) a.push([d.all ? 'e-all' : d.pierce ? 'e-pierce' : 'e-atk', r((d.dmg || 0) + (c.fix ? 6 : 0)) + (d.times ? `<small>×${d.times}</small>` : '')]);
  if (d.block) a.push(['e-def', r(d.block)]); if (d.burn) a.push(['e-burn', r(d.burn)]); if (d.cut) a.push(['e-cut', r(d.cut)]); if (d.heal) a.push(['e-heal', r(d.heal)]);
  if (d.energy) a.push(['e-energy', d.energy]); if (d.draw) a.push(['e-draw', d.draw]); if (d.charge) a.push(['e-charge', d.charge]);
  if (d.over) a.push(['e-over', '+' + d.over]); if (d.finish) a.push(['e-finish', '+' + d.finish]); if (d.grudge) a.push(['e-grudge', '+' + d.grudge]);
  return a;
}
function slipIn(c, rate = 0){
  const d = CARDS[c.c], q = c.q && QS[c.q], cost = c.curse ? 0 : S?.fight && c.q ? E.cost(S, c) : d.cost, len = d.name.replace(/[\u200b\u2060·\s]/g, '').length, e = c.curse ? [] : effIcons(c);
  return `<span class="s-art" style="background-image:url(ui/cards/${c.c}.webp)"></span><span class="s-cost${cost < d.cost ? ' cut' : ''}">${cost}</span><span class="s-type">${q ? qtype(q).split(' ')[0] : c.curse ? '저주' : SLIP[d.slip]}</span>${c.fix ? '<span class="s-old">틀렸던 문제</span>' : ''}${rate ? `<span class="s-rate${rate > 1 ? ' up' : ''}">${pct(rate)}</span>` : ''}<span class="s-name${len > 6 ? ' l' : len > 4 ? ' m' : ''}"><span>${d.name}${c.up ? '<em>+</em>' : ''}</span></span><span class="s-eff${e.length > 2 ? ' t' : ''}">${c.curse ? '<span>맞히면 해제</span>' : e.slice(0, 4).map(([n, t]) => `<span>${eu(n)}${t}</span>`).join('')}</span>${!c.curse && starOf(c.c) ? `<span class="s-star">${'<i></i>'.repeat(starOf(c.c))}</span>` : ''}<i class="s-gem"></i>`;
}
const slipSay = c => c.curse ? `저주, ${CARDS[c.c].name}` : `${CARDS[c.c].name}, 기력 ${S?.fight && c.q ? E.cost(S, c) : CARDS[c.c].cost}, ${effText(c).join(', ')}, ${GRADE[CARDS[c.c].g]}`;
const slipCls = c => `slip ${c.curse ? 'curse' : CARDS[c.c].slip} r${c.curse ? 0 : CARDS[c.c].g}`;
const SCREENS = ['title','hub','map','battle','room','over'];
// 화면이 바뀌면 어둠에서 짧게 떠오름
const appear = el => calm() || el.animate([{opacity:0}, {opacity:1}], {duration:200, easing:'ease-out'});
function show(id){ const was = SCREENS.find(x => !$(x).hidden); SCREENS.forEach(x => $(x).hidden = x !== id); if (was && was !== id) appear($(id)); if (id !== 'title') $('title').innerHTML = ''; window.scrollTo(0, 0); }

/* 전투. V는 화면에 보이는 적들. 전투 상태의 사본이라 연출 도중에는 일어난 일을 하나씩 반영하고, 끝나면 battle()이 다시 맞춤 */
let V = [], vAt = 0;
const solo = () => V.length < 2, foeOf = i => FOES[V[i].id], stageMid = up => ({x:$('foe').clientWidth * .42, y:$('foe').clientHeight * (up || .52)});
function toBattle(){
  show('battle'); sel = -1; who = null; busy = false; Scene.quiet(); Scene.party(S.party); battle(); if (S.open) return ask();
  coachDue(opening) || opening();
}
/* 처음 겪는 것마다 한 번씩, 실제 화면을 비추며 알려 줌. 아무 데나 누르면 다음으로 */
const COACH = {
  tip:[['#hand', '카드를 고른 뒤 풀기 버튼을 누르세요. 문제를 맞혀야 카드 효과가 나타나요.'], ['#team', '카드에 맞는 동료를 미리 골라 뒀어요. 다른 동료를 쓰려면 얼굴을 누르세요.'], ['.foe-t[aria-pressed=true] .f-top', '칼 옆 숫자는 적의 다음 공격력이에요. 방어 카드를 쓰면 피해를 줄일 수 있어요.'], ['#energy', '카드를 쓸 때 기력이 들어요. 더 쓸 카드가 없으면 턴 넘기기 버튼을 누르세요.']],
  many:[['.foe-t:not(.out), .foe-t:not(.out) .f-top, #foeName', '공격할 적을 누르세요. 선택한 적에게 금색 고리가 생겨요.']],
  curse:[['#hand .slip.curse', '이 저주 카드를 골라 문제를 맞히면 저주가 풀려요. 들고 턴을 넘기면 체력이 2 줄어요.']],
  tired:[['.mem.tired', '같은 턴에 한 동료가 두 번 나서면 두 번째부터 위력이 25% 줄어요. 다음 턴엔 원래대로 돌아와요.']]
};
function coachDue(then = () => {}){
  const l = G.M.seenStory, got = k => l.includes(k === 'tip' ? k : 'tip-' + k), all = Object.keys(COACH); if (!S?.fight || S.open || $('battle').hidden || !$('sheet').hidden) return false;
  if (got('tip') && !l.includes('tip-2')) all.slice(1).forEach(k => got(k) || l.push('tip-' + k)); if (!l.includes('tip-2')) l.push('tip-2');      // 전에 하던 사람에게는 다시 알리지 않음
  const now = all.filter(k => !got(k) && (k === 'tip' || k === 'many' && !solo() || k === 'curse' && $('hand').querySelector('.slip.curse') || k === 'tired' && $('team').querySelector('.tired'))); if (!now.length) return false;
  now.forEach(k => l.push(k === 'tip' ? k : 'tip-' + k)); save(); coach(now.flatMap(k => COACH[k]), then); return true;
}
async function coach(l, then){
  const d = $('coach'); let i = 0; $('app').inert = true; await Promise.race([wait(1200), Promise.all([...$('hand').children].flatMap(b => b.getAnimations()).map(a => a.finished.catch(() => {})))]); d.hidden = false;   // 날아오는 카드가 멈춘 뒤에 비춤
  d.innerHTML = `<i class="c-dim"></i><i class="c-hole"></i><div class="c-box"><span class="medal on"><span class="face f-npc"></span></span><p aria-live="polite"></p><small></small></div><button type="button" class="c-go" aria-label="다음"></button>${l.length > 1 ? '<button type="button" class="c-skip">건너뛰기</button>' : ''}`;
  const dim = d.querySelector('.c-dim'), hole = d.querySelector('.c-hole'), box = d.querySelector('.c-box'), end = () => { d.hidden = true; d.innerHTML = ''; $('app').inert = false; removeEventListener('resize', draw); then(); };
  function draw(){
    const R = [...document.querySelectorAll(l[i][0])].map(e => e.getBoundingClientRect()).filter(r => r.width), H = innerHeight, W = innerWidth, edge = (f, k) => Math.round(f(...R.map(r => r[k]))), x0 = Math.max(4, edge(Math.min, 'left') - 6), y0 = Math.max(4, edge(Math.min, 'top') - 6), x1 = Math.min(W - 4, edge(Math.max, 'right') + 6), y1 = Math.min(H - 4, edge(Math.max, 'bottom') + 6);
    if (!R.length) return next(); hole.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
    dim.style.clipPath = `path(evenodd,"M-99 -99H${W + 99}V${H + 99}H-99ZM${x0 + 14} ${y0}H${x1 - 14}A14 14 0 0 1 ${x1} ${y0 + 14}V${y1 - 14}A14 14 0 0 1 ${x1 - 14} ${y1}H${x0 + 14}A14 14 0 0 1 ${x0} ${y1 - 14}V${y0 + 14}A14 14 0 0 1 ${x0 + 14} ${y0}Z")`;   // 비추는 자리만 뚫은 어두운 막. 그림자로 칠하면 삼성 인터넷이 회색으로 바꿈
    const up = y0 > H - y1; box.style.cssText = up ? `bottom:${H - y0 + 16}px` : `top:${y1 + 16}px`; box.classList.toggle('up', up); box.style.setProperty('--tail', Math.max(34, Math.min(box.offsetWidth - 34, (x0 + x1) / 2 - box.offsetLeft)) + 'px');
    box.querySelector('p').textContent = l[i][1]; box.querySelector('small').textContent = l.length > 1 ? `${i + 1} / ${l.length}` : ''; box.classList.remove('new'); void box.offsetWidth; box.classList.add('new');
  }
  const next = () => ++i < l.length ? draw() : end();
  addEventListener('resize', draw); d.querySelector('.c-go').onclick = () => { sfx.card(); next(); }; d.querySelector('.c-skip')?.addEventListener('click', end); draw(); d.querySelector('.c-go')?.focus({preventScroll:true});   // 비출 것이 그새 사라졌으면 draw가 이미 닫음
}
/* 말풍선과 소개 띠. 대사는 story.js의 BARK, FOE_LINE. 없으면 아무것도 하지 않음 */
const pickOne = l => l[Math.random() * l.length | 0];
function bark(h, k, p = .35){ const l = typeof BARK !== 'undefined' && BARK[h]?.[k]; if (!l?.length || Math.random() >= p) return false; Scene.say(h, pickOne(l)); return true; }
let introT = 0;
function introduce(){                                                       // 처음 만난 적. 하나씩 보여 주고, 카드를 고르면 사라짐
  clearTimeout(introT); const met = G.M.met = G.M.met || [], id = typeof FOE_LINE !== 'undefined' && S?.fight?.foes.map(f => f.id).find(x => FOE_LINE[x]?.length && !met.includes(x)); $('meet').hidden = !id; if (!id) return false;
  met.push(id); save(); $('meet').innerHTML = `<b>${FOES[id].name}</b> <span>${pickOne(FOE_LINE[id])}</span>`; introT = setTimeout(introduce, 2600); return true;
}
const introOff = () => { clearTimeout(introT); $('meet').hidden = true; };
function opening(){ const F = S?.fight; if (!F || $('battle').hidden || introduce()) return; if (F.turn === 1 && !F.tn.cards) bark(pickOne(S.party), 'start'); }

function battle(){
  const F = S.fight, st = STAGES[S.stage]; V = F.foes.map(f => ({...f})); vAt = F.at; V.forEach((f, i) => { f.mv = f.ehp > 0 ? E.intent(S, i) : null; });
  $('where').innerHTML = `<span>${st.short}</span>${F.kind === 'boss' ? '' : `<span class="pips" role="img" aria-label="8칸 가운데 ${S.pos[0] + 1}칸">${Array.from({length:8}, (_, i) => `<i class="${i < S.pos[0] ? 'on' : i === S.pos[0] ? 'now' : ''}"></i>`).join('')}</span>`}<span class="turn">${F.kind === 'battle' ? '' : NODE[F.kind] + ' '}${F.turn}턴</span>`; paintSound(); paint(F, S.hp); team(); tray(); hand();
  Scene.back(st.bg || 'bg'); Scene.foes(V.map(f => ({id:f.id, out:!(f.ehp > 0)})), vAt); foeRow(); info();                 // 아래쪽 높이가 정해진 뒤에 무대를 채움
}
/* 적마다 머리 위에 다음 행동, 발밑에 상태와 체력. 누르면 그 적을 고름 */
const redo = (e, h) => { if (e.shown !== h) e.innerHTML = e.shown = h; };      // 바뀐 것만 다시 그림. 누르고 있던 단추와 움직임이 끊기지 않게
function chips(e, l){
  l.forEach(([n, t = '', c = ''], i) => { let x = e.children[i]; if (x?.dataset.n !== n){ const y = document.createElement('span'); y.dataset.n = n; y.innerHTML = gi(n) + '<b></b>'; x ? x.replaceWith(y) : e.append(y); x = y; } x.className = c; x.lastChild.textContent = t; });
  while (e.children.length > l.length) e.lastElementChild.remove();
}
function nextTag(m){
  if (!m) return []; if (m.skip) return [['r-clock']];
  return [m.was && ['i-atk', m.times > 1 && m.total === m.atk * m.times ? `${m.atk}×${m.times}` : m.total], m.drain && ['i-drain'], m.steal && ['i-steal', m.steal], m.guard && ['i-guard', m.guard, 'soft'], m.grow && ['i-grow', m.grow], m.call && ['i-call'], m.tire && ['i-tire', m.tire, 'soft'], m.jam && ['i-jam', m.jam, 'soft'], m.curse && ['i-curse']].filter(Boolean);
}
const foeState = f => [f.eblock && ['i-guard', f.eblock, `방어 ${f.eblock}`], f.burn && ['n-rest', f.burn, `상각 ${f.burn}`], f.str && ['i-grow', f.str, `공격력 ${f.str} 증가`], f.mark && ['w-guard', pct(f.mark), `받는 피해 ${pct(f.mark)} 증가`]].filter(Boolean);
const foeTitle = i => { const n = V.filter(f => f.id === V[i].id).length; return foeOf(i).name + (n > 1 ? ` ${V.slice(0, i + 1).filter(f => f.id === V[i].id).length}` : ''); };   // 같은 적이 둘이면 번호를 붙임
function foeRow(){ if ($('foes').querySelectorAll('.foe-t').length !== V.length) $('foes').innerHTML = V.map((f, i) => `<button type="button" class="foe-t" data-foe="${i}"><span class="f-top"><span class="f-next"></span><span class="bar foe-bar"><i></i><b></b></span><span class="chips"></span></span></button>`).join('') + '<h1 class="foe-name" id="foeName"></h1>'; foeDraw(); foeSeat(); }
function foeSeat(){ const B = Scene.box(); [...$('foes').querySelectorAll('.foe-t')].forEach((b, i) => { if (B[i]) b.style.cssText = `left:${B[i].l}px;width:${B[i].w}px;--head:${B[i].head}px;--base:${B[i].base}px;--bw:${Math.round(solo() ? 128 : Math.max(60, Math.min(100, B[i].w - 5)))}px`; }); foeTags(); foeLabel(); }
// 머리 위 이름표 자리. 서로 4px 넘게 떨어지면서 제 머리 위에서 가장 덜 움직이는 자리를 찾음. 얼굴 쪽으로 내려오는 것은 두 배로 침
function foeTags(){
  const W = $('foe').clientWidth, H = $('foe').clientHeight, B = Scene.box(), G = 4; let best = 1e9, seat = [];
  const T = [...$('foes').querySelectorAll('.foe-t:not(.out)')].map(b => { const m = B[b.dataset.foe], e = b.firstElementChild, w = e.offsetWidth, h = e.offsetHeight, top = H - h - 3; return m && w && {b, w, h, top, c:m.l + m.w / 2, y0:Math.max(0, Math.min(m.head + 5, top))}; }).filter(Boolean);
  const put = (l, cost) => {
    const t = T[l.length]; if (!t){ best = cost; seat = l; return; }
    for (const y of new Set([t.y0, t.top, t.top - t.h - G, ...l.flatMap(d => [d.y + d.t.h + G, d.y - t.h - G])])) for (let k = 0; k < 17; k++){
      const x = Math.max(4 + t.w / 2, Math.min(W - 4 - t.w / 2, t.c + (k + 1 >> 1) * (k % 2 ? -4 : 4))), n = cost + Math.abs(x - t.c) * 1.2 + (y > t.y0 ? y - t.y0 : (t.y0 - y) * 2);
      if (n < best && y >= 0 && y <= t.top && !l.some(d => Math.abs(d.x - x) < (d.t.w + t.w) / 2 + G && y < d.y + d.t.h + G && y + t.h > d.y - G)) put([...l, {t, x, y}], n);
    }
  };
  put([], 0); seat.forEach(({t, x, y}) => { t.b.style.setProperty('--tag', y + 'px'); t.b.style.setProperty('--dx', x - t.c + 'px'); });
}
function foeDraw(){
  $('foe').classList.toggle('many', !solo());
  for (const b of $('foes').querySelectorAll('.foe-t')){
    const i = +b.dataset.foe, f = V[i], on = f.ehp > 0, st = foeState(f); b.disabled = !on; b.classList.toggle('out', !on); b.setAttribute('aria-pressed', i === vAt);
    b.setAttribute('aria-label', `${foeTitle(i)}, 체력 ${f.ehp} / ${f.emax}${st.map(x => ', ' + x[2]).join('')}${f.mv ? `, 다음 행동 ${moveWords(f.mv).join(', ')}` : ''}`);
    const t = b.querySelector('.f-next'); chips(t, nextTag(f.mv)); t.classList.toggle('calm', !!f.mv && !f.mv.was); chips(b.querySelector('.chips'), V.length > 2 && st.length > 2 ? st.map(x => x[0] === 'w-guard' ? [x[0]] : x) : st);   // 세 마리에 상태가 셋 이상이면 표식은 그림만. 두 줄을 넘으면 얼굴을 가림
    b.querySelector('.bar i').style.transform = `scaleX(${f.ehp / f.emax})`; b.querySelector('.bar b').textContent = solo() ? `${f.ehp} / ${f.emax}` : `${f.ehp}/${f.emax}`;
  }
  foeTags(); $('foeName').hidden = !(V[vAt]?.ehp > 0);
}
function foeLabel(){                                                     // 이름은 고른 적의 발밑에. 화면 밖으로 나가지 않게 당김
  const n = $('foeName'), f = V[vAt], x = f && FOES[f.id], b = Scene.box()[vAt]; if (!n || !b) return; n.innerHTML = `${x.name}${x.boss ? '<small>우두머리</small>' : x.elite ? '<small>정예</small>' : ''}`;
  const W = $('foe').clientWidth, w = n.offsetWidth; n.style.left = Math.max(6, Math.min(W - 6 - w, b.l + b.w / 2 - w / 2)) + 'px'; n.style.setProperty('--name', b.base + 'px');
}
$('foes').onclick = e => {
  const b = e.target.closest('[data-foe]'); if (!b || busy) return; const i = +b.dataset.foe; if (i === S.fight.at){ if (sel < 0) foeTip(i); return; }
  E.aim(S, i); vAt = S.fight.at; save(); sfx.card(); introOff(); Scene.aim(vAt); foeDraw(); foeLabel(); team(); info();
};
function foeTip(i){
  const f = V[i], x = foeOf(i), st = foeState(f), row = (g, n, l) => l.length ? `<li>${anyIcon(g)}<span><b>${n}</b><br>${l.join(', ')}</span></li>` : '';
  lowPop(x.name, `<div class="ha-pic"><img src="img/${artOf(f.id)}-idle.webp" alt=""><span class="bar" role="img" aria-label="체력 ${f.ehp} / ${f.emax}"><i style="transform:scaleX(${f.ehp / f.emax})"></i><b>${f.ehp} / ${f.emax}</b></span></div><ul class="rows">${row(nextTag(f.mv)[0]?.[0] || 'n-battle', '다음 행동', moveWords(f.mv))}${row(st[0]?.[0], '상태', st.map(s => s[2]))}${row('u-info', '성질', foeWords(f.id))}</ul><p class="lore">${x.lore}</p>`);
}
function paint(F, hp, block = F.block){
  $('meFill').style.transform = `scaleX(${hp / S.maxhp})`; $('meHp').textContent = `${hp} / ${S.maxhp}`; $('me').setAttribute('aria-label', `체력 ${hp} / ${S.maxhp}`); $('battle').classList.toggle('dying', hp <= S.maxhp * .25);
  $('guard').classList.toggle('none', !block); if (block) $('guard').innerHTML = `${eu('e-def')}<b>${block}</b>`; $('guard').setAttribute('aria-label', `방어 ${block}`);
  $('energy').innerHTML = `<b>${F.energy}<small>/${ENERGY}</small></b>`; $('energy').classList.toggle('out', !F.energy); $('energy').setAttribute('aria-label', `기력 ${F.energy}`);
  $('streak').innerHTML = S.streak > 1 ? `${eu('e-burn')}${S.streak}연속` : '';
}
let logT = 0;
function logLine(t){ clearTimeout(logT); $('log').innerHTML = t.split(/(?<=[,.]) /).map(x => `<span>${esc(x)}</span>`).join(' '); $('log').classList.remove('old'); if (t) logT = setTimeout(() => $('log').classList.add('old'), 5200); }
const face = h => { const a = artOf(h); return `<span class="face f-${a}" style="background-image:url(img/${a}-idle.webp)"></span>`; };
// 얼굴 아래에 적는 말. 쌓이는 특성이 있으면 이름 대신 그 값
function memNote(h, F, q, tired){
  const k = q.kits[h]; if (tired) return '지침'; if (h === 'foreman' && F.psi >= 1) return `압력 ${Math.round(F.psi)}`; if (h === 'rookie' && S.grow) return `+${pct(E.growth(S, k))}`;
  if (h === 'changer' && F.fix) return `고정 ${F.fix}장`; if (h === 'guard' && F.tail?.at === F.at && F.tail.n){ const s = k.sk.includes('gua3a'); return `피해 +${Math.min(s ? 20 : 12, F.tail.n * (s ? 5 : 3))}`; }
  return HEROES[h].name.split(' ').pop();
}
function team(){
  const F = S.fight, q = E.squad(S), c = F.hand[sel], at = $('team').contains(document.activeElement) && document.activeElement.dataset;
  $('team').innerHTML = S.party.map(h => { const need = q.kits[h].need, n = F.ch[h] || 0, on = n >= need, tired = E.tired(S, h, q), fit = c && !c.curse && E.matches(S, h, c), p = c && Math.round(E.power(S, h, c, q) * 100), nm = HEROES[h].name;
    return `<div class="mem${who === h && c ? ' on' : ''}${tired ? ' tired' : ''}"><button type="button" class="m-pick" data-h="${h}" style="--p:${Math.min(1, n / need)}" aria-pressed="${who === h && !!c}" aria-label="${nm}${c ? `, ${fit ? '특기, ' : ''}위력 ${p}%` : ''}${tired ? ', 지침' : ''}, 기술 충전 ${n}/${need}">${face(h)}</button>${c ? `<span class="m-pct${fit ? ' fit' : ''}">${p}%</span>` : ''}<span class="m-t">${memNote(h, F, q, tired)}</span>
      <button type="button" class="m-skill${on ? ' ready' : ''}" data-s="${h}" ${on ? '' : 'disabled'} aria-label="${HEROES[h].act.name}, 충전 ${n}/${need}">${HEROES[h].act.name}</button></div>`; }).join('');
  if (at) $('team').querySelector(at.h ? `[data-h=${at.h}]` : `[data-s=${at.s}]`)?.focus({preventScroll:true});   // 다시 그려도 키보드 초점 유지
}
function tray(){
  redo($('tray'), `<div class="t-items">${S.items.map((i, k) => `<button type="button" data-item="${k}" aria-label="${SUPPLY[i].name}: ${SUPPLY[i].text}">${gi('c-' + i)}</button>`).join('')}</div><button type="button" class="t-relics" data-relics aria-label="유물 ${S.relics.length}개 보기">${S.relics.slice(-7).map(r => gi('r-' + r)).join('')}</button>`);
  $('tray').hidden = !S.items.length && !S.relics.length;
}
/* 손패. 카드마다 요소 하나를 계속 쓰고 자리만 옮김. 새로 뽑은 카드만 날아 들어옴 */
const held = new WeakMap();
function hand(){
  const H = S.fight.hand, box = $('hand'), q = S.party.includes('changer') && E.squad(S); let fresh = 0; box.classList.remove('away');
  const L = H.map((c, i) => {
    let b = held.get(c); const rate = q && !c.curse ? E.rate(S, c, q) : 0, cls = `${slipCls(c)}${E.canPlay(S, i) ? '' : ' no'}`;
    if (!b?.isConnected || b.classList.contains('gone')){ b = document.createElement('button'); b.type = 'button'; held.set(c, b); b.style.setProperty('--i', fresh++); b.fresh = 1; }
    redo(b, slipIn(c, rate)); b.className = cls + (b.fresh ? ' deal' : ''); b.dataset.i = i; b.setAttribute('aria-label', slipSay(c)); if (b.fresh){ b.fresh = 0; setTimeout(() => b.classList.remove('deal'), 900); } return b;
  });
  [...box.children].forEach(x => L.includes(x) || x.classList.contains('gone') || x.remove()); L.forEach((b, i) => { if (box.children[i] !== b) box.insertBefore(b, box.children[i] || null); }); dealt = true; fan(); info();
}
// 손패 놓기: 네 장까지는 효과 숫자가 가려지지 않게 폭을 맞추고, 더 많으면 조금씩 겹침
function fan(){
  const l = [...$('hand').querySelectorAll('.slip:not(.gone)')], n = l.length, cs = getComputedStyle($('battle')), cw = parseFloat(cs.getPropertyValue('--cw')) || 104, k = +cs.getPropertyValue('--pop') || 1.5, W = $('battle').clientWidth, turn = Math.min(3, 8 / n), lean = cw * 1.2 * Math.sin((n - 1) / 2 * turn * Math.PI / 180);
  const w = Math.max(Math.min(cw, 72), Math.min(cw, (W - 8 - lean * 2 + 5 * (n - 1)) / n)), side = W / 2 - w / 2 - lean - 4, gap = n > 1 ? Math.min(w * .97, side * 2 / (n - 1)) : 0, edge = W / 2 - cw * k / 2 - 5, push = (cw * k - w) * .45;
  l.forEach((b, i) => {
    const t = i - (n - 1) / 2, on = i === sel, put = {x:on ? Math.max(-edge, Math.min(edge, t * gap)) : Math.max(-side, Math.min(side, t * gap + (sel < 0 ? 0 : Math.sign(i - sel) * push))), y:on ? 0 : Math.abs(t) ** 1.7 * w * .021 + (sel < 0 ? 0 : cw * .1), r:on ? 0 : t * turn, k:on ? k : (w / cw).toFixed(3)};
    b.style.setProperty('--x', put.x.toFixed(1) + 'px'); b.style.setProperty('--y', put.y.toFixed(1) + 'px'); b.style.setProperty('--r', put.r.toFixed(2) + 'deg'); b.style.setProperty('--k', put.k); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on);
  });
}
const stow = () => { const l = [...$('hand').children]; l.forEach(b => b.classList.add('gone')); $('hand').classList.add('away'); setTimeout(() => l.forEach(b => b.remove()), 260); $('solve').hidden = true; $('end').hidden = false; $('end').disabled = true; $('end').classList.remove('primary'); };   // 남은 카드를 거둠
function info(){
  const F = S.fight, c = F.hand[sel], any = F.hand.some((_, i) => E.canPlay(S, i)), w = E.weak(S); if (c) $('log').classList.add('old');
  $('solve').hidden = !c; $('end').hidden = !!c; $('solve').disabled = !c || !E.canPlay(S, sel); $('solve').textContent = '풀기'; $('solve').setAttribute('aria-label', c && who ? `${ro(HEROES[who].name)} 풀기` : '풀기'); $('end').disabled = false;
  $('end').classList.toggle('primary', !any); Scene.aimAll(!!c && !c.curse && !!CARDS[c.c].all);
  const buff = [F.next && `다음 공격 카드 위력 ${F.next}배`, F.red && `다음 공격 카드 피해 ${F.red} 증가`, F.free && '다음 카드는 기력이 들지 않음', F.fit && `다음 카드의 기력 1 감소, 위력 ${pct(F.fit)} 증가`, F.tn?.share && `이번 턴 위력 ${pct(F.tn.share)} 증가`, F.tn?.soup && '이번 턴에 아무도 지치지 않음', F.hint && '다음 문제에 힌트', F.rush && '다음 정답의 위력 40% 증가', F.cut && `적의 다음 공격 ${F.cut} 감소`, w && `적의 다음 공격 ${pct(w)} 감소`].filter(Boolean).join(', ');
  redo($('info'), !c ? buff : c.curse ? `<b>저주</b> 맞히면 체력을 4 회복해요. 들고 턴을 넘기면 체력이 2 줄어요.` : `${E.canPlay(S, sel) ? '' : '<b>기력 부족</b> '}${effLong(c)}`);
}
function banner(t, c = ''){ $('foe').querySelector('.banner')?.remove(); const p = document.createElement('p'); p.className = 'banner ' + c; p.setAttribute('aria-hidden', 'true'); p.textContent = t; $('foe').append(p); setTimeout(() => p.remove(), 1060); }
$('hand').onclick = e => {
  const b = e.target.closest('.slip'); if (!b || busy) return; const i = +b.dataset.i; introOff();
  if (i === sel && E.canPlay(S, i)) return begin();
  sel = i; who = E.best(S, i); sfx.card();
  $('hand').querySelectorAll('.deal').forEach(x => x.classList.remove('deal')); fan(); team(); info();
};
$('battle').addEventListener('click', e => { if (sel < 0 || busy || !e.target.closest('.stage, .hand') || e.target.closest('.slip, .foe-t')) return; sel = -1; who = null; fan(); team(); info(); });   // 빈 곳을 누르면 고른 카드를 내려놓음
$('team').onclick = async e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if (b.dataset.h){ if (sel < 0) return heroTip(b.dataset.h); who = b.dataset.h; sfx.card(); team(); info(); }
  if (b.dataset.s){ const h = b.dataset.s, ev = E.skill(S, h); if (!ev) return; await cast(h, HEROES[h].act.name, ev); }
};
// 전투 중에 보는 동료: 기술과 지금 충전, 칸을 누르면 특성과 스킬 설명
function heroTip(h){
  const k = HEROES[h], q = E.squad(S), kit = q.kits[h], n = S.fight.ch[h] || 0, one = (g, kind, x) => ({i:g, kind, n:x.name, t:x.text}), mug = x => `<span class="medal">${face(x)}</span>`;
  gridPop(k.name, [{i:mug(h), kind:'', n:'고유 특성', t:k.trait}, ...kit.sk.map(id => k.skills.flat().find(x => x.id === id)).map(x => one(anyIcon(skillPic(x.text)), '스킬', x)), ...kit.tr.map(t => one(traitPic(t), '선택 특성', TRAITS[t])),
    ...q.combo.filter(c => COMBOS[c].of.includes(h)).map(c => one(mug(COMBOS[c].of.find(x => x !== h)), '조합 특성', COMBOS[c]))], '',
    `<div class="ha-pic"><img src="img/${artOf(h)}-act.webp" alt=""><h3>${k.act.name}</h3><span class="ha-pips" role="img" aria-label="충전 ${Math.min(n, kit.need)}/${kit.need}칸">${Array.from({length:kit.need}, (_, i) => `<i${i < n ? '' : ' class="no"'}></i>`).join('')}</span></div><p class="ha-t">${k.act.text}</p>`);
}
/* 물건을 칸에 늘어놓고, 누른 것만 아래에 설명. l은 [{i 그림, n 이름, g 등급이나 kind 갈래, t 글}]. head가 있으면 그 아래에 놓고 화면 밑에서 올라옴 */
function gridPop(title, l, none, head = ''){
  if (!l.length) return pop(title, `<p class="empty">${none}</p>`);
  const b = (head ? lowPop : pop)(title, `${head}<div class="cells">${l.map((x, i) => `<button type="button" class="cell${x.g ? ` r${x.g}` : ''}" data-cell="${i}" aria-label="${x.n}">${x.i}</button>`).join('')}</div><div class="cell-say" aria-live="polite"></div>`), all = [...b.querySelectorAll('.cell')];
  const say = k => { const x = l[k]; all.forEach((c, i) => c.setAttribute('aria-pressed', i === k)); b.querySelector('.cell-say').innerHTML = `<h3>${x.n}</h3>${x.kind === undefined ? gtag(x.g) : `<small>${x.kind}</small>`}<p>${x.t}</p>`; };
  b.querySelector('.cells').onclick = e => { const c = e.target.closest('[data-cell]'); if (c){ sfx.card(); say(+c.dataset.cell); } }; say(0);
}
const relicPop = () => gridPop('가진 유물', S.relics.map(r => ({i:gi('r-' + r), n:RELICS[r].name, g:RELICS[r].g, t:RELICS[r].text})), '정예를 쓰러뜨리거나 서류함을 열면 유물을 얻어요. 매점에서도 살 수 있어요.');
$('tray').onclick = e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if ('relics' in b.dataset) return relicPop();
  const i = +b.dataset.item, it = SUPPLY[S.items[i]];
  pop(it.name, `<div class="big-i">${gi('c-' + S.items[i])}</div><p>${it.text}</p>`, '쓰기', async () => { const ev = E.useItem(S, i); if (ev) await cast(null, it.name, ev); }, '닫기');
};
$('solve').onclick = () => begin();
function paintSound(){ document.querySelectorAll('[data-sound]').forEach(b => { b.innerHTML = eu(snd ? 'u-snd' : 'u-mute'); b.setAttribute('aria-label', snd ? '소리 끄기' : '소리 켜기'); }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-sound]'); if (b){ snd = !snd; store.set('snd', snd); paintSound(); sfx.stamp(); } });
$('quit').onclick = () => { if (busy) return; introOff(); save(); hub(); };
function fx(txt, cls = '', p){ const d = document.createElement('div'); d.className = 'fx ' + cls; d.innerHTML = txt; d.setAttribute('aria-hidden', 'true'); if (p){ const s = cls.includes('sm') ? 34 : 60; d.style.setProperty('--fx', Math.max(s, Math.min($('foe').clientWidth - s, p.x)) + 'px'); d.style.setProperty('--fy', Math.max(cls.includes('big') ? 104 : s + 4, p.y - 22) + 'px'); } $('foe').append(d); setTimeout(() => d.remove(), 1300); }
function bump(el, c){ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), 450); }
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINE = {
  crit:['거짓의 급소를 꿰뚫었다.','한 획으로 끝장을 냈다.','장부는 거짓말을 하지 않는다.','지운 자국까지 보인다.'],
  kill:['또 하나가 문서고의 먼지로 돌아간다.','마감까지 한 걸음 더.','봉투가 접히고 바닥이 조용해진다.'],
  miss:['먹물만 번졌다.','전표가 손에서 바스러진다.','펜 끝이 헛돌았다.'],
  low:['촛불이 꺼져 간다. 물러설 곳은 없다.','손이 떨린다. 그래도 읽을 수는 있다.'],
  back:['묵은 빚 하나를 갚았다.','같은 자리에서 두 번 넘어지지 않는다.']
};
const line = k => pickOne(LINE[k]);
/* 일어난 일을 글로. 여러 적이 맞은 피해는 한 덩어리로 묶음 */
const hitSums = l => [...new Set(l.map(x => x.at))].map(i => l.filter(x => x.at === i).reduce((a, x) => a + x.n, 0)), oneOrAll = l => new Set(l).size < 2 ? l[0] : l.join(', ');
const whose = x => `${FOES[V[x.at]?.id]?.name || '적'}`;
function evText(x){
  return {block:() => `방어 ${x.n}`, burn:() => `상각 ${x.n}`, mark:() => `받는 피해 ${x.n}% 증가`, cut:() => `적의 다음 공격 ${x.n} 감소`, heal:() => x.n ? `체력 ${x.n} 회복` : '', energy:() => `기력 ${x.n} 회복`, coin:() => x.back ? `잔돈 ${x.n} 되찾음` : `잔돈 ${x.n}`, down:() => `${whose(x)} 쓰러짐`, revive:() => `${whose(x)} 다시 일어남`,
    fizzle:() => line('miss'), saved:() => '이월결손금이 저주를 막음', safe:() => '재감사로 저주 없음', block0:() => '방패지기가 막아 카드를 돌려받음', curse:() => `저주 카드 추가: ${CARDS[x.c].name}`, lift:() => (x.n === 0 ? '해제할 저주 없음' : '저주 해제') + (x.heal ? `, 체력 ${x.heal} 회복` : ''), stay:() => '저주가 풀리지 않음', echo:() => '한 번 더 발동', draw:() => `카드 ${x.n}장 뽑음`, weak:() => `적의 다음 공격 ${x.n}% 감소`, buff:() => x.text, rage:() => x.text, grow:() => x.text || `공격력 ${x.n} 증가`, star:() => `${CARDS[x.c].name} 별 ${x.n}개`}[x.t]?.() || '';
}
function tale(ev){                                                   // 한 동작에서 일어난 일을 한 줄로
  const hit = ev.filter(x => x.t === 'hit'), sp = ev.filter(x => x.t === 'splash'), out = [], burn = ev.filter(x => x.t === 'burn');
  if (hit.length) out.push(`${hit[0].crit ? line('crit') + ' ' : ''}피해 ${oneOrAll(hitSums(hit.filter(x => !x.echo)))}`); if (sp.length) out.push(`다른 적에게 피해 ${oneOrAll(hitSums(sp))}`); if (burn.length) out.push(`상각 ${oneOrAll(burn.map(x => x.n))}`);
  const down = ev.filter(x => x.t === 'down').length; for (const x of ev) if (!['hit','splash','burn'].includes(x.t) && !(x.t === 'down' && down > 1)) out.push(evText(x)); if (down > 1) out.push(`적 ${down}마리 쓰러짐`); return out.filter(Boolean).join(', ').replace(/\.,/g, '.');
}
// 일어난 일 하나를 화면의 적 상태에 반영
function reflect(x, F){
  const f = V[x.at]; if (x.t === 'call'){ V[x.to] = {...F.foes[x.to], ehp:F.foes[x.to].emax, burn:0, str:0, mark:0, eblock:0, mv:null}; return; } if (!f) return;
  if (x.hp !== undefined) f.ehp = x.hp; if (x.raw > x.n) f.eblock = Math.max(0, f.eblock - x.raw + x.n);
  if (x.t === 'burn') f.burn += x.n; if (x.t === 'mark') f.mark = x.n / 100; if (x.t === 'guard') f.eblock = x.n; if (x.t === 'grow') f.str += x.n; if (x.t === 'rage'){ f.str += 3; f.eblock += 8; }
  if (x.t === 'down'){ f.ehp = f.burn = f.mark = f.eblock = 0; f.mv = null; }
}
const later = x => x.t === 'revive' || x.t === 'rage' || !!x.bond, small = n => solo() ? '' : ' sm', atsOf = l => [...new Set(l.map(x => x.at))], felled = l => atsOf(l.filter(x => x.t === 'down' || x.t === 'revive'));
// 다시 일어나기, 짝을 잃은 분노, 체력이 절반일 때의 분노
async function aftermath(l, F){
  for (const x of l){
    if (later(x)){ reflect(x, F); foeDraw(); }
    if (x.t === 'revive'){ logLine(evText(x)); sfx.block(); await Scene.rise(x.at); }
    else if (later(x)){ Scene.growl(x.at); fx('분노', 'mine' + small(), Scene.spot(x.at, .4)); logLine(`${x.text}, 공격력 ${x.n || 3} 증가`); await wait(solo() ? 620 : 460); }
  }
}
/* 기술·소모품 연출. 피해가 있으면 타격, 없으면 보조 */
const BLOW = {stoker:'furnace', scale:'weigh', sweeper:'wash'}, HITS = {sweeper:'broom', cook:'ladle', guard:'baton', changer:'toss', tailor:'snip', winder:'gear'};
async function cast(h, name, ev){
  busy = true; const F = S.fight, hp = S.hp, r = E.settle(S), won = r && r !== 'lose', hit = ev.filter(x => x.t === 'hit'), ats = atsOf(hit), n = Math.max(0, ...hit.map(x => x.n)), lit = ev.find(x => x.t === 'mark'), act = h || S.party[0], words = tale(ev); save(); sel = -1; dealt = true; Scene.quiet(); introOff(); Scene.aimAll(false);
  const done = () => { ev.forEach(x => later(x) || reflect(x, F)); foeDraw(); paint(F, hp); }; logLine(words || name);
  if (n) await Scene.strike(act, BLOW[h] || 'fire', {crit:n > 24, name, at:ats[0], all:ats.length > 1 ? ats : null, down:won ? [] : felled(ev)}, (p, ps) => { ats.forEach((i, k) => { const m = hit.filter(x => x.at === i).reduce((a, x) => a + x.n, 0); fx(m || '막힘', (n > 24 && ats.length < 2 ? 'big' : '') + (ats.length > 1 ? ' sm' : ''), ps[k]); }); sfx.crit(); done(); });
  else if (lit) await Scene.lamp(act, lit.at, {name}, p => { fx(`피해 +${lit.n}%`, 'ok', p); sfx.block(); done(); });
  else {
    const of = t => ev.find(x => x.t === t && x.n > (t === 'block' ? 3 : 0)), b = of('block'), l = of('heal'), k = of('weak') || of('cut'), e = of('energy'), d = of('draw');
    await Scene.support(act, {name, guard:!!b, heal:!!l}, () => { fx(b ? `방어 ${b.n}` : l ? `회복 ${l.n}` : k ? `적 공격 −${k.n}${k.t === 'weak' ? '%' : ''}` : e ? `기력 +${e.n}` : d ? `카드 ${d.n}장` : '발동', 'ok', stageMid()); sfx.block(); done(); });
  }
  if (r) return finish(r); await aftermath(ev, F);
  battle(); busy = false;
}
const toss = (b, ok) => { if (!b?.isConnected) return; b.classList.add('gone', ok ? 'play' : 'fail'); setTimeout(() => b.remove(), ok ? 220 : 420); };   // 낸 카드가 적에게 날아가거나 바스러짐
async function after({ev, c, res, h, old, card}){
  const F = S.fight, hp = S.hp, r = E.settle(S), won = r && r !== 'lose', has = t => ev.find(x => x.t === t), d = CARDS[c.c], name = d.name; save(); busy = true; dealt = true; sel = -1; Scene.quiet(); introOff(); Scene.aimAll(false); $('team').querySelectorAll('.m-pct').forEach(x => x.remove()); toss(card, res.ok); r ? stow() : hand();
  // 셈술사의 재발동은 앞뒤로 나눠 보여 줌. side는 카드 공격이 아닌 피해(유물, 전설 장비)
  const cut = ev.findIndex(x => x.t === 'echo'), A = cut < 0 ? ev : ev.slice(0, cut), B = cut < 0 ? [] : ev.slice(cut), hit = l => l.filter(x => x.t === 'hit' && !x.side), spl = l => l.filter(x => x.t === 'splash'), sum = (l, i) => l.filter(x => x.at === i).reduce((a, x) => a + x.n, 0);
  const put = l => { l.forEach(x => later(x) || reflect(x, F)); foeDraw(); paint(F, hp); }, words = (old && res.ok ? line('back') + ' ' : '') + tale(ev), say = () => logLine(words), dead = (l, i) => won ? [] : felled(l).filter(x => i.includes(x));
  // 곁들인 피해와 재발동처럼 제자리에서 맞는 적
  const near = async (l, hits, cls = '') => { const ats = atsOf(hits); if (ats.length) await Scene.splash(ats, dead(l, ats), (i, p) => { fx(sum(hits, i) || '막힘', 'sm ' + cls, p); if (i === ats[0]){ sfx.hit(); put(l); } }); else put(l); };
  if (c.curse){ say(); paint(F, hp); await Scene.lift(!!has('lift')); const s = ev.filter(x => x.t === 'hit'); if (s.length) await near(ev, s); }
  else if (has('fizzle')){ say(); paint(F, hp); fx(has('block0') ? '막아 냄' : '불발', 'miss'); await Scene.fizzle(h, {name, curse:!!has('curse')}); bark(h, 'wrong'); }
  else if (hit(A).length){
    const H = hit(A), ats = atsOf(H), crit = H[0].crit, all = ats.length > 1, mine = A.filter(x => !(spl(A).length && x.at !== undefined && !ats.includes(x.at))), rest = A.filter(x => !mine.includes(x)), H2 = hit(B), here = H2.length && !all && !felled(A).includes(ats[0]) && atsOf(H2).join() === ats.join() && !spl(B).length;
    await Scene.strike(h, d.pierce ? 'pierce' : HEROES[h].hit === 'fire' && d.over ? 'coins' : HITS[h] || HEROES[h].hit, {crit, weak:!!res.half, name, at:ats[0], all:all ? ats : null, echo:here, down:dead(here ? ev : A, ats)}, (p, ps) => {
      ats.forEach((i, k) => { const n = sum(H, i) || '막힘'; fx(crit && !all ? `<small>치명타</small>${n}` : n, crit ? all ? 'big sm' : 'big' : all ? 'sm' : '', ps[k]); }); crit ? sfx.crit() : sfx.hit(); put(mine); say();
      if (here) setTimeout(() => { FX.hit('fire', p, {weak:1}); fx(`<small>한 번 더</small>${sum(H2, ats[0])}`, '', {x:p.x - 40, y:p.y + 60}); sfx.hit(); put(B); }, 260);
    });
    if (spl(A).length) await near(rest, spl(A)); if (!won) await aftermath(A, F);
    if (B.length && !here){ const s = [...H2, ...spl(B)]; await near(B, s, 'echo'); if (!won) await aftermath(B, F); } else if (here && !won) await aftermath(B, F);
    if (!r && crit) bark(h, 'crit');
  } else { await Scene.support(h, {name, guard:!!has('block'), heal:!!has('heal')?.n}, () => { const b = has('block'); fx(b ? `방어 ${ev.filter(x => x.t === 'block').reduce((a, x) => a + x.n, 0)}` : '발동', 'ok', stageMid()); sfx.block(); put(ev); say(); }); if (!won) await aftermath(ev, F); }
  if (r) return finish(r);
  battle(); busy = false; coachDue();
}
/* 턴 넘기기. 적이 여럿이면 한 마리에 0.45초 안팎으로 짧게 이어 감 */
$('end').onclick = async () => {
  if (busy) return; busy = true; sel = -1; who = null; Scene.quiet(); introOff(); Scene.aimAll(false); team();      // 전투가 이 턴에 끝나면 S.fight가 사라지므로 먼저 그림
  const F = S.fight, hp0 = S.hp; let h = hp0, b = F.block; const ev = E.endTurn(S), r = E.settle(S), won = r && r !== 'lose', log = []; save();
  const say = x => { if (x) log.push(x); logLine(log.slice(-3).join(', ')); }, now = () => { foeDraw(); paint(F, h, b); }, W = () => $('foe').clientWidth, HH = () => $('foe').clientHeight, us = () => ({x:W() * .28, y:HH() * .62});
  stow(); redo($('info'), ''); now(); banner('적의 차례', 'foe');
  const own = /^(down|revive|coin|energy|block|heal|burn|rage)$/, last = ev.map(x => x.t).lastIndexOf('burnhit'); let i = 0;
  const side = x => { if (x.t === 'cursehit'){ h = x.me; if (!x.n) return 0; say(`저주 피해 ${x.n}`); fx(x.n, 'mine', us()); sfx.hurt(); now(); return Scene.lift(false); } if (x.t === 'block'){ b += x.n; say(`방어 ${x.n}`); now(); } if (x.t === 'carry') say(`남은 기력 ${x.n}을 다음 턴으로 넘김`); if (x.t === 'charge') say(`세 사람 기술 충전 ${x.n}칸`); if (x.t === 'stand'){ h = x.me; say(`체력 ${x.n}으로 버팀`); fx('버팀', 'ok', us()); sfx.block(); now(); return wait(420); } if (x.t === 'late'){ V.forEach(f => { if (f.ehp > 0) f.str += x.n; }); say(`밤이 깊어져 공격력 ${x.n} 증가`); now(); } if (x.t === 'skip'){ say('시계가 멈춰 적의 차례를 건너뜀'); return wait(500); } return 0; };
  for (; i < ev.length && ev[i].t !== 'burnhit' && !(ev[i].at >= 0); i++) await side(ev[i]);
  if (last >= i){                                                      // 상각: 모두 한꺼번에
    let j = last + 1; while (j < ev.length && (own.test(ev[j].t) || ev[j].bond)) j++; const l = ev.slice(i, j), hits = l.filter(x => x.t === 'burnhit'); i = j;
    await Scene.burn((p, k) => { fx(hits.filter(x => x.at === k).reduce((a, x) => a + x.n, 0), small().trim(), p); if (k === hits[0].at){ sfx.hit(); say(`상각 피해 ${oneOrAll(hitSums(hits))}`); l.forEach(x => { if (!later(x)) reflect(x, F); if (x.t === 'block') b += x.n; if (!['burnhit','burn'].includes(x.t) && !later(x)) say(evText(x)); }); now(); } }, 'fire', atsOf(hits));
    if (!won){ if (felled(l).length) await Scene.drop(felled(l)); await aftermath(l, F); }
  }
  const turns = []; for (; i < ev.length; i++){ const x = ev[i], t = turns[turns.length - 1], a = /^(foe|guard|grow|steal|call|tire|jam|curse)$/.test(x.t) && !x.bond ? x.at : -1; a >= 0 && t?.at !== a ? turns.push({at:a, l:[x]}) : t ? t.l.push(x) : turns.push({at:-1, l:[x]}); }
  const quick = V.filter(f => f.ehp > 0).length > 1;
  for (const t of turns){
    if (quick) $('foe').querySelectorAll('.fx').forEach(d => d.classList.add('bye'));
    const f = V[t.at], hit = t.l.find(x => x.t === 'foe'); if (f){ f.eblock = 0; f.mv = null; foeDraw(); }
    if (hit) await Scene.foeHit(foeOf(t.at).name, hit.times || 1, hit.n, p => { h = hit.me; b = Math.max(0, b - hit.blocked); fx(hit.n || '막음', hit.n ? 'mine' : 'ok', p); hit.n ? (sfx.hurt(), bump($('me'), 'hitme')) : sfx.block(); say(hit.n ? `피해 ${hit.n} 받음` : `피해 ${hit.blocked} 막음`); now(); }, {at:t.at, quick});
    else if (f && quick) Scene.nod(t.at, t.l.some(x => x.t === 'guard'));
    for (const x of t.l){
      const where = () => Scene.spot(x.at, .4), sm = small(), pause = quick ? 0 : 480;
      if (x.t === 'foe') continue;
      if (x.t === 'counter'){ await Scene.burn(p => { reflect(x, F); fx(x.n, sm.trim(), p); sfx.hit(); say(`적에게 돌려준 피해 ${x.n}`); now(); }, 'weigh', [x.at]); if (!won && felled(t.l).includes(x.at)) await Scene.drop([x.at]); }
      else if (x.t === 'drain'){ reflect(x, F); Scene.sip(x.at); fx(`+${x.n}`, 'heal' + sm, where()); say(`적이 체력 ${x.n} 회복`); now(); await wait(pause); }
      else if (x.t === 'steal'){ Scene.grab(x.at); fx(`잔돈 −${x.n}`, 'mine sm', us()); say(`잔돈 ${x.n}을 도둑맞음`); await wait(pause); }
      else if (x.t === 'guard'){ reflect(x, F); say(`${foeOf(x.at).name} 방어 ${x.n}`); now(); if (!quick){ Scene.nod(x.at, 1); await wait(420); } }
      else if (x.t === 'grow' && !x.bond){ reflect(x, F); if (!quick) Scene.growl(x.at); say(`공격력 ${x.n} 증가`); now(); await wait(pause); }
      else if (x.t === 'call'){ reflect(x, F); if (quick) await wait(260); say(`${FOES[x.id].name} 나타남`); await Scene.rest(); Scene.foes(V.map(v => ({id:v.id, out:!(v.ehp > 0)})), vAt); foeRow(); await Scene.join(x.to); }
      else if (x.t === 'tire' || x.t === 'jam'){ if (!quick) Scene.growl(x.at); say(x.t === 'tire' ? `자료 요구에 시달려 기력 ${x.n} 감소` : `서류가 밀려 뽑는 카드 ${x.n}장 감소`); await wait(pause); }
      else if (x.t === 'curse'){ quick ? FX.smoke(us().x, HH() * .62, W() * .16, 14, '#6d2b6b') : Scene.lift(false); say(`저주 카드 추가: ${CARDS[x.c].name}`); await wait(pause); }
      else if (x.at === undefined) await side(x); else if (!later(x) && x.t !== 'grow'){ reflect(x, F); say(evText(x)); now(); }
    }
    if (f && quick && !hit) await wait(430); if (!won) await aftermath(t.l, F);
  }
  if (quick) await Scene.rest();
  if (r){ if (r === 'lose') await wait(700); return finish(r); }
  if (S.hp <= 15 && S.hp < hp0){ logLine(line('low')); } dealt = false; battle(); banner('내 차례'); if (S.hp <= 15 && S.hp < hp0) bark(pickOne(S.party), 'low'); busy = false; setTimeout(coachDue, 700);
};
async function finish(r){
  if (r !== 'lose'){ logLine(line('kill')); sfx.die(); const said = bark(pickOne(S.party), 'win'); await Scene.die(r === 'clear', V.map((_, i) => i)); if (said) await wait(450); sfx.win(); }
  busy = false; logLine(''); Scene.quiet(); dealt = false; save(); route();
}

/* 문제. S.open.at 이 'event'이면 사건 문제 */
const isAns = (q, k) => q.accepted ? q.accepted.includes(k) : k === q.a;      // 정답이 둘로 인정된 문항이 있음
/* 푸는 데 걸린 시간. 앱이 뒤로 가 있던 동안은 세지 않음. 시간이 위력에 들어가는 사람이 풀면 남은 초를 보여 줌 */
let openAt = 0, ticking = 0;
const spent = () => ((S?.open?.ms || 0) + (openAt ? Date.now() - openAt : 0)) / 1000;
function clock(on){
  if (openAt && S?.open) S.open.ms = (S.open.ms || 0) + Date.now() - openAt; clearInterval(ticking); openAt = on && S?.open && !document.hidden ? Date.now() : 0;
  if (!openAt || S.open.at || S.open.fast !== undefined || S.fight.hand[S.open.i].curse || !(S.open.h === 'winder' || E.squad(S).combo.includes('ontime'))) return;
  const b = document.createElement('span'); b.className = 'left'; b.innerHTML = '<i></i><b></b>'; $('stake').querySelector('.left')?.remove(); $('stake').append(b); const fuse = b.firstChild, num = b.lastChild, from = QUICK - spent();
  const draw = () => { const n = Math.ceil(QUICK - spent()); num.textContent = n > 0 ? `${n}초` : `${QUICK}초 지남`; b.classList.toggle('late', n <= 0); if (n <= 0) clearInterval(ticking); }; draw(); if (from <= 0) return; ticking = setInterval(draw, 500);
  fuse.style.transform = `scaleX(${from / QUICK})`; void fuse.offsetWidth; fuse.style.transition = `transform ${from}s linear`; fuse.style.transform = 'scaleX(0)';
}
document.addEventListener('visibilitychange', () => { if (!S?.open || $('sheet').hidden) return; clock(!document.hidden); if (document.hidden) save(); });
function begin(){
  if (busy || !E.canPlay(S, sel)) return; const c = S.fight.hand[sel], q = QS[c.q], h = E.takeHint(S), cut = h && q.kind !== 'num' ? E.shuffle(['1','2','3','4'].filter(k => !isAns(q, k))).slice(0, h.n) : [];
  Scene.quiet(); introOff(); S.open = {i:sel, h:who || E.best(S, sel), order:q.kind === 'text' ? E.shuffle(['1','2','3','4']) : ['1','2','3','4'], stage:'ask', half:0, expr:'', tape:[], cut, first:!!h && q.kind === 'num', safe:h?.safe || 0, sure:h?.sure || 0, ms:0}; save(); ask();
}
const curQ = () => QS[S.open.at === 'event' ? S.open.q : S.fight.hand[S.open.i].q];
function head(q, stake, h){
  $('sheet').hidden = false; $('app').inert = true; document.body.style.overflow = 'hidden'; $('sheetTitle').textContent = CARDS[q.card].name; $('stake').innerHTML = stake; document.querySelector('.seal-stamp')?.remove();
  $('sheetArt').innerHTML = `<i style="background-image:url(ui/cards/${q.card}.webp)"></i>`; $('sheetWho').innerHTML = h ? `<span class="medal on">${face(h)}</span>` : '';
}
const pic = (f, label) => f ? `<button type="button" class="fig" data-zoom><img src="../data/past/${f.file}.webp" width="${f.w}" height="${f.h}" alt="${esc(f.alt)}">${ic('zoom')} ${label} 크게 보기</button>` : '';
const exam = q => `'26년 ${q.m}월 기출 ${q.n}번${q.law ? `, ${q.law}년 세법 기준` : ''}`;
// 질문에 딸린 자료. 질문이 문장 중간에서 끊기고 그림 안이나 그림 뒤(tail)에서 이어지는 문항이 있어, 질문 바로 아래에 붙임
const given = (q, c = 'q') => `${q.passage ? `<div class="pass">${q.passage.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}${pic(q.fig, '자료')}${q.tail ? `<p class="${c} tail">${esc(q.tail)}</p>` : ''}`;
const body = q => `<p class="src">${exam(q)}${prog[q.id]?.last === 'wrong' ? ' <b>틀렸던 문제</b>' : ''}</p><p class="q">${esc(q.q)}</p>${given(q)}`;
function ask(){
  const o = S.open, q = curQ(), c = o.at ? null : S.fight.hand[o.i]; if (o.stage === 'spot') return spot();
  head(q, !c ? EVENTS[S.event.id].name : c.curse ? '맞히면 저주 해제' : `${effIcons(c).map(([k, n]) => `<span>${eu(k)}${n}</span>`).join('')}<span>위력 ${pct(E.power(S, o.h, c, E.squad(S)))}</span>`, o.h); clock(true);
  const typed = q.kind === 'num' && !o.half;
  $('sheetBody').innerHTML = body(q) + (o.first || (q.kind === 'num' && o.half) ? `<div class="why"><h3>풀이 힌트</h3>${esc(q.hint)}</div>` : '') + (typed ? '' : `${q.ofig ? pic(q.ofig, '보기 표') : ''}<div class="opts">${o.order.map((k, i) => `<button type="button" class="opt" data-k="${k}" ${o.cut?.includes(k) ? 'disabled' : ''}><span class="k">${i + 1}</span><span>${esc(q.o[k])}</span></button>`).join('')}</div>`);
  $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = !typed; $('sheetFoot').innerHTML = ''; if (typed) pad(q); $('sheetTitle').focus({preventScroll:true});
}
function calc(x){
  const t = x.match(/\d+\.?\d*|\.\d+|[+−×÷]/g) || []; if (!t.length) return null;
  if (t[0] === '−') t.unshift('0');
  if (t.length % 2 === 0 || t.some((v, i) => (i % 2 === 1) !== /[+−×÷]/.test(v))) return null;
  let a = [+t[0]];
  for (let i = 1; i < t.length; i += 2){ const n = +t[i + 1]; if (t[i] === '×') a.push(a.pop() * n); else if (t[i] === '÷') a.push(a.pop() / n); else a.push(t[i] === '+' ? n : -n); }
  const v = a.reduce((p, c) => p + c, 0); return isFinite(v) ? Math.round(v * 1e6) / 1e6 : null;
}
const pretty = x => x.replace(/\d+(\.\d*)?/g, m => { const [a, b] = m.split('.'); return Number(a).toLocaleString('ko-KR') + (b !== undefined ? '.' + b : ''); }).replace(/([+−×÷])/g, ' $1 ');
function pad(q){
  const o = S.open, plain = /^\d+(\.\d+)?$/.test(o.expr), u = curQ().unit || '원';
  $('sheetFoot').innerHTML = `<div class="lcd ${o.expr ? '' : 'empty'}" aria-live="polite">${o.expr ? pretty(o.expr) + (plain ? `<small>${u}</small>` : '') : `답을 숫자로 입력하세요. 단위는 ${iya(u)}.`}</div>
    <div class="tape${o.tape.length ? '' : ' none'}">${o.tape.length ? o.tape.map(v => `<button type="button" data-t="${v}">${fmt(v)}</button>`).join('') : '계산 결과가 여기 남아요. 누르면 다시 쓸 수 있어요.'}</div>
    <div class="keys">${['7','8','9','÷','지움','4','5','6','×','⌫','1','2','3','−','%','0','000','.','+','='].map(k => `<button type="button" data-p="${k}" class="${k === '=' ? 'eq' : k === '지움' ? 'clr' : /\d|\./.test(k) ? '' : 'op'}"${k === '⌫' ? ' aria-label="한 글자 지우기"' : ''}>${k === '⌫' ? eu('u-back') : k}</button>`).join('')}</div>
    <div class="pad-act"><button type="button" class="btn" data-half>보기로 풀기${o.at ? '' : '<small>위력 60%</small>'}</button><button type="button" class="btn primary" data-submit ${plain ? '' : 'disabled'}>제출</button></div>`;
}
function press(k){
  const o = S.open; let x = o.expr;
  if (k === '지움') x = ''; else if (k === '⌫') x = x.slice(0, -1);
  else if (k === '%') x = x.replace(/(\d+\.?\d*)$/, m => String(+(+m / 100).toFixed(8)));
  else if (k === '='){ const v = calc(x); if (v !== null && /[+−×÷]/.test(x) && v >= 0){ x = String(v); o.tape = [v, ...o.tape.filter(t => t !== v)].slice(0, 6); } }
  else if (/[+−×÷]/.test(k)){ if (x) x = x.replace(/[+−×÷]$/, '') + k; }
  else if (k === '.'){ if (!/\.\d*$/.test(x)) x += /\d$/.test(x) ? '.' : '0.'; }
  else if (x.length < 40) x = (x + k).replace(/(^|[+−×÷])0+(?=\d)/g, '$1');
  o.expr = x; pad();
}
$('sheetFoot').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) return press(b.dataset.p); const o = S.open;
  if (b.dataset.t){ o.expr = /[+−×÷]$/.test(o.expr) ? o.expr + b.dataset.t : b.dataset.t; return pad(); }
  if ('half' in b.dataset){ o.half = 1; save(); return ask(); }
  if ('submit' in b.dataset){ const ok = +o.expr === curQ().num; return result({ok, typed:ok}, null); }
  if ('go' in b.dataset){ closeSheet(); const p = pending; pending = null; if (p?.event) return route(); if (p) after(p); }
};
function closeSheet(){ $('sheet').hidden = true; $('app').inert = false; document.body.style.overflow = ''; }
// 고른 자리를 펜으로 칠하는 짧은 틈. 그동안은 다른 보기를 눌러도 넘김
let marking = 0;
function mark(b, then){ if (marking) return; b.classList.add('mark'); sfx.card(); if (calm()) return then(); marking = setTimeout(() => { marking = 0; if (S?.open && !$('sheet').hidden) then(); }, 190); }
$('sheetBody').onclick = e => {
  const z = e.target.closest('[data-zoom]'); if (z){ const i = z.querySelector('img').cloneNode(); $('zoom').firstElementChild.replaceChildren(i); return $('zoom').showModal(); }
  const b = e.target.closest('button'); if (!b || !S?.open) return; const q = curQ(), o = S.open;
  if (b.dataset.k){ const k = b.dataset.k, ok = isAns(q, k), fast = +(spent() <= QUICK); return mark(b, () => { if (ok && q.seg && !o.at && !S.fight.hand[o.i].curse){ o.fast = fast; o.stage = 'spot'; save(); sfx.stamp(); return spot(); } if (o.fast === undefined) o.fast = fast; result({ok, half:!!o.half}, k); }); }
  if (b.dataset.s){ const s = +b.dataset.s, hit = q.seg[s][0] === '*'; mark(b, () => result({ok:true, crit:hit, miss:!hit, tried:s}, q.a)); }
};
$('zoomClose').onclick = () => $('zoom').close();
function spot(){
  const q = curQ(); clock(false); head(q, `틀린 부분을 찾으면 치명타 ${Math.round(E.critMul(S, S.open.h) * 100) / 100}배`, S.open.h);
  $('sheetBody').innerHTML = `<p class="q">맞았어요! 이제 문장에서 틀린 부분을 눌러 보세요.</p><div class="segs">${q.seg.map((s, i) => `<button type="button" class="seg" data-s="${i}">${esc(s.replace('*', ''))}</button>`).join('')}</div>`;
  $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = true; $('sheetFoot').innerHTML = ''; $('sheetTitle').focus({preventScroll:true});
}
let pending = null;
// 학습 앱 요약노트로 가는 줄. 하던 화면은 두고 새 창으로 엶. 긴 제목은 가운뎃점 뒤에서 줄이 바뀜
const noteTo = c => SUM_OF[c] ? `<p class="note-to"><span>요약노트</span>${SUM_OF[c].map(r => `<a href="../#/note/${r}" target="_blank" rel="noopener">${SUMS[r].replaceAll('·', '\u2060·\u200b')}</a>`).join('')}</p>` : '';
// 해설. 오답 노트에서도 씀
function explain(q, {res = {ok:true}, chosen = null, order = ['1','2','3','4'], expr = '', plain} = {}){
  const u = q.unit || '원', of = s => s.match(/^[①②③④](?:[, ·]+[①②③④])*/)?.[0] || '', each = (q.steps || []).filter(of).length > 1,   // 보기를 하나씩 설명하는 해설이면 마지막 줄이 아니라 정답 보기 줄을 굵게
    list = q.steps ? `<ol class="steps${each ? ' each' : ''}">${q.steps.map(s => `<li${each && [].concat(q.accepted || q.a).some(a => of(s).includes('①②③④'[a - 1])) ? ' class="hit"' : ''}>${esc(s)}</li>`).join('')}</ol>` : ''; let h = '';
  if (res.tried !== undefined && !res.crit) h += `<p class="src">처음 고른 답은 맞았어요. 문장에서 틀린 부분은 빨간색으로 표시했어요.</p>`;
  if (q.kind === 'num') return h + `<p class="q">${res.ok && !plain ? '정답' : '정답은'} ${fmt(q.num)}${u}${!res.ok && chosen === null ? ` <span class="false">${fmt(expr)}${u}</span>` : !res.ok && chosen ? ` <span class="false">${esc(q.o[chosen])}</span>` : ''}</p><div class="why"><h3>푸는 법</h3><p>${esc(q.hint)}</p>${list}${noteTo(q.card)}</div>${body(q).replace('class="src"', 'class="src" style="margin-top:22px"')}`;
  const ans = q.seg ? q.seg.map(s => s[0] === '*' ? `<span class="false">${esc(s.slice(1))}</span>` : esc(s)).join(' ') : (q.accepted || [q.a]).map(k => `${q.ofig || q.accepted ? CIRC[+k - 1] + ' ' : ''}${esc(q.o[k])}`).join('<br>');
  return h + `<p class="q">${ans}</p><div class="why"><h3>${q.seg ? '틀린 이유' : '정답 해설'}</h3><p>${esc(q.fix)}</p>${list}${noteTo(q.card)}</div>
    <div class="opts" style="margin-top:22px"><p class="src" style="margin:0">'26년 ${q.m}월 기출 ${q.n}번: ${esc(q.q)}</p>${given(q, 'src')}${q.ofig ? pic(q.ofig, '보기 표') : ''}${order.map((k, i) => `<div class="opt ${isAns(q, k) ? 'good' : k === chosen ? 'bad' : ''}${k === chosen ? ' mine' : ''}"><span class="k">${i + 1}</span><span>${esc(q.o[k])}${isAns(q, k) ? '<small>정답</small>' : k === chosen ? '<small>내가 고른 답</small>' : ''}${q.notes?.[k] ? `<small class="n">${esc(q.notes[k])}</small>` : ''}</span></div>`).join('')}</div>`;
}
function result(res, chosen){
  clock(false); const o = S.open, q = curQ(), order = o.order, expr = o.expr; res.safe = o.safe; res.sure = o.sure; res.fast = o.fast ?? +(spent() <= QUICK); let go, stake;
  if (o.at === 'event'){ S.open = null; const out = E.eventAnswer(S, q.id, res); pending = {event:1}; go = '확인'; stake = out; }
  else { const c = {...S.fight.hand[o.i]}, card = held.get(S.fight.hand[o.i]), old = prog[q.id]?.last === 'wrong', ev = E.play(S, o.i, o.h, res); pending = {ev, c, res, h:o.h, old, card}; S.open = null; stake = res.ok ? (res.crit || res.sure && !c.curse ? '치명타' : res.half ? '위력 감소' : '발동') : '불발'; go = !res.ok ? '다음' : c.curse ? '저주 풀기' : ev.some(x => x.t === 'hit') ? '공격하기' : '카드 내기'; }
  save(); head(q, `<span class="${res.ok ? '' : 'no'}">${stake}</span>`, o.h); $('sheetBody').innerHTML = explain(q, {res, chosen, order, expr}); $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = false;
  $('sheetFoot').innerHTML = `<button type="button" class="btn ${res.ok ? 'primary' : ''} full" data-go>${go}</button>`;
  const st = document.createElement('div'); st.className = 'seal-stamp' + (res.ok ? '' : ' no'); $('paper').append(st);
  setTimeout(() => { st.style.transition = 'opacity .5s'; st.style.opacity = .13; }, 1000);
  $('paper').classList.remove('thunk'); void $('paper').offsetWidth; $('paper').classList.add('thunk'); res.ok ? sfx.stamp() : sfx.no(); $('sheetFoot').querySelector('button').focus({preventScroll:true});
}
/* 알림 창 */
function pop(title, html, ok = '닫기', fn, no){
  const d = $('pop'); d.classList.remove('low'); $('popT').innerHTML = title; $('popB').innerHTML = html; $('popF').innerHTML = `${no ? `<button type="button" class="btn" data-no>${no}</button>` : ''}<button type="button" class="btn${fn ? ' primary' : ''}" data-ok>${ok}</button>`; $('popF').hidden = ok === null;
  $('popF').onclick = e => { const b = e.target.closest('button'); if (!b) return; d.close(); if ('ok' in b.dataset && fn) fn(); };
  $('popB').onclick = null; if (!d.open) d.showModal(); $('popB').scrollTop = 0; return $('popB');
}
// 아래에서 올라오는 고르기 창. 단추 줄 없이 오른쪽 위 가위표로 닫음
function lowPop(title, html){ const b = pop(title, html, null); $('pop').classList.add('low'); return b; }
$('popX').innerHTML = eu('u-close'); $('popX').onclick = () => $('pop').close();
$('pop').onclick = e => { if (e.target === $('pop')) $('pop').close(); };
let toastT; function toast(t){ $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 2400); }

addEventListener('keydown', e => {
  if ($('zoom').open || $('pop').open || $('sheet').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (S?.open?.stage === 'ask' && curQ().kind === 'num' && !S.open.half){
    const k = {'*':'×','/':'÷','-':'−','Backspace':'⌫','Escape':'지움'}[e.key] || e.key;
    if (/^([\d.+=%]|×|÷|−|⌫|지움)$/.test(k)){ e.preventDefault(); return press(k); }
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON'){ e.preventDefault(); const b = $('sheetFoot').querySelector('[data-submit]'); b.disabled ? press('=') : b.click(); }
  } else if (/^[1-7]$/.test(e.key)) $('sheetBody').querySelectorAll('button.opt,button.seg')[e.key - 1]?.click();
});
addEventListener('resize', () => { if (S?.phase === 'battle' && !$('battle').hidden && !busy){ hand(); Scene.layout(); foeSeat(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
Scene.mount($('foe'));
