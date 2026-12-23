// 한 판의 규칙: 지도, 전투, 보상, 상점, 사건. 화면과 분리해서 node로 균형을 시험할 수 있게 함.
if (typeof require !== 'undefined' && typeof window === 'undefined') Object.assign(globalThis, require('./data.js'), require('./meta.js'));
const HAND = 4, ENERGY = 3, ROWS = 8;

function makeEngine(QS, prog, G, rnd = Math.random){
  const M = G.M, byCard = G.byCard;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const chance = p => rnd() < p, rel = (S, r) => S.relics.includes(r), squad = S => G.squad(S.party);
  const wrongs = () => Object.keys(prog).filter(i => QS[i] && prog[i].last === 'wrong');

  /* 문제 뽑기: 틀렸던 문항, 안 본 문항, 덜 맞힌 문항 순서. 방금 나온 문항은 피함 */
  function nextQ(S, c, avoid = []){
    if (c.fix && prog[c.fix]?.last === 'wrong' && !S.fight?.hand.some(x => x.q === c.fix) && !avoid.includes(c.fix)) return c.fix;
    const ids = byCard[c.c], held = S.fight ? S.fight.hand.map(x => x.q) : [], ok = id => !avoid.includes(id) && !held.includes(id);
    let use = ids.filter(id => ok(id) && !S.recent.includes(id)); if (!use.length) use = ids.filter(ok); if (!use.length) use = ids;
    const today = dayKey(), rank = id => { const p = prog[id]; return !p ? 1 : p.last === 'wrong' ? 0 : (p.day === today ? 6 : 2) + (p.right || 0); };
    const best = Math.min(...use.map(rank)); return pick(use.filter(id => rank(id) === best));
  }

  /* 판 시작 */
  function startDeck(st){
    const need = c => { const l = byCard[c]; return (M.stars[c]?.s || 0) * 2 + l.filter(i => prog[i]?.last === 'right').length / l.length + rnd() * .8; };
    const low = Object.keys(CARDS).filter(c => CARDS[c].g < 2 && byCard[c]), here = low.filter(c => CARDS[c].st === st).sort((a, b) => need(a) - need(b)), old = low.filter(c => CARDS[c].st < st).sort((a, b) => need(a) - need(b));
    const deck = [], put = l => { for (const c of l) if (deck.length < 8 && !deck.includes(c)) deck.push(c); }, cnt = s => deck.filter(c => CARDS[c].slip === s).length;
    put(here.filter(c => CARDS[c].slip === 'atk').slice(0, 4)); put(here.filter(c => CARDS[c].slip === 'def').slice(0, 2)); put(here.filter(c => CARDS[c].slip === 'skill').slice(0, 1));
    put(old.filter(c => CARDS[c].slip === (cnt('def') < 2 ? 'def' : 'atk')).slice(0, 2)); put(here); put(old);
    return deck.map(c => ({c, up:0}));
  }
  function newRun(o){
    const q = G.squad(o.party), S = {v:2, stage:o.stage, diff:o.diff || 0, party:o.party.slice(), maxhp:q.hp, hp:q.hp, coin:30 + q.shelf, relics:[], items:[], deck:startDeck(o.stage), recent:[], streak:0,
      phase:'map', pos:null, map:makeMap(), fight:null, offer:null, log:[], grow:q.kits.rookie?.legend ? .15 : 0, stats:{n:0, right:0, crit:0, typed:0, cursed:0, cleared:0, best:0, wins:0, wrong:[], ink:0, gear:[], xp:0, by:{}}};
    S.goals = pickGoals();
    for (let i = 0; i < q.machine && S.items.length < q.slots; i++) S.items.push('coffee');
    for (const k in M.supply) while (M.supply[k] > 0 && S.items.length < q.slots){ M.supply[k]--; S.items.push(k); }
    M.st.runs++; return S;
  }
  /* 판 목표 3개. 전투가 끝날 때마다 확인하고, 셋을 다 채우면 장비 1개 */
  const cnt = (S, k, n = 1) => { S.stats[k] = (S.stats[k] || 0) + n; };
  function pickGoals(){ const c = {wrong:wrongs().length, left:Object.keys(QS).filter(i => !prog[i]?.right).length}; return shuffle(Object.keys(RUNGOALS).filter(g => !RUNGOALS[g].when || RUNGOALS[g].when(c))).slice(0, 3).map(id => ({id, got:0})); }
  const goalView = S => (S.goals || []).map(g => { const x = RUNGOALS[g.id]; return {...g, s:x.s, text:x.text, n:x.n, now:Math.min(x.n, x.v(S))}; });
  const goalInk = S => Math.round(10 * DIFF[S.diff].ink);
  function checkGoals(S, o){
    o.goals = []; const l = S.goals || [];
    for (const g of goalView(S)) if (!g.got && g.now >= g.n){ l.find(x => x.id === g.id).got = 1; o.goals.push(g.id); M.st.goal++; pay(S, goalInk(S)); }
    if (o.goals.length && l.every(x => x.got)) o.goalGear = give(S, 2 + S.diff);
  }
  /* 지도: 8줄. 줄마다 갈 수 있는 칸이 이어짐 */
  function makeMap(){
    const ghost = wrongs().length >= 4, W = [2,3,3,2,2,3,2,1], T = [['battle'],['battle','event','battle'],['shop','event','battle'],['elite','battle'],['rest','chest'],['battle','event','shop'],['rest','rest'],['boss']];
    const rows = W.map((n, r) => { const t = shuffle(T[r]); return Array.from({length:n}, (_, i) => ({t:t[i % t.length], to:[]})); });
    if (ghost){ const c = rows[2].findIndex(x => x.t === 'battle'); rows[2][c].t = 'ghost'; if (wrongs().length >= 10){ const d = rows[5].find(x => x.t === 'battle'); d.t = 'ghost'; } }
    if (chance(.4)) rows[6][1].t = 'shop';
    for (let r = 0; r < W.length - 1; r++){
      const a = rows[r], b = rows[r + 1], x = (i, n) => n === 1 ? .5 : i / (n - 1);
      a.forEach((n, i) => { b.forEach((_, j) => { if (Math.abs(x(i, a.length) - x(j, b.length)) <= .5) n.to.push(j); }); });
    }
    return rows;
  }
  const reach = S => S.phase !== 'map' ? [] : !S.pos ? S.map[0].map((_, i) => i) : (S.map[S.pos[0]][S.pos[1]].to);
  const row = S => S.pos ? S.pos[0] : 0;
  function enter(S, i){
    if (!reach(S).includes(i)) return null;
    S.pos = [S.pos ? S.pos[0] + 1 : 0, i]; const n = S.map[S.pos[0]][i]; n.done = 1;
    if (['battle','elite','boss','ghost'].includes(n.t)){ startFight(S, n.t); return n.t; }
    S.phase = n.t; if (n.t === 'shop') stock(S); if (n.t === 'event') S.event = {id:pick(Object.keys(EVENTS).filter(e => !S.log.includes(e))) || 'desk', stage:'ask'};
    if (n.t === 'event') S.log.push(S.event.id);
    if (n.t === 'chest') S.offer = {gear:give(S, 2), relics:relicPick(S, 2, 1)};
    if (n.t === 'rest') S.offer = {done:0};
    return n.t;
  }
  const leave = S => { S.phase = 'map'; S.offer = null; S.event = null; S.fight = null; };

  /* 전투 */
  function startFight(S, kind){
    const st = STAGES[S.stage], id = kind === 'ghost' ? 'wraith' : kind === 'boss' ? st.boss : pick(kind === 'elite' ? st.elite : st.foes.filter(f => f !== S.lastFoe)); S.lastFoe = id;
    const f = FOES[id], d = DIFF[S.diff], q = squad(S), r = row(S), hp = Math.round(f.hp * TUNE.hp * st.scale * d.hp * (f.boss ? 1 : 1 + r * .07));
    const up = q.hp - (S.lostMax || 0) - S.maxhp; if (up > 0){ S.maxhp += up; S.hp += up; }
    S.phase = 'battle';
    const F = S.fight = {id, kind, ehp:hp, emax:hp, pow:TUNE.atk * st.scale ** .7 * d.atk * (1 + r * .03), eblock:0, burn:S.emb || 0, weak:0, cut:rel(S, 'fan') ? 8 : 0, str:0, move:0, rage:0, block:q.guard + (rel(S, 'bundle') ? 8 : 0), energy:ENERGY, tired:0, jam:0, turn:0,
      draw:[], hand:[], discard:[], shield:rel(S, 'carry') ? 1 : 0, saves:0, ch:{}, used:{}, psi:0, next:0, rush:0, aba:0, critUp:0, hint:null, free:0, red:0, once:{}, tn:{}}; S.emb = 0;
    for (const h of S.party){
      const k = q.kits[h], has = s => k.sk.includes(s); F.ch[h] = k.g >= 4 ? k.need : Math.min(k.need, k.charge);
      if (h === 'shield'){ F.saves = has('shi7b') ? 3 : 1; if (has('shi3a')) F.block += 8; if (k.legend) F.block += 12; }
      if (h === 'foreman' && has('for3a')) F.psi = 16;
      if (h === 'scale' && has('sca3b')) F.weak = .3;
    }
    let deck = S.deck;
    if (kind === 'ghost'){ const w = shuffle(wrongs()).slice(0, 7); deck = [...w.map(i => ({c:QS[i].card, up:0, fix:i})), ...shuffle(S.deck).slice(0, Math.max(2, 9 - w.length))]; }
    F.draw = shuffle(deck.map(c => ({...c}))); beginTurn(S, true);
  }
  const drawCards = (S, n) => {
    const F = S.fight; let k = 0;
    for (let i = 0; i < n && F.hand.length < 6; i++){
      if (!F.draw.length){ F.draw = shuffle(F.discard); F.discard = []; } if (!F.draw.length) break;
      const c = {...F.draw.pop()}; c.q = nextQ(S, c, c.curse && byCard[c.c].length > 1 ? [c.from] : []); F.hand.push(c); k++;
    } return k;
  };
  function beginTurn(S, first){
    const F = S.fight, q = squad(S); F.turn++; F.used = {}; F.tn = {};
    if (!first) F.block = S.party.includes('shield') && q.kits.shield.sk.includes('shi7a') ? Math.floor(F.block / 2) : 0;
    F.energy = Math.max(1, ENERGY - F.tired) + (first ? q.dawn : 0); F.tired = 0;
    drawCards(S, Math.max(2, HAND - F.jam) + (first ? (rel(S, 'lamp') ? 2 : 0) + q.draw : 0)); F.jam = 0;
  }
  const strip = c => { const {q, ...rest} = c; return rest; };
  const cost = (S, c) => c.curse || S.fight.free ? 0 : Math.max(0, CARDS[c.c].cost - (rel(S, 'ledger') && !S.fight.tn.paid ? 1 : 0));
  const canPlay = (S, i) => { const c = S.fight.hand[i]; return !!c && cost(S, c) <= S.fight.energy; };
  const again = id => prog[id]?.last === 'wrong';
  const old3 = id => { const p = prog[id]; return !p || (p.last !== 'wrong' && !(p.day && daysTo(dayKey(), p.day) < 3)); };   // 처음 보거나 사흘 넘게 안 본 문항
  const SPEC = {
    pen:(S, q) => q.kind !== 'num', abacus:(S, q) => q.kind === 'num', shield:(S, q, d) => d.slip === 'def', audit:(S, q) => !!q.seg, collect:(S, q) => again(q.id), foreman:S => S.fight.turn >= 3,
    courier:(S, q) => G.paper(q), rookie:(S, q) => old3(q.id), stoker:(S, q, d) => d.slip === 'atk', scale:(S, q) => q.kind !== 'num' && !q.seg
  };
  const BONUS = {pen:.25, abacus:.15, shield:.1, audit:.4, collect:.6, foreman:0, courier:.1, rookie:.2, stoker:.1, scale:.3};
  const matches = (S, h, c) => SPEC[h](S, QS[c.q], CARDS[c.c]);
  const growth = (S, k) => Math.min(k.sk.includes('roo3a') ? .65 : .45, S.grow || 0);
  // 이 인물이 이 카드를 낼 때의 위력 배율(정답·치명타 전)
  function power(S, h, c, q = squad(S)){
    const F = S.fight, k = q.kits[h], d = CARDS[c.c], has = s => k.sk.includes(s), T = t => k.tr.includes(t); let p = 1 + k.pow;
    if (matches(S, h, c)) p += BONUS[h] + (k.g >= 3 ? .1 : 0);
    if (h === 'foreman') p += has('for7a') ? Math.min(.9, F.turn * .18) : Math.min(.4, F.turn * .08);
    if (h === 'abacus') p += F.aba;
    if (h === 'rookie') p += growth(S, k); if (h === 'courier' && has('cou7a')) p += F.hand.length * .06; if (h === 'scale' && has('sca7b') && S.hp / S.maxhp < F.ehp / F.emax) p += .3;
    p += F.tn.share || 0; if (q.combo.includes('table') && QS[c.q].kind === 'num' && G.paper(QS[c.q])) p += .35;
    if (T('opener') && !F.tn.cards) p += .6; if (T('streak') && S.streak >= 2) p += .5; if (T('closer') && F.ehp <= F.emax / 2) p += .45; if (T('heavy') && d.cost > 1) p += .6;
    if (T('grit') && S.hp <= S.maxhp / 2) p += .5; if (T('payback') && again(c.q)) p += .6; if (T('guardian') && d.slip === 'def') p += .5;
    if (tired(S, h, q) && !T('stamina')) p *= .75;
    return p;
  }
  const tired = (S, h, q = squad(S)) => !!S.fight.used[h] && !q.kits[h].fresh && !(h === 'pen' && q.kits.pen.sk.includes('pen7a') && S.streak >= 3) && !(h === 'rookie' && q.kits.rookie.sk.includes('roo7a') && growth(S, q.kits.rookie) >= .3);
  function best(S, i){ const c = S.fight.hand[i], q = squad(S); if (!c) return S.party[0]; const v = h => power(S, h, c, q) + (h === 'abacus' && QS[c.q].kind === 'num' ? .25 : 0) + (h === 'audit' && QS[c.q].seg ? .15 : 0) + (h === 'courier' && !S.fight.tn.cou && G.paper(QS[c.q]) ? .2 : 0) + (h === 'stoker' && CARDS[c.c].slip === 'atk' ? .2 : 0) + (h === 'scale' && intent(S).was ? .08 : 0) + (h === 'rookie' && growth(S, q.kits.rookie) < .45 ? .05 : 0); return S.party.slice().sort((a, b) => v(b) - v(a))[0]; }
  const critMul = (S, h, q = squad(S)) => (h === 'audit' ? 2.2 : 1.5) + q.kits[h].crit + (rel(S, 'seal') ? .5 : 0) + (h === 'audit' ? S.fight.critUp : 0);
  const TUNE = {hp:+(globalThis.T_HP || 1.25), atk:+(globalThis.T_ATK || 1.7)};
  const hurtFoe = (F, n, pierce) => { const b = pierce ? 0 : Math.min(F.eblock, n); F.eblock -= b; F.ehp = Math.max(0, F.ehp - (n - b)); return n - b; };
  const heal = (S, n) => { const h = Math.min(n, S.maxhp - S.hp); S.hp += h; return h; };
  const deckHas = (F, fn) => [...F.draw, ...F.discard, ...F.hand].some(fn);
  function addCurse(S, c, from){ const F = S.fight; if (deckHas(F, x => x.curse && x.c === c)) return false; F.draw.push({c, curse:1, from}); S.stats.cursed++; return true; }
  const charge = (S, h, n, q) => { const F = S.fight; F.ch[h] = Math.min(q.kits[h].need, (F.ch[h] || 0) + n); };

  /* 카드 한 장 쓰기. res: {ok, crit, half, typed, safe} */
  function play(S, i, h, res){
    const F = S.fight, c = F.hand[i], d = CARDS[c.c], ev = [], q = squad(S), k = q.kits[h], has = s => k.sk.includes(s), id = c.q, was = prog[id], old = again(id), spec = matches(S, h, c);
    const pw = power(S, h, c, q), team = s => S.party.some(x => q.kits[x].sk.includes(s)), T = t => k.tr.includes(t), duo = x => q.combo.includes(x), paid = cost(S, c), free = F.free;
    if (res.ok && res.sure) res = {...res, crit:1};
    F.energy -= paid; if (!c.curse){ F.tn.paid = 1; F.tn.cards = (F.tn.cards || 0) + 1; F.free = 0; }
    F.hand.splice(i, 1); S.recent.push(id); if (S.recent.length > 14) S.recent.shift();
    const day = dayKey(), same = was?.last === 'right' && was.day === day, fresh = !was?.right;
    const p = prog[id] = {right:0, wrong:0, ...was}; p[res.ok ? 'right' : 'wrong']++; p.last = res.ok ? 'right' : 'wrong'; p.day = day;
    S.stats.n++; const before = S.streak;
    if (res.ok){ S.streak++; S.stats.right++; S.stats.best = Math.max(S.stats.best, S.streak); } else { S.streak = 0; if (!S.stats.wrong.includes(id)) S.stats.wrong.push(id); }
    const info = G.onAnswer(id, res, {h, spec, again:old, fresh, streak:S.streak});
    if (info.star) ev.push({t:'star', c:c.c, n:info.star});
    if (res.ok) S.stats.xp += (same ? 2 : old ? 12 : fresh ? 10 : 7) * (1 + q.xp / 100);
    F.used[h] = (F.used[h] || 0) + 1;
    if (res.ok) for (const x of S.party) charge(S, x, x === h ? 2 : 1, q);
    if (res.ok) learned(S, h, c, ev, {k, has, T, duo, q, spec, old, fresh, res});
    if (res.ok && k.leech){ const n = heal(S, 1); if (n) ev.push({t:'heal', n}); }
    if (res.ok && rel(S, 'ribbon') && S.streak % 3 === 0){ F.energy++; ev.push({t:'energy', n:1}); }
    if (res.ok && old && h === 'collect'){ const n = heal(S, has('col3b') ? 7 : 4); ev.push({t:'heal', n}); }
    if (res.ok && (old || c.curse) && team('col3a')){ S.coin += 8; ev.push({t:'coin', n:8}); }
    if (c.curse){
      if (res.ok){ const di = S.deck.findIndex(x => x.curse && x.c === c.c); if (di >= 0) S.deck.splice(di, 1); S.stats.cleared++; M.st.lift++; G.bump('lift'); ev.push({t:'lift', heal:heal(S, 4)});
        const n = (rel(S, 'shredder') ? 14 : 0) + (S.party.includes('collect') && q.kits.collect.legend ? 15 : 0); if (n) ev.push({t:'hit', n:hurtFoe(F, n), side:1}); }
      else { F.discard.push(strip(c)); ev.push({t:'stay'}); }
      return rage(S, ev);
    }
    if (!res.ok){
      if (F.saves){ F.saves--; const n = strip(c); F.hand.push({...n, q:nextQ(S, n, [id])}); F.energy += paid; F.free = free; ev.push({t:'fizzle'}, {t:'block0'}); return ev; }
      F.discard.push(strip(c)); ev.push({t:'fizzle'});
      if (S.party.includes('collect') && q.kits.collect.sk.includes('col7b')) F.rush = 1;
      if (h === 'rookie' && has('roo3b')) charge(S, h, 2, q);
      if (T('careful')){ F.block += 2; ev.push({t:'block', n:2}); }
      if (T('refund') && !F.once.refund){ F.once.refund = 1; F.energy++; ev.push({t:'energy', n:1}); }
      if (res.safe) ev.push({t:'safe'}); else if (F.shield){ F.shield = 0; ev.push({t:'saved'}); } else if (addCurse(S, c.c, id)) ev.push({t:'curse', c:c.c});
      return ev;
    }
    F.discard.push(strip(c));
    let m = pw * (1 + (c.up ? .3 : 0)) * (1 + .1 * (q.stars[c.c] || 0)) * (res.half ? (h === 'abacus' && has('aba7b') ? .85 : .6) : 1);
    if (res.crit) m *= critMul(S, h, q); else if (res.miss && h === 'audit' && has('aud7b')) m *= 1.4;
    if (F.rush){ m *= 1.4; F.rush = 0; } if (res.typed && T('handy')) m *= 1.45;
    if (d.cost > 1){ cnt(S, 'heavy'); M.st.heavy++; } if (d.slip === 'def') M.st.defs++;
    if (res.crit){ S.stats.crit++; if (has('aud7a')) F.critUp += .15; }
    if (res.typed) S.stats.typed++;
    const atk = !!d.dmg || !!c.fix; let am = m;
    if (atk && F.next){ am *= F.next; F.next = 0; }
    if (atk && h === 'pen'){ if (k.legend && !F.once.pen){ F.once.pen = 1; am *= 2; } if (has('pen7b') && F.ehp <= F.emax * .4) am *= 1.5; }
    const run = (x, ax, echo) => {
      const v = n => Math.max(1, Math.round(n * x));
      if (atk){
        let b = (d.dmg || 0) + (c.fix ? 6 : 0) + k.flat + (h === 'pen' ? Math.min(has('pen3a') ? 9 : 5, before) : h === 'rookie' && duo('mentor') ? Math.min(5, before) : 0);
        if (F.red && !echo){ b += F.red; F.red = 0; }
        if (d.over && F.ehp > F.emax / 2) b += d.over; if (d.finish && F.ehp <= F.emax / 2) b += d.finish; if (d.grudge && deckHas(F, y => y.curse)) b += d.grudge;
        if (rel(S, 'clip') && !F.once.clip){ F.once.clip = 1; b += 8; }
        for (let t = 0; t < (d.times || 1); t++){ const n = Math.max(1, Math.round(b * ax)), dealt = hurtFoe(F, n, d.pierce); ev.push({t:'hit', n:dealt, raw:n, crit:!!res.crit && !echo, echo}); if (S.party.includes('foreman')) F.psi += dealt * (q.kits.foreman.sk.includes('for3b') ? .6 : .4) * (q.kits.foreman.legend ? 2 : 1); }
      }
      if (d.block){ F.block += v(d.block); ev.push({t:'block', n:v(d.block)}); }
      if (d.burn){ F.burn += v(d.burn); ev.push({t:'burn', n:v(d.burn)}); }
      if (d.cut){ F.cut += v(d.cut); ev.push({t:'cut', n:v(d.cut)}); }
      if (d.heal) ev.push({t:'heal', n:heal(S, v(d.heal))});
    };
    run(m, am); const top = ev.filter(x => x.t === 'hit' && !x.side).reduce((a, x) => a + x.n, 0);
    if (top > (S.stats.top || 0)) S.stats.top = top;
    if (d.energy) F.energy += d.energy; if (d.draw) drawCards(S, d.draw); if (d.charge){ for (const x of S.party) charge(S, x, d.charge, q); }
    if (h === 'pen' && atk && has('pen3b')){ F.burn += 2; ev.push({t:'burn', n:2}); }
    if (h === 'stoker' && atk){ const n = has('sto3a') ? 4 : 2; F.burn += n; ev.push({t:'burn', n}); }
    if (res.typed && duo('costing')) F.psi += 6;
    if (h === 'abacus' && res.typed){
      const e = has('aba3b') ? .8 : .5; ev.push({t:'echo'}); run(m * e, am * e, 1); if (has('aba7a')) F.aba += .1; if (k.legend) drawCards(S, 1);
      if (has('aba3a') && !F.tn.aba){ F.tn.aba = 1; F.energy++; ev.push({t:'energy', n:1}); }
    }
    if (res.crit){
      if (duo('redpen')) F.red = 4; if (duo('strict')) weaken(S, .1, q, ev);
      if (h === 'audit'){ if (has('aud3a')){ F.cut += 4; ev.push({t:'cut', n:4}); } if (has('aud3b') && !F.tn.aud){ F.tn.aud = 1; for (const x of S.party) charge(S, x, 1, q); } if (k.legend && !F.tn.audE){ F.tn.audE = 1; F.energy++; ev.push({t:'energy', n:1}); } }
      if (rel(S, 'stamp')) ev.push({t:'heal', n:heal(S, 2)});
    }
    if (res.typed && rel(S, 'calc')){ F.block += 6; ev.push({t:'block', n:6}); }
    return rage(S, ev);
  }
  // 맞힌 순간의 특기·특성·조합 효과. 저주 카드를 풀 때도 적용
  function learned(S, h, c, ev, {k, has, T, duo, q, spec, old, fresh, res}){
    const F = S.fight, block = n => { F.block += n; ev.push({t:'block', n}); }, drawn = n => { if (drawCards(S, n)) ev.push({t:'draw', n}); };
    F.tn.right = (F.tn.right || 0) + 1; S.stats.by = S.stats.by || {}; S.stats.by[h] = (S.stats.by[h] || 0) + 1; if (spec) cnt(S, 'spec'); if (old) cnt(S, 'redo'); if (fresh) cnt(S, 'fresh');
    if (h === 'courier' && spec){ if (!F.tn.cou){ F.tn.cou = 1; drawn(has('cou3a') ? 2 : 1); } if (has('cou3b')) block(3); }
    if (h === 'rookie'){ S.grow = (S.grow || 0) + (has('roo3a') ? .045 : .03); if (spec && has('roo7b')) ev.push({t:'heal', n:heal(S, 2)}); }
    if (h === 'collect' && has('col7a') && S.hp <= S.maxhp / 2) ev.push({t:'heal', n:heal(S, 10)});
    if (h === 'scale') weaken(S, has('sca3a') ? .12 : .08, q, ev);
    if (S.party.includes('courier') && q.kits.courier.sk.includes('cou7b') && F.tn.right === 3){ F.energy++; ev.push({t:'energy', n:1}); }
    if (T('steady') && !c.curse && CARDS[c.c].slip === 'atk') block(2); if (T('curious') && fresh){ S.coin += 5; ev.push({t:'coin', n:5}); }
    if (T('helper') && !F.tn.help){ F.tn.help = 1; for (const x of S.party) if (x !== h) charge(S, x, 1, q); }
    if (duo('balance') && CARDS[c.c].slip === 'def'){ block(2); charge(S, 'scale', 1, q); }
    if ((old || c.curse) && duo('ash') && !F.tn.ash){ F.tn.ash = 1; F.burn += 2; ev.push({t:'burn', n:2}); } if (old && duo('notebook') && !F.tn.note){ F.tn.note = 1; for (const x of S.party) charge(S, x, 1, q); }
  }
  function weaken(S, n, q, ev){ const F = S.fight, top = q.kits.scale?.sk.includes('sca3a') ? .6 : .4, was = F.weak || 0; F.weak = Math.min(top, was + n); if (F.weak > was) ev.push({t:'weak', n:Math.round(F.weak * 100)}); }
  const burnHit = (S, n, q) => Math.round(n * (q.kits.stoker?.legend ? 1.4 : 1));
  function rage(S, ev){ const F = S.fight, f = FOES[F.id]; if (f.boss && !F.rage && F.ehp && F.ehp <= F.emax / 2){ F.rage = 1; F.str += 3; F.eblock += 8; ev.push({t:'rage', text:f.rage}); } return ev; }

  /* 인물 기술. 문제를 맞혀 채운 충전으로만 씀 */
  const ready = (S, h) => S.fight.ch[h] >= squad(S).kits[h].need;
  function skill(S, h){
    if (!ready(S, h)) return null; const F = S.fight, ev = [], q = squad(S), k = q.kits[h], has = s => k.sk.includes(s), blow = n => { ev.push({t:'hit', n:hurtFoe(F, n), side:1, burst:1}); rage(S, ev); }; F.ch[h] = 0; G.bump('skill'); M.st.skill++; cnt(S, 'skill');
    if (h === 'pen'){ F.next = has('pen5b') ? 4 : 2.5; if (has('pen5a')) drawCards(S, 1); ev.push({t:'buff', text:`다음 공격 위력 ${F.next}배`}); }
    if (h === 'abacus'){ drawCards(S, has('aba5a') ? 2 : 1); const n = has('aba5b') ? 2 : 1; F.energy += n; ev.push({t:'energy', n}); }
    if (h === 'shield'){ const n = has('shi5a') ? 13 : 8; F.block += n; ev.push({t:'block', n}); if (has('shi5b')) ev.push({t:'heal', n:heal(S, 6)}); }
    if (h === 'audit'){ F.hint = {n:2, safe:has('aud5b') ? 1 : 0, sure:has('aud5a') ? 1 : 0}; ev.push({t:'buff', text:'다음 문제에 돋보기'}); if (has('aud5b')){ F.block += 5; ev.push({t:'block', n:5}); } }
    if (h === 'collect'){ const n = dropCurse(F, has('col5a')); ev.push({t:'lift', heal:heal(S, 5), n}); if (has('col5a')){ F.block += 15; ev.push({t:'block', n:15}); } if (has('col5b')){ F.eblock = 0; F.cut += 4; ev.push({t:'cut', n:4}); } }
    if (h === 'foreman'){ const n = Math.round(F.psi * (has('for5a') ? 1.5 : 1)); F.psi = has('for7b') ? F.psi * .25 : 0; ev.push({t:'hit', n:hurtFoe(F, n), side:1, burst:1}); const b = Math.round(has('for5b') ? n : n / 2); if (b){ F.block += b; ev.push({t:'block', n:b}); } rage(S, ev); }
    if (h === 'courier'){ const n = has('cou5a') ? 1 : 0; F.free = 1; ev.push({t:'buff', text:'다음 카드 기력 0'}); if (n){ drawCards(S, n); ev.push({t:'draw', n}); } if (has('cou5b')) ev.push({t:'heal', n:heal(S, 7)}); if (q.combo.includes('insured')){ F.block += 5; ev.push({t:'block', n:5}); } }
    if (h === 'rookie'){ const n = has('roo5a') ? 1.2 : .3; F.tn.share = n; F.energy++; ev.push({t:'energy', n:1}, {t:'buff', text:`이번 턴 위력 ${n * 100}% 증가`}); if (has('roo5b')) drawCards(S, 1); }
    if (h === 'stoker'){ const n = has('sto5a') ? 8 : 3; F.burn += n; ev.push({t:'burn', n}); if (has('sto5b')) ev.push({t:'heal', n:heal(S, 6)}); blow(burnHit(S, F.burn * 1.5, q)); }
    if (h === 'scale'){ if (has('sca5b')){ F.block += 8; ev.push({t:'block', n:8}); } if (k.legend) F.ch.scale = 2; blow(Math.round(F.block * (has('sca5a') ? 1.5 : 1))); }
    return ev;
  }
  function dropCurse(F, all){ let n = 0; for (const p of ['hand','draw','discard']) F[p] = F[p].filter(c => !(c.curse && (all || !n) && ++n)); return n; }
  function useItem(S, i){
    const id = S.items[i], F = S.fight; if (!id || (!F && !['vita','lunch'].includes(id))) return null; S.items.splice(i, 1); const ev = [];
    if (id === 'coffee'){ F.energy += 2; ev.push({t:'energy', n:2}); } if (id === 'postit'){ F.hint = {n:2, safe:0}; ev.push({t:'buff', text:'다음 문제에 포스트잇'}); }
    if (id === 'envelope'){ F.block += 12; ev.push({t:'block', n:12}); } if (id === 'vita') ev.push({t:'heal', n:heal(S, 12)}); if (id === 'lunch') ev.push({t:'heal', n:heal(S, 24)});
    if (id === 'tape') ev.push({t:'lift', heal:0, n:dropCurse(F, 1)}); if (id === 'slip'){ drawCards(S, 3); ev.push({t:'buff', text:'카드 3장'}); }
    return ev;
  }
  const takeHint = S => { const h = S.fight?.hint; if (h) S.fight.hint = null; return h || null; };

  function intent(S){
    const F = S.fight, f = FOES[F.id], mv = f.moves[F.move % f.moves.length], q = squad(S), less = F.cut + q.calm + (S.hp <= S.maxhp / 2 ? q.last : 0) + (F.burn && q.kits.stoker?.sk.includes('sto3b') ? 3 : 0);
    return {...mv, atk:mv.atk ? Math.max(0, Math.round((Math.round(mv.atk * F.pow) + F.str) * (1 - (F.weak || 0))) - less) : 0, guard:mv.guard ? Math.round(mv.guard * F.pow) : 0, was:!!mv.atk, skip:rel(S, 'clock') && F.turn === 1};
  }
  function endTurn(S){
    const F = S.fight, ev = [], q = squad(S), n = F.hand.filter(c => c.curse).length;
    const hurt = x => { S.hp = Math.max(0, S.hp - x); };
    if (n){ const x = Math.max(0, 2 * n - q.curse); hurt(x); ev.push({t:'cursehit', n:x}); }
    F.hand.forEach(c => F.discard.push(strip(c))); F.hand = [];
    if (F.burn){ const b = burnHit(S, F.burn, q); F.ehp = Math.max(0, F.ehp - b); ev.push({t:'burnhit', n:b}); if (q.combo.includes('boiler')) F.psi += b * .3; F.burn += q.kits.stoker?.sk.includes('sto7a') ? 1 : -1; }
    rage(S, ev); if (!F.ehp || !S.hp) return ev;
    const mv = intent(S); if (mv.skip){ ev.push({t:'skip'}); F.eblock = 0; beginTurn(S); return ev; }
    F.eblock = 0;
    if (mv.was){
      const total = mv.atk * (mv.times || 1), b = Math.min(F.block, total); F.block -= b; hurt(total - b); ev.push({t:'foe', n:total - b, blocked:b}); F.cut = 0; F.weak = 0;
      if (total && b === total){ cnt(S, 'wall'); M.st.wall++; }
      if (b && q.kits.scale?.sk.includes('sca7a')){ const n = hurtFoe(F, Math.round(b * .3)); if (n) ev.push({t:'counter', n}); rage(S, ev); }
      if (total && b === total && S.party.includes('shield') && q.kits.shield.sk.includes('shi3b')){ F.burn += 4; ev.push({t:'burn', n:4}); }
    }
    if (mv.guard) F.eblock += mv.guard; if (mv.grow){ F.str += mv.grow; ev.push({t:'grow', n:mv.grow}); }
    if (mv.tire){ F.tired = mv.tire; ev.push({t:'tire'}); } if (mv.jam){ F.jam = mv.jam; ev.push({t:'jam'}); }
    if (mv.curse){ const w = wrongs().map(i => QS[i].card), l = shuffle(S.deck.map(x => x.c)), c = [...w.filter(x => l.includes(x)), ...l].find(x => !deckHas(F, y => y.curse && y.c === x)); if (c && addCurse(S, c)) ev.push({t:'curse', c}); }
    if (F.turn >= 7){ F.str += 2; ev.push({t:'late'}); }
    F.move++; if (S.hp && F.ehp) beginTurn(S); return ev;
  }
  /* 전투가 끝났으면 다음 단계로. 'win' | 'clear' | 'lose' | null */
  function settle(S){
    if (S.phase !== 'battle') return null; const F = S.fight;
    if (F.ehp <= 0){
      const q = squad(S), big = F.kind === 'boss' ? 2 : F.kind === 'elite' ? 1 : 0, d = DIFF[S.diff]; S.stats.wins++; M.st.win++; G.bump('win'); if (big) G.bump('big'); M.foes[F.id] = (M.foes[F.id] || 0) + 1;
      const o = {foe:F.id, kind:F.kind, coin:Math.round((14 + row(S) * 2 + big * 14 + rnd() * 8) * (1 + (q.coin + (rel(S, 'safe') ? 30 : 0)) / 100)), ink:Math.round([5,14,60][big] * d.ink * (F.kind === 'ghost' ? 2 : 1)), heal:heal(S, 6 + q.bed + q.nurse + (rel(S, 'mug') ? 5 : 0)), ups:[], gear:null, note:null, relics:null, cards:[]};
      if (F.turn <= 4) cnt(S, 'fast'); if (big === 1) cnt(S, 'elite'); if (big === 2 && S.hp >= S.maxhp / 2) cnt(S, 'sound'); if (S.party.some(h => HEROES[h].need)) M.st.newbie++; if (big === 2 && q.combo.length) M.st.combo++;
      if (q.kits.stoker?.sk.includes('sto7b')) S.emb = Math.min(8, Math.floor(F.burn / 2));
      S.coin += o.coin; pay(S, o.ink); xpOut(S, o); checkGoals(S, o);
      if (big || chance(F.kind === 'ghost' ? .5 : .3)) o.gear = give(S, big + S.diff + (big === 2 ? 1 : 0));
      if (!big && chance(.35)) o.item = gain(S, pick(Object.keys(SUPPLY).filter(k => SUPPLY[k].g < 2)));
      if (big === 2){ S.fight = null; S.phase = 'clear'; M.st['b' + S.stage] = (M.st['b' + S.stage] || 0) + 1; M.unlocked = Math.max(M.unlocked, Math.min(2, S.stage + 1)); M.diffs[S.stage] = Math.max(M.diffs[S.stage], Math.min(2, S.diff + 1)); if (S.diff === 1) M.st.hard = 1; if (S.diff === 2) M.st.hell = 1; o.note = G.addNote(); const left = Math.round(S.coin * .3); o.left = left; pay(S, left); back(S); S.offer = o; return 'clear'; }
      if (big === 1){ o.relics = relicPick(S, 2, 1); if (chance(.6)) o.note = G.addNote(); }
      o.cards = cardPick(S, 3 + (rel(S, 'key') ? 1 : 0), big); S.fight = null; S.phase = 'reward'; S.offer = o; return 'win';
    }
    if (S.hp <= 0){ S.phase = 'lose'; S.lostTo = F.id; S.fight = null; const o = {ups:[]}; xpOut(S, o); checkGoals(S, o); back(S); S.offer = o; return 'lose'; }
    return null;
  }
  const pay = (S, n) => { M.ink += n; S.stats.ink += n; };
  const back = S => { for (const i of S.items) M.supply[i] = (M.supply[i] || 0) + 1; S.items = []; };   // 남은 소모품은 다음 판으로
  function xpOut(S, o){ const x = Math.round(S.stats.xp - (S.stats.paid || 0)); S.stats.paid = S.stats.xp; o.xp = x; for (const h of S.party){ const n = G.addXp(h, x); if (n) o.ups.push(h); } }
  function give(S, luck){ const it = G.addGear(luck); S.stats.gear.push(it.u); return it.u; }
  function gain(S, id){ if (S.items.length >= squad(S).slots){ M.supply[id] = (M.supply[id] || 0) + 1; return id; } S.items.push(id); return id; }
  const byG = (S, w, l) => { const s = l.map(x => w[x.g]); let r = rnd() * s.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= s[i]) < 0) return l[i]; return l[0]; };
  function relicPick(S, n, luck = 0){ let l = Object.keys(RELICS).filter(r => !S.relics.includes(r)).map(id => ({id, g:RELICS[id].g})), o = []; const w = luck ? [22,34,26,13,5] : [40,34,18,7,1]; while (o.length < n && l.length){ const x = byG(S, w, l); o.push(x.id); l = l.filter(y => y !== x); } return o; }
  function takeRelic(S, r){ S.relics.push(r); if (!M.relics.includes(r)) M.relics.push(r); }
  function cardPick(S, n, luck = 0){
    let l = Object.keys(CARDS).filter(c => CARDS[c].st <= S.stage && byCard[c] && S.deck.filter(x => x.c === c).length < 2).map(c => ({c, g:CARDS[c].g})), o = []; const w = luck ? [20,32,28,15,8] : [40,32,18,8,3];
    const mine = l.filter(x => CARDS[x.c].st === S.stage && !S.deck.some(y => y.c === x.c));
    while (o.length < n && l.length){ const src = o.length < 2 && mine.some(x => !o.includes(x.c)) ? mine.filter(x => !o.includes(x.c)) : l, x = byG(S, w, src); o.push(x.c); l = l.filter(y => y.c !== x.c); } return o;
  }
  const addCard = (S, c) => S.deck.push({c, up:0});

  /* 보상·상점·휴식·사건 */
  function reward(S, a, v){ const o = S.offer; if (a === 'card' && o.cards.includes(v)){ addCard(S, v); o.cards = []; } if (a === 'skip' && o.cards.length){ S.coin += 15; o.cards = []; } if (a === 'relic' && o.relics?.includes(v)){ takeRelic(S, v); o.relics = null; } }
  function stock(S){
    const cp = [32,46,66,92,130], rp = [60,84,115,150,200], off = pick([0,1,2]);
    S.offer = {l:[...cardPick(S, 3, 1).map(c => ({k:'card', v:c, p:cp[CARDS[c].g]})), ...relicPick(S, 2, 1).map(r => ({k:'relic', v:r, p:rp[RELICS[r].g]})), ...shuffle(Object.keys(SUPPLY)).slice(0, 2).map(i => ({k:'item', v:i, p:SUPPLY[i].price}))], cut:45, heal:28};
    const s = S.offer.l[off]; s.p = Math.round(s.p * .6); s.sale = 1;
  }
  function buy(S, i){ const x = S.offer.l[i]; if (!x || x.sold || S.coin < x.p) return false; if (x.k === 'item' && S.items.length >= squad(S).slots) return false; S.coin -= x.p; x.sold = 1; x.k === 'card' ? addCard(S, x.v) : x.k === 'relic' ? takeRelic(S, x.v) : S.items.push(x.v); return true; }
  function service(S, a, i){ const o = S.offer; if (a === 'heal' && !o.healed && S.coin >= o.heal){ S.coin -= o.heal; o.healed = 1; return heal(S, 18); } if (a === 'cut' && !o.cutDone && S.coin >= o.cut && S.deck.length > 5){ S.coin -= o.cut; o.cutDone = 1; S.deck.splice(i, 1); return 1; } return 0; }
  function rest(S, a, i){ if (S.offer.done) return 0; let r = 1; if (a === 'heal') r = heal(S, Math.round(S.maxhp * .4)); if (a === 'up'){ if (!S.deck[i] || S.deck[i].up) return 0; S.deck[i].up = 1; } if (a === 'cut'){ if (S.deck.length <= 5) return 0; S.deck.splice(i, 1); } S.offer.done = 1; return r; }
  function eventDo(S, a, i){
    const hurt = n => { const d = Math.min(n, S.hp - 1); S.hp -= d; return `체력 ${d} 감소`; }, gear = l => { const u = give(S, l), it = G.find(u); return `${GRADE[it.g]} 장비 획득: ${G.gearName(it)}`; };
    const relic = () => { const r = relicPick(S, 1, 1)[0]; if (!r){ S.coin += 40; return '잔돈 40 획득'; } takeRelic(S, r); return `유물 획득: ${RELICS[r].name}`; }, cur = () => { const c = pick(S.deck).c; S.deck.push({c, curse:1}); return `저주 카드 추가: ${CARDS[c].name}`; };
    const note = () => { const n = G.addNote(); S.event.note = n; return n < 0 ? '새 쪽지가 없어 잉크 15 획득' : '쪽지 1장 획득'; };
    const m = {none:() => '아무 일도 일어나지 않았다', heal4:() => `체력 ${heal(S, 4)} 회복`, heal6:() => `체력 ${heal(S, 6)} 회복`, heal12:() => `체력 ${heal(S, 12)} 회복`, coin35:() => { S.coin += 35; return '잔돈 35 획득'; }, coin60:() => { S.coin += 60; return '잔돈 60 획득'; }, halfcoin:() => { const n = Math.ceil(S.coin / 2); S.coin -= n; return `잔돈 ${n} 잃음`; },
      hurt8:() => hurt(8), gear:() => gear(2), relic, curse:cur, note, copy:() => { const c = pick(S.deck.filter(x => !x.curse)); S.deck.push({...c}); return `${CARDS[c.c].name} 복제, ${hurt(5)}`; }, remove:() => { const c = S.deck.splice(i, 1)[0]; return `${CARDS[c.c].name} 제거`; },
      supply:() => { const k = pick(Object.keys(SUPPLY)); gain(S, k); return `소모품 획득: ${SUPPLY[k].name}`; }, jump:() => `${hurt(7)}, ${gear(1)}`, up:() => { const l = S.deck.filter(x => !x.up && !x.curse); if (!l.length) return '강화할 카드가 없었다'; const c = pick(l); c.up = 1; return `${CARDS[c.c].name} 강화`; },
      deal:() => { S.maxhp -= 5; S.lostMax = (S.lostMax || 0) + 5; S.hp = Math.min(S.hp, S.maxhp); return `최대 체력 5 감소, ${relic()}`; }, buyrelic:() => { S.coin -= 40; return `잔돈 40 지불, ${relic()}`; }, mirror:() => `${note()}, ${cur()}`};
    S.event.stage = 'done'; S.event.out = m[a](); return S.event.out;
  }
  // 사건 문제: 이 구역에서 약한 문항
  function eventQ(S){ const w = Object.keys(CARDS).filter(c => CARDS[c].st === S.stage && byCard[c]); return nextQ(S, {c:pick(w)}); }
  function eventAnswer(S, id, res){
    const was = prog[id], old = again(id), day = dayKey(), p = prog[id] = {right:0, wrong:0, ...was}; p[res.ok ? 'right' : 'wrong']++; p.last = res.ok ? 'right' : 'wrong'; p.day = day; S.recent.push(id); S.stats.n++; if (res.ok) S.stats.right++; else if (!S.stats.wrong.includes(id)) S.stats.wrong.push(id);
    G.onAnswer(id, res, {again:old, fresh:!was?.right}); if (res.ok) S.stats.xp += 10; const o = EVENTS[S.event.id].opts[S.event.opt]; return eventDo(S, res.ok ? o.ok : o.no);
  }
  return {newRun, reach, enter, leave, startFight, play, skill, ready, useItem, takeHint, endTurn, intent, canPlay, cost, settle, shuffle, best, power, tired, matches, again, critMul, squad, wrongs, reward, buy, service, rest, eventDo, eventQ, eventAnswer, takeRelic, drawCards, row, goalView, goalInk, growth};
}
if (typeof module !== 'undefined') module.exports = {makeEngine, HAND, ENERGY, ROWS};
