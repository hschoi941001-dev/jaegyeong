// 판 밖의 화면(서고, 동료, 보관함, 내 자리, 기록)과 판 안의 지도·보상·상점·난로·사건, 이야기 재생, 새 버전 확인
const img = (n, c = '') => { const a = artOf(n); return `<img class="${c}" src="img/${a}-idle.webp" width="${SPR[a].idle[0]}" height="${SPR[a].idle[1]}" alt="" draggable="false">`; };   // 아직 없는 그림은 비슷한 그림으로
let tab = 'room', pickStage = 0, pickDiff = 0, sub = 'daily', logCh = null;
const M = () => G.M, uniq = l => [...new Set(l)], has = id => M().seenStory.includes(id);
const total = st => Object.values(QS).filter(q => st === undefined || CARDS[q.card]?.st === st).map(q => q.id);
const okCount = ids => ids.filter(i => prog[i]?.last === 'right').length;
const money = (n, k = 'ink') => `<span class="money">${gi('m-' + k)}<b>${fmt(n)}</b></span>`;
const iga = w => w + (tail(w) ? '이' : '가');
const eul = w => w + (tail(w) ? '을' : '를');
// 적 여러 마리를 말로: 영수증 뱀 둘과 독촉장
function names(l){ const a = uniq(l).filter(k => FOES[k]).map(k => FOES[k].name + (['', '', ' 둘', ' 셋'][l.filter(x => x === k).length] || '')); return a.length === 2 ? `${wa(a[0])} ${a[1]}` : a.join(', '); }

/* 낱말과 뒤따르는 숫자("방어 2", "0 / 4")가 두 줄로 갈리지 않게, 화면에 글이 들어올 때 사이를 묶음 */
const tie = new MutationObserver(l => l.forEach(m => { const w = document.createTreeWalker(m.target, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) if (/[가-힣] \d|\d \/ \d/.test(n.data)) n.data = n.data.replace(/([가-힣]) (?=\d)/g, '$1\u00a0').replace(/(\d) \/ (?=\d)/g, '$1\u00a0/\u00a0'); }));
['title','hub','map','room','over','story','pop'].forEach(k => tie.observe($(k), {childList:true, subtree:true}));

/* 과목. 문항 파일이 있는 과목만 열림. 마지막에 고른 층과 난이도를 기억함 */
const SICON = ['s-tax','s-fin','s-cost'], SUBJ = () => CHAPTERS.filter(c => G.ready(c.id));
const topOf = ch => CHAPTERS[ch].st[M().floor[ch]];                         // 그 과목에서 열린 가장 깊은 층
function setPick(st, d = pickDiff){ pickStage = st; pickDiff = Math.min(d, M().diffs[st]); logCh = null; store.set('pick', [pickStage, pickDiff]); }
function firstPick(){ const p = store.get('pick', null); p && STAGES[p[0]] && G.isOpen(p[0]) ? setPick(p[0], p[1] || 0) : setPick(topOf(SUBJ()[0]?.id || 0), 0); }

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
function gameGuide(){
  pop('게임 방법', `<div class="game-guide">
    <p>재경관리사 기출문제를 맞혀 적을 물리치세요. 체력이 다하기 전에 지도 맨 위의 우두머리를 쓰러뜨리면 그 층을 통과해요.</p>
    <h3>첫 전투 시작하기</h3>
    <p>사무실에서 <b>내려가기</b> 버튼을 누르세요. 승강기에서 과목과 층, 난이도를 고른 뒤 <b>내려가기</b> 버튼을 한 번 더 누르세요. 지도가 열리면 맨 아래 전투 칸부터 시작해요.</p>
    <h3>공격과 방어</h3>
    <p>카드를 고른 뒤 <b>풀기</b> 버튼을 누르세요. 정답을 맞히면 카드에 따라 적을 공격하거나 방어력을 얻어요. 틀리면 기력만 쓰고 카드 효과는 얻지 못해요.</p>
    <p>적 머리 위에 칼과 숫자 6이 보이면 다음 공격의 위력이 6이라는 뜻이에요. 방어력이 4라면 받는 피해는 2예요.</p>
    <h3>기력과 턴</h3>
    <p>매 턴 기본 기력은 ${ENERGY}이에요. 예를 들어 기력이 3이면 기력 1짜리 카드를 세 장 쓸 수 있어요. <b>턴 넘기기</b> 버튼을 누르면 적이 행동하고 다음 턴에 기력이 다시 차요.</p>
    <h3>계산과 거짓 찾기</h3>
    <p>계산 문제는 답을 숫자로 입력하세요. <b>보기로 풀기</b>를 누르면 힌트와 보기가 나오지만 카드 위력은 보통 원래의 60%로 줄어요.</p>
    <p>거짓 찾기에서는 틀린 보기를 고른 뒤 문장에서 틀린 부분까지 짚으면 치명타가 터져요.</p>
    <h3>저주 풀기와 오답 복습</h3>
    <p>저주 카드를 손에 든 채 턴을 넘기면 한 장당 체력이 2씩 줄어요. 저주 카드는 기력이 없어도 쓸 수 있어요. 이 카드의 문제를 맞히면 저주가 풀리고 체력을 4 회복해요.</p>
    <p>사무실 책상에서 틀린 문제를 다시 볼 수 있어요. 한 과목에 오답이 4개 이상 쌓이면 다음에 그 과목을 시작할 때 지도에 <b>되살아난 오답</b> 칸이 생겨요.</p>
  </div>`);
}

/* 처음 화면 */
function title(){
  show('title'); const l = M().party, old = has('open'), s = SUBJ();
  $('title').innerHTML = `<div class="home" aria-hidden="true"><img class="wall" src="ui/home.webp" alt=""><span class="thing t-lift" style="${seat(SPOT.lift)}"><img src="ui/h-lift.webp" alt=""></span>${l.map((h, i) => { const [x, y, z] = STAND[i]; return `<span class="man m${i}" style="left:${x / 10.8}%;bottom:${(2400 - y) / 24}%;height:${610 * z / 24}%">${img(h)}</span>`; }).reverse().join('')}</div>
    <div class="t-main"><h1>마감 전야</h1><p class="t-sub">재경관리사 기출 ${s.reduce((a, c) => a + G.ids[c.id].length, 0)}문항<br>문제를 풀어 지하 문서고의 적을 물리치세요.</p></div>
    <div class="t-act">${S ? '<button class="btn primary" id="cont" type="button">이어서 내려가기</button>' : ''}<button class="btn${S ? '' : ' primary'}" id="go" type="button">${old ? '사무실로' : '시작하기'}</button><div class="title-links"><button class="textbtn" id="howTo" type="button">게임 방법</button>${old ? '' : '<button class="textbtn" id="load" type="button">다른 기기의 기록 가져오기</button>'}</div></div>`;
  $('howTo').onclick = gameGuide;
  if ($('cont')) $('cont').onclick = route; if ($('load')) $('load').onclick = importUI;
  const lit = $('title').querySelector('.home'); drawn(lit, 6000).then(() => lit.classList.add('lit'));   // 그림이 다 오면 방에 불이 켜짐
  $('go').onclick = () => { if (old) return hub(); M().ver = s.length; story('open', () => hub('room')); };
}

/* 이야기. 말하는 이의 그림은 인물(HEROES)과 이야기 인물(NPC)에서 고름. 그림 파일이 없으면 글만 보여 줌. left: 왼쪽을 보고 선 그림 */
const ACTOR = {}; for (const k in HEROES) ACTOR[HEROES[k].name] = {src:`img/${artOf(k)}-idle.webp`};
for (const k in NPC) ACTOR[NPC[k].name] = {src:NPC[k].art === 'shade' ? 'img/shade-idle.webp' : `img/npc-${NPC[k].art}.webp`, left:k !== 'me'};
// 자리는 왼쪽과 오른쪽 둘. 마지막으로 말한 두 사람이 마주 섬. '나'는 왼쪽부터, 상대는 오른쪽부터
function seats(l, i){
  const s = [null, null], at = [-1, -1], me = l.some(x => x[0] === '나');
  for (let k = 0; k <= i; k++){ const n = l[k][0]; if (!ACTOR[n]) continue; let p = s.indexOf(n); if (p < 0){ const w = n === '나' || !me ? 0 : 1; p = !s[w] ? w : !s[1 - w] ? 1 - w : at[0] < at[1] ? 0 : 1; s[p] = n; } at[p] = k; }
  return s;
}
const PLACES = [['office', /^(open|lose\d|join_(rookie|sweeper|winder)|saga_(pen_[13]|audit_1|collect_1|courier_3|rookie_\d|sweeper_3|guard_1|winder_[12]))$/], ['bg-rest', /^(mid\d|join_cook|saga_(abacus_2|shield_2|guard_2|cook_\d|stoker_\d))$/], ['bg-shop', /^shop/], ['bg-cm', /^saga_foreman_/]];
const placeOf = id => { const m = /^(in|boss|out)(\d)$/.exec(id); return m ? STAGES[m[2]].bg : (PLACES.find(p => p[1].test(id)) || ['bg'])[0]; };
const seen = id => { if (!has(id)) M().seenStory.push(id); M().trig = M().trig.filter(x => x !== id); };
// id는 장면 이름이나 줄 목록. again: 다시 보기. o.stop·o.label: 여러 장면을 이어 볼 때 한꺼번에 끝내는 단추
function story(id, then, again, o = {}){
  const l = Array.isArray(id) ? id : STORY[id], d = $('story'); if (!l) return then && then();
  if (!again && !Array.isArray(id)){ seen(id); save(); }
  const solo = uniq(l.map(x => x[0]).filter(n => ACTOR[n])), at = ['', '']; let i = 0; solo.forEach(n => { new Image().src = ACTOR[n].src; });
  d.style.setProperty('--bg', `url(img/${o.bg || placeOf(id)}.webp)`);
  d.innerHTML = `<div class="st-art${solo.length === 1 ? ' solo' : ''}"><span class="st-l"></span><span class="st-r"></span>${gi('m-note', 'st-note')}</div><div class="st-box"><p class="st-who"></p><p class="st-t"></p><p class="st-next" aria-hidden="true"><span></span>${eu('u-next')}</p></div>${o.stop ? `<button type="button" class="textbtn st-stop" data-stop>${o.label}</button>` : ''}<button type="button" class="textbtn st-skip" data-skip>건너뛰기</button><button type="button" class="st-go" aria-label="다음"></button>`;
  const q = c => d.querySelector(c), end = f => { d.hidden = true; $('app').inert = false; d.onclick = null; f && f(); };
  const draw = () => {
    const [n, t] = l[i]; seats(l, i).forEach((a, p) => { const el = q(p ? '.st-r' : '.st-l'); if (a && at[p] !== a){ at[p] = a; el.innerHTML = `<img src="${ACTOR[a].src}" alt="" decoding="sync" class="${solo.length > 1 && !!ACTOR[a].left === !p ? 'flip' : ''}" onerror="this.remove()">`; } el.classList.toggle('on', !!a && a === n); });
    q('.st-note').style.display = n === '쪽지' ? '' : 'none'; q('.st-who').textContent = n; q('.st-t').textContent = t; q('.st-t').classList.remove('new'); void q('.st-t').offsetWidth; q('.st-t').classList.add('new'); q('.st-next span').textContent = `${i + 1} / ${l.length}`; q('.st-go').focus({preventScroll:true});
  };
  d.hidden = false; $('app').inert = true; draw();
  d.onclick = e => { if (e.target.closest('[data-skip]')) return end(then); if (e.target.closest('[data-stop]')) return end(o.stop); sfx.card(); ++i >= l.length ? end(then) : draw(); };
}
/* 과목 순서를 안 지켜도 이야기가 꼬이지 않게: 2장은 1장을, 3장은 2장을 끝까지 본 뒤에만 나옴. 그전에 지나친 장면은 M.trig에 적어 두고 나중에 차례대로 이어 봄 */
const chapOf = id => { const m = /^(in|mid|boss|out|shop)(\d)$/.exec(id); return !m ? -1 : m[1] === 'shop' ? +m[2] : chOf(+m[2]); };
const chapOpen = ch => ch < 1 || has('out' + (ch * 3 - 1));
const nth = id => { const [, k, n] = /^([a-z]+)(\d)$/.exec(id); return (k === 'shop' ? n * 3 : +n) * 10 + ['in','shop','mid','boss','out'].indexOf(k); };
const owed = () => M().trig.filter(id => STORY[id] && !has(id) && chapOf(id) >= 0).sort((a, b) => nth(a) - nth(b));
const due = () => owed().filter(id => chapOpen(chapOf(id)));
const canTell = id => { const ch = chapOf(id); return !!STORY[id] && !has(id) && (ch < 0 || chapOpen(ch) && !owed().some(x => chapOf(x) === ch)); };
function once(id, then){
  if (canTell(id)) return story(id, then);
  if (STORY[id] && !has(id) && !M().trig.includes(id)){ M().trig.push(id); save(); } then();
}
function tellDue(then){ const l = due(); l.length ? story(l[0], () => tellDue(then), 0, l.length > 1 ? {label:'그만 보기', stop:then} : {}) : then(); }
// 난로 대화: 함께 간 두 사람의 대화를 한 번에 하나씩
function camp(then){
  const i = CAMP.findIndex((c, k) => !M().camp.includes(k) && c.of.every(h => S.party.includes(h))); if (i < 0) return then();
  M().camp.push(i); save(); story(CAMP[i].l, then, 0, {bg:'bg-rest'});
}

/* 사무실. 방(room)의 물건을 누르면 들어감: stage 승강기, hero 동료, bag 보관함, log 게시판·서재·설정 */
const ROOMS = {hero:'동료', bag:'보관함'}, logName = () => ({daily:'게시판', set:'설정'})[sub] || '서재';
function hub(t){
  if (stale && reopen(t || tab)) return;
  if (t === 'desk'){ t = 'room'; decor = true; } const was = $('hub').hidden ? '' : tab, top = $('hubMain').scrollTop; if (t) tab = t; if (S && tab === 'stage' && was !== tab) setPick(S.stage, S.diff); if (tab !== 'room') decor = false;
  G.today(); news.push(...G.unlock().traits); save(); show('hub'); $('hub').dataset.tab = tab; const inn = tab === 'room';
  const days = G.passInfo(chOf(pickStage)).days, ink = `<span class="plate">${gi('m-ink')}<b>${fmt(M().ink)}</b></span>`;
  $('hubTop').innerHTML = inn ? `<button type="button" class="plate" data-exam>${eu('u-cal')}<b>${days === null || days < 0 ? '시험일 정하기' : days ? `D-${days}` : '오늘 시험'}</b></button><i></i>${ink}<button type="button" class="iconbtn" data-guide aria-label="게임 방법">${eu("u-help")}</button><button type="button" class="iconbtn" data-sub="set" aria-label="설정">${eu('u-set')}</button>` : `<button type="button" class="iconbtn" data-tab="room" aria-label="사무실로">${eu('u-back')}</button>${tab === 'stage' ? '' : `<h1>${ROOMS[tab] || logName()}</h1>`}<i></i>${tab === 'stage' ? '' : ink}`;
  $('hubMain').innerHTML = ({room:vRoom, stage:vLift, hero:vHero, bag:vBag, log:vLog})[tab](); $('hubMain').scrollTop = was === tab && !t ? top : 0;
  if (was && was !== tab && tab !== 'stage') appear($('hub'));
  if (was !== tab && !calm()){ const el = document.querySelector('.lift'); if (el){ el.classList.add('shut'); void el.offsetWidth; drawn(el).then(() => setTimeout(() => { el.classList.remove('shut'); sfx.ding(); }, 60)); } }
  spare(warm); greet();
}
const SAGA = [3,6,9], sagaNew = h => !!STORY[`saga_${h}_1`] && SAGA.filter(l => M().heroes[h].lv >= l).length > (M().saga[h] || 0);
const todo = h => G.open(h) && (G.openSkill(h) >= 0 || G.promoteInfo(h)?.ok || G.freeTrait(h) >= 0 || sagaNew(h));   // 이 동료에게 할 일이 남음
/* 사무실에 들어올 때 한 번씩: 새 소식, 새 동료의 합류 장면, 밀린 이야기, 새 특성 */
let news = [];
const traitPic = t => anyIcon(TRAIT_PIC[t] || 't-' + TRAITS[t].k), traitLine = t => `<li>${traitPic(t)}<span><b>${TRAITS[t].name}</b><br><small>${TRAITS[t].text}</small></span></li>`;
function greet(){
  if (!$('story').hidden || $('pop').open) return;
  if (M().ver < SUBJ().length) return newsDlg();
  if (!has('room')){ M().seenStory.push('room'); save(); if (M().st.runs || S) return roomDlg(); }   // 목록이던 사무실을 쓰던 사람에게만 한 번. 처음 온 사람은 표시만 남김
  // 조건이 없는 새 동료(청소부, 조리장)는 끝난 판이 하나라도 있으면. 한 번에 셋까지만 이어 보여 주고 나머지는 다음 판이 끝난 뒤에
  const j = Object.keys(HEROES).filter(h => STORY['join_' + h] && !has('join_' + h) && (HEROES[h].need ? G.open(h) : M().st.runs > (S ? 1 : 0))).sort((a, b) => !!HEROES[a].need - !!HEROES[b].need);
  const at = 'joined' + M().st.runs; if (j.length && !has(at)){ M().seenStory.push(at); return joinTell(j.slice(0, 3)); }
  const w = due(), ch = w.length && Math.max(...w.map(chapOf));
  if (w.length && !has('due' + ch)){ M().seenStory.push('due' + ch); save(); return pop(`밀린 이야기 ${w.length}개`, `<p>${ch}장을 끝내서 ${ch + 1}장 이야기를 볼 수 있어요.</p><p>나중에 봐도 돼요. 서재의 이야기에 모아 두었어요.</p>`, '이어 보기', () => tellDue(() => hub()), '나중에'); }
  if (news.length){ const l = news; news = []; pop(`새 특성 ${l.length}개`, `${l.length > 3 ? `<ul class="t-new">${l.map(t => `<li><span class="cell">${traitPic(t)}</span><b>${TRAITS[t].name}</b></li>`).join('')}</ul>` : `<ul class="rows">${l.map(traitLine).join('')}</ul>`}<p class="hint">동료 화면의 선택 특성에서 달 수 있어요.</p>`); }
}
function joinTell(l){
  const q = [...l], end = () => { l.forEach(h => seen('join_' + h)); save(); heroSel = null; toast(l.length > 2 ? `동료 ${l.length}명 합류` : `${l.map(h => HEROES[h].name).join(', ')} 합류`); hub('hero'); };
  const next = () => { const h = q.shift(); h ? story('join_' + h, next, 0, q.length ? {label:'모두 건너뛰기', stop:end} : {}) : end(); }; next();
}
// 새 소식: 2.0을 처음 여는 기존 사용자에게 한 번, 그 뒤로는 과목이 늘었을 때 한 번. M.ver는 그때 열려 있던 과목 수
function newsDlg(){
  const was = M().ver, l = SUBJ(), more = l.slice(Math.max(1, was)), row = (i, b, t) => `<li>${gi(i)}<span><b>${b}</b><br><small>${t}</small></span></li>`; M().ver = l.length; save();
  const subj = more.map(c => row(SICON[c.id], `${c.sub} ${G.ids[c.id].length}문항`, `지하 ${c.st[0] + 1}층부터 ${c.st[2] + 1}층까지.<br>서고에서 과목을 고르면 돼요`)).join('');
  pop('새로 생긴 것', `<ul class="rows">${subj}${row('a-memo', '요약노트', '문제 해설과 단원 화면에서<br>바로 열 수 있어요')}${was ? '' : `${row('m-codex', `새 적 ${uniq(l.flatMap(c => foesOf(c.id))).length - 9}종`, '한 번에 셋까지 나와요.<br>공격할 적을 눌러 골라요')}${row('a-badge', `새 동료 ${Object.keys(HEROES).length - 10}명`, '청소부와 조리장은 바로 함께 갈 수 있어요.<br>나머지는 조건을 채우면 합류해요')}${row('m-story', '새로 쓴 이야기', '층마다 장면 넷, 동료마다 사연 셋.<br>지난 장면은 서재에서 다시 봐요')}${row('a-watch', `버전 ${APP}`, '설정에서 버전을 확인하고 새 버전을 받을 수 있어요')}`}</ul>`, '확인');
  $('pop').addEventListener('close', toHub, {once:true});
}
// 옛 메뉴가 방의 어느 물건으로 옮겨 갔는지
function roomDlg(){
  const at = [['lift','승강기','층과 난이도'],['board','게시판','의뢰, 목표, 업적'],['shelf','서재','단원, 오답, 이야기'],['cabinet','보관함','장비와 소모품']];
  pop('사무실이 바뀌었어요', `<p>물건을 누르면 그 자리로 가요.</p><ul class="tour">${at.map(([k, n, t]) => `<li><img src="ui/h-${k}.webp" alt=""><b>${n}</b><small>${t}</small></li>`).join('')}</ul>`, '둘러보기');
  $('pop').addEventListener('close', toHub, {once:true});
}
function toHub(){ if (!$('hub').hidden) hub(); }   // 안내 창이 닫힌 뒤. 그 사이 판이 시작됐으면 그대로 둠
const leave = () => { if (tab === 'bag') M().inv.forEach(x => x.n = 0); };
$('hubTop').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ('guide' in d) return gameGuide(); if ('exam' in d) return examDlg(); sfx.card(); if (d.sub){ sub = d.sub; return hub('log'); } heroSel = null; leave(); hub(d.tab); };

async function exportUI(){ const code = await packCode({v:1, meta:M(), prog, run:S || kept}); const b = pop('기록 코드', `<p>아래 코드를 복사한 뒤 다른 기기에서 코드 넣기 창을 열고 붙여 넣으세요.</p><textarea readonly rows="6" aria-label="기록 코드">${code}</textarea>`, '복사', async () => { try { await navigator.clipboard.writeText(code); toast('복사했어요'); } catch(e){ toast('코드를 길게 눌러 직접 복사하세요.'); exportUI(); } }, '닫기'); b.querySelector('textarea').onclick = e => e.target.select(); }
function importUI(){ const b = pop('코드 넣기', '<p>기록을 가져오면 이 기기에 저장된 기록을 덮어써요.</p><textarea rows="6" aria-label="기록 코드" placeholder="MG1로 시작하는 코드"></textarea><p class="err" role="alert"></p><div class="acts"><button type="button" class="btn primary" data-load>가져오기</button></div>', '닫기');
  b.onclick = async e => { if (!e.target.closest('[data-load]')) return; let o; try { o = await unpackCode(b.querySelector('textarea').value); if (!o.meta || !o.prog) throw 0; } catch(x){ b.querySelector('.err').textContent = '코드가 잘렸거나 다른 글자가 섞였어요. 전체를 다시 복사해 주세요.'; return; }
    // 문항 파일을 아직 못 받은 과목의 기록과 판도 버리지 않음
    prog = Object.fromEntries(Object.entries(o.prog).filter(([, v]) => v && typeof v === 'object')); boot(o.meta); const r = o.run || null; S = r ? E.fixRun(r) : null; kept = r && !S && STAGES[r.stage] && !G.ready(chOf(r.stage)) ? r : null;
    heroSel = null; store.set('pick', null); firstPick(); save(); $('pop').close(); toast('기록을 가져왔어요'); hub('room'); }; }
$('hubMain').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, redo = () => { save(); hub(); };
  if (d.man) return chat(d.man, b); if (d.tab){ sfx.card(); heroSel = null; return hub(d.tab); } if (d.fix) return fixDlg(d.fix); if (d.goals){ sub = 'daily'; logCh = +d.goals; sfx.card(); return hub('log'); } if (d.steps) return stepDlg(+d.steps);
  if (d.a === 'lift') return toLift(); if (d.a === 'fix' || d.a === 'fixed'){ decor = d.a === 'fix'; sfx.stamp(); return hub(); }
  if (d.a === 'cont') return route(); if (d.a === 'again') return location.reload(); if (d.a === 'start') return startRun(); if (d.a === 'export') return exportUI(); if (d.a === 'import') return importUI();
  if (d.ch){ return +d.ch === chOf(pickStage) ? 0 : ride(topOf(+d.ch)); } if (d.stage) return +d.stage === pickStage ? 0 : ride(+d.stage); if (d.diff){ setPick(pickStage, +d.diff); sfx.stamp(); document.querySelector('.lever')?.style.setProperty('--d', pickDiff); return calm() ? redo() : setTimeout(redo, 170); }
  if (d.trait) return pickTrait(heroSel, +d.trait); if ('guide' in d) return gameGuide(); if ('exam' in d) return examDlg(); if ('ver' in d) return checkNew(b);
  if (d.claim){ const r = G.claimGoal(+d.claim); if (r){ sfx.win(); redo(); r.gear ? gearDlg(r.gear) : toast(`잉크 ${r.ink} 획득`); } return; }
  if (d.slot) return partyDlg(+d.slot); if (d.hero){ heroSel = d.hero; hub(); $('hubMain').scrollTop = 0; return; }
  if (d.join) { const l = M().party, bb = first(pop('누구와 바꿀까', `<div class="slots">${l.map((h, i) => heroRow(h, `data-i="${i}"`, {duo:duoNames(l.map((x, k) => k === i ? d.join : x))})).join('')}</div>`)); bb.onclick = x => { const t = x.target.closest('[data-i]'); if (!t) return; l[+t.dataset.i] = d.join; $('pop').close(); redo(); }; return; }
  if (d.slotgear) return pickGear(heroSel, d.slotgear);
  if (d.gear) return gearDlg(G.find(+d.gear));
  if (d.sub){ sub = d.sub; sfx.card(); return hub('log'); } if (d.lc){ logCh = d.lc === 'r' ? 'r' : +d.lc; return hub(); } if (d.ach){ const n = G.claimAch(d.ach); if (n){ sfx.win(); toast(`잉크 ${n} 획득`); } return redo(); }
  if (d.day){ const r = G.claimDaily(+d.day); if (r){ sfx.win(); toast(`잉크 ${r.ink} 획득`); } return redo(); } if ('dayall' in d){ const it = G.claimAll(); if (it){ sfx.win(); redo(); gearDlg(it); } return; }
  if (d.unit) return unitDlg(d.unit); if (d.q) return review(d.q); if (d.story) return story(d.story, null, 1); if (d.camp) return story(CAMP[+d.camp].l, null, 1, {bg:'bg-rest'}); if ('due' in d) return tellDue(redo);
};

/* 새 버전. BUILD는 이 화면이 몇 번째 판인지(sw.py가 sw.js와 함께 고침). 저장된 판 번호는 서비스 워커가 만든 저장소 이름 jgcard-N.
   새 판이 자리를 잡으면 처음 화면과 사무실에서는 한 번 다시 열고, 판 안에서는 알림만 띄웠다가 사무실로 나올 때 다시 엶 */
const APP = '3.0.1', BUILD = 13, SW = navigator.serviceWorker, tabMem = {get(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); return true; } catch(e){ return false; } }};
let stale = 0, asked = Date.now();
const savedNo = async () => { try { return Math.min(...(await caches.keys()).map(k => +(/^jgcard-(\d+)$/.exec(k) || [])[1]).filter(Boolean)); } catch(e){ return 0; } };
async function askNo(){ const n = await savedNo(); if ($('verNo')) $('verNo').textContent = n > 0 && n < Infinity ? n : '없음'; }
const idle = () => (!$('title').hidden || !$('hub').hidden) && $('story').hidden && $('sheet').hidden && !$('pop').open && !$('zoom').open;
// 이 판 때문에 다시 열었다는 것을 적어 둘 수 없으면 끝없이 다시 열릴 수 있어 그대로 둠
function reopen(t){ if (!tabMem.set('jgNew', stale)){ stale = 0; return false; } tabMem.set('jgBack', JSON.stringify([t, sub])); save(); location.reload(); return true; }
async function newRuled(){
  const n = await savedNo(); if ($('verNo')){ askNo(); if (n === BUILD) $('verMsg').textContent = '최신 버전이에요.'; }
  if (!(n > BUILD && n < Infinity) || tabMem.get('jgNew') === String(n)) return;      // 이 화면이 이미 새 판이거나, 이 판 때문에 한 번 다시 연 뒤
  stale = n; if (!idle() || !reopen($('title').hidden ? tab : '')) toast('새 버전이 있어요');
}
// 새 판이 있는지 물어봄. null 저장된 판 없음, off 연결 끊김, new 받는 중, same 최신
async function lookNew(){ asked = Date.now(); try { const r = await SW?.getRegistration(); if (!r) return null; await r.update(); return r.installing || r.waiting ? 'new' : 'same'; } catch(e){ return 'off'; } }
async function checkNew(b){
  const say = t => { if ($('verMsg')) $('verMsg').textContent = t; }; b.disabled = true; say('확인하는 중이에요.'); const r = await lookNew(); b.disabled = false; askNo();
  say(r === null ? '이 브라우저에는 저장된 버전이 없어요. 열 때마다 새로 받아요.' : r === 'off' ? '연결이 끊겨 확인하지 못했어요. 잠시 뒤에 다시 눌러 주세요.' : r === 'new' ? '새 버전을 내려받는 중이에요. 다운로드가 끝나면 자동으로 적용돼요.' : '최신 버전이에요.');
}
if (SW){
  // 창이 열려 있어 미뤘다면 그 창을 닫을 때 바로 다시 엶
  $('pop').addEventListener('close', () => { if (stale && idle()) reopen($('title').hidden ? tab : ''); });
  // 넘겨받았다는 신호는 옛 저장본을 지우기 전에 옴. 다 지워 자리를 잡은 뒤에 몇 번째 판인지 봄. 넘겨받으면 미리 불러 둔 아이콘을 브라우저가 버리므로 다시 불러 둠
  SW.addEventListener('controllerchange', () => { icoWarm(); const w = SW.controller; if (!w || w.state === 'activated') return newRuled(); w.addEventListener('statechange', () => { if (w.state === 'activated') newRuled(); }); });
  newRuled(); setTimeout(lookNew, 4000);
  SW.addEventListener('message', e => { if (e.data === 'jgcard?') e.ports[0]?.postMessage(BUILD); }); SW.startMessages?.();   // 새 서비스 워커가 옛 화면을 가려낼 때 물어봄
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 6e5) lookNew(); });
}

firstPick();
const back = JSON.parse(tabMem.get('jgBack') || 'null'); tabMem.set('jgBack', null); if (back){ sub = back[1]; toast('새 버전으로 바꿨어요'); }
S && S.open ? route() : back?.[0] ? hub(back[0]) : title();
icoWarm();
