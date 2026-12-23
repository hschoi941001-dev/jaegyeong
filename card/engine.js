// 전투 규칙. 화면과 분리해서 node로 균형을 시험할 수 있게 함.
const CARDS = {
  gigan:    {name:'기간과 기한',   slip:'def', cost:1, block:9},
  sanggak:  {name:'감가상각',      slip:'atk', cost:1, dmg:5, burn:3},
  jeopdae:  {name:'기업업무\u200b추진비',    slip:'atk', cost:2, dmg:18},
  geumyung: {name:'금융소득',      slip:'atk', cost:2, dmg:13, over:8},
  geunro:   {name:'근로소득',      slip:'atk', cost:1, dmg:9},
  gongje:   {name:'소득·세액공제', slip:'def', cost:1, block:5, cut:4},
  yangdo:   {name:'양도소득',      slip:'atk', cost:2, dmg:11, block:9},
  gwase:    {name:'과세기간',      slip:'skill', cost:1, draw:1, energy:1, block:4},
  sigi:     {name:'공급시기',      slip:'atk', cost:1, dmg:6, draw:1},
  buga:     {name:'부가가치세 계산', slip:'def', cost:2, block:15, heal:5}
};
const START = ['gigan','sanggak','geunro','gongje','sigi','geumyung','buga'];
const FOES = [
  {id:'letter', name:'독촉장',   hp:32, moves:[{atk:11},{atk:9,guard:5},{atk:14}]},
  {id:'box',    name:'압수 상자', hp:46, moves:[{atk:14},{tire:1,guard:8},{atk:19}]},
  {id:'ball',   name:'가산세 덩어리', hp:70, moves:[{atk:15},{grow:4},{atk:9,times:2},{atk:18}]}
];
const RELICS = {
  carry:  {name:'이월결손금',   text:'전투마다 첫 오답은 저주가 생기지 않음'},
  bundle: {name:'세금계산서 묶음', text:'전투를 시작할 때 방어 8'},
  calc:   {name:'손때 묻은 계산기', text:'숫자를 직접 입력해 맞히면 기력 1 회복'},
  stamp:  {name:'결재 도장',    text:'치명타를 내면 체력 3 회복'}
};
const HAND = 4, ENERGY = 3, MAXHP = 50;

function makeEngine(QS, rnd = Math.random){
  const pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const byCard = {};
  Object.values(QS).forEach(q => (byCard[q.card] = byCard[q.card] || []).push(q.id));

  // 틀렸던 문항, 안 본 문항, 오래전에 맞힌 문항 순서로 나옴. 방금 나온 문항은 피함.
  function nextQ(S, prog, card, avoid = []){
    const held = S.fight ? S.fight.hand.map(c => c.q) : [];
    const pool = byCard[card].filter(id => !avoid.includes(id) && !held.includes(id) && !S.recent.includes(id));
    const list = pool.length ? pool : byCard[card].filter(id => !avoid.includes(id) && !held.includes(id));
    const use = list.length ? list : byCard[card];
    const rank = id => { const p = prog[id]; return !p ? 1 : p.last === 'wrong' ? 0 : 2 + p.right; };
    const best = Math.min(...use.map(rank));
    return pick(use.filter(id => rank(id) === best));
  }
  function newRun(){
    const S = {v:1, floor:0, hp:MAXHP, relics:[], deck:START.map(c => ({c, up:0})), recent:[], phase:'battle', fight:null,
      stats:{n:0, right:0, crit:0, typed:0, cursed:0, cleared:0, wrong:[]}};
    return S;
  }
  function startFight(S, prog){
    const f = FOES[S.floor];
    S.phase = 'battle';
    S.fight = {ehp:f.hp, emax:f.hp, eblock:0, burn:0, cut:0, str:0, move:0, block:S.relics.includes('bundle') ? 8 : 0, energy:ENERGY, tired:0, turn:0,
      draw:shuffle(S.deck), hand:[], discard:[], shield:S.relics.includes('carry') ? 1 : 0};
    beginTurn(S, prog, true);
  }
  function drawCards(S, prog, n){
    const F = S.fight;
    for (let i = 0; i < n && F.hand.length < 6; i++){
      if (!F.draw.length){ F.draw = shuffle(F.discard); F.discard = []; }
      if (!F.draw.length) break;
      const c = {...F.draw.pop()};
      c.q = nextQ(S, prog, c.c, c.curse ? [c.from] : []);
      F.hand.push(c);
    }
  }
  function beginTurn(S, prog, first){
    const F = S.fight;
    F.turn++;
    if (!first) F.block = 0;
    F.energy = ENERGY - F.tired; F.tired = 0;
    drawCards(S, prog, HAND);
  }
  const strip = c => { const {q, ...rest} = c; return rest; };
  const canPlay = (S, i) => { const c = S.fight.hand[i]; return !!c && (c.curse || CARDS[c.c].cost <= S.fight.energy); };
  function hurtFoe(F, n){ const b = Math.min(F.eblock, n); F.eblock -= b; F.ehp = Math.max(0, F.ehp - (n - b)); return n - b; }

  // res: {ok, crit, half, typed}
  function play(S, prog, i, res){
    const F = S.fight, c = F.hand[i], d = CARDS[c.c], ev = [];
    F.hand.splice(i, 1);
    if (!c.curse) F.energy -= d.cost;
    S.recent.push(c.q); if (S.recent.length > 8) S.recent.shift();
    const p = prog[c.q] = prog[c.q] || {right:0, wrong:0};
    p[res.ok ? 'right' : 'wrong']++; p.last = res.ok ? 'right' : 'wrong';
    S.stats.n++;
    if (res.ok) S.stats.right++; else if (!S.stats.wrong.includes(c.q)) S.stats.wrong.push(c.q);
    if (c.curse){
      if (res.ok){ S.stats.cleared++; const h = heal(S, 4); ev.push({t:'lift', heal:h}); }
      else { F.discard.push(strip(c)); ev.push({t:'stay'}); }
      return ev;
    }
    F.discard.push(strip(c));
    if (!res.ok){
      ev.push({t:'fizzle'});
      if (F.shield){ F.shield = 0; ev.push({t:'saved'}); }
      else if (![...F.draw, ...F.discard, ...F.hand].some(x => x.curse && x.c === c.c)){
        F.draw.push({c:c.c, curse:1, from:c.q}); S.stats.cursed++; ev.push({t:'curse', c:c.c});
      }
      return ev;
    }
    const m = res.half ? .6 : res.crit ? 1.5 : 1, up = c.up ? 1.35 : 1, v = n => Math.round(n * m * up);
    if (res.crit) S.stats.crit++;
    if (res.typed) S.stats.typed++;
    if (d.dmg){ const n = v(d.dmg) + (d.over && F.ehp > 20 ? v(d.over) : 0); ev.push({t:'hit', n:hurtFoe(F, n), raw:n, crit:!!res.crit}); }
    if (d.block){ F.block += v(d.block); ev.push({t:'block', n:v(d.block)}); }
    if (d.burn) { F.burn += v(d.burn); ev.push({t:'burn', n:v(d.burn)}); }
    if (d.cut)  { F.cut += v(d.cut); ev.push({t:'cut', n:v(d.cut)}); }
    if (d.heal) ev.push({t:'heal', n:heal(S, v(d.heal))});
    if (d.energy) F.energy += d.energy;
    if (d.draw) drawCards(S, prog, d.draw);
    if (res.typed && S.relics.includes('calc')){ F.energy++; ev.push({t:'energy', n:1}); }
    if (res.crit && S.relics.includes('stamp')) ev.push({t:'heal', n:heal(S, 3)});
    return ev;
  }
  function heal(S, n){ const h = Math.min(n, MAXHP - S.hp); S.hp += h; return h; }
  function intent(S){
    const F = S.fight, f = FOES[S.floor], mv = f.moves[F.move % f.moves.length];
    return {...mv, atk:mv.atk ? Math.max(0, mv.atk + F.str - F.cut) : 0};
  }
  function endTurn(S, prog){
    const F = S.fight, ev = [];
    const curses = F.hand.filter(c => c.curse).length;
    if (curses){ S.hp = Math.max(0, S.hp - 2 * curses); ev.push({t:'cursehit', n:2 * curses}); }
    F.hand.forEach(c => F.discard.push(strip(c))); F.hand = [];
    if (F.burn){ F.ehp = Math.max(0, F.ehp - F.burn); ev.push({t:'burnhit', n:F.burn}); F.burn = Math.max(0, F.burn - 1); }
    if (!F.ehp || !S.hp) return ev;
    F.eblock = 0;
    const mv = intent(S);
    if (mv.atk){
      const total = mv.atk * (mv.times || 1), b = Math.min(F.block, total);
      F.block -= b; S.hp = Math.max(0, S.hp - (total - b)); ev.push({t:'foe', n:total - b, blocked:b});
    }
    if (mv.guard) F.eblock += mv.guard;
    if (mv.grow){ F.str += mv.grow; ev.push({t:'grow', n:mv.grow}); }
    if (mv.tire){ F.tired = mv.tire; ev.push({t:'tire'}); }
    if (mv.atk) F.cut = 0;
    F.move++;
    if (S.hp) beginTurn(S, prog, false);
    return ev;
  }
  // 이긴 뒤 보상 3개: 새 카드, 유물, 강화
  function toReward(S){
    S.phase = 'reward'; S.fight = null; heal(S, 12);
    const fresh = shuffle(Object.keys(CARDS).filter(c => !S.deck.some(x => x.c === c)));
    const relic = shuffle(Object.keys(RELICS).filter(r => !S.relics.includes(r)));
    S.offer = [fresh[0] && {k:'card', c:fresh[0]}, fresh[1] ? {k:'card', c:fresh[1]} : null, {k:'relic', r:relic[0]}].filter(Boolean);
  }
  function takeReward(S, prog, i){
    const o = S.offer[i];
    if (o.k === 'card') S.deck.push({c:o.c, up:0});
    else S.relics.push(o.r);
    S.offer = null; S.floor++; startFight(S, prog);
  }
  // 전투가 끝났으면 다음 단계로 넘기고 'win' | 'clear' | 'lose' | null
  function settle(S){
    if (S.phase !== 'battle') return null;
    if (S.fight.ehp <= 0){ if (S.floor === FOES.length - 1){ S.phase = 'clear'; S.fight = null; return 'clear'; } toReward(S); return 'win'; }
    if (S.hp <= 0){ S.phase = 'lose'; S.lostTo = S.floor; S.fight = null; return 'lose'; }
    return null;
  }
  return {newRun, startFight, play, endTurn, intent, canPlay, takeReward, settle, shuffle};
}
if (typeof module !== 'undefined') module.exports = {CARDS, FOES, RELICS, makeEngine, MAXHP, ENERGY, START};
