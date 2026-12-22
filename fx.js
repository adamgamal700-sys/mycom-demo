/* fx.js: spotlight glass edges + glass rail scrollbar. Plain JS port of the GlowCard idea (no React needed here).
   One pointermove listener, rAF-throttled, writes --gx/--gy only on cards that are on screen. Fine pointers only. */
(function () {
  'use strict';
  const SEL = '.card, .tile, .serv > div, .setup, .ladder, .panel, .specs, .buy, .filters, .ad-card';
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const onScreen = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => (e.target.classList.toggle('vis', e.isIntersecting), e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target))), { rootMargin: '120px' }) : null;
  const seen = new WeakSet();

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* reveal: cards arrange themselves (staggered rise) the first time they come on screen */
  const rio = 'IntersectionObserver' in window && !still ? new IntersectionObserver((es) => {
    let i = 0;
    es.forEach((e) => { if (!e.isIntersecting) return; const el = e.target; rio.unobserve(el); const k = Math.min(i++, 8); el.style.setProperty('--i', k); el.classList.remove('pre'); el.classList.add('rise');
      setTimeout(() => el.classList.remove('rise'), 700 + k * 55); });
  }, { rootMargin: '0px' }) : null;
  /* photos: the frame shimmers until the picture has loaded, then it fades in */
  function imgWait(im) {
    if (im._w) return; im._w = 1; if (im.complete && im.naturalWidth) return;
    const box = im.parentElement; im.classList.add('ldg'); box && box.classList.add('shim');
    const done = () => { im.classList.remove('ldg'); box && box.classList.remove('shim'); };
    im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true });
  }
  function enhance(root) {
    root.querySelectorAll(SEL).forEach((el) => { if (seen.has(el)) return; seen.add(el); el.classList.add('gl'); io && io.observe(el); if (rio && !document.documentElement.classList.contains('no-rise')) { el.classList.add('pre'); rio.observe(el); } });
    root.querySelectorAll('.rail').forEach(railBar);
    root.querySelectorAll('.crumbs').forEach(backBtn);
    root.querySelectorAll('img').forEach(imgWait);
  }

  /* back button: same glass chip as the breadcrumbs; goes back inside the site, else home */
  function backBtn(c) {
    if (c.querySelector('.back')) return;
    const ru = document.documentElement.lang !== 'uz';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'back';
    b.innerHTML = '<svg class="ic" aria-hidden="true"><use href="icons.svg#i-arrow-left"/></svg><span>' + (ru ? 'Назад' : 'Orqaga') + '</span>';
    b.addEventListener('click', () => { if (window.navDepth && window.navDepth() > 0) history.back(); else location.hash = '#/'; });
    c.prepend(b);
  }

  /* dock: header tools magnify toward the pointer (spring-eased, transform only) + glass tooltips */
  function dock() {
    const tools = document.querySelector('#top .tools'); if (!tools || tools._dock || !fine || still) return; tools._dock = 1;
    let mx = -1e4, on = false, af = 0; const cur = new Map();
    const tip = document.querySelector('.tip') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'tip' }));
    const tick = () => {
      af = 0; let moving = false;
      tools.querySelectorAll('.ib').forEach((b) => {
        if (b.offsetParent === null) return;
        const r = b.getBoundingClientRect(); const d = Math.abs(mx - (r.left + r.width / 2));
        const target = on ? 1 + 0.38 * Math.max(0, 1 - d / 120) ** 1.6 : 1;
        const c = cur.get(b) || 1; const n = c + (target - c) * 0.22; cur.set(b, n);
        if (Math.abs(target - n) > 0.002) moving = true;
        b.style.transform = n > 1.001 ? 'translateY(' + (-(n - 1) * 10).toFixed(2) + 'px) scale(' + n.toFixed(3) + ')' : '';
      });
      if (moving) af = requestAnimationFrame(tick);
    };
    const go = () => { if (!af) af = requestAnimationFrame(tick); };
    tools.addEventListener('pointermove', (e) => { mx = e.clientX; on = true; go(); });
    tools.addEventListener('pointerleave', () => { on = false; tip.classList.remove('on'); go(); });
    tools.addEventListener('pointerover', (e) => { const b = e.target.closest('.ib'); if (!b) return; const r = b.getBoundingClientRect(); tip.textContent = b.getAttribute('aria-label') || ''; tip.style.left = (r.left + r.width / 2) + 'px'; tip.style.top = (r.bottom + 14) + 'px'; tip.classList.add('on'); });
  }

  /* spotlight */
  let px = -1e4, py = -1e4, raf = 0;
  function paint() {
    raf = 0; const rects = []; // read every position first, then write: mixing them makes the browser recalculate per card
    onScreen.forEach((el) => { if (!el.isConnected) onScreen.delete(el); else rects.push([el, el.getBoundingClientRect()]); });
    rects.forEach(([el, r]) => {
      const x = px - r.left, y = py - r.top;
      const far = x < -260 || y < -260 || x > r.width + 260 || y > r.height + 260;
      if (far) { if (el._g) { el.style.setProperty('--gx', '-999px'); el._g = 0; } return; }
      el.style.setProperty('--gx', x.toFixed(0) + 'px'); el.style.setProperty('--gy', y.toFixed(0) + 'px'); el._g = 1;
    });
  }
  if (fine) {
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    document.addEventListener('pointerleave', () => { px = py = -1e4; if (!raf) raf = requestAnimationFrame(paint); });
  }

  /* glass scrollbar for horizontal rails */
  function railBar(rail) {
    if (rail._bar) return;
    const bar = document.createElement('div'); bar.className = 'rbar'; bar.setAttribute('aria-hidden', 'true');
    const th = document.createElement('div'); th.className = 'rthumb'; bar.appendChild(th);
    rail.after(bar); rail._bar = bar;
    let tw = 0, track = 0, f = 0;
    const size = () => {
      const max = rail.scrollWidth - rail.clientWidth; track = bar.clientWidth;
      bar.classList.toggle('none', max <= 2);
      tw = Math.max(36, track * rail.clientWidth / Math.max(1, rail.scrollWidth)); th.style.width = tw + 'px'; pos();
    };
    const pos = () => { f = 0; const max = rail.scrollWidth - rail.clientWidth; const p = max > 0 ? rail.scrollLeft / max : 0; th.style.transform = `translateX(${(p * (track - tw)).toFixed(1)}px)`; };
    rail.addEventListener('scroll', () => { if (!f) f = requestAnimationFrame(pos); }, { passive: true });
    new ResizeObserver(size).observe(rail);
    const toScroll = (clientX, grab) => { const r = bar.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (clientX - r.left - grab) / Math.max(1, track - tw))); return p * (rail.scrollWidth - rail.clientWidth); };
    bar.addEventListener('pointerdown', (e) => {
      const r = th.getBoundingClientRect(); const onThumb = e.clientX >= r.left && e.clientX <= r.right; const grab = onThumb ? e.clientX - r.left : tw / 2;
      bar.setPointerCapture(e.pointerId); bar.classList.add('drag');
      rail.style.scrollSnapType = 'none';
      if (!onThumb) rail.scrollTo({ left: toScroll(e.clientX, grab), behavior: 'smooth' });
      const mv = (ev) => { rail.scrollLeft = toScroll(ev.clientX, grab); };
      const up = () => { bar.classList.remove('drag'); rail.style.scrollSnapType = ''; bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
    });
    size();
  }

  const start = () => {
    enhance(document); dock();
    new MutationObserver(() => dock()).observe(document.getElementById('top'), { childList: true });
    new MutationObserver((ms) => { for (const m of ms) if (m.addedNodes.length) { enhance(document.getElementById('view')); break; } }).observe(document.getElementById('view'), { childList: true, subtree: true });
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();

/* hero tilt: the hero picture leans toward the pointer (desktop, fine pointer only; off with reduced motion) */
(function () {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let af = 0, ev = null;
  const go = () => {
    af = 0; const st = document.getElementById('stage'), hp = st && st.querySelector('.hplate'); if (!hp) return;
    if (!ev) { hp.style.removeProperty('--rx'); hp.style.removeProperty('--ry'); return; }
    const r = st.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5;
    hp.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); hp.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
  };
  document.addEventListener('pointermove', (e) => { const inS = e.target.closest && e.target.closest('#stage'); const was = ev; ev = inS ? e : null; if ((inS || was) && !af) af = requestAnimationFrame(go); }, { passive: true });
})();

/* while the page scrolls, decorative loops (topic flames, card and hero glows, shimmer) pause; they resume ~150 ms after it stops.
   Scrolling stays smooth on weak GPUs and phones, and the motion is back before anyone looks for it. */
(function () {
  const root = document.documentElement; let t = 0;
  addEventListener('scroll', () => { if (!t) root.classList.add('scrolling'); clearTimeout(t); t = setTimeout(() => { root.classList.remove('scrolling'); t = 0; }, 150); }, { passive: true });
})();

/* card photo galleries: swipe on phones, slide the mouse across on desktop, or use the arrows; tap the photo to open the product */
(function () {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const idx = (g) => Math.round(g.scrollLeft / Math.max(1, g.clientWidth));
  const mark = (g) => { const i = idx(g), pl = g.parentElement; pl.querySelectorAll('.gs-dots i').forEach((d, k) => d.classList.toggle('on', k === i)); const nb = pl.querySelector('.gs-n b'); if (nb) nb.textContent = i + 1; };
  const go = (g, i, smooth) => { const n = g.children.length; i = Math.max(0, Math.min(n - 1, i)); g.scrollTo({ left: i * g.clientWidth, behavior: smooth ? 'smooth' : 'instant' }); };
  let af = 0;
  document.addEventListener('scroll', (e) => { const g = e.target; if (!g.classList || !g.classList.contains('gs') || af) return; af = requestAnimationFrame(() => { af = 0; mark(g); }); }, { capture: true, passive: true });
  if (fine) document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return; const g = e.target.closest && e.target.closest('.gs'); if (!g) return;
    const r = g.getBoundingClientRect(), n = g.children.length; const i = Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n));
    if (i !== idx(g)) go(g, i, false);
  }, { passive: true });
  document.addEventListener('pointerout', (e) => { const g = e.target.closest && e.target.closest('.gs'); if (g && fine && !g.contains(e.relatedTarget)) go(g, 0, true); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gsb]');
    if (b) { e.preventDefault(); e.stopPropagation(); const g = b.parentElement.querySelector('.gs'); go(g, idx(g) + +b.dataset.gsb, true); return; }
    const g = e.target.closest('.gs'); if (!g) return;
    const a = g.closest('.card') && g.closest('.card').querySelector('a.cover'); if (a) a.click();
  }, true);
})();
