/* orbit.js: three lights fly to the hero product, circle it (in front, then behind it), fly away and come back.
   Every position is a pure function of time, so a dropped frame never makes a light jump.
   One small 2D canvas; it runs only while the hero is on screen, rests between rounds, pauses while the page scrolls,
   and does not run at all with reduced motion. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement, touch = matchMedia('(hover: none)').matches;
  const IN = 1.3, RING = 4, OUT = 1.2, REST = 1.5, ROUND = IN + RING + OUT, CYCLE = ROUND + REST; // seconds
  const SPIN = Math.PI * 2 / 2.3, TILT = -.2, TAIL = touch ? 26 : 44, GAP = .017;
  const LIGHTS = [{ a: 0, lag: 0, k: 1, c: '120,222,255' }, { a: 2.1, lag: .16, k: 1.13, c: '1,174,240' }, { a: 4.2, lag: .32, k: .9, c: '215,244,255' }];
  const FAR = 2.7;
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  const glow = document.createElement('canvas'); glow.width = glow.height = 64;
  { const g = glow.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(.16, 'rgba(190,238,255,.9)'); f.addColorStop(.42, 'rgba(1,174,240,.28)'); f.addColorStop(1, 'rgba(1,174,240,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }

  function mount(cv) {
    const stage = cv.parentElement, ctx = cv.getContext('2d');
    let W = 0, H = 0, cx = 0, cy = 0, rx = 0, ry = 0, dpr = 1, t = -.5, last = 0, raf = 0, seen = false, blank = true;
    const size = () => {
      const p = stage.querySelector('.hplate'); if (!p) return;
      W = stage.clientWidth; H = p.offsetTop + p.offsetHeight; if (!W || !H) return;
      dpr = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.25);
      const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h;
      cv.style.height = H + 'px'; cx = W / 2; cy = p.offsetTop + p.offsetHeight * .53; rx = W * .31; ry = p.offsetHeight * .17;
    };
    // where a light is at its own time s: spirals in, circles, spirals out; z > 0 is in front of the product
    const at = (L, s, o) => {
      const far = s < IN ? Math.pow(1 - Math.max(0, s) / IN, 2.2) : s > IN + RING ? Math.pow((s - IN - RING) / OUT, 2.2) : 0;
      const R = L.k * (1 + (FAR - 1) * far), an = L.a + s * SPIN, x = Math.cos(an) * rx * R, y = Math.sin(an) * ry * R, z = Math.sin(an);
      o.x = cx + x * Math.cos(TILT) - y * Math.sin(TILT); o.y = cy + x * Math.sin(TILT) + y * Math.cos(TILT);
      o.s = .62 + .38 * (z + 1) / 2;
      const behind = smooth(.05, -.3, z) * (1 - smooth(.5, .82, Math.abs(Math.cos(an)) * R)); // the product hides the far side
      o.a = (1 - .96 * behind) * smooth(0, .3, s) * (1 - smooth(ROUND - .3, ROUND, s));
      return o;
    };
    const A = {}, B = {};
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt';
      const u = Math.max(.7, Math.min(1.15, W / 720));
      for (const L of LIGHTS) {
        const s = t - L.lag; if (s <= 0 || s >= ROUND + TAIL * GAP) continue;
        at(L, s, A); const hx = A.x, hy = A.y, hs = A.s, ha = A.a;
        for (let j = 1; j <= TAIL; j++) {
          at(L, s - j * GAP, B); const k = 1 - j / (TAIL + 1), al = k * k * Math.min(A.a, B.a);
          if (al > .01) {
            ctx.strokeStyle = 'rgba(' + L.c + ',' + (al * .16).toFixed(3) + ')'; ctx.lineWidth = 9 * k * B.s * u; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
            ctx.strokeStyle = 'rgba(' + L.c + ',' + (al * .85).toFixed(3) + ')'; ctx.lineWidth = 2.4 * k * B.s * u; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
          }
          A.x = B.x; A.y = B.y; A.a = B.a;
        }
        if (ha > .01) { const r = 17 * hs * u; ctx.globalAlpha = ha; ctx.drawImage(glow, hx - r, hy - r, r * 2, r * 2); ctx.globalAlpha = 1; }
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    function frame(now) {
      raf = 0; if (!cv.isConnected) { io.disconnect(); ro.disconnect(); return; }
      if (!seen || document.hidden) { last = 0; return; }
      raf = requestAnimationFrame(frame);
      if (touch && last && now - last < 30) return;
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      if (root.classList.contains('scrolling')) return;
      t += dt; if (t >= CYCLE) { t -= CYCLE; LIGHTS.forEach((L) => { L.a += 1.35; }); } // next round comes from another side
      if (t > 0 && t < ROUND + 1) { draw(); blank = false; } else if (!blank) { ctx.clearRect(0, 0, W, H); blank = true; }
    }
    const go = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; go(); }, { threshold: .1 });
    const ro = new ResizeObserver(size); size(); ro.observe(stage); io.observe(stage);
    cv._go = go;
  }
  const check = () => { const c = document.querySelector('#stage > .orbit'); if (c && !c._m) { c._m = 1; mount(c); } };
  document.addEventListener('visibilitychange', () => { const c = document.querySelector('#stage > .orbit'); if (c && c._go) c._go(); });
  const boot = () => { check(); new MutationObserver(check).observe(document.getElementById('view'), { childList: true }); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
