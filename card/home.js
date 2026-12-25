// 사무실 방과 승강기(과목·층·난이도 고르기)
/* 단계 목표와 시험일 */
const gift = r => r.ink ? `잉크 ${r.ink}` : `${GRADE[r.gear]} 장비`;
const meter = k => `<span class="meter"><i style="transform:scaleX(${k})"></i></span>`;
const NEXT_EXAM = {day:'2027-01-30', name:'제130회 1월 30일(토)', note:'접수 1월 5일~12일'};   // 지나면 단추를 숨김
function examDlg(){
  const put = v => { M().exam = v; save(); hub(); }, x = dayKey() <= NEXT_EXAM.day ? `<button type="button" class="btn full${M().exam === NEXT_EXAM.day ? ' on' : ''}" data-day="${NEXT_EXAM.day}">${NEXT_EXAM.name}</button><p class="hint near">${NEXT_EXAM.note}</p>` : '';
  const b = pop('시험일', `<p>하루에 세 과목을 봐요. 과목마다 40문항이고, 세 과목 모두 70점 이상이면 합격이에요.</p><p>날짜를 정하면 합격선까지 하루에 몇 문항을 맞히면 되는지 알려 줘요.</p>${x}<label class="date">${x ? '다른 날' : '시험일'} <input type="date" value="${esc(M().exam)}" min="${dayKey()}"></label>${M().exam ? '<button type="button" class="textbtn" data-del>시험일 지우기</button>' : ''}<p class="mock">게임에 없는 '26년 11월 기출 120문항으로 실력을 확인해 보세요.</p><div class="acts"><a class="btn" href="../" target="_blank" rel="noopener">학습 앱에서 실전 응시</a></div>`, '저장', () => put(b.querySelector('input').value), '닫기');
  b.onclick = e => { const n = e.target.closest('[data-day]'); if (n || e.target.closest('[data-del]')){ $('pop').close(); put(n ? n.dataset.day : ''); } };
}
// 방에 걸린 목표 쪽지: 받을 것이 있는 과목 먼저, 없으면 고른 과목
function goalStrip(){
  const all = SUBJ().map(c => c.id), ch = all.find(c => G.goalOf(c)?.done) ?? chOf(pickStage), g = G.goalOf(ch); if (!g) return '';
  return g.done ? `<button type="button" class="strip ok" data-claim="${ch}"><span><b>${g.text}</b></span><em>${gift(g.reward)} 받기</em></button>` : `<button type="button" class="strip" data-goals="${ch}"><span><b>${g.text}</b><small>${g.now} / ${g.goal}</small></span>${meter(g.now / g.goal)}</button>`;
}

/* 방. 그림은 ui/home.webp(1080×2400), 물건 자리는 그 그림 위의 [왼쪽, 위, 폭, 높이]. 물건이 곧 단추 */
const SPOT = {lift:[313,560,455,1058], shelf:[0,835,343,790], cabinet:[750,1068,330,567], board:[762,602,318,294], desk:[767,1520,313,540], machine:[785,896,204,213], lamp:[49,670,274,197], plant:[0,1472,194,413], bed:[8,1597,479,281]};
const STAND = [[398,2062,1], [168,1968,.92], [628,1968,.92]];                 // 세 사람의 발 자리와 크기. 첫째가 앞
const seat = ([x, y, w, h]) => `left:${x / 10.8}%;top:${y / 24}%;width:${w / 10.8}%;height:${h / 24}%`;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let decor = false;                                                              // 꾸미기: 물건마다 값표가 붙음
const canBuy = k => { const c = OFFICE[k].cost[M().office[k] || 0]; return c !== undefined && M().ink >= c; };
function vRoom(){
  const O = M().office, lv = k => O[k] || 0, twin = ['shelf','cabinet','board'], pic = k => `<img src="ui/h-${k}${twin.includes(k) && lv(k) ? 1 : ''}.webp" alt="" draggable="false">`, wrong = SUBJ().reduce((n, c) => n + E.wrongs(c.st[0]).length, 0);
  const thing = (k, to, name, dot) => decor ? '' : `<button type="button" class="thing t-${k}" style="${seat(SPOT[k])}" ${to}>${pic(k)}<span class="tag">${name}</span>${dot ? '<i class="dot"></i>' : ''}</button>`;
  const furn = k => decor || !lv(k) ? '' : `<span class="thing t-${k}" style="${seat(SPOT[k])}">${pic(k)}</span>`;
  const sale = k => { const c = OFFICE[k].cost[lv(k)]; return `<button type="button" class="thing t-${k}${lv(k) || twin.includes(k) ? '' : ' ghost'}" style="${seat(SPOT[k])}" data-fix="${k}" aria-label="${OFFICE[k].name} ${lv(k)}단계${c === undefined ? ', 완성' : `, 다음 단계 잉크 ${c}`}">${pic(k)}<span class="tag cost${c === undefined ? ' full' : canBuy(k) ? '' : ' no'}">${c === undefined ? '완성' : `${gi('m-ink')}${c}`}</span></button>`; };
  const men = decor ? '' : M().party.map((h, i) => { const [x, y, z] = STAND[i], H = 610 * z; return `<button type="button" class="man m${i}" style="left:${x / 10.8}%;bottom:${(2400 - y) / 24}%;height:${H / 24}%" data-man="${h}" aria-label="${HEROES[h].name}">${img(h)}</button>`; }).reverse().join('');
  return `<div class="home${decor ? ' fix' : ''}"><img class="wall" src="ui/home.webp" alt="" draggable="false">
    ${decor ? `<span class="thing t-lift" style="${seat(SPOT.lift)}">${pic('lift')}</span>${['board','shelf','cabinet','machine','lamp','bed','plant'].map(sale).join('')}` : `${thing('lift', 'data-a="lift"', '승강기')}${['machine','lamp','bed','plant'].map(furn).join('')}${thing('board', 'data-sub="daily"', '게시판', G.readyCount())}${thing('shelf', 'data-sub="card"', '서재', due().length)}${thing('cabinet', 'data-tab="bag"', '보관함', M().inv.some(x => x.n))}`}
    ${men}${decor ? '' : `${thing('desk', 'data-sub="wrong"', wrong ? `오답 ${wrong}` : '오답 장부')}`}</div>
    ${decor ? '<p class="fix-say">물건을 누르면 효과와 가격을 볼 수 있어요</p><div class="deckbar"><button type="button" class="btn full" data-a="fixed">꾸미기 끝내기</button></div>' : `${goalStrip()}<div class="deckbar"><button type="button" class="side" data-tab="hero"><span class="iconbtn">${gi('a-badge')}</span><b>동료</b>${Object.keys(HEROES).some(todo) ? '<i class="dot"></i>' : ''}</button>
      <button type="button" class="btn gold ride" data-a="${S ? 'cont' : kept ? 'again' : 'lift'}">${S ? `<b>이어서 내려가기</b><small>${STAGES[S.stage].short} ${runAt()}</small>` : kept ? '<b>다시 받기</b><small>문항을 다시 불러와요</small>' : '<b>내려가기</b>'}</button>
      <button type="button" class="side" data-a="fix"><span class="iconbtn">${eu('u-hammer')}</span><b>꾸미기</b>${Object.keys(OFFICE).some(canBuy) ? '<i class="dot"></i>' : ''}</button></div>`}`;
}
// 가구 한 점: 지금 효과와 다음 단계
function fixDlg(k){
  const o = OFFICE[k], l = M().office[k] || 0, c = o.cost[l], twin = ['shelf','cabinet','board'].includes(k);
  const b = pop(o.name, `<div class="fix-pic"><img src="ui/h-${k}${twin && l ? 1 : ''}.webp" alt=""></div><div class="lv" aria-label="${l}단계">${o.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div>${l ? `<p class="fix-now">${o.text(l)}</p>` : ''}${c === undefined ? '<p class="hint">최고 단계예요.</p>' : `<p class="fix-next"><small>${l + 1}단계</small>${o.text(l + 1)}</p><button type="button" class="btn full ${M().ink >= c ? 'gold' : ''}" data-office="${k}" ${M().ink >= c ? '' : 'disabled'}>${gi('m-ink')}${c}${l ? ' 내고 올리기' : ' 내고 들여놓기'}</button>${M().ink >= c ? '' : `<p class="hint">잉크가 ${c - M().ink} 부족해요.</p>`}`}`);
  b.onclick = e => { if (!e.target.closest('[data-office]')) return; if (G.buyOffice(k)){ sfx.stamp(); toast(`${o.name} ${M().office[k]}단계`); save(); $('pop').close(); hub(); document.querySelector('.t-' + k)?.classList.add('new'); } };
}
// 방에 선 동료를 누르면 한마디
let sayT; const talk = {};
function chat(h, b){
  const l = Object.values(BARK[h] || {}).flat(), n = talk[h] = ((talk[h] ?? -1) + 1) % (l.length || 1); if (!l.length) return; const box = b.closest('.home'), p = box.querySelector('.bark') || box.appendChild(Object.assign(document.createElement('p'), {className:'bark'}));
  p.textContent = l[n]; const w = box.clientWidth, x = b.offsetLeft + b.offsetWidth / 2, half = p.offsetWidth / 2, left = Math.max(8, Math.min(w - half * 2 - 8, x - half)); p.style.left = left + 'px'; p.style.setProperty('--tail', Math.max(20, Math.min(half * 2 - 20, x - left)) + 'px'); p.style.top = Math.max(60, b.offsetTop - p.offsetHeight - 4) + 'px';
  p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop'); b.classList.remove('nod'); void b.offsetWidth; b.classList.add('nod'); sfx.card(); clearTimeout(sayT); sayT = setTimeout(() => p.remove(), 1900);
}

/* 승강기. 층을 고르면 문이 닫히고 바늘이 돌고, 새 층의 풍경과 우두머리 앞에서 열림 */
// 층 이름은 '지하 5층'과 '부채와 수익 장부실' 사이에서만 줄이 바뀜
const floorName = st => st.name.replace(/^(지하 \d+층) (.+)$/, '$1 <span class="nb">$2</span>');
const chiefs = st => uniq([].concat(st.boss)).filter(k => FOES[k].boss);
function liftView(){
  const st = STAGES[pickStage], ids = total(st.id), ok = okCount(ids), boss = uniq([].concat(st.boss));
  return `<div class="v-bg" style="background-image:url(img/${st.bg}.webp)"></div><div class="v-boss${boss.length > 1 ? ' two' : ''}" aria-hidden="true">${boss.map(k => img(FOES[k].art)).join('')}</div><div class="v-name"><h2>${floorName(st)}</h2><p>${names(chiefs(st))}</p><span class="bar gold"><i style="transform:scaleX(${ok / (ids.length || 1)})"></i><b>맞힌 문항 ${ok} / ${ids.length}</b></span></div>`;
}
function liftDesk(){
  const st = STAGES[pickStage], top = M().diffs[st.id], duo = G.combos(M().party);
  const key = s => { const lock = !G.isOpen(s); return `<button type="button" class="key${s === pickStage ? ' on' : ''}" data-stage="${s}" aria-pressed="${s === pickStage}" aria-label="지하 ${s + 1}층 ${STAGES[s].short}${lock ? ', 잠김' : ''}" ${lock ? 'disabled' : ''}>${lock ? '' : `<b>${s + 1}</b>`}${M().st['b' + s] ? eu('u-crown', 'won') : ''}</button>`; };
  const row = c => { const p = G.passInfo(c.id), on = c.id === st.ch, done = p.ready && !p.left; return `<div class="f-row${on ? ' on' : ''}${done ? ' ok' : ''}"><button type="button" class="f-name" data-ch="${c.id}" aria-pressed="${on}" ${p.ready ? '' : 'disabled'}><b>${c.sub}</b>${p.ready ? `${meter(Math.min(1, p.right / p.line))}<small>${done ? '합격선 통과' : `합격선까지 ${p.left}문항`}</small>` : '<small>준비 중</small>'}</button>${c.st.map(key).join('')}</div>`; };
  return `${CHAPTERS.map(row).join('')}
    <div class="f-set"><div class="lever" role="group" aria-label="난이도" style="--d:${pickDiff}"><i class="knob"></i>${DIFF.map((x, i) => `<button type="button" data-diff="${i}" class="${i === pickDiff ? 'on' : ''}" aria-pressed="${i === pickDiff}" ${i > top ? 'disabled' : ''}>${x.name}</button>`).join('')}</div>
      <div class="mates" role="group" aria-label="함께 갈 세 사람">${M().party.map((h, i) => `<button type="button" class="medal${duo.some(c => COMBOS[c].of.includes(h)) ? ' on' : ''}" data-slot="${i}" aria-label="${HEROES[h].name} ${M().heroes[h].lv}레벨, 바꾸기">${face(h)}<small>${M().heroes[h].lv}</small></button>`).join('')}</div></div>
    <p class="f-say">${pickDiff ? diffOf(st.id, pickDiff).text : duo.length ? `조합 특성 ${duoNames(M().party)}` : top < 2 ? `${eul(DIFF[top].name)} 끝내면 ${iga(DIFF[top + 1].name)} 열려요` : diffOf(st.id, 0).text}</p>
    <div class="f-go">${S ? '<button class="btn" data-a="start" type="button">새로 시작</button><button class="btn gold two" data-a="cont" type="button"><b>이어서 내려가기</b><small>' + STAGES[S.stage].short + ' ' + runAt() + '</small></button>' : kept ? '<button class="btn" data-a="start" type="button">새로 시작</button><button class="btn gold" data-a="again" type="button">다시 받기</button>' : '<button class="btn gold" data-a="start" type="button">내려가기</button>'}</div>`;
}
const runAt = () => `${S.pos ? S.pos[0] + 1 : 0}/8칸`;
const turn = s => `--a:${-80 + s * 20}deg`;
const vLift = () => `<div class="liftbox"><div class="lift" style="${turn(pickStage)}"><div class="shaft"><div class="view">${liftView()}</div><span class="leaf dl"></span><span class="leaf dr"></span></div><span class="cage"></span><span class="needle"></span></div></div><div class="console">${liftDesk()}</div>`;
const nap = ms => new Promise(r => setTimeout(r, ms));
const drawn = (el, ms = 900) => Promise.race([Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), nap(ms)]);
// 사무실이 뜬 뒤 한가할 때, 서식에 쓰인 틀 그림(ui/)을 하나씩 미리 풀어 둠. 처음 여는 화면이 비거나 멈칫하지 않게
const kitPic = [], spare = f => window.requestIdleCallback ? requestIdleCallback(f, {timeout:1200}) : setTimeout(f, 120);
function warm(){
  if (kitPic.length || navigator.connection?.saveData) return;
  const l = new Set(); for (const s of document.styleSheets) for (const r of s.cssRules) for (const m of r.cssText.matchAll(/(ui\/[\w-]+\.webp)/g)) l.add(m[1]);
  const q = [...l], next = () => { if (!q.length) return; const i = new Image(); i.src = q.shift(); kitPic.push(i); i.decode().catch(() => {}).then(() => spare(next)); }; next();
}
let riding = 0;
async function ride(s){
  setPick(s); save(); const el = document.querySelector('.lift'); if (!el || calm()) return hub(); const my = ++riding;
  el.classList.add('shut'); el.style.cssText = turn(pickStage); sfx.door(); document.querySelector('.console').innerHTML = liftDesk(); await nap(300); if (my !== riding || tab !== 'stage') return;
  const v = el.querySelector('.view'); v.innerHTML = liftView(); await Promise.all([drawn(v), nap(260)]); if (my !== riding || !el.isConnected) return; el.classList.remove('shut'); sfx.ding();
}
// 방에서 승강기로: 문 앞으로 다가간 뒤 안에서 문이 열림
function toLift(){ const h = $('hubMain').querySelector('.home'); if (!h || calm()) return hub('stage'); if (h.classList.contains('in')) return; h.classList.add('in'); sfx.door(); setTimeout(() => { if (tab === 'room' && !$('hub').hidden) hub('stage'); }, 360); }
function startRun(){
  if (!G.isOpen(pickStage)) return;
  const go = () => { S = E.newRun({stage:pickStage, diff:pickDiff, party:M().party}); dealt = false; save(); const el = document.querySelector('.lift'), down = () => once('in' + pickStage, route); if (!el || calm()) return down(); el.classList.add('shut'); sfx.door(); setTimeout(down, 340); };
  S || kept ? pop('새로 내려가기', '<p>내려가던 판이 있어요. 새로 시작하면 그 판의 카드와 유물은 사라져요. 이긴 전투의 경험치는 이미 받았어요.</p>', '새로 시작', go, '취소') : go();
}
