// 판 밖의 화면(서고, 동료, 보관함, 내 자리, 기록)과 판 안의 지도·보상·상점·난로·사건·이야기
const img = (n, c = '') => `<img class="${c}" src="img/${n}-idle.webp" width="${SPR[n].idle[0]}" height="${SPR[n].idle[1]}" alt="" draggable="false">`;
let tab = 'stage', pickStage = G.M.unlocked, pickDiff = 0, sub = 'daily';
const M = () => G.M;
const total = st => Object.values(QS).filter(q => st === undefined || CARDS[q.card].st === st).map(q => q.id);
const okCount = ids => ids.filter(i => prog[i]?.last === 'right').length;
const money = (n, k = 'ink') => `<span class="money">${gi('m-' + k)}<b>${fmt(n)}</b></span>`;

/* 갈 곳 정하기 */
function route(){
  if (!S) return hub();
  if (S.phase === 'battle' && !S.open && E.settle(S)) save();                 // 연출 중에 닫았던 판
  if (S.phase === 'battle') return toBattle();
  if (S.phase === 'map') return map();
  if (S.phase === 'clear' || S.phase === 'lose') return over();
  if (S.phase === 'event' && S.open){ room(); return ask(); }
  room();
}
/* 처음 화면 */
function title(){
  show('title'); const l = M().party;
  $('title').innerHTML = `<div class="t-stage" aria-hidden="true">${l.map(k => img(k)).join('')}</div>
    <div class="t-main"><h1>마감 전야</h1><p class="t-sub">재경관리사 기출로 싸우는 지하 문서고.<br>1장, 세무 240문항.</p></div>
    <div class="t-act">${S ? '<button class="btn primary" id="cont" type="button">이어서 내려가기</button>' : ''}<button class="btn${S ? '' : ' primary'}" id="go" type="button">${M().seenStory.includes('open') ? '사무실로' : '시작하기'}</button>${M().seenStory.includes('open') ? '' : '<button class="textbtn" id="load" type="button">다른 기기의 기록 가져오기</button>'}</div>`;
  if ($('cont')) $('cont').onclick = route; if ($('load')) $('load').onclick = importUI;
  $('go').onclick = () => M().seenStory.includes('open') ? hub() : story('open', () => hub('stage'));
}
/* 이야기 */
function story(id, then, again){
  const l = STORY[id], d = $('story'); let i = 0; const who = Object.fromEntries(Object.entries(HEROES).map(([k, h]) => [h.name, k]));
  if (!again && !M().seenStory.includes(id)){ M().seenStory.push(id); save(); }
  const done = () => { d.hidden = true; $('app').inert = false; d.onclick = null; then && then(); };
  const draw = () => { const [n, t] = l[i], a = who[n]; d.innerHTML = `<div class="st-art">${a ? img(a) : n === '쪽지' ? gi('m-note', 'st-note') : ''}</div><div class="st-box"><p class="st-who">${n || ''}</p><p class="st-t">${t}</p><p class="st-next" aria-hidden="true">${i + 1} / ${l.length}</p></div><button type="button" class="textbtn st-skip" data-skip>건너뛰기</button><button type="button" class="st-go" aria-label="다음"></button>`; d.querySelector('.st-go').focus({preventScroll:true}); };
  d.hidden = false; $('app').inert = true; draw(); d.onclick = e => { if (e.target.closest('[data-skip]')) return done(); sfx.card(); ++i >= l.length ? done() : draw(); };
}
const once = (id, then) => M().seenStory.includes(id) ? then() : story(id, then);

/* 사무실(허브) */
const TABS = [['stage','서고','n-battle'],['hero','동료','a-badge'],['bag','보관함','n-chest'],['desk','내 자리','r-lamp'],['log','기록','a-memo']];
function hub(t){
  if (t) tab = t; G.today(); news.push(...G.unlock().traits); save(); show('hub'); const n = G.readyCount(), skills = Object.keys(HEROES).filter(todo).length, fresh = M().inv.some(x => x.n);
  $('hubTop').innerHTML = `<b class="logo">마감 전야</b>${money(M().ink)}<button class="iconbtn" data-sound type="button"></button>`; paintSound();
  $('nav').innerHTML = TABS.map(([k, name, i]) => `<button type="button" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${gi(i)}<span>${name}</span>${(k === 'log' && n) || (k === 'hero' && skills) || (k === 'bag' && fresh) ? '<i class="dot"></i>' : ''}</button>`).join('');
  $('hubMain').innerHTML = ({stage:vStage, hero:vHero, bag:vBag, desk:vDesk, log:vLog})[tab](); greet();
}
const todo = h => G.open(h) && (G.openSkill(h) >= 0 || G.promoteInfo(h)?.ok || G.freeTrait(h) >= 0);   // 이 동료에게 할 일이 남음
/* 새로 열린 동료와 특성 알림 */
let news = [];
const traitLine = t => `<li>${gi('t-' + TRAITS[t].k)}<span><b>${TRAITS[t].name}</b><br><small>${TRAITS[t].text}</small></span></li>`;
function greet(){
  const h = Object.keys(HEROES).find(x => HEROES[x].need && G.open(x) && !M().seenStory.includes('join_' + x));
  if (h) return story('join_' + h, () => { heroSel = null; toast(`${HEROES[h].name} 합류`); hub('hero'); });
  if (news.length){ const l = news; news = []; pop(`새 특성 ${l.length}개`, `<ul class="rows">${l.map(traitLine).join('')}</ul><p class="hint">동료 화면의 선택 특성에서 달 수 있어요.</p>`); }
}
/* 단계 목표와 합격선 */
const gift = r => r.ink ? `잉크 ${r.ink}` : `${GRADE[r.gear]} 장비`;
const meter = k => `<span class="meter"><i style="transform:scaleX(${k})"></i></span>`;
function goalBox(){
  const g = G.goalNow(); if (!g) return '';
  return `<section class="goal${g.done ? ' ok' : ''}"><header><h2>${g.name}</h2><small>목표 ${g.i + 1} / ${GOALS.length}</small></header><p>${g.text}</p>${g.done ? `<b class="goal-ok" aria-hidden="true">완료</b><button type="button" class="btn full primary" data-claim>${gift(g.reward)} 받기</button>` : `<footer>${meter(g.now / g.goal)}<b>${g.now} / ${g.goal}</b><small>${gift(g.reward)}</small></footer>`}</section>`;
}
function passBox(){
  const p = G.passInfo(), t = p.left ? `합격선까지 ${p.left}문항${p.per ? `, <span class="nb">하루 ${p.per}문항</span>` : ''}` : p.ok < p.n ? `합격선 통과, 만점까지 ${p.n - p.ok}문항` : '세무 전 문항 맞힘';
  return `<section class="line70"><p><b>${t}</b><button type="button" class="textbtn" data-exam>${p.days === null ? '시험일 정하기' : p.days > 0 ? `시험 ${p.days}일 전` : p.days ? '시험일 다시 정하기' : '오늘이 시험일'}</button></p><div class="l-bar">${meter(p.ok / p.n)}<span class="l-mark" style="left:${PASS * 100}%"><small>합격선 ${p.need}</small></span></div><small>맞힌 문항 ${p.ok}</small></section>`;
}
function examDlg(){
  const b = pop('시험일', `<p>정해 두면 합격선까지 하루에 몇 문항을 맞히면 되는지 알려 줘요.</p><label class="date">시험일 <input type="date" value="${M().exam}" min="${dayKey()}"></label>${M().exam ? '<button type="button" class="textbtn" data-del>시험일 지우기</button>' : ''}`, '저장', () => put(b.querySelector('input').value), '닫기');
  const put = v => { M().exam = v; save(); hub(); }; b.onclick = e => { if (e.target.closest('[data-del]')){ $('pop').close(); put(''); } };
}
function goalPath(){ const n = M().goal; return `<details class="more"><summary>${GOALS.length}단계 모두 보기</summary><ol class="rows">${GOALS.map((g, i) => `<li class="${i < n ? 'no' : ''}"><span><b>${i + 1}. ${g[0]}</b><br><small>${g[1]}</small></span><small class="${i < n ? 'done' : ''}">${i < n ? '끝냄' : gift(g[4])}</small></li>`).join('')}</ol></details>`; }
$('nav').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; if (tab === 'bag') M().inv.forEach(x => x.n = 0); sfx.card(); hub(b.dataset.tab); };
function vStage(){
  const st = STAGES[pickStage], ids = total(st.id), ok = okCount(ids), d = G.today(), duo = G.combos(M().party);
  return `${S ? `<section class="cont"><div><b>내려가던 판</b><p>${STAGES[S.stage].name}, ${S.pos ? S.pos[0] + 1 : 0}/8칸, 체력 ${S.hp}</p></div><button class="btn primary" data-a="cont" type="button">이어서</button></section>` : ''}${goalBox()}${passBox()}
    <div class="floors3" role="group" aria-label="내려갈 층">${STAGES.map(s => { const lock = s.id > M().unlocked; return `<button type="button" data-stage="${s.id}" class="${s.id === pickStage ? 'on' : ''}" aria-pressed="${s.id === pickStage}" ${lock ? 'disabled' : ''}><small>지하 ${s.id + 1}층</small><b>${lock ? gi('m-lock') : ''}${s.short}</b></button>`; }).join('')}</div>
    <section class="lair"><div class="lair-art" aria-hidden="true">${img(FOES[st.boss].art)}</div><h2>${st.name}</h2><p>우두머리 ${FOES[st.boss].name}. 문항 ${ids.length}개 중 ${ok}개 맞힘</p><div class="meter"><i style="transform:scaleX(${ok / ids.length})"></i></div></section>
    <h3 class="h">난이도</h3><div class="seg3" role="group" aria-label="난이도">${DIFF.map((x, i) => `<button type="button" data-diff="${i}" class="${i === pickDiff ? 'on' : ''}" aria-pressed="${i === pickDiff}" ${i > M().diffs[st.id] ? 'disabled' : ''}>${x.name}</button>`).join('')}</div><p class="hint">${DIFF[pickDiff].text}${M().diffs[st.id] < 2 ? `. ${DIFF[M().diffs[st.id]].name}을 끝내면 다음 난이도가 열려요` : ''}</p>
    <h3 class="h">함께 갈 세 사람</h3><div class="party">${M().party.map((h, i) => `<button type="button" data-slot="${i}">${face(h)}<b>${HEROES[h].name}</b><small>${M().heroes[h].lv}레벨 ${gtag(M().heroes[h].g)}</small></button>`).join('')}</div>${duo.length ? `<ul class="duo">${duo.map(c => `<li><b>${COMBOS[c].name}</b> ${COMBOS[c].text}</li>`).join('')}</ul>` : '<p class="hint">짝이 맞는 두 사람이 함께 가면 조합 특성이 켜져요. 짝은 동료 화면에서 볼 수 있어요.</p>'}
    <button class="btn primary full go" data-a="start" type="button">${st.short} 서고로 내려가기</button>
    <h3 class="h">오늘의 의뢰</h3>${daily(d)}`;
}
function daily(d){ return `<ul class="rows">${d.q.map((x, i) => { const q = DAILY[x.i], ok = x.n >= q[1]; return `<li><span><b>${q[0]}</b><br><small>${x.n} / ${q[1]}</small></span>${x.got ? '<small class="done">받음</small>' : `<button type="button" class="btn sm ${ok ? 'primary' : ''}" data-day="${i}" ${ok ? '' : 'disabled'}>잉크 ${Math.round(30 * (1 + (M().office.board || 0) * .25))}</button>`}</li>`; }).join('')}<li><span><b>셋 다 끝내기</b><br><small>고급 이상 장비 1개</small></span>${d.all ? '<small class="done">받음</small>' : `<button type="button" class="btn sm ${d.q.every(x => x.got) ? 'primary' : ''}" data-dayall ${d.q.every(x => x.got) ? '' : 'disabled'}>장비</button>`}</li></ul>`; }
function startRun(){
  const go = () => { S = E.newRun({stage:pickStage, diff:pickDiff, party:M().party}); dealt = false; save(); once('in' + pickStage, route); };
  S ? pop('새로 내려가기', '<p>내려가던 판이 있어요. 새로 시작하면 그 판의 카드와 유물은 사라져요. 경험치는 이긴 전투까지 이미 받았어요.</p>', '새로 시작', go, '취소') : go();
}
/* 동료 */
let heroSel = null;
const needBar = n => { const v = G.needNow(n); return `<small>${n[0]}</small>${meter(v / n[1])}<small>${v} / ${n[1]}</small>`; };
// 조합 특성의 짝. 함께 갈 두 사람이 정해져 있으면 켜짐 표시
const duoRows = h => `<ul class="rows">${Object.values(COMBOS).filter(c => c.of.includes(h)).map(c => { const p = c.of.find(x => x !== h), on = c.of.every(x => M().party.includes(x)); return `<li class="${G.open(p) ? '' : 'no'}">${face(p)}<span><b>${c.name}</b> <small class="${on ? 'okc' : ''}">${on ? '켜짐' : `${wa(HEROES[p].name)} 함께`}</small><br><small>${c.text}</small></span></li>`; }).join('')}</ul>`;
function heroCard(h){
  const H = M().heroes[h], k = HEROES[h];
  if (!G.open(h)) return `<button type="button" data-hero="${h}" class="hcard shut"><span class="h-art">${img(h)}</span><span class="h-t"><b>${k.name}</b><small>${k.role}</small>${needBar(k.need)}</span></button>`;
  return `<button type="button" data-hero="${h}" class="hcard r${H.g}"><span class="h-art">${img(h)}</span><span class="h-t"><b>${k.name}</b>${gtag(H.g)}<small>${H.lv}레벨, ${k.role}</small><small>특기: ${k.good}</small>${M().party.includes(h) ? '<em>함께 감</em>' : ''}</span>${todo(h) ? '<i class="dot"></i>' : ''}</button>`;
}
function vShut(h){                                                     // 아직 합류하지 않은 동료
  const k = HEROES[h];
  return `<button type="button" class="textbtn back" data-a="heroes">동료 목록</button><section class="hero shut"><div class="h-big">${img(h)}</div><div><h2>${k.name}</h2><p>${k.role}</p><p>특기: ${k.good}</p></div></section>
    <h3 class="h">합류 조건</h3><div class="need">${needBar(k.need)}</div>
    <dl class="ab"><dt>고유 특성</dt><dd>${k.trait}</dd><dt>기술, ${k.act.name}</dt><dd>${k.act.text}. 문제를 맞혀 ${k.gauge}칸을 채우면 쓸 수 있음</dd></dl>
    <h3 class="h">조합 특성</h3>${duoRows(h)}`;
}
function vHero(){
  const all = Object.keys(HEROES);
  if (!heroSel) return `<h2 class="v">동료 ${all.filter(G.open).length} / ${all.length}</h2><p class="hint">특기에 맞는 문제를 맡기면 강해져요. 셋을 골라 내려가요.</p><div class="heroes">${all.map(heroCard).join('')}</div>`;
  if (!G.open(heroSel)) return vShut(heroSel);
  const h = heroSel, H = M().heroes[h], k = HEROES[h], p = G.promoteInfo(h), o = G.kit(h), slot = s => { const it = H[s] && G.find(H[s]); return `<button type="button" class="slot r${it ? it.g : 0}" data-slotgear="${s}">${it ? gi(it.k) : ''}<span><b>${it ? G.gearName(it) : s === 'w' ? '무기 없음' : '장신구 없음'}</b><small>${it ? `${GRADE[it.g]}, ${G.gearText(it).join(', ')}` : '눌러서 고르기'}</small></span></button>`; };
  const trait = (l, i) => { const t = TRAITS[H.tr[i]], lock = H.lv < l; return `<button type="button" class="slot tr${t ? ' on' : ''}" data-trait="${i}" ${lock ? 'disabled' : ''}>${t ? gi('t-' + t.k) : ''}<span><b>${lock ? `${l}레벨에 열림` : t ? t.name : '비어 있음'}</b><small>${lock ? '선택 특성 칸' : t ? t.text : '눌러서 고르기'}</small></span></button>`; };
  return `<button type="button" class="textbtn back" data-a="heroes">동료 목록</button><section class="hero r${H.g}"><div class="h-big">${img(h)}</div><div><h2>${k.name}</h2>${gtag(H.g)}<p>${H.lv}레벨${H.lv < MAXLV ? `, 다음까지 ${xpNeed(H.lv) - H.xp}` : ', 최고'}</p><div class="meter"><i style="transform:scaleX(${H.lv < MAXLV ? H.xp / xpNeed(H.lv) : 1})"></i></div><p>기본 위력 ${Math.round((1 + o.pow) * 100)}%</p></div></section>
    <p class="bio">${k.bio}</p>
    <div class="party-set">${M().party.includes(h) ? '<p class="hint">지금 함께 가는 동료예요.</p>' : `<button type="button" class="btn full" data-join="${h}">함께 가기</button>`}</div>
    <dl class="ab"><dt>고유 특성</dt><dd>${k.trait}</dd><dt>기술, ${k.act.name}</dt><dd>${k.act.text}. 문제를 맞혀 ${o.need}칸을 채우면 쓸 수 있음</dd></dl>
    <h3 class="h">선택 특성</h3><div class="slots">${TRAIT_LV.map(trait).join('')}</div>
    <h3 class="h">조합 특성</h3>${duoRows(h)}
    <h3 class="h">스킬</h3>${SKILL_LV.map((l, i) => { const lock = H.lv < l; return `<div class="sk${lock ? ' lock' : ''}"><small>${l}레벨${lock ? '에 열림' : H.sk[i] ? '' : ', 하나 고르기'}</small><div>${k.skills[i].map(s => `<button type="button" data-skill="${i}:${s.id}" class="${H.sk[i] === s.id ? 'on' : ''}" aria-pressed="${H.sk[i] === s.id}" ${lock ? 'disabled' : ''}><b>${s.name}</b><small>${s.text}</small></button>`).join('')}</div></div>`; }).join('')}<p class="hint">특성과 스킬은 판과 판 사이에 언제든 바꿀 수 있어요.</p>
    <h3 class="h">장비</h3><div class="slots">${slot('w')}${slot('a')}</div>
    <h3 class="h">승급</h3>${p ? `<div class="promo"><p>${gtag(H.g)} 다음 ${gtag(H.g + 1)}<br>${HGRADE_TEXT[H.g + 1]}</p><ul><li class="${H.lv >= p.lv ? 'ok' : ''}">${p.lv}레벨 (지금 ${H.lv})</li><li class="${H.spec.length >= p.sp ? 'ok' : ''}">${k.spText} ${p.sp}개 (지금 ${H.spec.length})</li><li class="${M().ink >= p.ink ? 'ok' : ''}">잉크 ${p.ink} (지금 ${M().ink})</li></ul><button type="button" class="btn full ${p.ok ? 'primary' : ''}" data-promote ${p.ok ? '' : 'disabled'}>승급하기</button></div>` : '<p class="hint">가장 높은 등급이에요.</p>'}`;
}
// 선택 특성 고르기: 갈래별로, 열린 것부터
function pickTrait(h, i){
  const l = M().heroes[h].tr, row = ([t, x]) => { const at = l.indexOf(t), txt = `<b>${x.name}</b><small>${x.text}</small>`; return G.openTrait(t) ? `<button type="button" class="tr-b${at === i ? ' on' : ''}" data-t="${t}" aria-pressed="${at === i}">${txt}${at >= 0 && at !== i ? '<small class="okc">다른 칸에 달려 있음</small>' : ''}</button>` : `<div class="tr-b shut">${txt}${needBar(x.need)}</div>`; };
  const b = pop('선택 특성', `${l[i] ? '<button type="button" class="btn full" data-t="">이 칸 비우기</button>' : ''}${Object.entries(TRAIT_KIND).map(([k, n]) => { const g = Object.entries(TRAITS).filter(x => x[1].k === k); return `<h3 class="h tr-h">${gi('t-' + k)}${n} ${g.filter(x => G.openTrait(x[0])).length} / ${g.length}</h3>${g.sort((a, c) => G.openTrait(c[0]) - G.openTrait(a[0])).map(row).join('')}`; }).join('')}`);
  b.onclick = e => { const x = e.target.closest('[data-t]'); if (!x) return; G.setTrait(h, i, x.dataset.t || null); sfx.stamp(); $('pop').close(); save(); const y = scrollY; hub(); scrollTo(0, y); };
}
function gearDlg(it, h){
  const worn = G.wornBy(it.u), m = G.mates(it).length, w = G.isW(it.k) ? it.k.slice(2) : null;
  const b = pop(`${G.gearName(it)}`, `<div class="big-i r${it.g}">${gi(it.k)}</div><p>${gtag(it.g)}${worn ? ` ${HEROES[worn].name} 착용 중` : ''}</p><ul class="plain-l">${G.gearText(it).map(t => `<li>${t}</li>`).join('')}</ul>
    <div class="acts">${worn ? '<button type="button" class="btn" data-g="off">벗기</button>' : `<div class="wear">${(w ? [w] : h ? [h] : M().party).map(x => `<button type="button" class="btn primary" data-g="on:${x}">${HEROES[x].name} 착용</button>`).join('')}</div>`}
    ${it.g < 4 ? `<button type="button" class="btn" data-g="fuse" ${m >= 2 ? '' : 'disabled'}>합성 (같은 것 ${Math.min(3, m + 1)}/3)</button>` : ''}${worn ? '' : `<button type="button" class="btn" data-g="sell">팔기, 잉크 ${G.SELL[it.g]}</button>`}</div>`);
  b.onclick = e => { const a = e.target.closest('[data-g]')?.dataset.g; if (!a) return; $('pop').close();
    if (a === 'off') G.unequip(worn, G.isW(it.k) ? 'w' : 'a'); if (a.startsWith('on')) G.equip(a.slice(3), it.u); if (a === 'sell') toast(`잉크 ${G.sell(it.u)} 획득`);
    if (a === 'fuse'){ const n = G.fuse(it.u); if (n){ sfx.win(); save(); hub(); return gearDlg(n); } } sfx.stamp(); save(); hub(); };
}
const gearBtn = it => `<button type="button" class="gear r${it.g}" data-gear="${it.u}">${gi(it.k)}<b>${G.gearName(it)}</b><small>${GRADE[it.g]}${G.wornBy(it.u) ? `, ${HEROES[G.wornBy(it.u)].name}` : ''}</small>${it.n ? '<i class="dot"></i>' : ''}</button>`;
function pickGear(h, s){
  const l = M().inv.filter(x => s === 'w' ? x.k === 'w-' + h : !G.isW(x.k)).sort((a, b) => b.g - a.g);
  const b = pop(s === 'w' ? '무기 고르기' : '장신구 고르기', l.length ? `<div class="gears">${l.map(gearBtn).join('')}</div>` : '<p>맞는 장비가 아직 없어요. 정예, 우두머리, 서류함에서 나와요.</p>');
  b.onclick = e => { const g = e.target.closest('[data-gear]'); if (g) gearDlg(G.find(+g.dataset.gear), h); };
}
function vBag(){
  const l = M().inv.slice().sort((a, b) => b.g - a.g || (a.k < b.k ? -1 : 1)), sup = Object.entries(M().supply).filter(x => x[1] > 0);
  return `<h2 class="v">보관함</h2><p class="hint">같은 종류, 같은 등급 장비 3개를 합성하면 다음 등급 1개가 돼요.</p>${l.length ? `<div class="gears">${l.map(gearBtn).join('')}</div>` : '<p class="empty">아직 장비가 없어요. 전투에서 이기거나 서류함을 열면 나와요.</p>'}
    <h3 class="h">소모품</h3>${sup.length ? `<ul class="rows">${sup.map(([k, n]) => `<li>${gi('c-' + k)}<span><b>${SUPPLY[k].name} ${n}개</b> ${gtag(SUPPLY[k].g)}<br><small>${SUPPLY[k].text}</small></span></li>`).join('')}</ul><p class="hint">내려갈 때 ${G.squad(M().party).slots}개까지 저절로 챙겨요.</p>` : '<p class="empty">남은 소모품이 없어요.</p>'}`;
}
/* 내 자리 */
function vDesk(){
  return `<h2 class="v">내 자리</h2><div class="office">${Object.keys(OFFICE).map(k => { const p = OFFICE_POS[k], l = M().office[k] || 0; return l ? `<img src="img/o-${k}.webp" alt="${OFFICE[k].name}" style="left:${p[0] / 10.4}%;top:${p[1] / 7.2}%;width:${p[2] / 10.4}%">` : ''; }).join('')}</div>
    <ul class="rows">${Object.entries(OFFICE).map(([k, o]) => { const l = M().office[k] || 0, c = o.cost[l]; return `<li><img class="furn${l ? '' : ' no'}" src="img/o-${k}.webp" alt=""><span><b>${o.name}</b> <small>${l ? `${l}단계` : '없음'}</small><br><small>${c === undefined ? o.text(l) : `${l + 1}단계: ${o.text(l + 1)}`}</small></span>${c === undefined ? '<small class="done">완성</small>' : `<button type="button" class="btn sm ${M().ink >= c ? 'primary' : ''}" data-office="${k}" ${M().ink >= c ? '' : 'disabled'}>잉크 ${c}</button>`}</li>`; }).join('')}</ul>`;
}
/* 기록 */
const SUBS = [['daily','목표'],['card','단원'],['wrong','오답'],['note','쪽지'],['dex','도감'],['set','설정']];
function vLog(){ return `<div class="subs" role="group" aria-label="기록 종류">${SUBS.map(([k, n]) => `<button type="button" data-sub="${k}" class="${k === sub ? 'on' : ''}" aria-pressed="${k === sub}">${n}</button>`).join('')}</div>${({daily:lDaily, card:lCard, wrong:lWrong, note:lNote, dex:lDex, set:lSet})[sub]()}`; }
function lDaily(){ const l = G.achState().sort((a, b) => (b.now >= b.goal && !b.got) - (a.now >= a.goal && !a.got) || a.got - b.got || b.now / b.goal - a.now / a.goal);
  return `<h2 class="h">단계 목표</h2>${goalBox()}${goalPath()}<h2 class="h">오늘의 의뢰</h2>${daily(G.today())}<h2 class="h">업적 ${M().ach.length} / ${l.length}</h2><ul class="rows">${l.map(a => `<li class="${a.got ? 'got' : ''}"><span><b>${a.name}</b><br><small>${a.text}, ${a.now} / ${a.goal}</small></span>${a.got ? '<small class="done">받음</small>' : `<button type="button" class="btn sm ${a.now >= a.goal ? 'primary' : ''}" data-ach="${a.id}" ${a.now >= a.goal ? '' : 'disabled'}>잉크 ${a.ink}</button>`}</li>`).join('')}</ul>`; }
function lCard(){ const ids = total(), ok = okCount(ids);
  return `<p class="hint">세무 ${ids.length}문항 중 ${ok}문항 맞힘. 한 단원에서 서로 다른 문항 3개를 맞히면 별 1개, 다음 별은 다른 날에 올라요. 별 1개마다 카드 위력 10% 증가.</p>${STAGES.map(s => `<h2 class="h">${s.short}</h2><ul class="rows">${Object.keys(CARDS).filter(c => CARDS[c].st === s.id).map(c => { const l = G.byCard[c] || [], n = okCount(l), left = G.starLeft(c); return `<li><button type="button" class="unit" data-unit="${c}"><span><b>${CARDS[c].name}</b> ${gtag(CARDS[c].g)} ${stars(starOf(c))}<br><small>${n} / ${l.length}문항${left === -1 ? ', 내일 별 도전' : left ? `, 별까지 ${left}문항` : ''}</small><span class="meter"><i style="transform:scaleX(${n / l.length})"></i></span></span></button></li>`; }).join('')}</ul>`).join('')}`; }
function lWrong(){ const l = E.wrongs();
  return `<p class="hint">틀린 채로 남은 문제예요. 4개부터 지도에 되살아난 오답이 나와요. 맞히면 목록에서 사라져요.</p>${l.length ? `<ul class="rows">${l.map(i => `<li><button type="button" class="unit" data-q="${i}"><span><b>${CARDS[QS[i].card].name}</b> <small>'26년 ${QS[i].m}월 ${QS[i].n}번</small><br><small>${esc(QS[i].fix || QS[i].hint)}</small></span></button></li>`).join('')}</ul>` : '<p class="empty">남은 오답이 없어요.</p>'}`; }
function lNote(){ return `<p class="hint">쪽지 ${M().notes.length} / ${NOTES.length}. 주인 없는 책상, 정예, 우두머리에게서 나와요.</p><ol class="notes">${NOTES.map((t, i) => M().notes.includes(i) ? `<li><b>${i + 1}</b>${t}</li>` : `<li class="no"><b>${i + 1}</b>아직 찾지 못한 쪽지</li>`).join('')}</ol>
  <h2 class="h">지나온 이야기</h2><div class="acts">${[['open','마감 전날 밤'],['out0','지하 1층의 끝'],['out1','지하 2층의 끝'],['out2','지하 3층의 끝'],...Object.keys(HEROES).filter(h => HEROES[h].need).map(h => ['join_' + h, `${HEROES[h].name} 합류`])].filter(x => M().seenStory.includes(x[0])).map(x => `<button type="button" class="btn" data-story="${x[0]}">${x[1]}</button>`).join('')}</div>`; }
function lDex(){ return `<h2 class="h">적 ${Object.keys(M().foes).length} / ${Object.keys(FOES).length}</h2><ul class="rows dex">${Object.entries(FOES).map(([k, f]) => { const n = M().foes[k]; return `<li class="${n ? '' : 'no'}"><span class="d-art">${img(f.art)}</span><span><b>${n ? f.name : '만나지 못한 적'}</b>${f.boss ? ' <small>우두머리</small>' : f.elite ? ' <small>정예</small>' : ''}<br><small>${n ? `${f.lore} ${n}번 처리` : '처리하면 기록돼요'}</small></span></li>`; }).join('')}</ul>
  <h2 class="h">유물 ${M().relics.length} / ${Object.keys(RELICS).length}</h2><ul class="rows">${Object.entries(RELICS).sort((a, b) => a[1].g - b[1].g).map(([k, r]) => { const on = M().relics.includes(k); return `<li class="${on ? '' : 'no'}">${gi('r-' + k)}<span><b>${on ? r.name : '모르는 유물'}</b> ${gtag(r.g)}<br><small>${on ? r.text : '얻으면 기록돼요'}</small></span></li>`; }).join('')}</ul>`; }
function lSet(){ const t = M().st; return `<h2 class="h">지금까지</h2><dl class="sum"><dt>맞힌 문제</dt><dd>${t.n ? `${t.n}문제 중 ${t.right}문제` : '아직 없음'}</dd><dt>이긴 전투</dt><dd>${t.win}번</dd><dt>치명타</dt><dd>${t.crit}번</dd><dt>최고 연속 정답</dt><dd>${t.best}문제</dd><dt>달성한 판 목표</dt><dd>${t.goal}개</dd><dt>출근</dt><dd>${M().days}일</dd></dl>
  <h2 class="h">기록 옮기기</h2><p class="hint">기록은 이 기기의 이 브라우저에만 저장돼요. 코드를 복사해 다른 기기에서 넣으면 이어서 할 수 있어요.</p><div class="acts"><button type="button" class="btn" data-a="export">코드 만들기</button><button type="button" class="btn" data-a="import">코드 넣기</button></div>
  <h2 class="h">학습 앱</h2><p class="hint">단원 요약과 과목별 문제풀이는 원래 앱에 있어요.</p><div class="acts"><a class="btn" href="../">재경관리사 학습 앱 열기</a></div>`; }
async function exportUI(){ const code = await packCode({v:1, meta:M(), prog, run:S}); const b = pop('기록 코드', `<p>아래 코드를 복사해서 다른 기기의 코드 넣기에 붙여 넣으세요.</p><textarea readonly rows="6" aria-label="기록 코드">${code}</textarea>`, '복사', async () => { try { await navigator.clipboard.writeText(code); toast('복사했어요'); } catch(e){ toast('복사가 막혀 있어요. 직접 길게 눌러 복사하세요'); exportUI(); } }, '닫기'); b.querySelector('textarea').onclick = e => e.target.select(); }
function importUI(){ const b = pop('코드 넣기', '<p>지금 기기의 기록은 이 코드의 기록으로 바뀌어요.</p><textarea rows="6" aria-label="기록 코드" placeholder="MG1로 시작하는 코드"></textarea><p class="err" role="alert"></p><div class="acts"><button type="button" class="btn primary" data-load>가져오기</button></div>', '닫기');
  b.onclick = async e => { if (!e.target.closest('[data-load]')) return; try { const o = await unpackCode(b.querySelector('textarea').value); prog = Object.fromEntries(Object.entries(o.prog).filter(([k]) => QS[k])); boot(o.meta); S = o.run && o.run.v === 2 ? o.run : null; pickStage = M().unlocked; save(); $('pop').close(); toast('기록을 가져왔어요'); hub('stage'); } catch(x){ b.querySelector('.err').textContent = '코드가 잘렸거나 다른 글자가 섞였어요. 전체를 다시 복사해 주세요.'; } }; }
const duoNames = l => G.combos(l).map(c => COMBOS[c].name).join(', ');
const whoBtn = (h, at, duo, off) => `<button type="button" class="gear who r${M().heroes[h].g}" ${at} ${off ? 'disabled' : ''}>${face(h)}<b>${HEROES[h].name}</b><small>${HEROES[h].good}</small>${duo && !off ? `<small class="duo-on">조합: ${duo}</small>` : ''}</button>`;
function partyDlg(i){ const l = M().party, b = pop('누구와 갈까', `<div class="gears">${Object.keys(HEROES).filter(G.open).map(h => whoBtn(h, `data-h="${h}"`, duoNames(l.map((x, k) => k === i ? h : x)), l.includes(h) && l[i] !== h)).join('')}</div>`); b.onclick = e => { const x = e.target.closest('[data-h]'); if (!x) return; l[i] = x.dataset.h; $('pop').close(); save(); const y = scrollY; hub(); scrollTo(0, y); }; }
function unitDlg(c){ const l = G.byCard[c]; const b = pop(`${CARDS[c].name}`, `<p>${gtag(CARDS[c].g)} ${stars(starOf(c))}<br>${effLong({c})}</p><ul class="rows">${l.map(i => { const p = prog[i]; return `<li>${p ? `<button type="button" class="unit" data-q="${i}">` : '<span class="unit">'}<span><b>'26년 ${QS[i].m}월 ${QS[i].n}번</b> <small class="${p ? p.last === 'right' ? 'okc' : 'noc' : ''}">${p ? p.last === 'right' ? '맞힘' : '틀림' : '아직 안 봄'}</small></span>${p ? '</button>' : '</span>'}</li>`; }).join('')}</ul>`); b.onclick = e => { const x = e.target.closest('[data-q]'); if (x) review(x.dataset.q); }; }
function review(i){ const b = pop(CARDS[QS[i].card].name, `<div class="review">${explain(QS[i], {plain:1})}</div>`); b.onclick = e => { const z = e.target.closest('[data-zoom]'); if (z){ $('zoom').firstElementChild.replaceChildren(z.querySelector('img').cloneNode()); $('zoom').showModal(); } }; }
$('hubMain').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, redo = () => { save(); const y = scrollY; hub(); scrollTo(0, y); };
  if (d.a === 'cont') return route(); if (d.a === 'start') return startRun(); if (d.a === 'heroes'){ heroSel = null; return hub(); } if (d.a === 'export') return exportUI(); if (d.a === 'import') return importUI();
  if (d.stage){ pickStage = +d.stage; pickDiff = Math.min(pickDiff, M().diffs[pickStage]); return redo(); } if (d.diff){ pickDiff = +d.diff; return redo(); }
  if (d.trait) return pickTrait(heroSel, +d.trait); if ('exam' in d) return examDlg();
  if ('claim' in d){ const r = G.claimGoal(); if (r){ sfx.win(); redo(); r.gear ? gearDlg(r.gear) : toast(`잉크 ${r.ink} 획득`); } return; }
  if (d.slot) return partyDlg(+d.slot); if (d.hero){ heroSel = d.hero; return hub(); }
  if (d.join) { const l = M().party, bb = pop('누구와 바꿀까', `<div class="gears">${l.map((h, i) => whoBtn(h, `data-i="${i}"`, duoNames(l.map((x, k) => k === i ? d.join : x)))).join('')}</div>`); bb.onclick = x => { const t = x.target.closest('[data-i]'); if (!t) return; l[+t.dataset.i] = d.join; $('pop').close(); redo(); }; return; }
  if (d.skill){ const [i, id] = d.skill.split(':'); G.pickSkill(heroSel, +i, id); sfx.stamp(); return redo(); }
  if (d.slotgear) return pickGear(heroSel, d.slotgear); if ('promote' in d){ if (G.promote(heroSel)){ sfx.win(); redo(); pop('승급', `<div class="big-h">${img(heroSel)}</div><p>${HEROES[heroSel].name} ${gtag(M().heroes[heroSel].g)}<br>${HGRADE_TEXT[M().heroes[heroSel].g]}</p>`); } return; }
  if (d.gear) return gearDlg(G.find(+d.gear)); if (d.office){ if (G.buyOffice(d.office)){ sfx.stamp(); toast(`${OFFICE[d.office].name} ${M().office[d.office]}단계`); redo(); } return; }
  if (d.sub){ sub = d.sub; return hub(); } if (d.ach){ const n = G.claimAch(d.ach); if (n){ sfx.win(); toast(`잉크 ${n} 획득`); } return redo(); }
  if (d.day){ const r = G.claimDaily(+d.day); if (r){ sfx.win(); toast(`잉크 ${r.ink} 획득`); } return redo(); } if ('dayall' in d){ const it = G.claimAll(); if (it){ sfx.win(); redo(); gearDlg(it); } return; }
  if (d.unit) return unitDlg(d.unit); if (d.q) return review(d.q); if (d.story) return story(d.story, null, 1);
};

/* 지도 */
const NODE_TEXT = {battle:'적 하나와 싸움', elite:'강한 적. 유물과 장비를 떨어뜨림', boss:'이 층의 주인', shop:'잔돈으로 카드, 유물, 소모품 구입', rest:'체력 회복이나 카드 강화', event:'무슨 일이 생길지 모름', chest:'장비와 유물', ghost:'틀렸던 문제로만 싸움. 잉크 2배'};
function status(){ return `<div class="st-row"><span>체력 <b>${S.hp} / ${S.maxhp}</b></span>${money(S.coin, 'coin')}<button type="button" class="textbtn" data-a="deck">카드 ${S.deck.length}장</button><button type="button" class="textbtn" data-a="relics">유물 ${S.relics.length}개</button></div>`; }
// 판 목표 3개: 지도 위 한 줄, 누르면 자세히
function runGoals(){ const l = E.goalView(S); return l.length ? `<button type="button" class="rgoals" data-a="goals" aria-label="판 목표 자세히 보기">${l.map(g => `<span class="${g.got ? 'ok' : ''}"><small>${g.s}</small><b>${g.got ? '달성' : `${g.now} / ${g.n}`}</b>${meter(g.now / g.n)}</span>`).join('')}</button>` : ''; }
const goalRows = () => `<ul class="rows">${E.goalView(S).map(g => `<li><span><b>${g.text}</b><br><small>${g.now} / ${g.n}</small></span><small class="${g.got ? 'done' : ''}">${g.got ? '달성' : `잉크 ${E.goalInk(S)}`}</small></li>`).join('')}</ul>`;
const wonGoals = o => (o.goals || []).map(id => `<li>${gi('r-stamp')}<span><b>판 목표 달성</b><br><small>${RUNGOALS[id].text}. 잉크 ${E.goalInk(S)}</small></span></li>`).join('') + (o.goalGear ? gearLine(o.goalGear) : '');
function map(){
  show('map'); const R = E.reach(S), next = S.pos ? S.pos[0] + 1 : 0, X = (i, n) => n === 1 ? 50 : 18 + i * 64 / (n - 1), Y = r => 90 - r * 81 / (S.map.length - 1);
  const jit = (r, i) => ((r * 7 + i * 13) % 5 - 2) * 1.3; let lines = '';
  S.map.forEach((row, r) => row.forEach((n, i) => n.to.forEach(j => { const on = S.pos && r === S.pos[0] && i === S.pos[1] || n.done && S.map[r + 1][j].done, m = S.map[r + 1].length; lines += `<line x1="${X(i, row.length) + jit(r, i)}" y1="${Y(r)}" x2="${X(j, m) + jit(r + 1, j)}" y2="${Y(r + 1)}" class="${on ? 'on' : ''}"/>`; })));
  $('map').innerHTML = `<header class="top"><h1 class="where">${STAGES[S.stage].name}</h1><button class="iconbtn" data-sound type="button"></button><button class="textbtn" data-a="home" type="button">나가기</button></header>${status()}${runGoals()}
    <div class="mapbox"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${S.map.map((row, r) => row.map((n, i) => { const can = r === next && R.includes(i), here = S.pos && S.pos[0] === r && S.pos[1] === i; return `<button type="button" class="node n-${n.t}${can ? ' can' : ''}${n.done ? ' done' : ''}${here ? ' here' : ''}" style="left:${X(i, row.length) + jit(r, i)}%;top:${Y(r)}%" ${can ? `data-go="${i}"` : 'disabled'} aria-label="${r + 1}칸 ${NODE[n.t]}${here ? ', 지금 위치' : ''}">${gi('n-' + n.t)}<span>${NODE[n.t]}</span></button>`; }).join('')).join('')}</div><p class="hint" id="mapHint">${S.pos ? '갈 곳을 고르세요.' : '아래에서 위로 올라가요. 첫 칸을 고르세요.'}</p>`; paintSound();
}
function deckDlg(title, act, filter = () => true){ const l = S.deck.map((c, i) => ({c, i})).filter(x => filter(x.c)); const b = pop(title, l.length ? `<div class="deck">${l.map(x => act ? `<button type="button" class="${slipCls(x.c)}" data-i="${x.i}">${slipIn(x.c)}</button>` : `<div class="${slipCls(x.c)}">${slipIn(x.c)}</div>`).join('')}</div>` : '<p>고를 카드가 없어요.</p>'); if (act) b.onclick = e => { const x = e.target.closest('[data-i]'); if (x){ $('pop').close(); act(+x.dataset.i); } }; }
function runBtn(a){
  if (a === 'home'){ save(); hub('stage'); return true; } if (a === 'deck'){ deckDlg(`카드 ${S.deck.length}장`); return true; }
  if (a === 'goals'){ pop('이번 판 목표', `${goalRows()}<p class="hint">전투가 끝날 때마다 확인해요. 셋을 다 채우면 장비 1개를 더 받아요.</p>`); return true; }
  if (a === 'relics'){ pop('가진 유물', S.relics.length ? `<ul class="rows">${S.relics.map(r => `<li>${gi('r-' + r)}<span><b>${RELICS[r].name}</b> ${gtag(RELICS[r].g)}<br>${RELICS[r].text}</span></li>`).join('')}</ul>` : '<p>아직 없어요. 정예, 서류함, 매점에서 나와요.</p>'); return true; }
}
$('map').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; if (runBtn(b.dataset.a)) return; if (b.dataset.go === undefined) return;
  const i = +b.dataset.go, r = S.pos ? S.pos[0] + 1 : 0, t = S.map[r][i].t;
  const go = () => { E.enter(S, i); dealt = false; save(); sfx.stamp(); t === 'boss' ? once('boss' + S.stage, route) : route(); };
  M().seenStory.includes('n-' + t) || t === 'battle' ? go() : pop(NODE[t], `<div class="big-i">${gi('n-' + t)}</div><p>${NODE_TEXT[t]}</p>`, '들어가기', () => { M().seenStory.push('n-' + t); go(); }, '돌아가기');
};

/* 보상, 서류함, 매점, 난로, 사건 */
const relicCard = (r, a) => `<button type="button" class="offer" ${a}><span class="ri r${RELICS[r].g}">${gi('r-' + r)}</span><span><strong>${RELICS[r].name}</strong>${gtag(RELICS[r].g)}<span class="d">${RELICS[r].text}</span></span></button>`;
const cardOffer = (c, a, x = '') => `<button type="button" class="offer" ${a}><span class="${slipCls({c})}">${slipIn({c})}</span><span><strong>${CARDS[c].name}</strong>${gtag(CARDS[c].g)}<span class="d">${effLong({c})}</span>${x}</span></button>`;
const gearLine = u => { const it = G.find(u); return it ? `<li class="r${it.g}">${gi(it.k)}<span><b>${G.gearName(it)}</b> ${gtag(it.g)}<br><small>${G.gearText(it).join(', ')}</small></span></li>` : ''; };
const upsText = l => l.map(h => `<li>${face(h)}<span><b>${HEROES[h].name} ${M().heroes[h].lv}레벨</b><br><small>${G.openSkill(h) >= 0 ? '새 스킬을 고를 수 있음. 판이 끝나면 동료 화면에서 선택' : G.freeTrait(h) >= 0 ? '선택 특성 칸이 비어 있음. 판이 끝나면 동료 화면에서 선택' : '최대 체력 1, 위력 2% 증가'}</small></span></li>`).join('');
function room(){
  show('room'); const o = S.offer, p = S.phase; $('room').dataset.p = p; let h = '';
  if (p === 'reward') h = `<h1>${FOES[o.foe].name} 처리 완료</h1><p class="gain">${money(o.coin, 'coin')}${money(o.ink)}<span>체력 ${o.heal} 회복</span><span>경험치 ${o.xp}</span></p>${o.ups.length || o.gear || o.item || o.goals?.length || (o.note !== null && o.note !== undefined) ? `<ul class="rows">${wonGoals(o)}${upsText(o.ups)}${o.gear ? gearLine(o.gear) : ''}${o.item ? `<li>${gi('c-' + o.item)}<span><b>${SUPPLY[o.item].name}</b><br><small>${SUPPLY[o.item].text}</small></span></li>` : ''}${o.note >= 0 && o.note !== null ? `<li>${gi('m-note')}<span><b>쪽지 ${o.note + 1}</b><br><small>${NOTES[o.note]}</small></span></li>` : ''}</ul>` : ''}
    ${o.relics ? `<h2>유물 하나 고르기</h2><div class="offers">${o.relics.map(r => relicCard(r, `data-relic="${r}"`)).join('')}</div>` : ''}${o.cards.length ? `<h2>카드 한 장 고르기</h2><div class="offers">${o.cards.map(c => cardOffer(c, `data-card="${c}"`)).join('')}</div><button type="button" class="btn full" data-skipcard>받지 않고 잔돈 15</button>` : ''}${!o.relics && !o.cards.length ? '<button type="button" class="btn primary full" data-leave>지도로</button>' : ''}`;
  if (p === 'chest') h = `<div class="room-art">${gi('n-chest')}</div><h1>서류함</h1><p>자물쇠는 이미 부서져 있다.</p><ul class="rows">${gearLine(o.gear)}</ul>${o.relics ? `<h2>유물 하나 고르기</h2><div class="offers">${o.relics.map(r => relicCard(r, `data-relic="${r}"`)).join('')}</div>` : '<button type="button" class="btn primary full" data-leave>지도로</button>'}`;
  if (p === 'shop') h = `<h1>지하 매점</h1><p>주인은 보이지 않고 저울만 흔들린다.</p><div class="offers">${o.l.map((x, i) => { const pr = `<span class="price${S.coin < x.p ? ' no' : ''}">${x.sold ? '팔림' : `${gi('m-coin')}${x.p}${x.sale ? ' <em>할인</em>' : ''}`}</span>`, at = `data-buy="${i}" ${x.sold || S.coin < x.p ? 'disabled' : ''}`; return x.k === 'card' ? cardOffer(x.v, at, pr) : x.k === 'relic' ? relicCard(x.v, at).replace('</span></button>', `${pr}</span></button>`) : `<button type="button" class="offer" ${at}><span class="ri r${SUPPLY[x.v].g}">${gi('c-' + x.v)}</span><span><strong>${SUPPLY[x.v].name}</strong>${gtag(SUPPLY[x.v].g)}<span class="d">${SUPPLY[x.v].text}</span>${pr}</span></button>`; }).join('')}</div>
    <div class="acts"><button type="button" class="btn" data-sv="heal" ${o.healed || S.coin < o.heal || S.hp >= S.maxhp ? 'disabled' : ''}>체력 18 회복, 잔돈 ${o.heal}</button><button type="button" class="btn" data-sv="cut" ${o.cutDone || S.coin < o.cut || S.deck.length <= 5 ? 'disabled' : ''}>카드 1장 제거, 잔돈 ${o.cut}</button></div><button type="button" class="btn primary full" data-leave>지도로</button>`;
  if (p === 'rest') h = `<h1>난로</h1><p>불씨가 남아 있다. 하나만 할 시간이 있다.</p>${o.done ? '<button type="button" class="btn primary full" data-leave>지도로</button>' : `<div class="choices"><button type="button" data-rest="heal"><b>눈 붙이기</b><small>체력 ${Math.min(S.maxhp - S.hp, Math.round(S.maxhp * .4))} 회복</small></button><button type="button" data-rest="up"><b>카드 다듬기</b><small>카드 1장 위력 30% 증가</small></button><button type="button" data-rest="cut"><b>태우기</b><small>카드 1장 제거</small></button></div>`}`;
  if (p === 'event'){ const v = S.event, ev = EVENTS[v.id]; h = `<div class="room-art">${gi('n-event')}</div><h1>${ev.name}</h1><p class="ev">${ev.text}</p>${v.stage === 'ask' ? `<div class="choices">${ev.opts.map((x, i) => `<button type="button" data-opt="${i}" ${x.need && !x.need(S) ? 'disabled' : ''}><b>${x.t}</b><small>${x.d}</small></button>`).join('')}</div>` : `<p class="out">${v.out}</p>${v.note >= 0 ? `<blockquote>${NOTES[v.note]}</blockquote>` : ''}<button type="button" class="btn primary full" data-leave>지도로</button>`}`; }
  $('room').innerHTML = `<header class="top"><p class="where">${STAGES[S.stage].short} ${S.pos[0] + 1}/8칸</p><button class="iconbtn" data-sound type="button"></button><button class="textbtn" data-a="home" type="button">나가기</button></header>${status()}<div class="room-in">${h}</div>`; paintSound();
}
$('room').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (runBtn(d.a)) return; const o = S.offer, redo = () => { save(); const y = scrollY; route(); scrollTo(0, y); };
  if ('leave' in d){ E.leave(S); save(); return route(); }
  if (d.relic){ if (S.phase === 'chest'){ E.takeRelic(S, d.relic); o.relics = null; } else E.reward(S, 'relic', d.relic); sfx.stamp(); toast(`${RELICS[d.relic].name} 획득`); return redo(); }
  if (d.card || 'skipcard' in d){ E.reward(S, d.card ? 'card' : 'skip', d.card); sfx.stamp(); if (!o.relics) E.leave(S); return redo(); }
  if (d.buy){ if (E.buy(S, +d.buy)) sfx.stamp(); else toast('소모품 칸이 가득 찼어요'); return redo(); }
  if (d.sv === 'heal'){ E.service(S, 'heal'); sfx.block(); return redo(); } if (d.sv === 'cut') return deckDlg('제거할 카드', i => { E.service(S, 'cut', i); redo(); });
  if (d.rest === 'heal'){ const n = E.rest(S, 'heal'); toast(`체력 ${n} 회복`); sfx.block(); return redo(); }
  if (d.rest) return deckDlg(d.rest === 'up' ? '다듬을 카드' : '태울 카드', i => { E.rest(S, d.rest, i); sfx.stamp(); redo(); }, c => d.rest !== 'up' || (!c.up && !c.curse));
  if (d.opt){ const i = +d.opt, x = EVENTS[S.event.id].opts[i]; S.event.opt = i;
    if (x.quiz){ const id = E.eventQ(S); S.open = {at:'event', q:id, order:['1','2','3','4'], stage:'ask', half:0, expr:'', tape:[]}; save(); return ask(); }
    if (x.do === 'remove') return deckDlg('파쇄할 카드', k => { E.eventDo(S, 'remove', k); redo(); }); E.eventDo(S, x.do); sfx.card(); return redo(); }
};

/* 판의 끝 */
function over(){
  const win = S.phase === 'clear', id = win ? 'out' + S.stage : 'lose', first = !M().seenStory.includes(id); if (first) return story(id, over);
  show('over'); const s = S.stats, o = S.offer = S.offer || {ups:[]}, nw = o.nw = o.nw || G.unlock(); save(); const gear = s.gear.map(gearLine).join('');
  $('over').innerHTML = `<h1>${win ? '마감 성공' : '마감 실패'}</h1><p>${win ? `${FOES[STAGES[S.stage].boss].name} 처리 완료. ${S.stage < 2 && M().unlocked === S.stage + 1 ? `${STAGES[S.stage + 1].name}가 열렸어요.` : '더 높은 난이도에 도전할 수 있어요.'}` : `${FOES[S.lostTo].name}에게 쓰러졌어요. 경험치와 잉크, 장비는 그대로 남아요.`}</p>
    <dl class="sum"><dt>맞힌 문제</dt><dd>${s.n}문제 중 ${s.right}문제 (${s.n ? Math.round(s.right / s.n * 100) : 0}%)</dd><dt>최고 연속 정답</dt><dd>${s.best}문제</dd><dt>치명타</dt><dd>${s.crit}번</dd><dt>숫자 직접 입력 성공</dt><dd>${s.typed}번</dd><dt>푼 저주</dt><dd>${s.cleared}장</dd><dt>얻은 경험치</dt><dd>${Math.round(s.xp)}</dd><dt>얻은 잉크</dt><dd>${s.ink}</dd></dl>
    ${nw.heroes.length || nw.traits.length ? `<div><h2>새로 열림</h2><ul class="rows">${nw.heroes.map(h => `<li>${face(h)}<span><b>동료, ${HEROES[h].name}</b><br><small>사무실에서 기다리고 있음</small></span></li>`).join('')}${nw.traits.map(t => traitLine(t).replace('<b>', '<b>특성, ')).join('')}</ul></div>` : ''}
    ${E.goalView(S).length ? `<div><h2>판 목표</h2>${goalRows()}${o.goalGear ? '<p class="hint">셋을 다 채워 장비 1개를 더 받았어요.</p>' : ''}</div>` : ''}
    ${o.ups.length || gear ? `<ul class="rows">${upsText(o.ups)}${gear}</ul>` : ''}
    ${s.wrong.length ? `<div class="miss"><h2>이번 판에 틀린 것 ${s.wrong.length}개</h2><ul class="rows">${s.wrong.map(i => `<li><button type="button" class="unit" data-q="${i}"><span><b>${CARDS[QS[i].card].name}</b><br><small>${esc(QS[i].fix || QS[i].hint)}</small></span></button></li>`).join('')}</ul></div>` : ''}<button class="btn primary full" type="button" data-home>사무실로</button>`;
}
$('over').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.q) return review(b.dataset.q); if ('home' in b.dataset){ const win = S.phase === 'clear'; if (win) pickStage = M().unlocked; S = null; save(); hub(win ? 'stage' : 'hero'); } };
S && S.open ? route() : title();
