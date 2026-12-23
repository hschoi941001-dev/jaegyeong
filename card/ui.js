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
if (S && (S.v !== 2 || !STAGES[S.stage])) S = null;
const save = () => { store.set('run2', S); store.set('prog', prog); store.set('meta', G.M); };
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const gi = (n, c = '') => `<svg class="gi ${c}" viewBox="0 0 64 64" aria-hidden="true"><use href="icons.svg#${n}"/></svg>`;
const fmt = n => Number(n).toLocaleString('ko-KR', {maximumFractionDigits:6});
const CIRC = ['①','②','③','④'], SLIP = {atk:'공격', def:'방어', skill:'보조'};
const gtag = g => `<span class="g g${g}">${GRADE[g]}</span>`;
const stars = n => `<span class="stars" aria-label="별 ${n}개">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
const starOf = c => G.M.stars[c]?.s || 0;
const tail = w => (w.charCodeAt(w.length - 1) - 44032) % 28;                // 마지막 글자의 받침. 0이면 없음
const ro = w => w + (tail(w) && tail(w) !== 8 ? '으로' : '로'), wa = w => w + (tail(w) ? '과' : '와');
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
  win(){ [523, 659, 784].forEach((f, i) => tone(f, .24, 'triangle', .16, 1, i * .11)); }
};
function buzz(p){ if (navigator.vibrate) try { navigator.vibrate(p); } catch(e){} }


const qtype = q => q.kind === 'num' ? '계산' : q.seg ? '거짓 찾기' : '고르기';
function effText(c){
  const d = CARDS[c.c], k = (c.up ? 1.3 : 1) * (1 + .1 * starOf(c.c)), r = n => Math.round(n * k), a = [];
  if (d.dmg || c.fix) a.push(`공격 ${r((d.dmg || 0) + (c.fix ? 6 : 0))}${d.times ? ` × ${d.times}` : ''}`); if (d.block) a.push(`방어 ${r(d.block)}`);
  if (d.burn) a.push(`상각 ${r(d.burn)}`); if (d.cut) a.push(`경감 ${r(d.cut)}`); if (d.heal) a.push(`회복 ${r(d.heal)}`);
  if (d.energy) a.push(`기력 ${d.energy}`); if (d.draw) a.push(`${d.draw}장 뽑기`); if (d.charge) a.push(`기술 충전 ${d.charge}`);
  return a;
}
function effLong(c){
  const d = CARDS[c.c], a = effText(c).filter(x => !/상각|경감/.test(x));
  if (d.over) a.push(`적 체력이 절반보다 많으면 공격 ${d.over} 추가`); if (d.finish) a.push(`적 체력이 절반 이하이면 공격 ${d.finish} 추가`);
  if (d.grudge) a.push(`저주가 있으면 공격 ${d.grudge} 추가`); if (d.pierce) a.push('적의 방어 무시');
  if (d.burn) a.push(`상각: 턴마다 피해를 주고 1씩 감소`); if (d.cut) a.push(`경감: 적의 다음 공격 감소`);
  return a.join(', ');
}
function slipIn(c){
  const d = CARDS[c.c], q = c.q && QS[c.q];
  if (c.curse) return `<span class="s-top"><span class="s-cost">0</span><span>저주${q ? ' · ' + qtype(q) : ''}</span></span><span class="s-name">${d.name}</span><span class="s-eff">풀면 사라짐</span>`;
  const cost = S?.fight && c.q ? E.cost(S, c) : d.cost;
  return `<span class="s-top"><span class="s-cost">${cost}</span><span>${q ? qtype(q) : SLIP[d.slip]}</span></span><span class="s-name">${d.name}${c.up ? '<em>+</em>' : ''}</span>${c.fix ? '<span class="s-old">틀렸던 문제</span>' : ''}<span class="s-eff">${effText(c).slice(0, 2).join('<br>')}</span><span class="s-g">${GRADE[d.g]}${starOf(c.c) ? ' ' + '★'.repeat(starOf(c.c)) : ''}</span>`;
}
const slipCls = c => `slip ${c.curse ? 'curse' : CARDS[c.c].slip} r${c.curse ? 0 : CARDS[c.c].g}`;
const SCREENS = ['title','hub','map','battle','room','over'];
function show(id){ SCREENS.forEach(x => $(x).hidden = x !== id); window.scrollTo(0, 0); }

/* 전투 */
function toBattle(){
  show('battle'); sel = -1; who = null; busy = false; Scene.party(S.party); battle(); if (S.open) ask();
  else if (!G.M.seenStory.includes('tip')){ G.M.seenStory.push('tip'); save(); pop('첫 전투', `<ol class="tips"><li><b>카드를 고르면 문제가 나옴.</b> 맞히면 카드가 발동하고 틀리면 불발.</li><li><b>누가 풀지 고를 수 있음.</b> 특기에 맞는 사람이 저절로 골라지고, 얼굴을 누르면 바뀜. 한 턴에 두 번 나서면 지쳐서 위력이 25% 감소.</li><li><b>오른쪽 위가 적의 다음 행동.</b> 공격이 오면 방어 카드를 먼저 쓰기.</li><li><b>틀리면 저주 카드가 옴.</b> 쥐고 턴을 넘기면 체력 2 감소. 같은 단원 문제를 맞히면 사라짐.</li></ol>`, '시작하기', () => {}); }
}
function battle(){
  const F = S.fight, f = FOES[F.id], mv = E.intent(S);
  $('where').textContent = `${STAGES[S.stage].short} ${S.pos[0] + 1}/8칸 · ${NODE[F.kind]} · ${F.turn}턴`;
  paintSound(); const t = [];
  if (mv.skip) t.push('멈춤'); else {
    if (mv.was) t.push(`공격 ${mv.atk}${mv.times ? ` × ${mv.times}` : ''}`);
    if (mv.guard) t.push(`방어 ${mv.guard}`); if (mv.tire) t.push('내 기력 1 감소'); if (mv.jam) t.push('내 카드 1장 감소'); if (mv.grow) t.push(`공격력 ${mv.grow} 증가`); if (mv.curse) t.push('저주'); }
  $('intent').innerHTML = `${ic(mv.was && !mv.skip ? 'atk' : mv.grow ? 'grow' : 'tire')}<span>다음: ${t.join(', ')}</span>`;
  $('intent').className = 'intent' + (mv.was && !mv.skip ? '' : ' soft');
  Scene.foe(f.art, F.id); $('foeName').innerHTML = `${f.name}${f.boss ? '<small>우두머리</small>' : f.elite ? '<small>정예</small>' : ''}`; paint(F, S.hp); team(); tray(); hand();
}
function paint(F, hp){
  $('foeFill').style.transform = `scaleX(${F.ehp / F.emax})`; $('foeHp').textContent = `${F.ehp} / ${F.emax}`;
  $('foeChips').innerHTML = [F.eblock && `방어 ${F.eblock}`, F.burn && `상각 ${F.burn}`, F.str && `공격력 +${F.str}`, F.weak && `다음 공격 −${pct(F.weak)}`, F.cut && `다음 공격 −${F.cut}`].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  $('meFill').style.transform = `scaleX(${hp / S.maxhp})`; $('meHp').textContent = `체력 ${hp} / ${S.maxhp}`;
  $('guard').innerHTML = `${ic('def')} ${F.block}`; $('guard').setAttribute('aria-label', `방어 ${F.block}`);
  $('energy').innerHTML = `기력 ${Array.from({length:Math.max(ENERGY, F.energy)}, (_, i) => `<i class="${i < F.energy ? 'on' : ''}"></i>`).join('')}`; $('energy').setAttribute('aria-label', `기력 ${F.energy}`);
  $('streak').textContent = S.streak > 1 ? `${S.streak}연속` : '';
}
const face = h => `<span class="face f-${h}" style="background-image:url(img/${h}-idle.webp)"></span>`;
function team(){
  const F = S.fight, q = E.squad(S), c = F.hand[sel];
  $('team').innerHTML = S.party.map(h => { const need = q.kits[h].need, n = F.ch[h] || 0, on = n >= need, tired = E.tired(S, h, q), fit = c && E.matches(S, h, c);
    return `<div class="mem${who === h && c ? ' on' : ''}${tired ? ' tired' : ''}"><button type="button" class="m-pick" data-h="${h}" aria-pressed="${who === h && !!c}">${face(h)}<span class="m-t"><b>${HEROES[h].name}</b><small>${c ? `${fit ? '특기' : '위력'} ${Math.round(E.power(S, h, c, q) * 100)}%` : tired ? '지침' : h === 'foreman' && F.psi >= 1 ? `압력 ${Math.round(F.psi)}` : h === 'rookie' && S.grow ? `위력 +${pct(E.growth(S, q.kits.rookie))}` : HEROES[h].role}</small></span></button>
      <button type="button" class="m-skill${on ? ' ready' : ''}" data-s="${h}" ${on ? '' : 'disabled'} aria-label="${HEROES[h].act.name}, 충전 ${n}/${need}"><i style="--p:${n / need}"></i><span>${on ? HEROES[h].act.name : `기술 ${n}/${need}`}</span></button></div>`; }).join('');
}
function tray(){
  $('tray').innerHTML = `<div class="t-items">${S.items.map((i, k) => `<button type="button" data-item="${k}" aria-label="${SUPPLY[i].name}: ${SUPPLY[i].text}">${gi('c-' + i)}</button>`).join('')}</div><button type="button" class="t-relics" data-relics aria-label="유물 ${S.relics.length}개 보기">${S.relics.slice(-7).map(r => gi('r-' + r)).join('')}</button>`;
  $('tray').hidden = !S.items.length && !S.relics.length;
}
function hand(){
  const H = S.fight.hand, n = H.length, w = Math.min(520, innerWidth) - 32, cw = 98, step = n > 1 ? Math.min(cw + 8, (w - cw) / (n - 1)) : 0;
  $('hand').innerHTML = H.map((c, i) => `<button type="button" class="${slipCls(c)}${i === sel ? ' sel' : ''}${E.canPlay(S, i) ? '' : ' no'}${dealt ? '' : ' deal'}" style="--i:${i};--x:${(i - (n - 1) / 2) * step - cw / 2}px" data-i="${i}" aria-pressed="${i === sel}">${slipIn(c)}</button>`).join('');
  dealt = true; info();
}
function info(){
  const F = S.fight, c = F.hand[sel], any = F.hand.some((_, i) => E.canPlay(S, i));
  $('solve').disabled = !c || !E.canPlay(S, sel); $('solve').textContent = c && who ? `${ro(HEROES[who].name)} 풀기` : '풀기';
  $('end').classList.toggle('primary', !any); $('solve').classList.toggle('primary', any);
  const buff = [F.next && `다음 공격 ${F.next}배`, F.red && `다음 공격 피해 ${F.red} 추가`, F.free && '다음 카드 기력 0', F.tn?.share && `이번 턴 위력 +${pct(F.tn.share)}`, F.hint && '다음 문제에 힌트', F.rush && '다음 정답 1.4배'].filter(Boolean).join(', ');
  if (!c) $('info').innerHTML = (any ? '쓸 카드를 고르세요.' : '기력을 다 썼어요. 턴을 넘기세요.') + (buff ? ` <b>${buff}</b>` : '');
  else if (c.curse) $('info').innerHTML = `<b>저주, ${CARDS[c.c].name}</b><br>맞히면 사라지고 체력 4 회복. 쥐고 턴을 넘기면 체력 2 감소.`;
  else $('info').innerHTML = `<b>${CARDS[c.c].name}</b> ${gtag(CARDS[c.c].g)}${E.canPlay(S, sel) ? '' : ' 기력 부족'}<br>${effLong(c)}`;
}
$('hand').onclick = e => {
  const b = e.target.closest('.slip'); if (!b || busy) return; const i = +b.dataset.i;
  if (i === sel && E.canPlay(S, i)) return begin();
  sel = i; who = E.best(S, i); sfx.card();
  [...$('hand').children].forEach((x, k) => { x.classList.remove('deal'); x.classList.toggle('sel', k === sel); x.setAttribute('aria-pressed', k === sel); }); team(); info();
};
$('team').onclick = async e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if (b.dataset.h){ if (sel < 0) return heroTip(b.dataset.h); who = b.dataset.h; sfx.card(); team(); info(); }
  if (b.dataset.s){ const h = b.dataset.s, ev = E.skill(S, h); if (!ev) return; await cast(h, HEROES[h].act.name, ev); }
};
function heroTip(h){
  const k = HEROES[h], q = E.squad(S), kit = q.kits[h], line = (n, t) => `<li><b>${n}</b><br>${t}</li>`, group = (t, l) => l.length ? `<h3 class="h">${t}</h3><ul class="plain-l">${l.join('')}</ul>` : '';
  pop(k.name, `<ul class="plain-l">${line('고유 특성', k.trait)}${line(`기술, ${k.act.name}`, k.act.text)}</ul>${group('스킬', kit.sk.map(id => k.skills.flat().find(x => x.id === id)).map(x => line(x.name, x.text)))}${group('선택 특성', kit.tr.map(t => line(TRAITS[t].name, TRAITS[t].text)))}${group('켜진 조합 특성', q.combo.filter(c => COMBOS[c].of.includes(h)).map(c => line(COMBOS[c].name, COMBOS[c].text)))}`);
}
$('tray').onclick = e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if ('relics' in b.dataset) return pop('가진 유물', S.relics.length ? `<ul class="rows">${S.relics.map(r => `<li>${gi('r-' + r)}<span><b>${RELICS[r].name}</b> ${gtag(RELICS[r].g)}<br>${RELICS[r].text}</span></li>`).join('')}</ul>` : '<p>아직 없어요.</p>');
  const i = +b.dataset.item, it = SUPPLY[S.items[i]];
  pop(it.name, `<div class="big-i">${gi('c-' + S.items[i])}</div><p>${it.text}</p>`, '쓰기', async () => { const ev = E.useItem(S, i); if (ev) await cast(null, it.name, ev); }, '닫기');
};
// 기술·소모품 연출. 피해가 있으면 타격, 없으면 보조
const BLOW = {stoker:'furnace', scale:'weigh'};
async function cast(h, name, ev){
  busy = true; const hit = ev.find(x => x.t === 'hit'), r = E.settle(S), F0 = S.fight, words = ev.map(evText).filter(Boolean).join(', '); save(); sel = -1; dealt = true;
  $('log').textContent = `${name}${words ? ': ' + words : ''}`; const act = h || S.party[0], F = F0 || {...lastF, ehp:0};
  if (hit && hit.n) await Scene.strike(act, BLOW[h] || 'fire', {crit:hit.n > 24, name}, p => { fx(hit.n, hit.n > 24 ? 'big' : '', p); sfx.crit(); if (F0) paint(F0, S.hp); });
  else await Scene.support(act, {name, guard:ev.some(x => x.t === 'block'), heal:ev.some(x => x.t === 'heal' && x.n)}, () => { const b = ev.find(x => x.t === 'block'); fx(b ? `방어 ${b.n}` : name, 'ok', {x:$('foe').clientWidth * .4, y:$('foe').clientHeight * .5}); sfx.block(); if (F0) paint(F0, S.hp); });
  if (r) return finish(r, F.id);
  battle(); busy = false;
}
let lastF = null;
$('solve').onclick = () => begin();
function paintSound(){ document.querySelectorAll('[data-sound]').forEach(b => { b.innerHTML = ic(snd ? 'snd' : 'mute'); b.setAttribute('aria-label', snd ? '소리 끄기' : '소리 켜기'); }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-sound]'); if (b){ snd = !snd; store.set('snd', snd); paintSound(); sfx.stamp(); } });
$('quit').onclick = () => { if (busy) return; save(); hub(); };
function fx(txt, cls = '', p){ const d = document.createElement('div'); d.className = 'fx ' + cls; d.innerHTML = txt; d.setAttribute('aria-hidden', 'true'); if (p){ d.style.setProperty('--fx', Math.max(60, Math.min($('foe').clientWidth - 60, p.x)) + 'px'); d.style.setProperty('--fy', Math.max(cls.includes('big') ? 104 : 64, p.y - 22) + 'px'); } $('foe').append(d); setTimeout(() => d.remove(), 1300); }
function bump(el, c){ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), 450); }
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINE = {
  crit:['거짓의 급소를 꿰뚫었다.','한 획으로 끝장을 냈다.','장부는 거짓말을 하지 않는다.','지운 자국까지 보인다.'],
  kill:['또 하나가 문서고의 먼지로 돌아간다.','마감까지 한 걸음 더.','봉투가 접히고 바닥이 조용해진다.'],
  miss:['먹물만 번졌다.','전표가 손에서 바스러진다.','펜 끝이 헛돌았다.'],
  low:['촛불이 꺼져 간다. 물러설 곳은 없다.','손이 떨린다. 그래도 읽을 수는 있다.'],
  back:['묵은 빚 하나를 갚았다.','같은 자리에서 두 번 넘어지지 않는다.']
};
const line = k => LINE[k][Math.random() * LINE[k].length | 0];
function evText(x){
  return {hit:() => x.crit ? `${line('crit')} 피해 ${x.n}` : `피해 ${x.n}`, block:() => `방어 ${x.n}`, burn:() => `상각 ${x.n}`, cut:() => `다음 공격 ${x.n} 감소`, heal:() => x.n ? `체력 ${x.n} 회복` : '', energy:() => `기력 ${x.n} 회복`, coin:() => `잔돈 ${x.n}`,
    fizzle:() => line('miss'), saved:() => '이월결손금이 저주를 막음', safe:() => '재감사로 저주 없음', block0:() => '방패지기가 막아 카드를 돌려받음', curse:() => `저주 카드 추가: ${CARDS[x.c].name}`, lift:() => (x.n === 0 ? '풀 저주 없음' : '저주 해제') + (x.heal ? `, 체력 ${x.heal} 회복` : ''), stay:() => '저주가 풀리지 않음', echo:() => '한 번 더 발동', draw:() => `카드 ${x.n}장 뽑음`, weak:() => `적의 다음 공격 ${x.n}% 감소`, buff:() => x.text, rage:() => x.text, star:() => `${CARDS[x.c].name} 별 ${x.n}개`}[x.t]?.() || '';
}
async function after({ev, c, res, h, old}){
  const F = S.fight, hp = S.hp, id = F.id, r = E.settle(S), hits = ev.filter(x => x.t === 'hit' && !x.side), has = t => ev.find(x => x.t === t), name = CARDS[c.c].name, d = CARDS[c.c];
  save(); busy = true; dealt = true; sel = -1; r ? $('hand').innerHTML = '' : hand(); lastF = F;
  const paintNow = () => paint(F, hp), words = (old && res.ok ? line('back') + ' ' : '') + ev.map(evText).filter(Boolean).join(', ').replace(/\.,/g, '.');
  const tell = () => { $('log').textContent = words; };
  if (c.curse){ tell(); paintNow(); await Scene.lift(!!has('lift')); }
  else if (has('fizzle')){ tell(); paintNow(); fx(has('block0') ? '막아 냄' : '불발', 'miss'); await Scene.fizzle(h, {name, curse:!!has('curse')}); }
  else if (hits.length){
    const main = hits.filter(x => !x.echo), sum = main.reduce((a, x) => a + x.n, 0), echo = hits.filter(x => x.echo).reduce((a, x) => a + x.n, 0), crit = main[0].crit;
    await Scene.strike(h, d.pierce ? 'pierce' : HEROES[h].hit === 'fire' && d.over ? 'coins' : HEROES[h].hit, {crit, weak:!!res.half, name}, p => { fx(crit ? `<small>치명타</small>${sum}` : sum || '막힘', crit ? 'big' : '', p); crit ? sfx.crit() : sfx.hit(); paintNow(); tell();
      if (echo) setTimeout(() => { FX.hit('fire', p, {weak:1}); fx(`<small>한 번 더</small>${echo}`, '', {x:p.x - 40, y:p.y + 60}); sfx.hit(); }, 260); });
  } else await Scene.support(h, {name, guard:!!has('block'), heal:!!has('heal')?.n}, () => { const b = has('block'); fx(b ? `방어 ${ev.filter(x => x.t === 'block').reduce((a, x) => a + x.n, 0)}` : '발동', 'ok', {x:$('foe').clientWidth * .4, y:$('foe').clientHeight * .5}); sfx.block(); paintNow(); tell(); });
  if (has('rage') && !r){ Scene.growl(); fx('분노', 'mine'); await wait(620); }
  if (r) return finish(r, id);
  battle(); busy = false;
}
$('end').onclick = async () => {
  if (busy) return; busy = true; sel = -1; who = null;
  const F = S.fight, mv = E.intent(S), foe = FOES[F.id], id = F.id, hp0 = S.hp, e0 = F.ehp, b0 = F.block, ev = E.endTurn(S), hp = S.hp, r = E.settle(S); save(); lastF = F;
  const log = [], say = x => { log.push(x); $('log').textContent = log.join(', '); };
  let h = hp0, e = e0; const now = () => paint({...F, ehp:e, block:b0}, h);
  $('hand').innerHTML = ''; $('info').textContent = '적의 차례예요.'; $('solve').disabled = true; now();
  for (const x of ev){
    if (x.t === 'cursehit' && x.n){ h -= x.n; say(`저주 피해 ${x.n}`); fx(x.n, 'mine', {x:$('foe').clientWidth * .28, y:$('foe').clientHeight * .5}); sfx.hurt(); now(); await Scene.lift(false); }
    if (x.t === 'burnhit') await Scene.burn(p => { e = Math.max(0, e - x.n); fx(x.n, '', p); sfx.hit(); say(`상각 피해 ${x.n}`); now(); });
    if (x.t === 'skip'){ say('시계가 멈춰 적이 움직이지 못함'); await wait(500); }
    if (x.t === 'foe') await Scene.foeHit(foe.name, mv.times || 1, x.n, p => { h = Math.max(0, h - x.n); fx(x.n || '막음', x.n ? 'mine' : 'ok', p); x.n ? (sfx.hurt(), bump($('me'), 'hitme')) : sfx.block(); say(x.n ? `피해 ${x.n} 받음` : `피해 ${x.blocked} 전부 막음`); now(); });
    if (x.t === 'counter') await Scene.burn(p => { e = Math.max(0, e - x.n); fx(x.n, '', p); sfx.hit(); say(`되돌려준 피해 ${x.n}`); now(); }, 'weigh');
    if (x.t === 'burn') say(`상각 ${x.n}`);
    if (x.t === 'grow'){ Scene.growl(); say(`공격력 ${x.n} 증가`); await wait(480); }
    if (x.t === 'tire' || x.t === 'jam'){ Scene.growl(); say(x.t === 'tire' ? '자료 요구에 시달려 기력 1 감소' : '서류가 막혀 카드 1장 감소'); await wait(480); }
    if (x.t === 'curse'){ Scene.lift(false); say(`저주 카드 추가: ${CARDS[x.c].name}`); await wait(480); }
    if (x.t === 'rage'){ Scene.growl(); fx('분노', 'mine'); say(x.text); await wait(560); }
    if (x.t === 'late') say('밤이 깊어져 공격력 2 증가');
  }
  if (r){ if (r === 'lose') await wait(700); return finish(r, id); }
  if (hp <= 15 && hp < hp0) $('log').textContent = line('low');
  dealt = false; battle(); busy = false;
};
async function finish(r, id){
  if (r !== 'lose'){ $('log').textContent = line('kill'); sfx.die(); await Scene.die(r === 'clear'); sfx.win(); }
  busy = false; $('log').textContent = ''; dealt = false; save(); route();
}

/* 문제. S.open.at 이 'event'이면 사건 문제 */
function begin(){
  if (busy || !E.canPlay(S, sel)) return; const c = S.fight.hand[sel], q = QS[c.q], h = E.takeHint(S), cut = h && q.kind !== 'num' ? E.shuffle(['1','2','3','4'].filter(k => k !== q.a)).slice(0, h.n) : [];
  S.open = {i:sel, h:who || E.best(S, sel), order:q.kind === 'text' ? E.shuffle(['1','2','3','4']) : ['1','2','3','4'], stage:'ask', half:0, expr:'', tape:[], cut, first:!!h && q.kind === 'num', safe:h?.safe || 0, sure:h?.sure || 0}; save(); ask();
}
const curQ = () => QS[S.open.at === 'event' ? S.open.q : S.fight.hand[S.open.i].q];
function head(q, stake){ $('sheet').hidden = false; $('app').inert = true; document.body.style.overflow = 'hidden'; $('sheetTitle').textContent = CARDS[q.card].name; $('stake').textContent = stake; document.querySelector('.seal-stamp')?.remove(); }
const pic = (f, label) => f ? `<button type="button" class="fig" data-zoom><img src="../data/past/${f.file}.webp" width="${f.w}" height="${f.h}" alt="${esc(f.alt)}">${ic('zoom')} ${label} 크게 보기</button>` : '';
const body = q => `<p class="src">'26년 ${q.m}월 기출 ${q.n}번, ${q.law}년 세법 기준${prog[q.id]?.last === 'wrong' ? ' <b>틀렸던 문제</b>' : ''}</p><p class="q">${esc(q.q)}</p>
  ${q.passage ? `<div class="pass">${q.passage.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}${pic(q.fig, '자료')}`;
function ask(){
  const o = S.open, q = curQ(), c = o.at ? null : S.fight.hand[o.i]; if (o.stage === 'spot') return spot();
  head(q, !c ? EVENTS[S.event.id].name : c.curse ? '맞히면 저주 해제' : `${HEROES[o.h].name}, ${effText(c).slice(0, 2).join(', ')}`);
  const typed = q.kind === 'num' && !o.half;
  $('sheetBody').innerHTML = body(q) + (o.first || (q.kind === 'num' && o.half) ? `<div class="why"><h3>첫걸음</h3>${esc(q.hint)}</div>` : '') + (typed ? '' : `${q.ofig ? pic(q.ofig, '보기 표') : ''}<div class="opts">${o.order.map((k, i) => `<button type="button" class="opt" data-k="${k}" ${o.cut?.includes(k) ? 'disabled' : ''}><span class="k">${CIRC[i]}</span><span>${esc(q.o[k])}</span></button>`).join('')}</div>`);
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
  $('sheetFoot').innerHTML = `<div class="lcd ${o.expr ? '' : 'empty'}" aria-live="polite">${o.expr ? pretty(o.expr) + (plain ? `<small>${u}</small>` : '') : `답을 숫자로 입력하세요. 단위는 ${u}이에요.`}</div>
    <div class="tape">${o.tape.length ? o.tape.map(v => `<button type="button" data-t="${v}">${fmt(v)}</button>`).join('') : '계산 결과가 여기 남아요. 누르면 다시 쓸 수 있어요.'}</div>
    <div class="keys">${['7','8','9','÷','지움','4','5','6','×','⌫','1','2','3','−','%','0','000','.','+','='].map(k => `<button type="button" data-p="${k}" class="${/\d|\./.test(k) ? '' : 'op'}"${k === '⌫' ? ' aria-label="한 글자 지우기"' : ''}>${k === '⌫' ? '한 칸' : k}</button>`).join('')}</div>
    <div class="pad-act"><button type="button" class="btn" data-half>보기 보고 풀기${o.at ? '' : ' (위력 60%)'}</button><button type="button" class="btn primary" data-submit ${plain ? '' : 'disabled'}>제출</button></div>`;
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
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) return press(b.dataset.p); const o = S.open;
  if (b.dataset.t){ o.expr = /[+−×÷]$/.test(o.expr) ? o.expr + b.dataset.t : b.dataset.t; return pad(); }
  if ('half' in b.dataset){ o.half = 1; save(); return ask(); }
  if ('submit' in b.dataset){ const ok = +o.expr === curQ().num; return result({ok, typed:ok}, null); }
  if ('go' in b.dataset){ closeSheet(); const p = pending; pending = null; if (p?.event) return route(); if (p) after(p); }
};
function closeSheet(){ $('sheet').hidden = true; $('app').inert = false; document.body.style.overflow = ''; }
$('sheetBody').onclick = e => {
  const z = e.target.closest('[data-zoom]'); if (z){ const i = z.querySelector('img').cloneNode(); $('zoom').firstElementChild.replaceChildren(i); return $('zoom').showModal(); }
  const b = e.target.closest('button'); if (!b || !S?.open) return; const q = curQ(), o = S.open;
  if (b.dataset.k){ const ok = b.dataset.k === q.a; if (ok && q.seg && !o.at && !S.fight.hand[o.i].curse){ o.stage = 'spot'; save(); sfx.stamp(); return spot(); } return result({ok, half:!!o.half}, b.dataset.k); }
  if (b.dataset.s){ const hit = q.seg[+b.dataset.s][0] === '*'; result({ok:true, crit:hit, miss:!hit, tried:+b.dataset.s}, q.a); }
};
$('zoomClose').onclick = () => $('zoom').close();
function spot(){
  const q = curQ(); head(q, `거짓을 찾으면 치명타 ${Math.round(E.critMul(S, S.open.h) * 100) / 100}배`);
  $('sheetBody').innerHTML = `<p class="q">정답이에요. 이 문장에서 거짓인 부분은 어디일까요?</p><div class="segs">${q.seg.map((s, i) => `<button type="button" class="seg" data-s="${i}">${esc(s.replace('*', ''))}</button>`).join('')}</div>`;
  $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = true; $('sheetFoot').innerHTML = ''; $('sheetTitle').focus({preventScroll:true});
}
let pending = null;
// 해설. 오답 노트에서도 씀
function explain(q, {res = {ok:true}, chosen = null, order = ['1','2','3','4'], expr = '', plain} = {}){
  const u = q.unit || '원', list = q.steps ? `<ol class="steps">${q.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''; let h = '';
  if (res.tried !== undefined && !res.crit) h += `<p class="src">정답은 맞혔고, 거짓인 부분은 아래 붉은 글자예요.</p>`;
  if (q.kind === 'num') return h + `<p class="q">${res.ok && !plain ? '정답' : '정답은'} ${fmt(q.num)}${u}${!res.ok && chosen === null ? ` <span class="false">${fmt(expr)}${u}</span>` : !res.ok && chosen ? ` <span class="false">${esc(q.o[chosen])}</span>` : ''}</p><div class="why"><h3>푸는 법</h3><p>${esc(q.hint)}</p>${list}</div>${body(q).replace('class="src"', 'class="src" style="margin-top:22px"')}`;
  const ans = q.seg ? q.seg.map(s => s[0] === '*' ? `<span class="false">${esc(s.slice(1))}</span>` : esc(s)).join(' ') : `${q.ofig ? CIRC[+q.a - 1] + ' ' : ''}${esc(q.o[q.a])}`;
  return h + `<p class="q">${ans}</p><div class="why"><h3>${q.seg ? '왜 거짓일까' : '왜 이것일까'}</h3><p>${esc(q.fix)}</p>${list}</div>
    <div class="opts" style="margin-top:22px"><p class="src" style="margin:0">'26년 ${q.m}월 기출 ${q.n}번: ${esc(q.q)}</p>${q.kind === 'pick' ? pic(q.fig, '자료') : ''}${order.map((k, i) => `<div class="opt ${k === q.a ? 'good' : k === chosen ? 'bad' : ''}"><span class="k">${CIRC[i]}</span><span>${esc(q.o[k])}${k === q.a ? '<small>정답</small>' : k === chosen ? '<small>내가 고른 답</small>' : ''}${q.notes?.[k] ? `<small class="n">${esc(q.notes[k])}</small>` : ''}</span></div>`).join('')}</div>`;
}
function result(res, chosen){
  const o = S.open, q = curQ(), order = o.order, expr = o.expr; res.safe = o.safe; res.sure = o.sure; let go, stake;
  if (o.at === 'event'){ S.open = null; const out = E.eventAnswer(S, q.id, res); pending = {event:1}; go = '확인'; stake = out; }
  else { const c = {...S.fight.hand[o.i]}, old = prog[q.id]?.last === 'wrong', ev = E.play(S, o.i, o.h, res); pending = {ev, c, res, h:o.h, old}; S.open = null; stake = res.ok ? (res.crit || res.sure && !c.curse ? '치명타' : res.half ? '위력 감소' : '발동') : '불발'; go = !res.ok ? '알겠어요' : c.curse ? '저주 풀기' : ev.some(x => x.t === 'hit') ? '때리기' : '카드 내기'; }
  save(); head(q, stake); $('sheetBody').innerHTML = explain(q, {res, chosen, order, expr}); $('sheetBody').scrollTop = 0; $('sheetFoot').hidden = false;
  $('sheetFoot').innerHTML = `<button type="button" class="btn primary full" data-go>${go}</button>`;
  const st = document.createElement('div'); st.className = 'seal-stamp' + (res.ok ? '' : ' no'); st.textContent = res.ok ? '승인' : '반려'; $('paper').append(st);
  setTimeout(() => { st.style.transition = 'opacity .4s'; st.style.opacity = 0; }, 1100);
  $('paper').classList.remove('thunk'); void $('paper').offsetWidth; $('paper').classList.add('thunk'); res.ok ? sfx.stamp() : sfx.no(); $('sheetFoot').querySelector('button').focus({preventScroll:true});
}
/* 알림 창 */
function pop(title, html, ok = '닫기', fn, no){
  const d = $('pop'); $('popT').innerHTML = title; $('popB').innerHTML = html; $('popF').innerHTML = `${no ? `<button type="button" class="btn" data-no>${no}</button>` : ''}<button type="button" class="btn${fn ? ' primary' : ''}" data-ok>${ok}</button>`; $('popF').hidden = ok === null;
  $('popF').onclick = e => { const b = e.target.closest('button'); if (!b) return; d.close(); if ('ok' in b.dataset && fn) fn(); };
  $('popB').onclick = null; if (!d.open) d.showModal(); $('popB').scrollTop = 0; return $('popB');
}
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
addEventListener('resize', () => { if (S?.phase === 'battle' && !$('battle').hidden && !busy){ Scene.layout(); hand(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
Scene.mount($('foe'));
