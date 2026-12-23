// 전투 무대: 인물 배치와 타격 연출. 규칙(engine.js)은 건드리지 않음.
const SPR = {
  pen:{idle:[451,499], act:[730,394]}, shield:{idle:[331,515], act:[605,460]}, abacus:{idle:[316,512], act:[599,587]},
  letter:{idle:[464,500], act:[746,506]}, box:{idle:[480,510], act:[636,495]}, ball:{idle:[692,488], act:[727,517]}
};
const HERO = {pen:'펜잡이', shield:'방패지기', abacus:'셈술사'};
// 카드마다 나서는 사람과 타격 종류
const ACT = {
  geunro:['pen','slash'], sigi:['pen','pierce'], yangdo:['pen','cross'], jeopdae:['shield','seal'],
  sanggak:['abacus','fire'], geumyung:['abacus','coins'], gigan:['shield'], gongje:['shield'], buga:['shield'], gwase:['abacus']
};
const Scene = (() => {
  const POS = {abacus:.115, pen:.27, shield:.455, foe:.79}, FS = {letter:1.14, box:1.16, ball:1.2};
  const el = {}, zz = ms => new Promise(r => setTimeout(r, ms));
  let st, W = 0, H = 0, U = .3, foeId = '';
  const pic = (n, k) => `<img class="${k}" src="img/${n}-${k}.webp" width="${SPR[n][k][0]}" height="${SPR[n][k][1]}" alt="" draggable="false">`;
  const actor = (n, key) => { const d = document.createElement('div'); d.className = 'actor ' + (key === 'foe' ? 'enemy' : 'hero'); d.dataset.k = key; d.innerHTML = `<i class="shade"></i><div class="bob">${n ? pic(n, 'idle') + pic(n, 'act') : ''}</div>`; return d; };

  function mount(stage){
    st = stage;
    for (const k of ['abacus','pen','shield']){ el[k] = actor(k, k); st.querySelector('#scene').append(el[k]); }
    el.foe = actor('', 'foe'); st.querySelector('#scene').append(el.foe);
    FX.mount(st.querySelector('canvas'));
  }
  function layout(){
    const r = st.getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; U = Math.min((H - 92) / 596, W * .47 / 512); FX.size();
    for (const k in el){
      const n = k === 'foe' ? foeId : k, s = U * (k === 'foe' ? FS[n] || 1 : 1); if (!n) continue;
      el[k].style.left = POS[k] * W + 'px';
      for (const p of ['idle','act']){ const i = el[k].querySelector('.' + p); i.style.width = SPR[n][p][0] * s + 'px'; i.style.height = SPR[n][p][1] * s + 'px'; i.style.marginLeft = -SPR[n][p][0] * s / 2 + 'px'; }
      el[k].querySelector('.shade').style.width = SPR[n].idle[0] * s * .9 + 'px';
    }
  }
  function foe(id){
    if (foeId !== id){ foeId = id; el.foe.querySelector('.bob').innerHTML = pic(id, 'idle') + pic(id, 'act'); }
    el.foe.classList.remove('dead'); layout();
  }
  const half = (k, p) => SPR[k === 'foe' ? foeId : k][p][0] * U * (k === 'foe' ? FS[foeId] : 1) / 2;
  const pose = (k, p) => el[k].classList.toggle('acting', p === 'act');
  function go(k, x, s, ms, ease = 'cubic-bezier(.16,1,.3,1)'){ const e = el[k]; e.style.transition = ms ? `transform ${ms}ms ${ease}` : 'none'; e.style.transform = x === null ? '' : `translateX(${x - POS[k] * W}px) scale(${s})`; if (!ms) void e.offsetWidth; }
  function mid(k, up = .5){ const e = el[k].querySelector(el[k].classList.contains('acting') ? '.act' : '.idle').getBoundingClientRect(), r = st.getBoundingClientRect(); return {x:e.left - r.left + e.width / 2, y:e.top - r.top + e.height * up}; }
  function replay(e, c, ms){ e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), ms); }
  function shake(big){ replay(st.querySelector('#scene'), big ? 'quake' : 'jolt', big ? 520 : 320); }
  function cine(ks, name){ st.classList.add('cine'); for (const k in el) el[k].classList.toggle('off', !ks.includes(k)); st.querySelector('#skill').textContent = name || ''; }
  async function release(){
    st.classList.remove('cine');
    for (const k in el){ el[k].classList.remove('off'); pose(k, 'idle'); go(k, null, 1, 260); }
    await zz(200);
  }

  // 우리 편 공격
  async function strike(who, kind, o, impact){
    const s = Math.min(o.crit ? 1.56 : 1.38, (H - 40) / (U * 512)), fx = W * .72, cx = Math.max(W * .2, fx - half(who, 'act') * s * .92);
    cine([who, 'foe'], o.name); pose(who, 'act');
    go(who, cx - W * .3, s * .86, 0); go(who, cx, s, 130, 'cubic-bezier(.6,0,1,.7)'); go('foe', fx, s * .9, 130);
    el[who].style.zIndex = 6; await zz(135);
    const p = mid('foe', .48); p.x -= half('foe', 'idle') * .2;
    FX.hit(kind, p, o); replay(el.foe.querySelector('.bob'), o.crit ? 'struck2' : 'struck', 520); shake(o.crit); impact(p);
    await zz(o.crit ? 240 : 150);
    go(who, cx + W * .035, s * 1.02, 700); go('foe', fx + W * .05, s * .92, 700);
    await zz(o.crit ? 820 : 560);
    el[who].style.zIndex = ''; await release();
  }
  // 방어·보조
  async function support(who, o, impact){
    cine([who, 'pen', 'shield', 'abacus'], o.name); pose(who, 'act'); go(who, who === 'shield' ? W * .5 : W * .36, 1.16, 170);
    await zz(150);
    const x = W * .33, y = H * .62, r = Math.min(H * .36, W * .3);
    if (who === 'shield'){ FX.ward(x + W * .12, y, r, '#8fc7e8'); FX.ring(x + W * .12, H * .88, r * 1.5, '#8fc7e8', {flat:.28}); FX.sparks(x + W * .12, y, 14, '#cfeaff', .7); if (!FX.calm()) shake(false); }
    else { FX.clock(x, y - 6, r, '#e8b23c'); FX.motes(x, H * .85, W * .2, 22, '#ffcf6a'); }
    if (o.heal) FX.motes(W * .28, H * .88, W * .24, 34, '#8fe0a4');
    impact(); await zz(640); await release();
  }
  // 적 공격. hits = [{n, blocked}]
  async function foeHit(name, times, taken, impact){
    const hx = W * .25, s = Math.min(1.3, (H - 46) / (U * 512 * FS[foeId])), cx = hx + half('foe', 'act') * s * .74;
    cine(['foe','shield'], name); pose('foe', 'act'); el.foe.style.zIndex = 6;
    go('foe', cx + W * .34, s * .9, 0); go('shield', hx, 1.2, 150); if (!taken) pose('shield', 'act');
    go('foe', cx, s, 160, 'cubic-bezier(.6,0,1,.7)'); await zz(165);
    for (let i = 0; i < times; i++){
      if (i){ go('foe', cx + W * .1, s, 110); await zz(120); go('foe', cx, s, 110, 'cubic-bezier(.6,0,1,.7)'); await zz(110); }
      const p = mid('shield', .42);
      if (taken){ for (let j = -1; j < 2; j++) FX.slash(p.x + j * 20, p.y + j * 6, 150, 2.2, '#b3171a', {delay:j * 34 + 34, thick:13, bend:.12}); FX.ink(p.x, p.y, 30, '#8d1410', 1.2, Math.PI, 2.4); FX.sparks(p.x, p.y, 10, '#ff9a7a'); replay(el.shield.querySelector('.bob'), 'struck', 520); st.classList.add('bled'); }
      else { FX.ward(p.x + 26, p.y, 82, '#8fc7e8', {life:480}); FX.sparks(p.x + 50, p.y, 28, '#dff2ff', 1.2, 0, 2.4); FX.burst(p.x + 54, p.y, 48, '#8fc7e8'); }
      FX.stop(70); shake(taken > 11); if (!i) impact(p);
      await zz(150);
    }
    await zz(430); st.classList.remove('bled'); el.foe.style.zIndex = ''; await release();
  }
  async function burn(impact){ const p = mid('foe', .6); FX.hit('fire', p, {weak:1}); replay(el.foe.querySelector('.bob'), 'struck', 520); impact(p); await zz(430); }
  async function fizzle(who, o){
    cine([who, 'pen', 'shield', 'abacus', 'foe'], o.name); pose(who, 'act'); go(who, POS[who] * W + W * .06, 1.12, 160); await zz(190);
    const p = mid(who, .4); FX.smoke(p.x + half(who, 'act') * .8, p.y, 26, 12, '#55505c'); FX.ink(p.x + half(who, 'act') * .8, p.y, 9, '#0d0b0a', .5);
    if (o.curse) FX.smoke(p.x, p.y, 60, 22, '#6d2b6b'); await zz(560); await release();
  }
  async function lift(ok){ const p = {x:W * .28, y:H * .7}; if (ok){ FX.motes(p.x, H * .9, W * .24, 40, '#d79be0'); FX.ring(p.x, H * .86, W * .32, '#d79be0', {flat:.28}); } else FX.smoke(p.x, p.y, W * .22, 26, '#6d2b6b'); await zz(520); }
  function growl(){ const p = mid('foe', .5); FX.ring(p.x, p.y, W * .4, '#c22b12', {w:22}); FX.flame(p.x, p.y + 60, half('foe', 'idle') * .7, 26, ['#c22b12', '#5a0f0a']); shake(false); }
  async function die(boss){
    const p = mid('foe', .5); el.foe.classList.add('dead'); FX.burst(p.x, p.y, W * .34, '#e9dfc8', {n:16}); FX.shreds(p.x, p.y, boss ? 46 : 34, 1.5, 90); FX.ink(p.x, p.y, 30, '#0d0b0a', 1.4); FX.stop(110); shake(true);
    if (boss) FX.hit('coins', p, {crit:1});
    await zz(boss ? 1250 : 900);
  }
  return {mount, layout, foe, strike, support, foeHit, burn, fizzle, lift, growl, die};
})();
