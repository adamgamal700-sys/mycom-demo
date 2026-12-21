/* D background: "satin". A lit fabric surface drawn by one GPU shader: a few slow sine folds form a height field,
   its normal gives soft diffuse light plus a narrow sheen highlight in MyCom blue, and the light follows the pointer.
   Quality: renders near screen resolution (pixel budget, not a fixed low scale), per-pixel dithering against
   banding, high precision where the GPU has it, and a frame-time governor that lowers resolution on slow GPUs.
   30 fps on touch, still frame with reduced motion, theme crossfade, calmer below the hero (canvas opacity only). */
(function () {
  const canvas = document.getElementById('silk');
  const gl = canvas && canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if (!gl) return;
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const prec = hp && hp.precision > 0 ? 'highp' : 'mediump';
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision ${prec} float;
  uniform vec2 uRes; uniform float uT; uniform float uMix; uniform vec2 uP;
  uniform vec3 uD0,uD1,uD2,uL0,uL1,uL2;
  // height of the cloth: three folds, each bent by a slow warp so the folds never look like plain waves
  float fold(vec2 q, float t){
    q.y += .16*sin(q.x*1.6 + t*.55);
    q.x += .10*sin(q.y*2.1 - t*.40);
    return .58*sin(q.x*1.05 + q.y*2.45 + t*.33)
         + .30*sin(q.x*2.20 - q.y*1.35 - t*.26)
         + .12*sin(q.x*4.30 + q.y*3.10 + t*.47);
  }
  void main(){
    vec2 uv = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y;
    vec2 s = vec2(uv.x * asp, 1. - uv.y) * 2.6;
    float t = uT;
    float e = 1.5 / uRes.y;                       // derivative step about one pixel
    float h  = fold(s, t);
    float hx = fold(s + vec2(e, 0.), t);
    float hy = fold(s + vec2(0., e), t);
    vec3 n = normalize(vec3((h - hx) / e * .34, (h - hy) / e * .34, 1.));
    // light comes from the upper right and leans toward the pointer
    vec2 pp = vec2(uP.x * asp, 1. - uP.y) * 2.6;
    vec3 L = normalize(vec3(.5 + (pp.x - s.x) * .18, .4 + (pp.y - s.y) * .18, .7));
    vec3 V = vec3(0., 0., 1.);
    float dif = clamp(dot(n, L), 0., 1.);
    float sheen = pow(clamp(dot(reflect(-L, n), V), 0., 1.), 12.);
    float rim = pow(1. - n.z, 1.6);
    // composition: calm and dark behind the headline (left), light on the stage side (right)
    float stage = mix(.42, 1., smoothstep(.1, .8, uv.x)) * mix(.55, 1., smoothstep(1.3, .2, length((uv - vec2(.7, .5)) * vec2(1., 1.2))));
    float spot = smoothstep(1.4, 0., length(s - pp)) * .5;
    float lit = clamp((.14 + 1.3 * dif * dif) * stage, 0., 1.);
    float hi = sheen * stage * (1. + spot * 2.);
    vec3 d = mix(uD0, uD1, smoothstep(.15, .95, lit));
    d += uD2 * (hi * .38 + rim * .14 * stage);
    vec3 l = mix(uL1, uL0, smoothstep(.15, .95, lit));
    l = mix(l, uL2, clamp(hi * .5 + rim * .2 * stage, 0., 1.));
    vec3 c = mix(d, l, uMix);
    // interleaved gradient noise: +-0.5 of an 8-bit step removes banding in the dark gradients
    float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    c += (g - .5) / 255.;
    gl_FragColor = vec4(c, 1.);
  }`;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uT = U('uT'), uMix = U('uMix'), uP = U('uP');
  const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  // dark: graphite -> deep blue-graphite, sheen in MyCom blue; light: aluminium -> cool steel, sheen pale blue
  [['uD0', '07090d'], ['uD1', '1e2f40'], ['uD2', '01aef0'], ['uL0', 'eef7fd'], ['uL1', 'b4daf2'], ['uL2', '3fbdf0']].forEach(([u, v]) => gl.uniform3fv(U(u), hex(v)));

  const touch = matchMedia('(pointer: coarse)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const frameMs = touch ? 1000 / 30 : 1000 / 60;
  // pixel budget instead of a fixed scale: sharp on phones and laptops, bounded on big screens; the governor can lower it
  let budget = touch ? 380000 : 1100000; const minBudget = touch ? 120000 : 300000;
  const resize = () => {
    const cw = innerWidth, ch = innerHeight, sc = Math.min(1, Math.sqrt(budget / (cw * ch)));
    const w = Math.max(1, Math.round(cw * sc)), h = Math.max(1, Math.round(ch * sc));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(uRes, w, h); }
  };
  resize();
  const isLight = () => document.documentElement.dataset.theme === 'light';
  let mix = isLight() ? 1 : 0, target = mix, px = .78, py = .3, tpx = px, tpy = py;
  new MutationObserver(() => { target = isLight() ? 1 : 0; kick(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (!touch) addEventListener('pointermove', (e) => { tpx = e.clientX / innerWidth; tpy = e.clientY / innerHeight; kick(); }, { passive: true });

  let t = 0, last = 0, raf = 0, slow = 0, frames = 0;
  const draw = () => { gl.uniform1f(uT, t); gl.uniform1f(uMix, mix); gl.uniform2f(uP, px, py); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const loop = (now) => {
    raf = 0; if (document.hidden) return;
    const dt = Math.min(64, now - (last || now));
    if (now - last >= frameMs - 2) {
      // governor: if frames keep arriving late, draw fewer pixels (never below minBudget)
      if (last && !touch) { frames++; if (dt > 24) slow++; if (frames >= 90) { if (slow > 30 && budget > minBudget) { budget = Math.max(minBudget, budget * 0.7); resize(); } frames = slow = 0; } }
      last = now; const moving = !reduce.matches;
      if (moving) t += dt * 0.0008;
      px += (tpx - px) * 0.05; py += (tpy - py) * 0.05;
      if (mix !== target) { mix += (target - mix) * (1 - Math.exp(-dt / 260)); if (Math.abs(target - mix) < .002) mix = target; }
      draw();
      if (!moving && mix === target && Math.abs(tpx - px) < .002 && Math.abs(tpy - py) < .002) return;
    }
    raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  addEventListener('resize', () => { resize(); kick(); }, { passive: true });
  document.addEventListener('visibilitychange', kick);
  // no scroll dimming: the background keeps the same life on every page and at every scroll position
  // first frame after load, animation after the page is idle: keeps the main thread free while the page loads
  const start = () => { draw(); canvas.classList.add('on'); (window.requestIdleCallback || setTimeout)(kick, { timeout: 1500 }); };
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
