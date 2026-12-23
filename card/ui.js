const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/㈜/g, '㈜\u2060').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store = {
  get(k, d){ try { const v = localStorage.getItem('jgcard:' + k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('jgcard:' + k, JSON.stringify(v)); } catch(e){} }
};
const E = makeEngine(QS);
let prog = store.get('prog', {}), rec = store.get('rec', {runs:0, clears:0}), S = store.get('run', null), sel = -1, dealt = false, busy = false;
const save = () => { store.set('run', S); store.set('prog', prog); store.set('rec', rec); };
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const fmt = n => Number(n).toLocaleString('ko-KR', {maximumFractionDigits:6});
const CIRC = ['①','②','③','④'];
const SLIP = {atk:'공격', def:'방어', skill:'보조'};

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
  win(){ [523, 659, 784].forEach((f, i) => tone(f, .24, 'triangle', .16, 1, i * .11)); }
};
function buzz(p){ if (navigator.vibrate) try { navigator.vibrate(p); } catch(e){} }

function effText(c, up){
  const d = CARDS[c], k = up ? 1.35 : 1, r = n => Math.round(n * k), a = [];
  if (d.dmg) a.push(`공격 ${r(d.dmg)}`); if (d.block) a.push(`방어 ${r(d.block)}`);
  if (d.burn) a.push(`상각 ${r(d.burn)}`); if (d.cut) a.push(`경감 ${r(d.cut)}`);
  if (d.heal) a.push(`회복 ${r(d.heal)}`); if (d.energy) a.push('기력 1'); if (d.draw) a.push(`${d.draw}장 뽑기`);
  return a;
}
function effLong(c){
  const d = CARDS[c], a = effText(c).filter(x => !/상각|경감|기력/.test(x));
  if (d.over) a.push(`적 체력이 20보다 많으면 공격 ${d.over} 추가`);
  if (d.burn) a.push(`상각 ${d.burn}: 턴마다 피해, 1씩 감소`);
  if (d.cut) a.push(`적의 다음 공격 ${d.cut} 감소`);
  if (d.energy) a.push('기력 1 돌려받음');
  return a.join(', ');
}
function slipIn(c){
  if (c.curse) return `<span class="s-top"><span class="s-cost">0</span><span>저주</span></span><span class="s-name">${CARDS[c.c].name}</span><span class="s-eff">풀면 사라짐</span>`;
  const d = CARDS[c.c], num = c.q && QS[c.q].kind === 'num';
  return `<span class="s-top"><span class="s-cost">${d.cost}</span><span>${SLIP[d.slip]}${num ? ' · 계산' : ''}</span></span><span class="s-name">${d.name}</span><span class="s-eff">${effText(c.c, c.up).slice(0, 2).join('<br>')}</span>`;
}
function show(id){ ['title','battle','reward','over'].forEach(x => $(x).hidden = x !== id); window.scrollTo(0, 0); }

/* 처음 화면 */
function title(){
  show('title');
  const ids = Object.keys(QS), ok = ids.filter(i => prog[i]?.last === 'right').length;
  $('title').innerHTML = `<div><div class="t-stage" aria-hidden="true">${['abacus','pen','shield'].map(k => `<img src="img/${k}-idle.webp" width="${SPR[k].idle[0]}" height="${SPR[k].idle[1]}" alt="">`).join('')}</div>
    <h1>마감 전야</h1><p class="t-sub">세무 기출을 맞혀야 전표가 발동해요.<br>적 셋을 넘기면 마감이에요.</p></div>
    <ul class="rules"><li><b>전표를 고르면 문제가 나와요.</b> 맞히면 펜잡이, 방패지기, 셈술사가 나서고 틀리면 불발이에요.</li>
      <li><b>틀리면 저주 전표가 와요.</b> 손에 쥐고 턴을 넘기면 체력이 2\u00a0줄어요. 같은 단원 문제를 맞히면 사라져요.</li>
      <li><b>거짓인 부분까지 찾으면 치명타.</b> 계산 문제는 숫자를 직접 입력해야 온전한 위력이 나와요.</li></ul>
    <div class="t-act">${S ? '<button class="btn primary" id="cont" type="button">이어서 하기</button><button class="btn" id="new" type="button">새로 시작</button>' : '<button class="btn primary" id="new" type="button">시작하기</button>'}
    <p class="t-rec">${rec.runs ? `${rec.runs}판 중 ${rec.clears}판 마감 성공. ` : ''}세무 기출 ${ids.length}문항 중 ${ok}문항 맞힘</p></div>`;
  $('new').onclick = () => { S = E.newRun(); E.startFight(S, prog); rec.runs++; dealt = false; save(); route(); };
  if ($('cont')) $('cont').onclick = route;
}
function route(){
  if (!S) return title();
  if (S.phase === 'battle' && !S.open && E.settle(S)) save();          // 타격 연출 중에 닫았던 판
  if (S.phase === 'reward') return reward();
  if (S.phase === 'clear' || S.phase === 'lose') return over();
  show('battle'); sel = -1; busy = false; battle();
  if (S.open) ask();
}

/* 전투 */
function battle(){
  const F = S.fight, f = FOES[S.floor], mv = E.intent(S);
  $('floors').innerHTML = FOES.map((x, i) => `<li class="${i === S.floor ? 'on' : i < S.floor ? 'done' : ''}"${i === S.floor ? ' aria-current="step"' : ''}>${x.name}</li>`).join('');
  $('sound').innerHTML = ic(snd ? 'snd' : 'mute'); $('sound').setAttribute('aria-label', snd ? '소리 끄기' : '소리 켜기');
  const t = [];
  if (mv.atk || (!mv.guard && !mv.grow && !mv.tire)) t.push(`공격 ${mv.atk}${mv.times ? ` × ${mv.times}` : ''}`);
  if (mv.guard) t.push(`방어 ${mv.guard}`); if (mv.tire) t.push('내 기력 1 감소'); if (mv.grow) t.push(`공격력 ${mv.grow} 증가`);
  $('intent').innerHTML = `${ic(mv.grow ? 'grow' : mv.tire ? 'tire' : 'atk')}<span>다음 행동: ${t.join(', ')}</span>`;
  $('intent').className = 'intent' + (mv.atk ? '' : ' soft');
  Scene.foe(f.id); $('foeName').textContent = f.name; paint(F, S.hp);
  $('relics').innerHTML = S.relics.map(r => `<span>${RELICS[r].name}: ${RELICS[r].text}</span>`).join('');
  hand();
}
function paint(F, hp){
  $('foeFill').style.transform = `scaleX(${F.ehp / F.emax})`; $('foeHp').textContent = `${F.ehp} / ${F.emax}`;
  $('foeChips').innerHTML = [F.eblock && `방어 ${F.eblock}`, F.burn && `상각 ${F.burn}`, F.str && `공격력 +${F.str}`, F.cut && `다음 공격 −${F.cut}`].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  $('meFill').style.transform = `scaleX(${hp / MAXHP})`; $('meHp').textContent = `체력 ${hp} / ${MAXHP}`;
  $('guard').innerHTML = `${ic('def')} ${F.block}`; $('guard').setAttribute('aria-label', `방어 ${F.block}`);
  $('energy').innerHTML = `기력 ${Array.from({length:Math.max(ENERGY, F.energy)}, (_, i) => `<i class="${i < F.energy ? 'on' : ''}"></i>`).join('')}`;
  $('energy').setAttribute('aria-label', `기력 ${F.energy}`);
}
function hand(){
  const H = S.fight.hand, n = H.length, w = Math.min(520, innerWidth) - 32, cw = 98, step = n > 1 ? Math.min(cw + 8, (w - cw) / (n - 1)) : 0;
  $('hand').innerHTML = H.map((c, i) => `<button type="button" class="slip ${c.curse ? 'curse' : CARDS[c.c].slip}${i === sel ? ' sel' : ''}${E.canPlay(S, i) ? '' : ' no'}${dealt ? '' : ' deal'}" style="--i:${i};--x:${(i - (n - 1) / 2) * step - cw / 2}px" data-i="${i}" aria-pressed="${i === sel}">${slipIn(c)}</button>`).join('');
  dealt = true; info();
}
function info(){
  const c = S.fight.hand[sel], any = S.fight.hand.some((_, i) => E.canPlay(S, i));
  $('solve').disabled = !c || !E.canPlay(S, sel); $('solve').textContent = '풀기';
  $('end').classList.toggle('primary', !any); $('solve').classList.toggle('primary', any);
  if (!c) $('info').innerHTML = any ? '쓸 전표를 고르세요.' : '기력을 다 썼어요. 턴을 넘기세요.';
  else if (c.curse) $('info').innerHTML = `<b>저주, ${CARDS[c.c].name}</b><br>맞히면 사라지고 체력 4 회복. 쥐고 턴을 넘기면 체력 2 감소.`;
  else $('info').innerHTML = `<b>${CARDS[c.c].name}</b>${E.canPlay(S, sel) ? '' : ' (기력 부족)'}<br>${effLong(c.c)}`;
}
$('hand').onclick = e => {
  const b = e.target.closest('.slip'); if (!b || busy) return;
  const i = +b.dataset.i;
  if (i === sel && E.canPlay(S, i)) return begin();
  sel = i; sfx.card();
  [...$('hand').children].forEach((x, k) => { x.classList.remove('deal'); x.classList.toggle('sel', k === sel); x.setAttribute('aria-pressed', k === sel); });
  info();
};
$('solve').onclick = () => begin();
$('sound').onclick = () => { snd = !snd; store.set('snd', snd); $('sound').innerHTML = ic(snd ? 'snd' : 'mute'); $('sound').setAttribute('aria-label', snd ? '소리 끄기' : '소리 켜기'); sfx.stamp(); };
$('quit').onclick = () => { save(); title(); };
function fx(txt, cls = '', p){ const d = document.createElement('div'); d.className = 'fx ' + cls; d.innerHTML = txt; d.setAttribute('aria-hidden', 'true'); if (p){ d.style.setProperty('--fx', Math.max(60, Math.min($('foe').clientWidth - 60, p.x)) + 'px'); d.style.setProperty('--fy', Math.max(cls === 'big' ? 104 : 64, p.y - 22) + 'px'); } $('foe').append(d); setTimeout(() => d.remove(), 1300); }
function bump(el, c){ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), 450); }
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINE = {
  crit:['거짓의 급소를 꿰뚫었다.', '한 획으로 끝장을 냈다.', '장부는 거짓말을 하지 않는다.'],
  kill:['또 하나가 문서고의 먼지로 돌아간다.', '마감까지 한 걸음 더.'],
  miss:['먹물만 번졌다.', '전표가 손에서 바스러진다.'],
  low:['촛불이 꺼져 간다. 물러설 곳은 없다.']
};
const line = k => LINE[k][Math.random() * LINE[k].length | 0];

async function after({ev, c, res}){
  const log = [], F = S.fight, hp = S.hp, r = E.settle(S), hit = ev.find(x => x.t === 'hit'), has = t => ev.find(x => x.t === t);
  save(); busy = true; dealt = true; sel = -1;
  r ? $('hand').innerHTML = '' : hand();
  const show = () => paint(F, hp), [who, kind] = ACT[c.c], name = CARDS[c.c].name;
  for (const x of ev){
    if (x.t === 'hit') log.push(x.crit ? `${line('crit')} 피해 ${x.n}` : `피해 ${x.n}`);
    if (x.t === 'block') log.push(`방어 ${x.n}`);
    if (x.t === 'burn') log.push(`상각 ${x.n}`);
    if (x.t === 'cut') log.push(`다음 공격 ${x.n} 감소`);
    if (x.t === 'heal' && x.n) log.push(`체력 ${x.n} 회복`);
    if (x.t === 'energy') log.push('기력 1 회복');
    if (x.t === 'fizzle') log.push(line('miss'));
    if (x.t === 'saved') log.push('이월결손금이 저주를 막음');
    if (x.t === 'curse') log.push('다음에 뽑는 카드는 저주');
    if (x.t === 'lift') log.push(`저주 해제${x.heal ? `, 체력 ${x.heal} 회복` : ''}`);
    if (x.t === 'stay') log.push('저주가 풀리지 않음');
  }
  const tell = () => { $('log').textContent = log.join(', ').replace(/\.,/g, '.'); };
  if (c.curse){ tell(); show(); await Scene.lift(!!has('lift')); }
  else if (has('fizzle')){ tell(); show(); fx('불발', 'miss'); await Scene.fizzle(who, {name, curse:!!has('curse')}); }
  else if (hit){
    await Scene.strike(who, kind, {crit:hit.crit, weak:!!res.half, name}, p => { fx(hit.crit ? `<small>치명타</small>${hit.n}` : hit.n || '막힘', hit.crit ? 'big' : '', p); hit.crit ? sfx.crit() : sfx.hit(); show(); tell(); });
  } else await Scene.support(who, {name, heal:!!has('heal')}, () => { const b = has('block'); fx(b ? `방어 ${b.n}` : '기력 1', 'ok', {x:$('foe').clientWidth * .4, y:$('foe').clientHeight * .5}); sfx.block(); show(); tell(); });
  if (r){ if (r !== 'lose'){ $('log').textContent = line('kill'); sfx.die(); await Scene.die(r === 'clear'); } return finish(r); }
  battle(); busy = false;
}
$('end').onclick = async () => {
  if (busy) return; busy = true; sel = -1;
  const F = S.fight, mv = E.intent(S), foe = FOES[S.floor], hp0 = S.hp, e0 = F.ehp, b0 = F.block, ev = E.endTurn(S, prog), hp = S.hp, r = E.settle(S); save();
  const log = [], say = x => { log.push(x); $('log').textContent = log.join(', '); };
  let h = hp0, e = e0; const now = () => paint({...F, ehp:e, block:b0}, h);
  $('hand').innerHTML = ''; $('info').textContent = '적의 차례예요.'; $('solve').disabled = true; now();
  for (const x of ev){
    if (x.t === 'cursehit'){ h -= x.n; say(`저주 피해 ${x.n}`); fx(x.n, 'mine', {x:$('foe').clientWidth * .28, y:$('foe').clientHeight * .5}); sfx.hurt(); now(); await Scene.lift(false); }
    if (x.t === 'burnhit') await Scene.burn(p => { e = Math.max(0, e - x.n); fx(x.n, '', p); sfx.hit(); say(`상각 피해 ${x.n}`); now(); });
    if (x.t === 'foe') await Scene.foeHit(foe.name, mv.times || 1, x.n, p => { h = Math.max(0, h - x.n); fx(x.n || '막음', x.n ? 'mine' : 'ok', p); x.n ? (sfx.hurt(), bump($('me'), 'hitme')) : sfx.block(); say(x.n ? `피해 ${x.n} 받음` : `피해 ${x.blocked} 전부 막음`); now(); });
    if (x.t === 'grow'){ Scene.growl(); say('가산세가 불어나 공격력 증가'); await wait(520); }
    if (x.t === 'tire'){ Scene.growl(); say('자료 요구에 시달려 이번 턴 기력 감소'); await wait(520); }
  }
  if (r){ if (r !== 'lose'){ $('log').textContent = line('kill'); sfx.die(); await Scene.die(r === 'clear'); } else await wait(700); return finish(r); }
  if (hp <= 15 && hp < hp0) $('log').textContent = line('low');
  dealt = false; battle(); busy = false;
};
function finish(r){
  busy = false;
  if (r === 'clear') rec.clears++;
  if (r !== 'lose') sfx.win();
  save(); route();
}

/* 문제 */
function begin(){
  if (busy || !E.canPlay(S, sel)) return;
  const q = QS[S.fight.hand[sel].q];
  S.open = {i:sel, order:q.kind === 'text' ? E.shuffle(['1','2','3','4']) : ['1','2','3','4'], stage:'ask', half:0, expr:'', tape:[]};
  save(); ask();
}
const curQ = () => QS[S.fight.hand[S.open.i].q];
function head(q, stake){
  $('sheet').hidden = false; $('app').inert = true; document.body.style.overflow = 'hidden';
  $('sheetTitle').textContent = CARDS[q.card].name; $('stake').textContent = stake;
  document.querySelector('.seal-stamp')?.remove();
}
const body = q => `<p class="src">'26년 ${q.m}월 기출 ${q.n}번, ${q.law}년 세법 기준</p><p class="q">${esc(q.q)}</p>
  ${q.passage ? `<div class="pass">${q.passage.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
  ${q.fig ? `<button type="button" class="fig" data-zoom><img src="../data/past/${q.fig.file}.webp" width="${q.fig.w}" height="${q.fig.h}" alt="${esc(q.fig.alt)}">${ic('zoom')} 자료 크게 보기</button>` : ''}`;
function ask(){
  const o = S.open, c = S.fight.hand[o.i], q = curQ();
  if (o.stage === 'spot') return spot();
  head(q, c.curse ? '맞히면 저주 해제' : `맞히면 ${effText(c.c, c.up).join(', ')}`);
  const typed = q.kind === 'num' && !o.half;
  $('sheetBody').innerHTML = body(q) + (typed ? '' : `${q.kind === 'num' ? `<div class="why"><h3>첫걸음</h3>${esc(q.hint)}</div>` : ''}<div class="opts">${o.order.map((k, i) => `<button type="button" class="opt" data-k="${k}"><span class="k">${CIRC[i]}</span><span>${esc(q.o[k])}</span></button>`).join('')}</div>`);
  $('sheetBody').scrollTop = 0;
  $('sheetFoot').hidden = !typed; $('sheetFoot').innerHTML = '';
  if (typed) pad(q);
  $('sheetTitle').focus({preventScroll:true});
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
  const o = S.open, plain = /^\d+$/.test(o.expr);
  $('sheetFoot').innerHTML = `<div class="lcd ${o.expr ? '' : 'empty'}" aria-live="polite">${o.expr ? pretty(o.expr) : '답을 숫자로 입력하세요. 계산식도 쓸 수 있어요.'}</div>
    <div class="tape">${o.tape.length ? o.tape.map(v => `<button type="button" data-t="${v}">${fmt(v)}</button>`).join('') : '계산 결과가 여기 남아요. 누르면 다시 쓸 수 있어요.'}</div>
    <div class="keys">${['7','8','9','÷','지움','4','5','6','×','⌫','1','2','3','−','%','0','000','.','+','='].map(k => `<button type="button" data-p="${k}" class="${/\d|\./.test(k) ? '' : 'op'}"${k === '⌫' ? ' aria-label="한 글자 지우기"' : ''}>${k === '⌫' ? '한 칸' : k}</button>`).join('')}</div>
    <div class="pad-act"><button type="button" class="btn" data-half>보기 보고 풀기 (위력 60%)</button><button type="button" class="btn primary" data-submit ${plain ? '' : 'disabled'}>제출</button></div>`;
  $('sheetFoot').querySelectorAll('.keys button').forEach(b => { if (/지움|한 칸/.test(b.textContent)) b.style.fontSize = '14px'; });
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
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.p) return press(b.dataset.p);
  const o = S.open;
  if (b.dataset.t){ o.expr = /[+−×÷]$/.test(o.expr) ? o.expr + b.dataset.t : b.dataset.t; return pad(); }
  if ('half' in b.dataset){ o.half = 1; save(); return ask(); }
  if ('submit' in b.dataset){ const q = curQ(); return result({ok:+o.expr === q.num, typed:+o.expr === q.num}, null); }
  if ('go' in b.dataset){ $('sheet').hidden = true; $('app').inert = false; document.body.style.overflow = ''; const ev = pending; pending = null; if (ev) after(ev); }
};
$('sheetBody').onclick = e => {
  const z = e.target.closest('[data-zoom]');
  if (z){ const i = z.querySelector('img').cloneNode(); $('zoom').firstElementChild.replaceChildren(i); return $('zoom').showModal(); }
  const b = e.target.closest('button'); if (!b || !S.open) return;
  const q = curQ();
  if (b.dataset.k){
    const ok = b.dataset.k === q.a;
    if (ok && q.seg && !S.fight.hand[S.open.i].curse){ S.open.stage = 'spot'; save(); sfx.stamp(); return spot(); }
    return result({ok, half:!!S.open.half}, b.dataset.k);
  }
  if (b.dataset.s) result({ok:true, crit:q.seg[+b.dataset.s][0] === '*', tried:+b.dataset.s}, q.a);
};
$('zoomClose').onclick = () => $('zoom').close();
function spot(){
  const q = curQ();
  head(q, '거짓을 찾으면 치명타 1.5배');
  $('sheetBody').innerHTML = `<p class="q">정답이에요. 이 문장에서 거짓인 부분은 어디일까요?</p><div class="segs">${q.seg.map((s, i) => `<button type="button" class="seg" data-s="${i}">${esc(s.replace('*', ''))}</button>`).join('')}</div>`;
  $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = true; $('sheetFoot').innerHTML = ''; $('sheetTitle').focus({preventScroll:true});
}
let pending = null;
function result(res, chosen){
  const o = S.open, q = curQ(), order = o.order, expr = o.expr;
  const c = {...S.fight.hand[o.i]}; pending = {ev:E.play(S, prog, o.i, res), c, res}; S.open = null; save();
  head(q, res.ok ? (res.crit ? '치명타' : res.half ? '위력 60%' : '발동') : '불발');
  let h = '';
  if (res.tried !== undefined && !res.crit) h += `<p class="src">정답은 맞혔고, 거짓인 부분은 아래 붉은 글자예요.</p>`;
  if (q.kind === 'num') h += `<p class="q">${res.ok ? '정답' : '정답은'} ${fmt(q.num)}원${chosen === null && !res.ok ? ` <span class="false">${fmt(expr)}원</span>` : chosen && !res.ok ? ` <span class="false">${esc(q.o[chosen])}</span>` : ''}</p><div class="why"><h3>푸는 법</h3><p>${esc(q.hint)}</p><ol class="steps">${q.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>${body(q).replace('class="src"', 'class="src" style="margin-top:22px"')}`;
  else {
    const ans = q.seg ? q.seg.map(s => s[0] === '*' ? `<span class="false">${esc(s.slice(1))}</span>` : esc(s)).join(' ') : esc(q.o[q.a]);
    h += `<p class="q">${ans}</p><div class="why"><h3>${q.seg ? '왜 거짓일까' : '왜 맞을까'}</h3><p>${esc(q.fix)}</p></div>
      <div class="opts" style="margin-top:22px"><p class="src" style="margin:0">'26년 ${q.m}월 기출 ${q.n}번: ${esc(q.q)}</p>${order.map((k, i) => `<div class="opt ${k === q.a ? 'good' : k === chosen ? 'bad' : ''}"><span class="k">${CIRC[i]}</span><span>${esc(q.o[k])}${k === q.a ? '<small>정답</small>' : k === chosen ? '<small>내가 고른 답</small>' : ''}${q.notes?.[k] ? `<small class="n">${esc(q.notes[k])}</small>` : ''}</span></div>`).join('')}</div>`;
  }
  $('sheetBody').innerHTML = h; $('sheetBody').scrollTop = 0;
  $('sheetFoot').hidden = false;
  $('sheetFoot').innerHTML = `<button type="button" class="btn primary full" data-go>${!res.ok ? '알겠어요' : c.curse ? '저주 풀기' : CARDS[c.c].dmg ? '때리기' : '전표 내기'}</button>`;
  const st = document.createElement('div'); st.className = 'seal-stamp' + (res.ok ? '' : ' no'); st.textContent = res.ok ? '승인' : '반려'; $('paper').append(st);
  setTimeout(() => { st.style.transition = 'opacity .4s'; st.style.opacity = 0; }, 1100);
  $('paper').classList.remove('thunk'); void $('paper').offsetWidth; $('paper').classList.add('thunk');
  res.ok ? sfx.stamp() : sfx.no();
  $('sheetFoot').querySelector('button').focus({preventScroll:true});
}

/* 보상 */
function reward(){
  show('reward');
  $('reward').innerHTML = `<h1>${FOES[S.floor].name} 처리 완료</h1><p>체력을 최대 12 회복했어요. 다음은 ${FOES[S.floor + 1].name}. 하나를 골라 가져가세요.</p>
    <div class="offers">${S.offer.map((o, i) => o.k === 'card'
      ? `<button type="button" class="offer" data-i="${i}"><span class="slip ${CARDS[o.c].slip}">${slipIn({c:o.c})}</span><span><strong>${CARDS[o.c].name}</strong><span class="d">${effLong(o.c)}</span></span></button>`
      : `<button type="button" class="offer" data-i="${i}"><span class="relicbox">${RELICS[o.r].name}</span><span><strong>${RELICS[o.r].name}</strong><span class="d">${RELICS[o.r].text}</span></span></button>`).join('')}</div>`;
  $('reward').querySelectorAll('.offer').forEach(b => b.onclick = () => { E.takeReward(S, prog, +b.dataset.i); dealt = false; $('log').textContent = ''; save(); route(); });
}
function over(){
  show('over');
  const s = S.stats, win = S.phase === 'clear';
  $('over').innerHTML = `<h1>${win ? '마감 성공' : '마감 실패'}</h1><p>${win ? '세 적을 모두 처리했어요.' : `${FOES[S.lostTo].name}에게 쓰러졌어요.`} 틀린 문항은 다음 판에 먼저 나와요.</p>
    <dl class="sum" style="margin:0"><dt>맞힌 문제</dt><dd>${s.n}문제 중 ${s.right}문제 (${s.n ? Math.round(s.right / s.n * 100) : 0}%)</dd><dt>치명타</dt><dd>${s.crit}번</dd><dt>숫자 직접 입력 성공</dt><dd>${s.typed}번</dd><dt>푼 저주</dt><dd>${s.cursed}장 중 ${s.cleared}장</dd></dl>
    ${s.wrong.length ? `<div class="miss"><h2>이번 판에 틀린 것</h2><ul>${s.wrong.map(i => `<li><b>${CARDS[QS[i].card].name}</b>${esc(QS[i].fix || QS[i].hint)}</li>`).join('')}</ul></div>` : ''}
    <button class="btn primary" type="button" id="again">한 판 더</button><button class="btn" type="button" id="home">처음 화면</button>`;
  $('again').onclick = () => { S = E.newRun(); E.startFight(S, prog); rec.runs++; dealt = false; $('log').textContent = ''; save(); route(); };
  $('home').onclick = () => { S = null; save(); title(); };
}
addEventListener('keydown', e => {
  if ($('zoom').open || $('sheet').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (S?.open?.stage === 'ask' && curQ().kind === 'num' && !S.open.half){
    const k = {'*':'×','/':'÷','-':'−','Backspace':'⌫','Escape':'지움'}[e.key] || e.key;
    if (/^([\d.+=%]|×|÷|−|⌫|지움)$/.test(k)){ e.preventDefault(); return press(k); }
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON'){ e.preventDefault(); const b = $('sheetFoot').querySelector('[data-submit]'); b.disabled ? press('=') : b.click(); }
  } else if (/^[1-6]$/.test(e.key)) $('sheetBody').querySelectorAll('button.opt,button.seg')[e.key - 1]?.click();
});
addEventListener('resize', () => { if (S?.phase === 'battle' && !$('battle').hidden && !busy){ Scene.layout(); hand(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
Scene.mount($('foe'));
S && S.open ? route() : title();
