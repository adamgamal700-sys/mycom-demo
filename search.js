/* Smart search: typos, wrong keyboard layout, slang, letters typed instead of digits, joined words, budget. No network. */
(function () {
  const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[ʻʼ'‘’`″"]/g, '').replace(/[×]/g, 'x');
  const keys = {}; "qwertyuiop[]asdfghjkl;'zxcvbnm,.".split('').forEach((c, i) => { keys[c] = 'йцукенгшщзхъфывапролджэячсмитьбю'[i]; });
  const back = Object.fromEntries(Object.entries(keys).map(([a, b]) => [b, a]));
  const SYN = { видюха: 'видеокарт', видяха: 'видеокарт', видео: 'видеокарт', gpu: 'видеокарт', моник: 'монитор', экран: 'монитор', display: 'монитор', ekran: 'монитор', мышка: 'мыш', мышки: 'мыш', mouse: 'мыш', sichqon: 'мыш', mishka: 'мыш', клава: 'клавиатур', keyboard: 'клавиатур', klava: 'клавиатур', наушник: 'наушник', headset: 'наушник', naushnik: 'наушник', гарнитура: 'наушник', quloqchin: 'наушник', проц: 'процессор', cpu: 'процессор', protsessor: 'процессор', ноут: 'ноутбук', laptop: 'ноутбук', noutbuk: 'ноутбук', комп: 'игровые пк', компьютер: 'игровые пк', kompyuter: 'игровые пк', пк: 'игровые пк', pc: 'игровые пк', стул: 'кресл', chair: 'кресл', kreslo: 'кресл', корпус: 'корпус', case: 'корпус', korpus: 'корпус', зотак: 'zotac', асус: 'asus', рязань: 'ryzen', райзен: 'ryzen', интел: 'intel', рейзер: 'razer', гигабайт: 'gigabyte', алиенвар: 'alienware', белый: 'бел', белая: 'бел', белые: 'бел', черный: 'черн', черная: 'черн', черные: 'черн', simsiz: 'беспровод', oq: 'бел', qora: 'черн', тихая: 'silent', тихие: 'silent', тихая_: 'silent', бесшумная: 'silent', бесшумные: 'silent', jim: 'silent' };
  const STOP = /^(для|и|с|на|в|мне|нужен|нужна|нужны|купить|хочу|сум|som|sum|uchun|kerak|menga|va|игр|игры|oyin)$/;
  let IDX, VOC;
  function index() {
    const cat = Object.fromEntries(CAT.map((c) => [c.id, c]));
    IDX = PROD.map((p) => { const c = cat[p.c]; const name = norm([p.k, p.b, p.m, p.nu, c.ru, c.uz].join(' ')); const all = name + ' ' + norm(p.s.map((x) => x[1]).join(' ')) + (p.c === 'hph' ? ' наушник' : '') + (p.f.conn === 'wl' ? ' беспроводн' : '') + ' ' + p.id.toLowerCase(); return { p, name, all, ns: all.replace(/\s/g, '') }; });
    VOC = [...new Set(IDX.flatMap((x) => x.name.split(/[\s,/()]+/)).filter((w) => w.length > 2))];
  }
  const lev = (a, b) => { const m = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let q = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, q + (a[i - 1] === b[j - 1] ? 0 : 1)); q = t; } } return m[b.length]; };
  const stems = (w) => (w.length >= 7 ? [w, w.slice(0, -1), w.slice(0, -2)] : w.length >= 5 ? [w, w.slice(0, -1)] : [w]);
  const hit = (w) => stems(w).find((s) => IDX.some((x) => x.all.includes(s) || x.ns.includes(s)));
  window.smartSearch = function (q) {
    if (!IDX) index();
    const notes = []; let max = Infinity, min = 0;
    let s = ' ' + norm(q).replace(/(\d)\s+(?=\d{3}(?!\d))/g, '$1') + ' ';
    s = s.replace(/(^|\s)(до|от|dan|gacha)?\s*(\d+(?:[.,]\d+)?)\s*(миллион\w*|млн|mln|million|м|тыс|ming|к)?\s*(gacha|dan)?(?=\s)/g, (m, _, a, n, u, z) => {
      const d = a || z; if (!d && !u) return m; let v = parseFloat(n.replace(',', '.'));
      if (/^(м|m)/.test(u || '') && u !== 'ming') v *= 1e6; else if (u) v *= 1e3; else if (v < 100) v *= 1e6; else if (v < 10000) return m;
      if (d === 'от' || d === 'dan') { min = v; notes.push(['min', v]); } else { max = v; notes.push(['max', v]); } return ' '; });
    const words = s.trim().split(/\s+/).filter((w) => w && !STOP.test(w)).map((w) => {
      if (/\d/.test(w) && /[oоз]/.test(w)) { const f = w.replace(/(?<=\d)[oо]|[oо](?=\d)/g, '0').replace(/(?<=\d)[oо]/g, '0'); if (f !== w) { notes.push(['typo', f]); w = f; } }
      const syn = SYN[w] || SYN[w.slice(0, -1)]; if (syn) return syn;
      const h = hit(w); if (h) return h;
      for (const map of [keys, back]) { const r = [...w].map((c) => map[c] || c).join(''); if (r !== w) { const sr = SYN[r]; const hr = sr || (r.length > 1 && hit(r)); if (hr) { notes.push(['layout', r]); return hr; } } }
      let best = null, bd = 9; for (const v of VOC) { if (Math.abs(v.length - w.length) > 2) continue; const d = lev(w, v); if (d < bd) { bd = d; best = v; } }
      for (const v in SYN) { const d = lev(w, v); if (v.length > 3 && d < bd) { bd = d; best = v; } }
      if (w.length > 3 && bd <= Math.max(1, Math.floor(w.length / 3))) { notes.push(['typo', best]); return SYN[best] || best; }
      return w; });
    const score = (x) => words.reduce((a, w) => a + (x.name.includes(w) ? 3 : 1), 0);
    const items = IDX.filter((x) => x.p.price !== 0 && x.p.p <= max && x.p.p >= min && words.every((w) => x.all.includes(w) || x.ns.includes(w)))
      .sort((a, b) => score(b) - score(a) || (max < Infinity ? b.p.p - a.p.p : a.p.p - b.p.p)).map((x) => x.p);
    const cats = words.length ? CAT.filter((c) => words.some((w) => norm(c.ru + ' ' + c.uz).includes(w))) : [];
    return { items, cats, notes };
  };
})();
