// 타격 이펙트. 전투 무대 위 캔버스 하나에 그리고, 움직이는 것이 없으면 멈춤.
const FX = (() => {
  const CALM = matchMedia('(prefers-reduced-motion:reduce)');
  const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
  const ease = t => 1 - Math.pow(1 - t, 4);
  let cv, g, W = 0, H = 0, items = [], raf = 0, last = 0, hold = 0;

  function mount(canvas){ cv = canvas; g = cv.getContext('2d'); size(); addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); }); }
  function size(){
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (!r.width) return;
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  }
  function clear(){ items = []; cancelAnimationFrame(raf); raf = 0; if (g) g.clearRect(0, 0, W, H); }
  function add(life, draw, delay = 0){ if (items.length > 340) return; items.push({t:-delay, life, draw}); if (!raf){ last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now){
    const real = Math.min(40, now - last); last = now;
    let dt = real; if (hold > 0){ hold -= real; dt = real * .04; }          // 타격 순간 멈칫
    g.clearRect(0, 0, W, H);
    items = items.filter(p => {
      p.t += dt; if (p.t < 0) return true;
      const k = p.t / p.life; if (k >= 1) return false;
      g.save(); p.draw(k, p.t / 1000); g.restore(); return true;
    });
    raf = items.length ? requestAnimationFrame(tick) : 0;
    if (!raf) g.clearRect(0, 0, W, H);
  }
  const stop = ms => { if (!CALM.matches) setTimeout(() => { hold = ms; }, 75); };   // 이펙트가 활짝 핀 순간에 멈춤

  /* 조각들 */
  // 붓으로 그은 초승달 베기: 먹선 위에 색, 색 위에 흰 심
  function slash(x, y, len, ang, col, o = {}){
    const thick = o.thick || len * .13, bend = o.bend ?? .32;
    add(o.life || 420, k => {
      const head = ease(Math.min(1, k * 3.2)), tail = ease(Math.max(0, (k - .3) / .7));
      g.translate(x, y); g.rotate(ang);
      const shape = w => {
        const a = -len / 2 + len * tail, b = -len / 2 + len * head, n = 18; if (b - a < 2) return false;
        g.beginPath();
        for (let i = 0; i <= n; i++){ const u = i / n, px = a + (b - a) * u, c = px / (len / 2), py = -bend * len * (1 - c * c) * .5; g.lineTo(px, py - w * Math.sin(Math.PI * Math.pow(u, .7))); }
        for (let i = n; i >= 0; i--){ const u = i / n, px = a + (b - a) * u, c = px / (len / 2), py = -bend * len * (1 - c * c) * .5; g.lineTo(px, py + w * .35 * Math.sin(Math.PI * Math.pow(u, .7))); }
        g.closePath(); return true;
      };
      if (!shape(thick * 1.35)) return; g.fillStyle = '#0a0908'; g.fill();
      shape(thick); g.fillStyle = col; g.fill();
      shape(thick * .5); g.fillStyle = '#fffaf0'; g.fill();
    }, o.delay || 0);
  }
  function ring(x, y, r, col, o = {}){
    add(o.life || 480, k => { const e = ease(k); g.globalAlpha = 1 - k; g.lineWidth = (o.w || 16) * (1 - k) + 1; g.strokeStyle = col; g.beginPath(); g.ellipse(x, y, r * e, r * e * (o.flat || 1), 0, 0, TAU); g.stroke(); }, o.delay || 0);
  }
  // 만화식 폭발 별
  function burst(x, y, r, col, o = {}){
    const n = o.n || 13, sp = Array.from({length:n * 2}, (_, i) => i % 2 ? R(.34, .5) : R(.75, 1.15)), rot = R(0, TAU);
    add(o.life || 300, k => {
      const s = r * (.45 + .55 * ease(k)), hole = Math.max(0, (k - .35) / .65);
      g.translate(x, y); g.rotate(rot);
      const star = m => { g.beginPath(); sp.forEach((v, i) => { const a = i / sp.length * TAU; g.lineTo(Math.cos(a) * v * s * m, Math.sin(a) * v * s * m); }); g.closePath(); };
      g.globalAlpha = 1 - hole * hole;
      star(1.16); g.fillStyle = '#0a0908'; g.fill(); star(1); g.fillStyle = col; g.fill(); star(.6); g.fillStyle = '#fffaf0'; g.fill();
      if (hole > 0){ g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.beginPath(); g.arc(0, 0, s * hole, 0, TAU); g.fill(); }
    }, o.delay || 0);
  }
  // 먹물 튐: 처음에 확 뻗고 흘러내림
  function ink(x, y, n, col, pow = 1, dir = 0, spread = TAU){
    for (let i = 0; i < n; i++){
      const a = dir + R(-.5, .5) * spread, v = R(90, 430) * pow, s = R(1.6, 7) * (Math.random() < .16 ? 1.8 : 1), vx = Math.cos(a) * v, vy = Math.sin(a) * v;
      add(R(420, 860), (k, t) => {
        const f = (1 - Math.exp(-5 * t)) / 5, px = x + vx * f, py = y + vy * f + 520 * t * t, st = Math.exp(-5 * t);
        g.translate(px, py); g.rotate(Math.atan2(vy * st + 1040 * t, vx * st)); g.fillStyle = col; g.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
        g.beginPath(); g.ellipse(0, 0, s * (1 + 3 * st), s * (1 - .45 * st), 0, 0, TAU); g.fill();
      });
    }
  }
  function sparks(x, y, n, col, pow = 1, dir = 0, spread = TAU){
    for (let i = 0; i < n; i++){
      const a = dir + R(-.5, .5) * spread, v = R(220, 760) * pow, vx = Math.cos(a) * v, vy = Math.sin(a) * v, w = R(1.4, 3.2);
      add(R(240, 520), (k, t) => { const f = (1 - Math.exp(-6 * t)) / 6, st = Math.exp(-6 * t); const px = x + vx * f, py = y + vy * f + 260 * t * t; g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.lineWidth = w * (1 - k); g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.lineTo(px - vx * st * .05, py - vy * st * .05); g.stroke(); });
    }
  }
  // 찢긴 서류 조각
  function shreds(x, y, n, pow = 1, up = 0){
    for (let i = 0; i < n; i++){
      const a = R(0, TAU), v = R(70, 330) * pow, vx = Math.cos(a) * v, vy = Math.sin(a) * v - up, w = R(6, 17), h = R(5, 13), sp = R(-9, 9), fl = R(5, 12), c = Math.random() < .25 ? '#b9a988' : '#e9dfc8';
      add(R(700, 1300), (k, t) => {
        const f = (1 - Math.exp(-3 * t)) / 3; g.translate(x + vx * f + Math.sin(t * fl) * 7, y + vy * f + 170 * t * t); g.rotate(sp * t); g.scale(1, Math.cos(t * fl)); g.globalAlpha = k > .75 ? (1 - k) / .25 : 1;
        g.fillStyle = c; g.strokeStyle = '#0a0908'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h * .35); g.lineTo(w * .36, h / 2); g.lineTo(-w * .42, h * .4); g.closePath(); g.fill(); g.stroke();
      });
    }
  }
  function coins(x, y, n, pow = 1){
    for (let i = 0; i < n; i++){
      const a = R(-Math.PI, 0), v = R(140, 480) * pow, vx = Math.cos(a) * v, vy = Math.sin(a) * v, r = R(4.5, 9), sp = R(10, 22);
      add(R(650, 1100), (k, t) => { g.translate(x + vx * t * .8, y + vy * t + 620 * t * t); g.scale(Math.max(.12, Math.abs(Math.cos(t * sp))), 1); g.globalAlpha = k > .8 ? (1 - k) / .2 : 1; g.fillStyle = '#e8b23c'; g.strokeStyle = '#0a0908'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff0b8'; g.fillRect(-r * .3, -r * .3, r * .6, r * .6); });
    }
  }
  function flame(x, y, w, n, cols, o = {}){
    for (let i = 0; i < n; i++){
      const px = x + R(-w, w), py = y + R(-6, 14), v = R(90, 230) * (o.pow || 1), s = R(7, 20) * (o.big || 1), ph = R(0, TAU), c = cols[i % cols.length];
      add(R(380, 780), (k, t) => { const q = s * (1 - k); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .75 * (1 - k * k); g.fillStyle = c; g.translate(px + Math.sin(t * 9 + ph) * 8 * k, py - v * t); g.beginPath(); g.moveTo(0, -q * 1.9); g.quadraticCurveTo(q, -q * .2, q * .7, q * .5); g.quadraticCurveTo(0, q * 1.2, -q * .7, q * .5); g.quadraticCurveTo(-q, -q * .2, 0, -q * 1.9); g.fill(); }, R(0, o.over || 260));
    }
  }
  // 파티 앞에 서는 방패 문양
  function ward(x, y, r, col, o = {}){
    const path = m => { const q = r * m; g.beginPath(); g.moveTo(0, -q); g.quadraticCurveTo(q * .45, -q * .72, q * .82, -q * .74); g.quadraticCurveTo(q * .9, q * .42, 0, q * 1.08); g.quadraticCurveTo(-q * .9, q * .42, -q * .82, -q * .74); g.quadraticCurveTo(-q * .45, -q * .72, 0, -q); g.closePath(); };
    add(o.life || 760, k => {
      const s = k < .22 ? 1.5 - .5 * ease(k / .22) : 1; g.translate(x, y); g.scale(s, s); g.globalAlpha = k < .1 ? k * 10 : k > .6 ? (1 - k) / .4 : 1;
      g.lineJoin = 'round'; path(1); g.fillStyle = col + '3d'; g.fill(); g.strokeStyle = '#0a0908'; g.lineWidth = 10; g.stroke(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
      path(.74); g.lineWidth = 2; g.stroke();
      g.clip(); const sw = -r * 1.6 + r * 3.6 * ease(Math.min(1, k * 1.8)); g.rotate(-.5); g.fillStyle = '#ffffffb0'; g.fillRect(sw, -r * 2, r * .3, r * 4);
    }, o.delay || 0);
  }
  // 하늘에서 떨어지는 결재 도장
  function seal(x, y, r, txt, col, o = {}){
    add(o.life || 780, k => {
      const d = Math.min(1, k / .16), s = 3.4 - 2.4 * d * d * d; g.translate(x, y); g.rotate(-.2 - .25 * (1 - d)); g.scale(s, s); g.globalAlpha = k < .16 ? d : k > .62 ? (1 - k) / .38 : 1;
      g.lineWidth = r * .15; g.strokeStyle = '#0a0908'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.fillStyle = col + 'd9'; g.fill(); g.lineWidth = r * .07; g.strokeStyle = '#ffe9d8'; g.beginPath(); g.arc(0, 0, r * .84, 0, TAU); g.stroke();
      g.fillStyle = '#fff3e6'; g.font = `${r * .74}px SM,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, r * .05);
    }, o.delay || 0);
  }
  // 과세기간: 시계 문양이 빠르게 돎
  function clock(x, y, r, col){
    add(820, (k, t) => {
      g.translate(x, y); g.globalAlpha = k < .12 ? k / .12 : k > .65 ? (1 - k) / .35 : 1; g.strokeStyle = col; g.lineCap = 'round'; const s = .7 + .3 * ease(Math.min(1, k * 3)); g.scale(s, s * .96);
      g.lineWidth = 9; g.strokeStyle = '#0a0908'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.strokeStyle = col; g.lineWidth = 4; g.stroke();
      for (let i = 0; i < 12; i++){ const a = i / 12 * TAU - t * .8; g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(Math.cos(a) * r * .78, Math.sin(a) * r * .78); g.lineTo(Math.cos(a) * r * .92, Math.sin(a) * r * .92); g.stroke(); }
      [[.72, 15, 4], [.46, 3.4, 7]].forEach(([l, sp, w]) => { const a = -Math.PI / 2 + t * sp; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * l, Math.sin(a) * r * l); g.stroke(); });
    });
  }
  function motes(x, y, w, n, col){
    for (let i = 0; i < n; i++){ const px = x + R(-w, w), v = R(50, 150), s = R(2, 5), ph = R(0, TAU); add(R(600, 1100), (k, t) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.fillStyle = col; g.beginPath(); g.arc(px + Math.sin(t * 5 + ph) * 9, y - v * t, s * (1 - k * .6), 0, TAU); g.fill(); }, R(0, 320)); }
  }
  function smoke(x, y, w, n, col){
    for (let i = 0; i < n; i++){ const px = x + R(-w, w), py = y + R(-22, 22), v = R(14, 60), s = R(12, 32), dx = R(-30, 30); add(R(700, 1200), (k, t) => { g.globalAlpha = .5 * (1 - k); g.fillStyle = col; g.beginPath(); g.arc(px + dx * k, py - v * t, s * (.5 + k), 0, TAU); g.fill(); }, R(0, 200)); }
  }
  // 치명타 집중선
  function rays(x, y, col = '#fff3d6'){
    const L = Array.from({length:34}, (_, i) => ({a:i / 34 * TAU + R(-.07, .07), r:R(.3, .5), w:R(.008, .035)})), far = Math.hypot(W, H);
    add(430, k => { g.globalAlpha = (1 - k) * .9; g.fillStyle = col; L.forEach(l => { const r0 = far * l.r * (.7 + .5 * ease(k)); g.beginPath(); g.moveTo(x + Math.cos(l.a) * r0, y + Math.sin(l.a) * r0); g.lineTo(x + Math.cos(l.a - l.w) * far, y + Math.sin(l.a - l.w) * far); g.lineTo(x + Math.cos(l.a + l.w) * far, y + Math.sin(l.a + l.w) * far); g.fill(); }); });
  }
  // 번쩍임은 타격당 한 번만. 연속 점멸 없음.
  function flash(col = '#fff', a = .55, life = 150){ if (!CALM.matches) add(life, k => { g.globalAlpha = a * (1 - k); g.fillStyle = col; g.fillRect(0, 0, W, H); }); }

  /* 카드별 타격. p = 맞는 곳, h = 우리 편이 선 곳 */
  const HIT = {
    slash(p, u){ slash(p.x, p.y, 250 * u, -.62, '#d8402f'); sparks(p.x, p.y, 16, '#ffb27a', 1, -.6, 1.6); ink(p.x, p.y, 20, '#0d0b0a', 1, -.3, 2.2); },
    cross(p, u){ slash(p.x, p.y, 240 * u, -.75, '#d8402f'); slash(p.x, p.y, 250 * u, .7, '#e8b23c', {delay:120}); sparks(p.x, p.y, 22, '#ffd48a'); ink(p.x, p.y, 22, '#0d0b0a'); },
    pierce(p, u){ [-22, 16, -4].forEach((d, i) => { slash(p.x - 14, p.y + d * u, (190 + i * 40) * u, -.08 + d * .004, '#8fc7e8', {delay:i * 80, bend:.03, thick:11 * u, life:300}); }); burst(p.x + 8, p.y, 62 * u, '#8fc7e8', {delay:170}); sparks(p.x, p.y, 20, '#cfeaff', 1.2, 0, 1); ink(p.x, p.y, 14, '#0d0b0a', 1.1, 0, 1.3); },
    coins(p, u){ burst(p.x, p.y, 92 * u, '#e8b23c'); coins(p.x, p.y, 34, u); slash(p.x, p.y, 230 * u, -.5, '#e8b23c'); sparks(p.x, p.y, 16, '#ffe08a', 1.1); },
    seal(p, u){ seal(p.x, p.y, 62 * u, '승인', '#a92c22'); ring(p.x, p.y + 40, 190 * u, '#f1d9b8', {flat:.34, delay:120, w:20}); burst(p.x, p.y, 120 * u, '#d8402f', {delay:120, n:15}); setTimeout(() => { shreds(p.x, p.y, 20, 1.2, 80); ink(p.x, p.y + 20, 24, '#0d0b0a', 1.3); }, CALM.matches ? 0 : 120); },
    fire(p, u){ burst(p.x, p.y, 74 * u, '#ff7a2e'); flame(p.x, p.y + 46, 58 * u, 46, ['#ff5a1f', '#ffa52e', '#c22b12'], {big:1.25 * u, over:420}); sparks(p.x, p.y, 18, '#ffb347', 1, -Math.PI / 2, 2); }
  };
  function hit(kind, p, o = {}){
    const u = Math.min(1.25, W / 400) * (o.crit ? 1.3 : o.weak ? .75 : 1);
    if (CALM.matches){ ring(p.x, p.y, 70, '#ffd48a'); return; }
    HIT[kind](p, u); shreds(p.x, p.y, o.crit ? 16 : 7);
    if (o.crit){ rays(p.x, p.y); flash('#ffe9c4', .55, 110); burst(p.x, p.y, 135 * u, '#e8b23c', {delay:30, n:17}); ring(p.x, p.y, 230 * u, '#ffe09a', {w:24}); ink(p.x, p.y, 34, '#7d150e', 1.5); }
    stop(o.crit ? 170 : 90);
  }
  return {mount, size, clear, hit, ward, clock, motes, smoke, ring, sparks, ink, shreds, slash, burst, flame, flash, seal, stop, busy:() => items.length, calm:() => CALM.matches};
})();
