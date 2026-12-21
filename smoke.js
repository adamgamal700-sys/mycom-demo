/* smoke.js: "MYCOM" written in brand-blue smoke that the pointer blows around (home, after the categories).
   Plain-JS WebGL port of a small stable-fluids solver (the "smoke wind footer" idea). Runs only while the block
   is on screen; without float textures it falls back to the still lettering; reduced motion = settled still frame. */
(function () {
  'use strict';
  const WORD = 'MYCOM';
  const FONT = (px) => `800 ${px}px "Exo 2", "Arial Black", Arial, sans-serif`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VERT = 'precision highp float;attribute vec2 p;uniform vec2 px;varying vec2 v,vL,vR,vT,vB;void main(){v=p*.5+.5;vL=v-vec2(px.x,0.);vR=v+vec2(px.x,0.);vT=v+vec2(0.,px.y);vB=v-vec2(0.,px.y);gl_Position=vec4(p,0.,1.);}';
  const HEAD = 'precision highp float;precision highp sampler2D;varying vec2 v,vL,vR,vT,vB;\n';
  const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}\nfloat fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}\n';
  const SH = {
    curl: HEAD + 'uniform sampler2D u;void main(){float L=texture2D(u,vL).y,R=texture2D(u,vR).y,T=texture2D(u,vT).x,B=texture2D(u,vB).x;gl_FragColor=vec4(.5*(R-L-T+B),0.,0.,1.);}',
    vort: HEAD + 'uniform sampler2D u,c;uniform float k,dt;void main(){float L=texture2D(c,vL).x,R=texture2D(c,vR).x,T=texture2D(c,vT).x,B=texture2D(c,vB).x,C=texture2D(c,v).x;vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=k*C;f.y*=-1.;vec2 w=texture2D(u,v).xy+f*dt;gl_FragColor=vec4(clamp(w,-1000.,1000.),0.,1.);}',
    force: HEAD + NOISE + 'uniform sampler2D u,d,m;uniform float dt,t,asp,buoy,rad;uniform vec2 a,b,force;void main(){vec2 w=texture2D(u,v).xy;float den=texture2D(d,v).r;float mk=texture2D(m,v).r;vec2 q=vec2(v.x*asp,v.y);w.y+=den*(1.-mk)*buoy*dt;vec2 nz=vec2(fbm(q*5.+vec2(t*.4,0.))-.5,fbm(q*5.+vec2(5.,t*.4))-.5);w+=nz*mk*(1.-mk)*4.*380.*dt+vec2(0.,mk*(1.-mk)*4.*260.*dt);w*=exp(-dt*2.5*smoothstep(.5,1.,mk));vec2 pa=(v-a)*vec2(asp,1.),ba=(b-a)*vec2(asp,1.);float s=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);float e=length(pa-ba*s);w+=force*exp(-e*e/(rad*rad));gl_FragColor=vec4(w,0.,1.);}',
    div: HEAD + 'uniform sampler2D u;void main(){float L=texture2D(u,vL).x,R=texture2D(u,vR).x,T=texture2D(u,vT).y,B=texture2D(u,vB).y;vec2 C=texture2D(u,v).xy;if(vL.x<0.)L=-C.x;if(vR.x>1.)R=-C.x;if(vT.y>1.)T=-C.y;if(vB.y<0.)B=-C.y;gl_FragColor=vec4(.5*(R-L+T-B),0.,0.,1.);}',
    clr: HEAD + 'uniform sampler2D p;uniform float k;void main(){gl_FragColor=k*texture2D(p,v);}',
    pres: HEAD + 'uniform sampler2D p,dv;void main(){float L=texture2D(p,vL).x,R=texture2D(p,vR).x,T=texture2D(p,vT).x,B=texture2D(p,vB).x;gl_FragColor=vec4((L+R+B+T-texture2D(dv,v).x)*.25,0.,0.,1.);}',
    grad: HEAD + 'uniform sampler2D p,u;void main(){float L=texture2D(p,vL).x,R=texture2D(p,vR).x,T=texture2D(p,vT).x,B=texture2D(p,vB).x;gl_FragColor=vec4(texture2D(u,v).xy-vec2(R-L,T-B),0.,1.);}',
    adv: HEAD + 'uniform sampler2D u,s;uniform vec2 vpx;uniform float dt,diss;void main(){vec2 c=v-dt*texture2D(u,v).xy*vpx;gl_FragColor=texture2D(s,c)/(1.+diss*dt);}',
    src: HEAD + NOISE + 'uniform sampler2D d,m;uniform float t,asp,feed,inn;void main(){vec2 q=vec2(v.x*asp,v.y);float den=texture2D(d,v).r;float mk=texture2D(m,v).r;float b0=fbm(q*5.+vec2(t*.05,-t*.2));float target=mk*(.35+.9*b0*b0)*inn;gl_FragColor=vec4(mix(den,max(den,target),feed),0.,0.,1.);}',
    // brand blue smoke: cyan body, near-white where dense, lit by its own gradient
    show: HEAD + 'uniform sampler2D d;uniform vec2 dpx;uniform vec3 bg;void main(){float D=texture2D(d,v).r;float dx=texture2D(d,v+vec2(dpx.x,0.)).r-texture2D(d,v-vec2(dpx.x,0.)).r;float dy=texture2D(d,v+vec2(0.,dpx.y)).r-texture2D(d,v-vec2(0.,dpx.y)).r;vec3 nrm=normalize(vec3(-dx,-dy,.12));float lit=clamp(dot(nrm,normalize(vec3(-.3,.6,.75)))*.25+.8,.62,1.08);float a=1.-exp(-D*2.6);vec3 col=mix(vec3(.0,.62,.92),vec3(.86,.97,1.),smoothstep(.45,1.,a));vec3 glow=vec3(.0,.35,.6)*smoothstep(0.,.35,a)*.35;gl_FragColor=vec4(bg*(1.-a*.6)+col*a*lit+glow,1.);}',
  };
  const stageH = (w) => Math.round(Math.max(220, w * 0.28));
  const grids = (w, h) => { const asp = w / h, vh = 128, dh = Math.min(380, Math.max(160, Math.round(h))); return { vw: Math.max(8, Math.round(vh * asp)), vh, dw: Math.max(8, Math.round(dh * asp)), dh }; };
  const damp = (c, t, dt, tau) => t + (c - t) * Math.exp(-Math.min(dt, .1) / tau);
  const BG = [5 / 255, 18 / 255, 27 / 255];

  let stop = null;
  function mount(section) {
    if (stop) stop();
    const canvas = section.querySelector('canvas');
    const mask2d = document.createElement('canvas'), mctx = mask2d.getContext('2d');
    const opts = { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power' };
    let gl = canvas.getContext('webgl2', opts), internal = 0, ftype = 0, filter = 0;
    if (gl) { if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) { internal = gl.RGBA16F; ftype = gl.HALF_FLOAT; filter = gl.LINEAR; } else gl = null; }
    if (!gl) { const g1 = canvas.getContext('webgl', opts); const hf = g1 && g1.getExtension('OES_texture_half_float'); if (g1 && hf) { gl = g1; internal = g1.RGBA; ftype = hf.HALF_FLOAT_OES; filter = g1.getExtension('OES_texture_half_float_linear') ? g1.LINEAR : g1.NEAREST; } }

    let W = 0, H = 0, raf = 0, visible = false, last = 0, time = 0, inn = 0, seen = false, hasPrev = false, prevX = 0, prevY = 0, prevT = 0, pending = false, sa = [0, 0], sb = [0, 0], sf = [0, 0], dead = false;
    const progs = {}; let ok = false, maskTex = null, vel = null, dye = null, prs = null, curlF = null, divF = null; const made = [];

    function bake(tw, th) {
      mask2d.width = tw; mask2d.height = th; const s = tw / W;
      mctx.setTransform(s, 0, 0, s, 0, 0); mctx.fillStyle = '#000'; mctx.fillRect(0, 0, W, H);
      mctx.font = FONT(100); const m = mctx.measureText(WORD).width;
      const fs = W * 0.72 * 100 / m;
      mctx.font = FONT(fs.toFixed(1)); mctx.textAlign = 'center'; mctx.textBaseline = 'alphabetic';
      mctx.fillStyle = '#fff'; mctx.shadowColor = '#fff'; mctx.shadowBlur = fs * 0.05 * s;
      mctx.fillText(WORD, W / 2, H - W * 0.045);
    }
    if (gl) {
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      ok = true;
      for (const k in SH) {
        const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, SH[k])); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { ok = false; break; }
        const cache = {}; progs[k] = { p, a: gl.getAttribLocation(p, 'p'), u: (n) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
      }
      if (ok) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); maskTex = gl.createTexture(); }
    }
    function fbo(w, h) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, ftype, null);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) ok = false;
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const o = { t, f, w, h }; made.push(o); return o;
    }
    const pair = (w, h) => { const o = { r: fbo(w, h), w: fbo(w, h), swap: () => { const x = o.r; o.r = o.w; o.w = x; } }; return o; };
    const drop = () => { for (const o of made.splice(0)) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } };
    function run(name, out, w, h, tex, num) {
      const pr = progs[name]; gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, w, h); gl.useProgram(pr.p);
      gl.enableVertexAttribArray(pr.a); gl.vertexAttribPointer(pr.a, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(pr.u('px'), 1 / w, 1 / h);
      let i = 0; for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(pr.u(k), i++); }
      for (const k in num) { const x = num[k]; if (typeof x === 'number') gl.uniform1f(pr.u(k), x); else if (x.length === 2) gl.uniform2f(pr.u(k), x[0], x[1]); else gl.uniform3f(pr.u(k), x[0], x[1], x[2]); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function resize() {
      const r = section.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(stageH(W) * 0 + 1, Math.round(r.height));
      const dpr = Math.min(devicePixelRatio || 1, 1.25); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const gs = grids(W, H);
      if (gl && ok && maskTex) {
        bake(gs.dw, gs.dh);
        gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask2d); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        drop(); vel = pair(gs.vw, gs.vh); prs = pair(gs.vw, gs.vh); dye = pair(gs.dw, gs.dh); curlF = fbo(gs.vw, gs.vh); divF = fbo(gs.vw, gs.vh);
        if (still) settle();
      } else bake(canvas.width, canvas.height);
      draw();
    }
    function step(dt) {
      if (!gl || !ok || !vel) return;
      const vw = vel.r.w, vh = vel.r.h, asp = vw / vh, f = pending ? sf : [0, 0]; pending = false;
      run('curl', curlF, vw, vh, { u: vel.r.t }, {});
      run('vort', vel.w, vw, vh, { u: vel.r.t, c: curlF.t }, { k: 9, dt }); vel.swap();
      run('force', vel.w, vw, vh, { u: vel.r.t, d: dye.r.t, m: maskTex }, { dt, t: time, asp, buoy: 110, rad: 0.09, a: sa, b: sb, force: [f[0] * vw * 1.6, f[1] * vh * 1.6] }); vel.swap();
      run('div', divF, vw, vh, { u: vel.r.t }, {});
      run('clr', prs.w, vw, vh, { p: prs.r.t }, { k: 0.8 }); prs.swap();
      for (let i = 0; i < 16; i++) { run('pres', prs.w, vw, vh, { p: prs.r.t, dv: divF.t }, {}); prs.swap(); }
      run('grad', vel.w, vw, vh, { p: prs.r.t, u: vel.r.t }, {}); vel.swap();
      run('adv', vel.w, vw, vh, { u: vel.r.t, s: vel.r.t }, { vpx: [1 / vw, 1 / vh], dt, diss: 0.35 }); vel.swap();
      run('adv', dye.w, dye.r.w, dye.r.h, { u: vel.r.t, s: dye.r.t }, { vpx: [1 / vw, 1 / vh], dt, diss: 1.3 }); dye.swap();
      run('src', dye.w, dye.r.w, dye.r.h, { d: dye.r.t, m: maskTex }, { t: time, asp, feed: 1 - Math.exp(-dt / 0.45), inn }); dye.swap();
    }
    function settle() { inn = 1; for (let i = 0; i < 180; i++) { time += 1 / 60; step(1 / 60); } }
    function draw() {
      if (gl && ok && dye) { run('show', null, canvas.width, canvas.height, { d: dye.r.t }, { dpx: [1 / dye.r.w, 1 / dye.r.h], bg: BG }); return; }
      const c = canvas.getContext('2d'); if (!c) return;
      c.fillStyle = '#05121b'; c.fillRect(0, 0, canvas.width, canvas.height); c.filter = `blur(${Math.round(canvas.width / 300)}px)`;
      c.globalAlpha = .9; c.drawImage(mask2d, 0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#01AEF0'; c.fillRect(0, 0, canvas.width, canvas.height);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none';
    }
    function frame(now) {
      raf = 0; if (!visible || dead || document.hidden) return;
      const dt = last ? Math.min((now - last) / 1000, 1 / 40) : 1 / 60; last = now; time += dt;
      inn = damp(inn, seen ? 1 : 0, dt, 0.9); step(dt); draw(); raf = requestAnimationFrame(frame);
    }
    const start = () => { if (raf || still || dead) return; last = 0; raf = requestAnimationFrame(frame); };
    function move(e) {
      const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height, now = performance.now();
      if (hasPrev) {
        const dtm = Math.max((now - prevT) / 1000, 1 / 120); let fx = (x - prevX) / dtm, fy = (y - prevY) / dtm;
        const m = Math.hypot(fx * (r.width / r.height), fy); if (m > 4) { fx *= 4 / m; fy *= 4 / m; }
        if (!pending) sa = [prevX, prevY]; sb = [x, y]; sf = [fx, fy]; pending = true;
      }
      prevX = x; prevY = y; prevT = now; hasPrev = true;
    }
    const leave = () => { hasPrev = false; };
    const io = new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; if (visible) { seen = true; still ? draw() : start(); } }), { threshold: 0.15 });
    const ro = new ResizeObserver(() => resize());
    const vis = () => { if (!document.hidden) start(); };
    (document.fonts ? document.fonts.load(FONT(100)).catch(() => {}) : Promise.resolve()).then(() => {
      if (dead) return; ro.observe(section); io.observe(section); resize();
    });
    canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave); canvas.addEventListener('pointercancel', leave);
    document.addEventListener('visibilitychange', vis);
    stop = () => { dead = true; io.disconnect(); ro.disconnect(); if (raf) cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); if (gl && ok) drop(); const lose = gl && gl.getExtension('WEBGL_lose_context'); lose && lose.loseContext(); stop = null; };
  }

  const check = () => { const s = document.getElementById('smoke'); if (s && !s._m) { s._m = 1; mount(s); } else if (!s && stop) stop(); };
  const boot = () => { check(); new MutationObserver(check).observe(document.getElementById('view'), { childList: true }); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
