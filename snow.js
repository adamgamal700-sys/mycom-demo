/* snow.js: New Year snow (on while <html class="ny">). Plain-JS port of the "SnowCappedLogo" idea:
   flakes fall over the page, settle on the top edges of cards and the header bar, and the pointer brushes them off.
   Falling flakes live on one fixed canvas. Each capped element gets its own small canvas INSIDE it (.snowcap),
   so the piled snow scrolls with the element on the compositor and never lags or slides while scrolling.
   A flake only settles where the element's top edge is really visible (hit test), so it never lands on a hidden card.
   Off under prefers-reduced-motion, when the tab is hidden, or when the NY switch is off. */
(function () {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(hover: none)').matches;
  const TARGETS = '.card, .tile, .serv > div, .setup, .ladder';
  const STEP = 3; const mob = matchMedia('(max-width: 767px)'); // px per snow column
  const cv = document.createElement('canvas'); cv.id = 'snow'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const resize = () => { dpr = Math.min(touch ? 1 : 1.25, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); seed(); };

  const dot = (size, core) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const h = size / 2; const f = g.createRadialGradient(h, h, 0, h, h, h); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(core, 'rgba(255,255,255,.85)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, size, size); return c; };
  const DOT = dot(32, .35), HAZE = dot(48, .05);
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  let flakes = [];
  function seed() {
    const n = Math.round(Math.min(touch ? 55 : 130, Math.max(30, W * H / (touch ? 9000 : 11000))));
    flakes = [];
    for (let i = 0; i < n; i++) {
      const pick = hash(i * 3.17 + 1), z = pick < .45 ? 0 : pick < .88 ? 1 : 2, a = hash(i * 5.3 + 2), b = hash(i * 7.9 + 3);
      flakes.push({ x: hash(i * 11.1 + 4) * W, y: hash(i * 13.7 + 5) * H, z,
        r: z === 0 ? .8 + a * .8 : z === 1 ? 1.4 + a * 1.3 : 3.2 + a * 3,
        vy: z === 0 ? 16 + b * 12 : z === 1 ? 34 + b * 26 : 70 + b * 40,
        sway: 8 + a * 12, ph: b * 6.28, rate: .45 + a * .8,
        al: z === 0 ? .3 + b * .3 : z === 1 ? .65 + b * .3 : .12 + b * .14 });
    }
  }

  /* targets: each keeps its own snow heights */
  const live = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? live.add(e.target) : live.delete(e.target))));
  const watched = new WeakSet();
  const scan = () => document.querySelectorAll(TARGETS).forEach((el) => { if (!watched.has(el)) { watched.add(el); io.observe(el); } });
  function state(el, w, max, rad) {
    let s = el._snow;
    const cols = Math.max(4, Math.round(w / STEP));
    if (!s || s.cols !== cols) {
      const h = new Float32Array(cols), cap = new Float32Array(cols), old = s;
      for (let i = 0; i < cols; i++) {
        const x = i * STEP, edge = Math.min(x, w - x);
        const t = Math.min(1, edge / Math.max(1, rad * 1.1));
        cap[i] = t <= 0 ? 0 : Math.sin(t * Math.PI / 2) ** 1.6 * (.86 + .14 * Math.sin(i * .37 + el.offsetTop * .01) * Math.sin(i * .11 + 1.3));
        h[i] = old ? old.h[Math.min(old.cols - 1, Math.round(i * old.cols / cols))] : max * cap[i] * (.25 + .25 * hash(i * .7 + w));
      }
      s = el._snow = { cols, h, cap, hs: new Float32Array(cols) };
    }
    return s;
  }

  // is the element's top edge really on screen at x (not under the header, a menu, the tab bar or another layer)?
  const onTop = (el, x, y) => { if (y < clipTopNow || y > clipBotNow) return false; const h = document.elementFromPoint(x, y + 3); return !!h && (h === el || el.contains(h)); };
  let clipTopNow = 0, clipBotNow = 1e9;
  let px = -1e4, py = -1e4, ppx = -1e4, ppy = -1e4;
  if (!touch) addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true });

  const dust = [];
  const puff = (x, y, vx, vy) => { if (dust.length < 260) dust.push({ x, y, vx, vy, r: .6 + Math.random() * 1.2, age: 0, life: .6 + Math.random() * .7 }); };

  let raf = 0, last = 0, acc = 0;
  const frameMs = touch ? 1000 / 30 : 0;
  function tick(now) {
    raf = 0;
    if (!running()) { ctx.clearRect(0, 0, cv.width, cv.height); return; }
    const raw = last ? now - last : 16; last = now;
    // phones: 30 fps, and 15 fps while the page is being scrolled (flakes are small and soft; nobody sees the difference)
    const step = frameMs && root.classList.contains('scrolling') ? frameMs * 2 : frameMs;
    if (step) { acc += raw; if (acc < step - 2) { raf = requestAnimationFrame(tick); return; } }
    const dt = Math.min(.05, (frameMs ? acc : raw) / 1000); acc = 0;
    frame(dt);
    raf = requestAnimationFrame(tick);
  }
  const running = () => root.classList.contains('ny') && !reduce.matches && !document.hidden;
  const kick = () => { if (!raf && running()) { last = 0; raf = requestAnimationFrame(tick); } else if (!running()) ctx.clearRect(0, 0, cv.width, cv.height); };

  function frame(dt) {
    const light = root.dataset.theme === 'light';
    const bar = document.querySelector('#top .bar');
    const br = bar && bar.getBoundingClientRect();
    const clipTop = br ? br.bottom + 2 : 0;
    const tabs = document.getElementById('tabs');
    const tr = tabs && mob.matches ? tabs.getBoundingClientRect() : null;
    const clipBot = tr ? tr.top : H;
    clipTopNow = clipTop; clipBotNow = clipBot;
    const megaOpen = document.querySelector('.catbtn[aria-expanded="true"]');

    // gather edges: [element, rect, max depth, radius, clipped]
    const edges = [];
    if (br) edges.push([bar, br, 5, 16, false]);
    if (!megaOpen) live.forEach((el) => {
      if (!el.isConnected) { live.delete(el); return; }
      const r = el.getBoundingClientRect();
      if (r.bottom < clipTop || r.top > clipBot + 20 || r.width < 40 || !el.offsetParent) return;
      edges.push([el, r, el.classList.contains('card') ? 7 : 6, (el._rad != null ? el._rad : (el._rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 12)), true]);
    });

    // flakes fall; mid-layer flakes settle on edges
    for (const f of flakes) {
      const by = f.y; f.ph += f.rate * dt; f.y += f.vy * dt; f.x += (10 * (.5 + f.z * .4) + Math.sin(f.ph) * f.sway * .55) * dt;
      if (f.z === 1) for (const [el, r, max, rad] of edges) {
        if (f.x < r.left || f.x > r.right || !(by < r.top && f.y >= r.top - 1)) continue;
        const s = state(el, r.width, max, rad), i = Math.round((f.x - r.left) / STEP);
        if (i < 0 || i >= s.cols || s.cap[i] < .1) continue;
        if (!onTop(el, f.x, r.top)) continue;
        for (let k = -3; k <= 3; k++) { const j = i + k; if (j < 0 || j >= s.cols) continue; const m = max * s.cap[j]; s.h[j] = Math.min(m * 1.05, s.h[j] + .35 * Math.exp(-(k * k) / 4.5) * Math.max(0, 1.1 - s.h[j] / Math.max(.01, m))); }
        f.y = -10 - Math.random() * 30; f.x = Math.random() * W; break;
      }
      if (f.y > H + 10) { f.y = -10 - Math.random() * 20; f.x = Math.random() * W; }
      if (f.x > W + 10) f.x -= W + 20;
    }

    // slow settling + pointer brushing + smoothing
    const moved = Math.hypot(px - ppx, py - ppy); const vx = (px - ppx) / Math.max(dt, .008); ppx = px; ppy = py;
    for (const [el, r, max, rad] of edges) {
      const s = state(el, r.width, max, rad), n = s.cols;
      for (let i = 0; i < n; i++) { const m = max * s.cap[i]; s.h[i] += .018 * dt * m * Math.sqrt(Math.max(0, 1 - s.h[i] / Math.max(.01, m))); }
      if (moved > 1 && px > r.left - 10 && px < r.right + 10 && py > r.top - max - 14 && py < r.top + 12) {
        const c = (px - r.left) / STEP, R = 6;
        for (let i = Math.max(0, Math.floor(c - R)); i <= Math.min(n - 1, Math.ceil(c + R)); i++) {
          const w = 1 - Math.abs(i - c) / R; if (w <= 0 || s.h[i] < .2) continue;
          const take = Math.min(s.h[i], w * w * (.8 + moved * .08)); s.h[i] -= take;
          if (Math.random() < take * .5) puff(r.left + i * STEP, r.top - s.h[i], Math.max(-220, Math.min(220, vx * .25)) + (Math.random() - .5) * 60, -30 - Math.random() * 60);
        }
      }
      for (let p = 0; p < 2; p++) for (let i = 0; i < n - 1; i++) { const d = s.h[i] - s.h[i + 1]; if (Math.abs(d) > .5) { const mv = (Math.abs(d) - .5) * .22 * Math.sign(d); s.h[i] -= mv; s.h[i + 1] += mv; } }
      for (let i = 0; i < n; i++) { let sum = 0, wt = 0; for (let k = -2; k <= 2; k++) { const j = i + k; if (j < 0 || j >= n) continue; const w = 3 - Math.abs(k); sum += s.h[j] * w; wt += w; } s.hs[i] = sum / wt; }
    }
    for (let i = dust.length - 1; i >= 0; i--) { const p = dust[i]; p.age += dt; p.vy += 420 * dt; p.vx *= 1 - 1.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.age > p.life) dust.splice(i, 1); }

    // draw
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const shade = light ? 'rgb(140,184,222)' : 'rgb(170,196,236)';
    const under = light ? 'rgba(0,80,140,.38)' : 'rgba(0,10,30,.45)';
    for (const [el, r, max] of edges) {
      const st = el._snow; if (!st) continue;
      const c = capCanvas(el, r, max); if (!c) continue;
      // redraw only when the pile visibly changed: an unchanged canvas costs nothing to scroll or composite
      let sum = 0; for (let i = 0; i < st.cols; i += 2) sum += st.hs[i];
      if (c._sig != null && Math.abs(sum - c._sig) < .6 && !c._fresh) continue;
      c._sig = sum; c._fresh = false;
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, c._w, c._h);
      let a = -1;
      for (let i = 0; i <= st.cols; i++) {
        const on = i < st.cols && st.hs[i] > .25;
        if (on && a < 0) a = i;
        if ((!on || i === st.cols) && a >= 0) { const b = i - 1; if (b - a >= 2) cap(g, c._w, c._top, st, a, b, shade, under); a = -1; }
      }
    }
    for (const f of flakes) { ctx.globalAlpha = light ? f.al * .9 : f.al; const sz = f.r * (f.z === 2 ? 1.6 : 1.3); ctx.drawImage(f.z === 2 ? HAZE : DOT, f.x - sz, f.y - sz, sz * 2, sz * 2); }
    for (const p of dust) { ctx.globalAlpha = .9 * Math.max(0, 1 - p.age / p.life); ctx.drawImage(DOT, p.x - p.r * 2, p.y - p.r * 2, p.r * 4, p.r * 4); }
    ctx.globalAlpha = 1;
  }

  // a canvas inside the element, sitting on its top edge; it moves with the element, so scrolling cannot shift it
  function capCanvas(el, r, max) {
    let c = el._cv;
    if (!c || !c.isConnected || c.parentNode !== el) {
      c = el._cv = document.createElement('canvas'); c.className = 'snowcap'; c.setAttribute('aria-hidden', 'true');
      const cs = getComputedStyle(el); c._bt = parseFloat(cs.borderTopWidth) || 0; c._bl = parseFloat(cs.borderLeftWidth) || 0;
      el.appendChild(c);
    }
    const w = Math.round(el.offsetWidth), top = max + 6, h = top + 4;
    if (c._w !== w || c._h !== h || c._dpr !== dpr) {
      c._fresh = true; c._w = w; c._h = h; c._top = top; c._dpr = dpr; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      c.style.cssText = 'width:' + w + 'px;height:' + h + 'px;top:' + (-top - c._bt) + 'px;left:' + (-c._bl) + 'px';
    }
    return c;
  }

  function cap(ctx, w, top, s, a, b, shade, under) {
    const x0 = 0, y0 = top + .5;
    const path = (dy) => {
      ctx.beginPath(); ctx.moveTo(x0 + a * STEP - 1, y0 + 1 + dy);
      for (let i = a; i <= b; i++) ctx.lineTo(x0 + i * STEP, y0 - s.hs[i] + dy);
      ctx.lineTo(x0 + b * STEP + 1, y0 + 1 + dy);
      for (let i = b; i >= a; i -= 2) ctx.lineTo(x0 + i * STEP, y0 + 1.2 + Math.min(1.6, s.hs[i] * .22) + dy);
      ctx.closePath();
    };
    path(1.2); ctx.fillStyle = under; ctx.fill();
    let hi = 1e9; for (let i = a; i <= b; i++) hi = Math.min(hi, y0 - s.hs[i]);
    const g = ctx.createLinearGradient(0, hi, 0, y0 + 2); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#f4f8ff'); g.addColorStop(1, shade);
    path(0); ctx.fillStyle = g; ctx.fill();
  }

  resize();
  addEventListener('resize', () => { resize(); kick(); }, { passive: true });
  document.addEventListener('visibilitychange', kick);
  reduce.addEventListener && reduce.addEventListener('change', kick);
  new MutationObserver(kick).observe(root, { attributes: true, attributeFilter: ['class'] });
  const view = document.getElementById('view');
  const boot = () => { scan(); new MutationObserver(scan).observe(view, { childList: true, subtree: true }); kick(); };
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot, { once: true });
})();
