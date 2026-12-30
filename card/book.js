// 게시판(목표·의뢰·업적), 서재(단원·오답·이야기·쪽지·도감), 설정
const SUBS = [['daily','목표'],['card','단원'],['wrong','오답'],['tale','이야기'],['note','쪽지'],['dex','도감'],['set','설정']];
// 보고 있는 과목. 따로 고르지 않았으면 승강기에서 고른 과목
const lc = () => logCh >= 0 && logCh !== null && G.ready(logCh) ? logCh : G.ready(chOf(pickStage)) ? chOf(pickStage) : SUBJ()[0]?.id || 0;
// 화면 안에서 고른 것. at 틀마다의 스크롤 자리, md 업적, wr 과목마다 보던 오답, nt 쪽지, dx 도감, hit 방금 누른 것(다시 그릴 때 한 번만 연출), way 오답을 넘긴 쪽
const BK = {at:{}, md:null, wr:[0, 0, 0], nt:[], dx:{}, hit:'', way:0};
const prize = r => r.ink ? {i:'m-ink', t:r.ink, g:0} : {i:'n-chest', t:GRADE[r.gear], g:r.gear};
const giftBox = r => { const o = prize(r); return `<span class="cell r${o.g} bd-gift">${gi(o.i)}<b>${o.t}</b></span>`; };
const thin = k => `<span class="bk-thin"><i style="transform:scaleX(${k})"></i></span>`;
const glyph = n => (/^[eu]-/.test(n) ? eu : gi)(n);
// 과목 인장. news: 새 소식이 있는 과목, more: 끝에 붙일 인장
function bkSeals(on, news = () => 0, more = []){
  const l = [...SUBJ().map(c => [c.id, SICON[c.id], c.sub, news(c.id)]), ...more]; if (l.length < 2) return '';
  return `<div class="bk-seals" role="group" aria-label="과목">${l.map(([k, i, n, d]) => `<button type="button" data-lc="${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}" aria-label="${n}">${gi(i)}${d ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>`;
}
function vLog(){
  const old = $('hubMain').querySelector('[data-k]')?.dataset.k, page = SUBS.findIndex(x => x[0] === sub), k = page && page < 6 ? `${page}${sub === 'dex' && logCh === 'r' ? 9 : lc()}` : sub;
  queueMicrotask(settle); if (sub === 'daily') return vBoard(old !== k); if (sub === 'set') return lSet(old !== k);
  return vBook(k, old > 0 ? Math.sign(k - old) : 2);
}
// 다시 그린 뒤: 틀마다 보던 자리로 돌려놓고, 소리 단추의 그림을 채움. 진열장을 처음 열 때는 고른 훈장이 보이는 자리로
function settle(){ const low = e => e.getBoundingClientRect().bottom; $('hubMain').querySelectorAll('[data-keep]').forEach(e => { const k = e.dataset.keep, on = k === 'md' && BK.at.md === undefined && e.querySelector('[aria-pressed=true]'); e.scrollTop = on ? low(on) - low(e) + 14 : BK.at[k] || 0; }); if (sub === 'set') paintSound(); BK.hit = ''; BK.way = 0; }

/* 게시판: 큰 편지는 단계 목표, 비뚤게 꽂힌 쪽지 셋은 오늘의 의뢰, 아래 진열장은 업적 */
function vBoard(fresh){
  const d = G.today(), ink = Math.round(30 * (1 + (M().office.board || 0) * .25));
  return `<section class="bd${fresh ? ' fresh' : ''}" data-k="daily"><span class="bd-cork"></span>${bdGoal(lc())}<div class="bd-q"><span class="tag">오늘의 의뢰</span>${d.q.map((x, i) => bdNote(x, i, ink)).join('')}${bdBag(d)}</div>${bdCase()}</section>`;
}
function bdGoal(ch){
  const g = G.goalOf(ch), of = goalsOf(ch).length, n = Math.min(M().goals[ch] + 1, of), head = `<i class="bd-pin"></i><header>${bkSeals(ch, c => G.goalOf(c)?.done)}<button type="button" class="more bd-all" data-steps="${ch}">전체 단계<b>${n} / ${of}</b></button></header>`;
  if (!g) return `<article class="bd-goal end">${head}<div class="bd-main"><div><h2>${CHAPTERS[ch].sub} 목표 끝</h2><p>${of}단계를 모두 마쳤어요</p></div></div><span class="bar gold"><i></i><b>${of} / ${of}</b></span><i class="bd-clear"></i></article>`;
  return `<article class="bd-goal${g.done ? ' ok' : ''}${BK.hit === 'goal' ? ' swap' : ''}">${head}<div class="bd-main"><div><h2>${g.name}</h2><p>${g.text}</p></div>${giftBox(g.reward)}</div>${g.done ? `<button type="button" class="btn gold" data-claim="${ch}">${gift(g.reward)} 받기</button>` : `<span class="bar"><i style="transform:scaleX(${g.now / g.goal})"></i><b>${g.now} / ${g.goal}</b></span>`}</article>`;
}
// 의뢰마다의 그림
const CHORE = {right:'r-bundle', crit:'w-audit', typed:'r-calc', fresh:'r-ledger', redo:'n-ghost', win:'n-battle', big:'n-elite', lift:'i-curse', skill:'e-charge'};
// 쪽지 폭에 맞춰 두 줄로: '다시'나 숫자 앞에서 끊음
const twoLine = t => t.length < 11 ? t : t.replace(/ (?=다시)|^(.{5,}?) (?=\d+[번개장] \S+$)/, '$1<br>');
const boxes = (n, of) => `<span class="bd-box">${Array.from({length:of}, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span>`;
function bdNote(x, i, ink){
  const [t, goal, key] = DAILY[x.i], n = Math.min(x.n, goal), ok = n >= goal;
  return `<button type="button" class="bd-n bd-${i}${x.got ? ' got' : ok ? ' ok' : ''}${BK.hit === 'day' + i ? ' slam' : ''}" data-day="${i}" ${ok && !x.got ? '' : 'disabled'} aria-label="${t}, ${n} / ${goal}, 잉크 ${ink}${x.got ? ', 받음' : ok ? ' 받기' : ''}"><i class="bd-pin"></i><b class="bd-t">${twoLine(t)}</b>${ok ? '' : `<span class="bd-pic">${glyph(CHORE[key])}</span>`}<span class="bd-do">${goal < 6 ? boxes(n, goal) : `${thin(n / goal)}<small>${n} / ${goal}</small>`}</span><span class="bd-ink">${gi('m-ink')}${ink}</span>${ok ? `<i class="bd-ok"></i>${x.got ? '' : `<span class="bd-tool">${gi('r-stamp')}</span>`}` : ''}</button>`;
}
// 셋을 다 받으면 열리는 봉투
function bdBag(d){
  const n = d.q.filter(x => x.got).length, can = n > 2 && !d.all;
  return `<button type="button" class="bd-n bd-bag${d.all ? ' got' : can ? ' ok' : ''}" data-dayall ${can ? '' : 'disabled'} aria-label="셋 다 끝내기, 고급 이상 장비 1개, ${d.all ? '받음' : can ? '받기' : `${n} / 3`}">${gi(d.all ? 'n-chest' : 'c-envelope')}<span class="tag">${d.all ? '받음' : can ? '장비 받기' : boxes(n, 3)}</span>${can ? '<i class="dot"></i>' : ''}</button>`;
}
// 업적마다의 그림
const MEDAL = {first:'r-stamp', r100:'a-inkpad', r500:'r-clock', q60:'r-bundle', q120:'r-carry', q220:'s-tax', crit30:'w-audit', crit150:'a-lens', typed20:'w-abacus', typed80:'r-calc', redo15:'m-coin', redo60:'a-purse', curse20:'i-curse', streak8:'e-charge', s1:'n-chest', s2:'n-event', s3:'n-boss', hard:'r-lamp', hell:'w-scale', star10:'m-star', star40:'r-ledger', epic:'m-codex', legend:'u-crown', hero5:'a-badge', hero10:'r-seal', note12:'m-note', day7:'u-cal', multi20:'e-all', kill100:'w-sweeper', fa120:'s-fin', fa220:'u-book', s4:'r-safe', s5:'i-tire', s6:'n-elite', cm120:'s-cost', cm220:'w-foreman', s7:'w-stoker', s8:'c-tape', s9:'u-clock', note36:'m-story'};
// 받을 수 있는 것, 받은 것, 많이 찬 것 차례. 고르지 않았으면 받을 것이나 가장 많이 찬 것을 아래에 보여 줌
function bdCase(){
  const l = G.achState(), can = a => !a.got && a.now >= a.goal, w = a => can(a) ? 3 : a.got ? 2 : a.now / a.goal; l.sort((a, b) => w(b) - w(a));
  const at = l.find(a => a.id === BK.md) || l.find(a => !a.got) || l[0];
  return `<div class="bd-case"><span class="tag">업적 ${l.filter(a => a.got).length} / ${l.length}</span><div class="md-g" data-keep="md">${l.map(a => `<button type="button" class="md${a.got ? ' got' : can(a) ? ' ok' : ''}${BK.hit === 'md' + a.id ? ' new' : ''}" style="--p:${Math.floor(a.now / a.goal * 100)}" data-md="${a.id}" aria-pressed="${a === at}" aria-label="${a.name}${a.got ? ', 받음' : can(a) ? ', 받을 수 있음' : ''}">${glyph(MEDAL[a.id] || 'm-star')}${can(a) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>${mdSay(at)}</div>`;
}
const mdSay = a => `<div class="md-say" aria-live="polite"><p><b>${a.name}</b><small>${a.text}</small></p>${a.got ? '<i class="md-ok" role="img" aria-label="받음"></i>' : a.now >= a.goal ? `<button type="button" class="btn gold" data-ach="${a.id}">${gi('m-ink')}${a.ink}</button>` : `<span class="md-n"><b>${fmt(a.now)} / ${fmt(a.goal)}</b><small>${gi('m-ink')}${a.ink}</small></span>`}</div>`;
// 전체 단계: 결재 칸에 도장이 하나씩 찍힘. 누른 칸의 내용은 아래에
function stepDlg(ch){
  sfx.card(); const l = goalsOf(ch), n = M().goals[ch], g = G.goalOf(ch), b = pop(`${CHAPTERS[ch].sub} 목표`, `<div class="sc"><ol class="sc-g">${l.map((x, i) => `<li><button type="button" class="${i < n ? 'ok' : i === n ? 'now' : ''}" data-i="${i}" aria-label="${i + 1}단계 ${x[0]}${i < n ? ', 끝냄' : ''}">${i < n ? '' : i + 1}</button></li>`).join('')}</ol><div class="sc-say" aria-live="polite"></div></div>`);
  const say = i => { const x = l[i]; b.querySelectorAll('[data-i]').forEach((e, k) => e.setAttribute('aria-pressed', k === i)); b.querySelector('.sc-say').innerHTML = `<p><b>${x[0]}</b><small>${x[1]}</small></p>${giftBox(x[4])}${i === n && g ? `<span class="bar"><i style="transform:scaleX(${g.now / g.goal})"></i><b>${g.now} / ${g.goal}</b></span>` : ''}`; };
  say(Math.min(n, l.length - 1)); b.onclick = e => { const x = e.target.closest('[data-i]'); if (x){ sfx.card(); say(+x.dataset.i); } };
}

/* 서재: 큰 책 한 권. 위의 책갈피가 다섯 쪽, 쪽 안의 인장이 과목. turn 2 처음 펼침, 1 앞으로, -1 뒤로 넘김 */
function vBook(k, turn){
  const ch = lc(), on = sub === 'dex' && logCh === 'r' ? 'r' : ch, [side, body] = ({card:bkCards, wrong:bkWrong, tale:bkTale, note:bkNotes, dex:bkDex})[sub](on);
  return `<section class="bk${turn === 2 ? ' fresh' : ''}" data-k="${k}"><nav class="bk-tabs" aria-label="서재">${SUBS.slice(1, 6).map(([s, n]) => `<button type="button" data-sub="${s}" class="${s === sub ? 'on' : ''}" aria-pressed="${s === sub}">${n}${s === 'tale' && due().length ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>
    <div class="bk-page"><header class="bk-top">${bkSeals(on, c => sub === 'tale' && due().some(id => chapOf(id) === c), sub === 'dex' ? [['r', 'r-lamp', '유물']] : [])}${side}</header>${body}${turn && turn !== 2 ? `<i class="bk-leaf${turn < 0 ? ' back' : ''}"></i>` : ''}</div></section>`;
}
const tally = (a, b, t) => `<p class="bk-n"><small>${t}</small><b>${a} / ${b}</b></p>`;
// 단원: 카드 앨범
function bkCards(ch){
  const p = G.passInfo(ch), one = c => { const l = G.byCard[c], n = okCount(l), s = starOf(c); return `<button type="button" class="bk-c" data-unit="${c}" aria-label="${CARDS[c].name}, 별 ${s}개, ${l.length}문항 중 ${n}문항 맞힘"><span class="${slipCls({c})}">${slipIn({c})}</span><span class="bk-st">${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</span>${thin(n / l.length)}</button>`; };
  return [`<span class="bar gold bk-bar" role="img" aria-label="맞힌 문항 ${p.right} / ${p.total}"><i style="transform:scaleX(${p.right / p.total})"></i><b><span>맞힌 문항 </span>${p.right} / ${p.total}</b></span>`, `<div class="bk-in" data-keep="card${ch}">${CHAPTERS[ch].st.map(s => `<h2 class="ribbon bk-fl">지하 ${s + 1}층 ${STAGES[s].short}</h2><div class="bk-cards">${Object.keys(CARDS).filter(c => CARDS[c].st === s && G.byCard[c]).map(one).join('')}</div>`).join('')}</div>`];
}
// 오답: 붉은 펜 자국이 있는 장부. 한 번에 한 문제
function bkWrong(ch){
  const l = E.wrongs(CHAPTERS[ch].st[0]), n = l.length, at = BK.wr[ch] = Math.max(0, Math.min(BK.wr[ch], n - 1)), i = l[at], q = QS[i];
  if (!n) return [tally(0, 0, '오답').replace('0 / 0', '0'), '<div class="wr none"><i class="wr-end"></i><p>남은 오답이 없어요</p></div>'];
  return [`<div class="wr-nav"><button type="button" class="iconbtn" data-wr="-1" aria-label="앞 문제" ${at ? '' : 'disabled'}>${eu('u-back')}</button><b>${at + 1} / ${n}</b><button type="button" class="iconbtn" data-wr="1" aria-label="다음 문제" ${at < n - 1 ? '' : 'disabled'}>${eu('u-next')}</button></div>`,
    `<div class="wr"><article class="wr-q${BK.way ? BK.way > 0 ? ' next' : ' prev' : ''}"><span class="wr-art" style="background-image:url(ui/cards/${q.card}.webp)"></span><svg class="wr-x" viewBox="0 0 100 100" aria-hidden="true"><path d="M9 15C15 8 21 8 26 14C46 38 70 62 95 80C97 84 93 88 88 86C58 72 28 46 9 15Z"/><path d="M90 8C95 10 95 16 91 21C70 48 44 74 14 95C8 97 4 92 8 87C32 60 62 34 90 8Z"/></svg><div class="wr-t"><h2>${CARDS[q.card].name}</h2><small>'26년 ${q.m}월 ${q.n}번</small><p>${esc(q.fix || q.hint)}</p></div><button type="button" class="btn red" data-q="${i}">다시 보기</button></article><p class="wr-say">${gi('n-ghost')}과목별 오답이 4개 이상이면 다음 판에 오답 전투가 열려요.</p></div>`];
}
/* 이야기: 층마다 한 칸짜리 장면. 본 장면은 밝은 봉인, 못 본 장면은 자물쇠 */
const TALES = [['in', '입구', 'u-door'], ['mid', '중간', 'n-rest'], ['boss', '결전', 'n-boss'], ['out', '끝', 'u-flag']];
const tlSeal = (id, t, i) => { const y = has(id); return `<button type="button" class="tl-b" data-story="${id}" ${y ? '' : 'disabled'} aria-label="${t}${y ? ' 다시 보기' : ', 잠김'}"><span>${y ? glyph(i) : gi('m-lock')}</span><b>${t}</b></button>`; };
function bkTale(ch){
  const w = due(), later = owed().filter(id => !w.includes(id)), wait = uniq(later.map(chapOf)).map(c => `<p class="bk-say">${c}장을 끝내면 ${c + 1}장 이야기 ${later.filter(id => chapOf(id) === c).length}개를 볼 수 있어요</p>`).join('');
  const now = Math.max(CHAPTERS[ch].st[0], ...CHAPTERS[ch].st.filter(s => TALES.some(x => has(x[0] + s)))); // 가장 깊이 간 층은 크게
  const floor = s => { const st = STAGES[s], met = has('boss' + s) || M().st['b' + s]; return `<section class="tl-f${TALES.some(x => has(x[0] + s)) ? '' : ' dark'}${s === now ? ' now' : ''}" style="--bg:url(img/${st.bg}.webp)"><span class="tl-art${met ? '' : ' sil'}">${uniq([].concat(st.boss)).map(k => img(FOES[k].art)).join('')}</span><h2>지하 ${s + 1}층</h2><div class="tl-s">${TALES.map(([k, t, i]) => tlSeal(k + s, t, i)).join('')}</div></section>`; };
  const side = (id, t, bg, i) => `<section class="tl-f tl-half${has(id) ? '' : ' dark'}" style="--bg:url(img/${bg}.webp)"><div class="tl-s">${tlSeal(id, t, i)}</div></section>`;
  const faces = (t, l, none = '') => l.length || none ? `<h2 class="tl-h">${t}</h2>${l.length ? `<div class="tl-m">${l.join('')}</div>` : `<p class="bk-say">${none}</p>`}` : '', me = '<span class="medal"><span class="face tl-me" style="background-image:url(img/npc-me.webp)"></span></span>', [no, ...name] = CHAPTERS[ch].name.split(' ');
  return [`<p class="bk-n"><small>${no}</small><b>${name.join(' ')}</b></p>`, `<div class="bk-in" data-keep="tale${ch}">${w.length ? `<button type="button" class="tl-due" data-due><i class="dot"></i><b>밀린 이야기 ${w.length}개</b>${eu('u-next')}</button>` : ''}${wait}
    ${CHAPTERS[ch].st.map(floor).join('')}<div class="tl-2">${side('open', '마감 전날 밤', 'office', 'r-clock')}${side('shop' + ch, '지하 매점', 'bg-shop', 'n-shop')}</div>
    ${faces('쓰러진 밤', [1, 2, 3, 4].filter(i => has('lose' + i)).map(i => `<button type="button" class="tl-p" data-story="lose${i}">${me}<b>${['첫', '두', '세', '네'][i - 1]} 번째</b></button>`))}
    ${faces('합류', Object.keys(HEROES).filter(h => has('join_' + h)).map(h => `<button type="button" class="tl-p" data-story="join_${h}"><span class="medal">${face(h)}</span><b>${HEROES[h].name}</b></button>`))}
    ${faces(`난로 대화 ${M().camp.length} / ${CAMP.length}`, M().camp.filter(i => CAMP[i]).map(i => `<button type="button" class="tl-p tl-duo" data-camp="${i}" aria-label="${wa(HEROES[CAMP[i].of[0]].name)} ${HEROES[CAMP[i].of[1]].name}">${CAMP[i].of.map(h => `<span class="medal">${face(h)}</span>`).join('')}</button>`), '동료 둘의 조합이 맞으면 난로에서 들을 수 있어요')}</div>`];
}
// 쪽지: 과목마다 12장. 고른 쪽지는 위에 크게
function bkNotes(ch){
  const l = Array.from({length:12}, (_, i) => ch * 12 + i), y = l.filter(i => M().notes.includes(i)), at = y.includes(BK.nt[ch]) ? BK.nt[ch] : y[y.length - 1];
  return [tally(y.length, 12, '쪽지'), `<div class="nt"><article class="nt-big${at === undefined ? ' none' : ''}${BK.hit === 'nt' ? ' new' : ''}"><i class="bd-pin"></i>${at === undefined ? `${gi('m-note')}<p>주인 없는 책상, 정예, 우두머리에게서 얻을 수 있어요</p>` : `<b>${at + 1}</b><p>${NOTES[at]}</p>`}</article><div class="nt-g">${l.map(i => y.includes(i) ? `<button type="button" class="nt-b" data-nt="${i}" aria-pressed="${i === at}" aria-label="쪽지 ${i + 1}"><i class="bd-pin"></i>${i + 1}</button>` : '<span class="nt-no"></span>').join('')}</div></div>`];
}
// 도감: 처음 나오는 층의 차례대로. 고른 것은 위에 크게. 유물도 같은 격자
function bkDex(on){
  const cells = (l, y, r, at, name, pic) => `<div class="bk-in dx-g" data-keep="dex${on}">${l.map(k => `<button type="button" class="cell r${r(k)}${y(k) ? '' : ' no'}" data-dx="${k}" aria-pressed="${k === at}" aria-label="${y(k) ? name(k) : '아직 모름'}">${pic(k)}</button>`).join('')}</div>`;
  if (on === 'r'){
    const l = Object.keys(RELICS).sort((a, b) => RELICS[a].g - RELICS[b].g), y = k => M().relics.includes(k), at = RELICS[BK.dx.r] ? BK.dx.r : l.find(y) || l[0], r = RELICS[at];
    return [tally(M().relics.length, l.length, '유물'), `<article class="dx-st relic${BK.hit === 'dx' ? ' new' : ''}${y(at) ? '' : ' no'}"><span class="cell r${r.g}">${gi('r-' + at)}</span><span class="tag">${GRADE[r.g]}</span><h2>${y(at) ? r.name : '모르는 유물'}</h2></article><div class="dx-say"><p>${y(at) ? r.text : '얻으면 기록돼요'}</p></div>${cells(l, y, k => RELICS[k].g, at, k => RELICS[k].name, k => gi('r-' + k))}`];
  }
  const all = foesOf(on), left = new Set(all), l = [], where = {}; CHAPTERS[on].st.forEach(s => { const t = STAGES[s]; uniq([...t.foes, ...t.enc.flat(), ...t.elite, ...[].concat(t.boss).flatMap(f => [f, ...FOES[f].moves.flatMap(m => m.call || [])])]).forEach(k => { if (left.delete(k)){ l.push(k); where[k] = t; } }); }); l.push(...left);
  const y = k => M().foes[k] || 0, at = l.includes(BK.dx[on]) ? BK.dx[on] : l.find(y) || l[0], f = FOES[at], n = y(at), rank = f.boss ? ['n-boss', '우두머리'] : f.elite ? ['n-elite', '정예'] : f.aide ? ['i-call', '부하'] : null;
  return [tally(all.filter(y).length, all.length, '만난 적'), `<article class="dx-st${BK.hit === 'dx' ? ' new' : ''}${n ? '' : ' no'}" style="--bg:url(img/${(where[at] || STAGES[CHAPTERS[on].st[0]]).bg}.webp)"><span class="dx-art">${img(f.art)}</span>${rank ? `<span class="tag">${gi(rank[0])}${rank[1]}</span>` : ''}${n ? `<span class="tag n">${n}번 처리</span>` : ''}<h2>${n ? f.name : '만나지 못한 적'}</h2></article><div class="dx-say"><p>${n ? f.lore : '처리하면 기록돼요'}</p>${n ? foeWords(at).map(t => `<p class="skill">${t}</p>`).join('') : ''}</div>${cells(l, y, k => FOES[k].boss ? 4 : FOES[k].elite ? 3 : 0, at, k => FOES[k].name, k => img(FOES[k].art))}`];
}
/* 단원 창: 카드가 뒤집혀 나오고, 문항 구슬을 누르면 해설 */
function unitDlg(c){
  const l = G.byCard[c], s = starOf(c), left = G.starLeft(c), b = pop(CARDS[c].name, `<div class="un"><span class="un-c"><span class="${slipCls({c})}">${slipIn({c})}</span><i></i></span><div class="un-t"><span class="un-s" role="img" aria-label="별 ${s}개">${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</span><p>${effLong({c})}</p><small>${left > 0 ? `오늘 ${left}문항 더 맞히면 별 1개` : left ? '다음 별은 내일부터' : '별을 다 모았어요'}</small><small>별 1개당 위력 10% 증가</small></div></div>
    <div class="un-q">${l.map(i => { const p = prog[i]?.last; return `<button type="button" class="${p === 'right' ? 'ok' : p ? 'bad' : ''}" data-q="${i}" ${p ? '' : 'disabled'} aria-label="'26년 ${QS[i].m}월 ${QS[i].n}번, ${p === 'right' ? '맞힘' : p ? '틀림' : '아직 안 봄'}"><i>${p ? eu(p === 'right' ? 'u-check' : 'u-close') : ''}</i></button>`; }).join('')}</div>${(SUM_OF[c] || []).map(r => `<a class="btn un-n" href="../#/note/${r}" target="_blank" rel="noopener">${gi('m-note')}<span><small>요약노트</small>${SUMS[r].replaceAll('·', '\u2060·\u200b')}</span></a>`).join('')}`);
  b.onclick = e => { const x = e.target.closest('[data-q]'); if (x) review(x.dataset.q); };
}
function review(i){ const b = pop(CARDS[QS[i].card].name, `<div class="review bk-rv">${explain(QS[i], {plain:1})}</div>`); b.onclick = e => { const z = e.target.closest('[data-zoom]'); if (z){ $('zoom').firstElementChild.replaceChildren(z.querySelector('img').cloneNode()); $('zoom').showModal(); } }; }

/* 설정: 책상 위의 가죽 서류철 하나 */
function lSet(fresh){
  const t = M().st, nums = [['맞힌 문제', t.right, 'r-stamp'], ['이긴 전투', t.win, 'n-battle'], ['치명타', t.crit, 'e-finish'], ['최고 연속 정답', t.best, 'e-charge'], ['달성한 판 목표', t.goal, 'u-flag'], ['누적 출근', M().days, 'u-cal']]; askNo();
  return `<section class="sf${fresh ? ' fresh' : ''}" data-k="set"><div class="sf-in">
    <div class="sf-snd"><h2>소리</h2><button type="button" class="sf-sw${snd ? ' on' : ''}" data-sound role="switch" aria-checked="${snd}"></button></div>
    <dl class="sf-n">${nums.map(([n, v, i]) => `<div><dd>${glyph(i)}${fmt(v)}</dd><dt>${n}</dt></div>`).join('')}</dl>
    <div class="sf-row"><p><b>기록 옮기기</b><small>이 브라우저에만 저장돼요</small></p><button type="button" class="btn" data-a="export">코드 만들기</button><button type="button" class="btn" data-a="import">코드 넣기</button></div>
    <div class="sf-row one"><p><b>버전 ${APP}</b></p><button type="button" class="btn" data-ver>새 버전 확인</button><small>저장된 버전 <span id="verNo">확인 중</span><span id="verMsg" role="status"></span></small></div>
    <a class="btn" href="../">${eu('u-book')}재경관리사 학습 앱 열기</a></div></section>`;
}

/* 이 화면들만의 누르기. 나머지는 hub.js의 처리기가 받음 */
$('hubMain').addEventListener('scroll', e => { const k = e.target.dataset?.keep; if (k) BK.at[k] = e.target.scrollTop; }, true);
$('hubMain').addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d) return; BK.hit = d.day ? 'day' + d.day : d.claim ? 'goal' : d.ach ? 'md' + d.ach : ''; if (d.ach) BK.md = null; }, true);
$('hubMain').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.md){ BK.md = d.md; sfx.card(); $('hubMain').querySelectorAll('[data-md]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('hubMain').querySelector('.md-say').outerHTML = mdSay(G.achState().find(x => x.id === d.md)); return; }
  if (d.wr){ BK.wr[lc()] += +d.wr; BK.way = +d.wr; sfx.card(); return hub(); }
  if (d.nt){ BK.nt[lc()] = +d.nt; BK.hit = 'nt'; sfx.card(); return hub(); }
  if (d.dx){ BK.dx[logCh === 'r' ? 'r' : lc()] = d.dx; BK.hit = 'dx'; sfx.card(); hub(); }
});
document.addEventListener('click', e => { const b = e.target.closest('.sf-sw'); if (b){ b.classList.toggle('on', snd); b.setAttribute('aria-checked', snd); } });
// 오답 장부는 옆으로 밀어서도 넘김
{ let x0 = null, y0 = 0; const m = $('hubMain'); m.addEventListener('pointerdown', e => { x0 = e.target.closest('.wr') ? e.clientX : null; y0 = e.clientY; }); m.addEventListener('pointerup', e => { if (x0 === null) return; const x = e.clientX - x0, y = e.clientY - y0; x0 = null; if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.5) m.querySelector(`[data-wr="${x < 0 ? 1 : -1}"]:not(:disabled)`)?.click(); }); }
