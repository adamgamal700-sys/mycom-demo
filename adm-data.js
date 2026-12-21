/* Admin data layer (demo). Runs after catalogue.js and before app.js.
   Admin edits live in localStorage 'mcd-adm' only (this demo has no server): price, discount %, stock, hidden, manual topics.
   Auto topics are derived from real catalogue data only (no invented sales, ratings or scarcity).
   window.PROD keeps visible products; window.PROD_ALL keeps every product for the admin panel. */
(function () {
  const KEY = 'mcd-adm';
  const SOCIAL = [['tg', 'Telegram', 'telegram-logo', 'https://t.me/mycomuz'], ['ig', 'Instagram', 'instagram-logo', 'https://instagram.com/mycom.uz'], ['yt', 'YouTube', 'youtube-logo', 'https://youtube.com/@mycomuz'], ['fb', 'Facebook', 'facebook-logo', 'https://facebook.com/mycom.uz']];
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const base = window.PROD.slice();
  base.forEach((p) => { p.p0base = p.p0base || p.p; });
  const all = base.slice(); // stays the same array (window.PROD_ALL); products added in the admin are merged in on every apply
  // products the owner added in the admin: a.add = [{ id, c, b, k, ku, m, mu, nu, p, big, sub, f, s, su, i: [photos], d: [ru, uz] }]
  function merge(a) {
    all.length = 0; base.forEach((p) => all.push(p));
    (a.add || []).forEach((n) => { const p = Object.assign({}, n, { _new: true }); p.p0base = +n.p || 0; p.f = p.f || {}; p.s = p.s || []; p.su = p.su || []; if (!base.some((x) => x.id === p.id)) all.push(p); });
  }

  // built-in topics. Manual ones are set per product in the admin; auto ones follow a rule over the data.
  const TOPICS = [
    { id: 'sale', ru: 'Скидка', uz: 'Chegirma', tone: 'hot', kind: 'auto', rule: 'Есть скидка у товара' },
    { id: 'new', ru: 'Новинка', uz: 'Yangi', tone: 'cy', kind: 'manual' },
    { id: 'hit', ru: 'Хит', uz: 'Xit', tone: 'gold', kind: 'manual' },
    { id: 'rec', ru: 'Рекомендуем', uz: 'Tavsiya', tone: 'cy', kind: 'manual' },
    { id: 'esport', ru: 'Для киберспорта', uz: 'Kibersport uchun', tone: 'violet', kind: 'auto', rule: 'Монитор 240 Гц и выше' },
    { id: 'rtx50', ru: 'RTX 50', uz: 'RTX 50', tone: 'green', kind: 'auto', rule: 'Видеокарта или ПК с GeForce RTX 50' },
    { id: 'wireless', ru: 'Беспроводная', uz: 'Simsiz', tone: 'cy', kind: 'auto', rule: 'Клавиатура, мышь или наушники без провода' },
    { id: 'flag', ru: 'Флагман', uz: 'Flagman', tone: 'gold', kind: 'auto', rule: 'Самый мощный (дорогой) товар в категории' },
    { id: 'entry', ru: 'Доступная цена', uz: 'Qulay narx', tone: 'green', kind: 'auto', rule: 'Самый доступный товар в категории' },
  ];
  const DEF_AUTO = { sale: true, esport: true, rtx50: true, wireless: true, flag: false, entry: false };

  const rules = {
    sale: (p) => p.disc > 0,
    esport: (p) => p.c === 'mon' && parseInt(p.big, 10) >= 240,
    rtx50: (p) => (p.c === 'gpu' || p.c === 'pc') && /RTX\s?50\d0/i.test(p.m + ' ' + (p.big || '') + ' ' + JSON.stringify(p.s || {})),
    wireless: (p) => ['kbd', 'mse', 'hph'].includes(p.c) && (p.f || {}).conn === 'wl',
    flag: (p, ctx) => ctx.max[p.c] === p.id,
    entry: (p, ctx) => ctx.min[p.c] === p.id,
  };

  // custom topic rule over base data: { t: 'cat'|'brand'|'under'|'over', v }
  const customHit = (t, p) => { const r = t.rule; if (!r || !r.t) return false; const v = r.v;
    return r.t === 'cat' ? p.c === v : r.t === 'brand' ? String(p.b).toLowerCase() === String(v).toLowerCase() : r.t === 'under' ? p.p0base <= +v : r.t === 'over' ? p.p0base >= +v : false; };
  function apply() {
    const a = read(); merge(a); const prod = a.prod || {}; const auto = Object.assign({}, DEF_AUTO, a.auto || {});
    const custom = (a.topics || []).map((x) => Object.assign({ kind: x.rule && x.rule.t ? 'auto' : 'manual', tone: 'cy', custom: true }, x));
    window.TOPICS = TOPICS.concat(custom);
    window.TOPIC_AUTO = auto;
    all.forEach((p) => {
      const o = prod[p.id] || {};
      const base = o.price > 0 ? o.price : p.p0base;
      p.mtags = (o.tags || []).filter((id) => window.TOPICS.some((t) => t.id === id));
      const ctags = custom.filter((t) => t.kind === 'auto' && auto[t.id] !== false && customHit(t, p)).map((t) => t.id);
      p.ctags = ctags;
      // discount: the product's own % wins; otherwise the biggest % of a topic it carries (owner-set, never invented)
      const tdisc = Math.max(0, ...custom.filter((t) => t.disc > 0 && (p.mtags.includes(t.id) || ctags.includes(t.id))).map((t) => +t.disc));
      const disc = Math.max(0, Math.min(90, +o.disc || tdisc || 0));
      p.disc = disc; p.p0 = disc ? base : 0; p.p = disc ? Math.round(base * (1 - disc / 100) / 1000) * 1000 : base;
      // quantity on hand (admin only; customers never see the number). Empty = not counted. At 0 the product switches to 'to order'.
      p.qty = o.qty === undefined || o.qty === null || o.qty === '' ? null : Math.max(0, +o.qty || 0);
      p.stock = p.qty === 0 ? 'order' : o.stock || 'in'; p.hidden = !!o.hidden;
    });
    const vis = all.filter((p) => !p.hidden);
    const ctx = { max: {}, min: {} };
    vis.forEach((p) => { const mx = ctx.max[p.c] && all.find((x) => x.id === ctx.max[p.c]); const mn = ctx.min[p.c] && all.find((x) => x.id === ctx.min[p.c]); if (!mx || p.p > mx.p) ctx.max[p.c] = p.id; if (!mn || p.p < mn.p) ctx.min[p.c] = p.id; });
    all.forEach((p) => {
      const autoT = TOPICS.filter((t) => t.kind === 'auto' && auto[t.id] && rules[t.id] && rules[t.id](p, ctx)).map((t) => t.id);
      p.tags = [...new Set([...(p.disc && auto.sale !== false ? ['sale'] : []), ...p.mtags, ...p.ctags, ...autoT.filter((x) => x !== 'sale')])];
    });
    return vis;
  }
  window.PROD_ALL = all;
  window.PROD = apply();
  const reapply = () => { const v = apply(); window.PROD.length = 0; v.forEach((p) => window.PROD.push(p)); return v; };
  window.ADMDATA = { KEY, read, write(a) { let ok = true; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { ok = false; } reapply(); return ok; }, size: () => (localStorage.getItem(KEY) || '').length, apply: reapply,
    // store social links (owner can edit them in Settings); defaults are MYCOM's own public accounts
    social() { const s = read().social || {}; return SOCIAL.map(([k, n, i, u]) => ({ k, n, i, url: s[k] && s[k].url !== undefined ? s[k].url : u, on: !(s[k] && s[k].off) })); },
    // an order takes its items from stock (sign -1); a cancelled order puts them back (sign +1). Only counted products change.
    take(items, sign = -1) { const a = read(); a.prod = a.prod || {}; let ch = false; (items || []).forEach((it) => { const o = a.prod[it.id]; if (!o || o.qty === undefined || o.qty === null || o.qty === '') return; o.qty = Math.max(0, +o.qty + sign * (+it.q || 1)); ch = true; }); if (ch) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} reapply(); } return ch; }, rules, DEF_AUTO, TOPICS_BUILTIN: TOPICS };
})();
