/* admin.js: demo admin panel at #/admin (overview, products, topics, orders, settings).
   DEMO ONLY: no password and no server. The "admin session" and every edit live in this browser's localStorage.
   A real admin needs server-side sign-in, roles and an audit log before launch. Discounts appear only when set here. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SES = 'mcd-admin-on';
  const isOn = () => { try { return localStorage.getItem(SES) === '1'; } catch (e) { return false; } };
  const setOn = (v) => { try { v ? localStorage.setItem(SES, '1') : localStorage.removeItem(SES); } catch (e) {} };
  const M = () => window.MCD;
  const tr = (ru, uz) => (document.documentElement.lang === 'uz' ? uz : ru);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = () => window.ADMDATA;
  const data = () => D().read();
  const save = (a) => D().write(a);
  const num = (n) => new Intl.NumberFormat('ru-RU').format(Math.round(n || 0)).replace(/\s/g, '\u00a0');
  const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="icons.svg#i-${n}"/></svg>`;
  const TONES = [['cy', tr('Голубой', 'Moviy')], ['hot', tr('Красный', 'Qizil')], ['gold', tr('Золотой', 'Oltin')], ['green', tr('Зелёный', 'Yashil')], ['violet', tr('Фиолетовый', 'Binafsha')]];
  const tname = (t) => (tr('ru', 'uz') === 'uz' ? t.uz || t.ru : t.ru);
  const orders = () => { try { return JSON.parse(localStorage.getItem('mcd-orders')) || []; } catch (e) { return []; } };
  const setOrders = (o) => { try { localStorage.setItem('mcd-orders', JSON.stringify(o)); } catch (e) {} };
  let q = '', fc = '';

  function render(view, tab) {
    tab = tab || 'dash';
    if (tab === 'join') { view.innerHTML = join(); wire(view); return; }
    if (!isOn() || !me()) { setOn(isOn() && !!me()); view.innerHTML = login(); wire(view); return; }
    // sections grouped by what the person is doing; each one has a title and one line that says what it is for
    const NAV = [
      ['', [['dash', 'gauge', tr('Обзор', 'Umumiy'), tr('Что происходит в магазине', 'Doʻkonda nima boʻlyapti')]]],
      [tr('Продажи', 'Savdo'), [
        ['orders', 'shopping-bag', tr('Заказы', 'Buyurtmalar'), tr('Кто заказал, на какую сумму и какой статус', 'Kim buyurtma berdi, qancha va holati')],
        ['prod', 'package', tr('Товары', 'Tovarlar'), tr('Цены, скидки, наличие и топики', 'Narx, chegirma, mavjudlik va teglar')],
        ['add', 'plus', tab === 'add' && editId() ? tr('Изменить товар', 'Tovarni tahrirlash') : tr('Добавить товар', 'Tovar qoʻshish'), tr('Фото, цена, характеристики и описание', 'Rasm, narx, xususiyatlar va tavsif')]]],
      [tr('Витрина', 'Vitrina'), [
        ['hero', 'image', tr('Главный баннер', 'Asosiy banner'), tr('Слайды на главной странице', 'Bosh sahifadagi slaydlar')],
        ['topics', 'tag', tr('Топики и скидки', 'Teglar va chegirmalar'), tr('Метки на карточках и правила для них', 'Kartochkadagi teglar va ularning qoidalari')]]],
      [tr('Подключения', 'Ulanishlar'), [
        ['bot', 'telegram-logo', tr('Telegram-бот', 'Telegram-bot'), tr('Сообщения о заказах в Telegram', 'Buyurtmalar haqida Telegram xabarlari')],
        ['ai', 'robot', tr('AI-агент', 'AI-agent'), tr('Помощник, который отвечает покупателям', 'Xaridorlarga javob beradigan yordamchi')]]],
      [tr('Управление', 'Boshqaruv'), [
        ['staff', 'users-three', tr('Сотрудники', 'Xodimlar'), tr('Кто входит в админку и что может менять', 'Kim admin panelga kiradi va nimani oʻzgartira oladi')],
        ['set', 'gear-six', tr('Настройки', 'Sozlamalar'), tr('Новогодний режим и соцсети', 'Yangi yil rejimi va ijtimoiy tarmoqlar')]]],
    ].map(([g, l]) => [g, l.filter(([k]) => TABPERM[k]())]).filter(([, l]) => l.length);
    const m = me(), allowed = (TABPERM[tab] || TABPERM.dash)();
    const cur = NAV.flatMap((x) => x[1]).find((x) => x[0] === tab) || (allowed ? NAV[0][1][0] : ['', '', tr('Нет доступа', 'Ruxsat yoʻq'), '']);
    const fresh = can('orders') ? orders().filter((o) => o.st === 'new').length : 0;
    const link = ([k, i, n]) => `<a href="#/admin/${k}"${k === tab ? ' aria-current="page"' : ''}>${ic(i)}<span>${n}</span>${k === 'orders' && fresh ? `<b class="nb">${fresh}<i class="vh"> ${tr('новых', 'yangi')}</i></b>` : ''}</a>`;
    view.innerHTML = `<div class="wrap adm">
      <aside class="adm-side">
        <div class="adm-top"><span class="av">${m.owner ? ic('lock-simple') : esc(m.name[0].toUpperCase())}</span><span class="pn" title="${esc(m.email || '')}"><b>${esc(m.name)}</b><small>${m.owner ? tr('Владелец', 'Egasi') : esc(rname(m.role))}</small></span>
          <button class="btn sec adm-menu" type="button" data-adm="menu" aria-expanded="false" aria-controls="admnav">${ic('list')}${tr('Разделы', 'Boʻlimlar')}</button></div>
        <nav class="adm-nav adm-tabs" id="admnav" aria-label="${tr('Разделы админ-панели', 'Admin panel boʻlimlari')}">${NAV.map(([g, l]) => `<div class="ng">${g ? `<p>${g}</p>` : ''}${l.map(link).join('')}</div>`).join('')}
          <div class="ng nend"><a href="#/">${ic('storefront')}<span>${tr('Открыть магазин', 'Doʻkonni ochish')}</span></a><button type="button" data-adm="out">${ic('sign-out')}<span>${tr('Выйти', 'Chiqish')}</span></button></div></nav>
      </aside>
      <div class="adm-main"><header class="adm-h"><div><h1 tabindex="-1">${cur[2]}</h1><p class="muted">${cur[3]}</p></div><span class="demo-n">${tr('Демо: данные только в этом браузере', 'Demo: maʼlumotlar faqat shu brauzerda')}</span></header>
      <div class="adm-body">${allowed ? ({ dash, prod, add, hero, topics, orders: ord, bot, ai, set, staff }[tab] || dash)() : denied()}</div></div></div>`;
    if (tab === 'prod') lockFields(view);
    wire(view, tab);
    if (tab === 'add') addWire(view);
    if (tab === 'hero') heroWire(view);
  }

  const login = () => `<div class="wrap adm"><div class="adm-login panel">
    <div class="okc">${ic('wrench')}</div>
    <h1 tabindex="-1">${tr('Вход для администратора', 'Administrator kirishi')}</h1>
    <p class="muted">${tr('Это демо: настоящий вход с паролем и ролями появится вместе с сервером. Сейчас вход без пароля, а данные хранятся только в этом браузере.', 'Bu demo: parol va rollar bilan haqiqiy kirish server bilan birga qoʻshiladi. Hozir kirish parolsiz, maʼlumotlar faqat shu brauzerda saqlanadi.')}</p>
    <button class="btn pri" data-adm="in">${ic('check')}${tr('Войти как владелец (демо)', 'Egasi sifatida kirish (demo)')}</button>
    <div class="or"><span>${tr('или', 'yoki')}</span></div>
    <form id="glog" class="glog" novalidate><label for="g-em">${tr('Сотрудник: ваш Gmail', 'Xodim: Gmail manzilingiz')}</label><input id="g-em" name="em" type="email" autocomplete="email" placeholder="name@gmail.com" required><small class="err" id="er-gem" role="alert"></small>
      <button class="btn sec gbtn" type="submit">${ic('google-logo')}${tr('Войти через Google (демо)', 'Google orqali kirish (demo)')}</button></form>
    <a class="link" href="#/">${tr('Вернуться в магазин', 'Doʻkonga qaytish')}</a></div></div>`;

  function dash() {
    const all = window.PROD_ALL, a = data(), o = orders();
    const disc = all.filter((p) => p.disc > 0).length, hid = all.filter((p) => p.hidden).length, tagged = all.filter((p) => p.tags.length).length;
    const stat = (n, l, i) => `<div class="ad-card stat">${ic(i)}<b class="num">${n}</b><span>${l}</span></div>`;
    return `<div class="stats">${stat(all.length - hid, tr('товаров на витрине', 'vitrinada'), 'package')}${stat(disc, tr('со скидкой', 'chegirmada'), 'credit-card')}${stat(tagged, tr('с топиками', 'tegli'), 'sliders-horizontal')}${stat(o.length, tr('демо-заказов', 'demo buyurtma'), 'shopping-bag')}</div>
      <div class="ad-card"><h2>${tr('Последние заказы', 'Soʻnggi buyurtmalar')}</h2>${o.length ? orderTable(o.slice(0, 5), false) : `<p class="muted">${tr('Пока нет. Оформите тестовый заказ в магазине, и он появится здесь.', 'Hozircha yoʻq. Doʻkonda sinov buyurtma bering, u shu yerda chiqadi.')}</p>`}</div>
      <div class="ad-card"><h2>${tr('Быстро', 'Tezkor')}</h2><div class="adm-quick"><a class="btn sec" href="#/admin/prod">${ic('package')}${tr('Цены и скидки', 'Narx va chegirmalar')}</a><a class="btn sec" href="#/admin/topics">${ic('plus')}${tr('Новый топик', 'Yangi teg')}</a><span class="muted">${hid ? `${hid} ${tr('скрыто', 'yashirin')}` : ''}${a.prod ? '' : ''}</span></div></div>`;
  }

  function prod() {
    const all = window.PROD_ALL, C = window.CAT, a = data(), P = a.prod || {};
    const ql = q.toLowerCase();
    const list = all.filter((p) => (!fc || p.c === fc) && (!ql || (p.b + ' ' + p.m + ' ' + p.id).toLowerCase().includes(ql)));
    const topics = window.TOPICS.filter((t) => t.kind === 'manual');
    return `<div class="adm-row"><a class="btn pri" href="#/admin/add">${ic('plus')}${tr('Добавить товар', 'Tovar qoʻshish')}</a></div><div class="ad-card adm-bulk"><h2>${tr('Скидка на группу', 'Guruhga chegirma')}</h2>
        <div class="adm-row"><select id="bkC" aria-label="${tr('Категория', 'Kategoriya')}"><option value="">${tr('Все категории', 'Barcha kategoriyalar')}</option>${C.map((c) => `<option value="${c.id}">${esc(tr(c.ru, c.uz))}</option>`).join('')}</select>
        <label class="adm-num"><input id="bkD" type="number" min="0" max="90" value="10" inputmode="numeric" aria-label="%"><span>%</span></label>
        <button class="btn pri" data-adm="bulk">${tr('Применить', 'Qoʻllash')}</button><button class="btn sec" data-adm="bulk0">${tr('Убрать скидки', 'Chegirmani olib tashlash')}</button></div>
        <p class="muted small">${tr('Скидки показываются покупателям только те, что вы задали здесь.', 'Xaridorlarga faqat shu yerda belgilangan chegirmalar koʻrinadi.')}</p></div>
      <div class="ad-card"><div class="adm-row"><input id="aq" type="search" placeholder="${tr('Поиск: бренд, модель, код', 'Qidiruv: brend, model, kod')}" value="${esc(q)}" aria-label="${tr('Поиск', 'Qidiruv')}">
        <select id="ac" aria-label="${tr('Категория', 'Kategoriya')}"><option value="">${tr('Все', 'Hammasi')}</option>${C.map((c) => `<option value="${c.id}"${fc === c.id ? ' selected' : ''}>${esc(tr(c.ru, c.uz))}</option>`).join('')}</select><span class="muted">${list.length}</span></div>
      <div class="adm-table" role="table">
        <div class="tr th" role="row"><span>${tr('Товар', 'Tovar')}</span><span>${tr('Цена', 'Narx')}</span><span>%</span><span>${tr('Итого', 'Jami')}</span><span>${tr('Кол-во', 'Soni')}</span><span>${tr('Наличие', 'Mavjudlik')}</span><span>${tr('Топики', 'Teglar')}</span><span>${tr('Витрина', 'Vitrina')}</span></div>
        ${list.map((p) => { const o = P[p.id] || {}; return `<div class="tr" role="row" data-id="${esc(p.id)}">
          <span class="pn"><b>${esc(p.b)} ${esc(p.m)}</b><small>${esc(p.id)}${p._new ? ` · <a class="link" href="#/admin/add/${esc(p.id)}">${tr('Изменить', 'Tahrirlash')}</a> · <a class="link" href="#/p/${esc(p.id)}">${tr('В магазине', 'Doʻkonda')}</a>` : ''}</small></span>
          <label class="cell c-p"><i>${tr('Цена', 'Narx')}</i><input type="number" min="0" step="1000" data-f="price" value="${o.price || p.p0base}" aria-label="${tr('Цена', 'Narx')}"></label>
          <label class="cell c-d"><i>${tr('Скидка, %', 'Chegirma, %')}</i><input type="number" min="0" max="90" data-f="disc" value="${o.disc || ''}" placeholder="${p.disc && !o.disc ? p.disc : '0'}" aria-label="%"></label>
<span class="num fin">${num(p.p)}${p.p0 ? `<s>${num(p.p0)}</s>` : ''}</span>
          <label class="cell c-q"><i>${tr('Кол-во', 'Soni')}</i><input data-f="qty" type="number" min="0" step="1" inputmode="numeric" class="qty${p.qty === 0 ? ' zero' : p.qty != null && p.qty <= 3 ? ' low' : ''}" value="${p.qty == null ? '' : p.qty}" placeholder="∞" aria-label="${tr('Количество на складе', 'Ombordagi soni')}" title="${tr('Пусто = не считать', 'Bo‘sh = hisoblanmaydi')}"></label>
          <label class="cell c-s"><i>${tr('Наличие', 'Mavjudlik')}</i><select data-f="stock" aria-label="${tr('Наличие', 'Mavjudlik')}"><option value="in">${tr('В наличии', 'Mavjud')}</option><option value="order"${p.stock === 'order' ? ' selected' : ''}>${tr('Под заказ', 'Buyurtmaga')}</option></select></label>
          <span class="tg">${topics.map((t) => `<button type="button" class="tag t-${t.tone}${p.mtags.includes(t.id) ? '' : ' off'}" data-tg="${esc(t.id)}" aria-pressed="${p.mtags.includes(t.id)}">${esc(tname(t))}</button>`).join('')}${p.tags.filter((id) => !p.mtags.includes(id)).map((id) => { const t = window.TOPICS.find((x) => x.id === id); return t ? `<span class="tag t-${t.tone} auto" title="${tr('автоматически', 'avtomatik')}">${esc(tname(t))}</span>` : ''; }).join('')}</span>
          <label class="sw2"><input type="checkbox" data-f="vis"${p.hidden ? '' : ' checked'}><span></span><i class="vh">${tr('Показывать', 'Koʻrsatish')}</i></label></div>`; }).join('')}
      </div></div>`;
  }

  function topics() {
    const a = data(), auto = Object.assign({}, D().DEF_AUTO, a.auto || {}), C = window.CAT;
    const count = (id) => window.PROD_ALL.filter((p) => p.tags.includes(id)).length;
    const ruleTxt = (t) => t.rule && t.rule.t ? ({ cat: tr('Категория', 'Kategoriya') + ': ' + esc(tr((C.find((c) => c.id === t.rule.v) || {}).ru || t.rule.v, (C.find((c) => c.id === t.rule.v) || {}).uz || t.rule.v)), brand: tr('Бренд', 'Brend') + ': ' + esc(t.rule.v), under: tr('Цена до', 'Narx gacha') + ' ' + num(t.rule.v), over: tr('Цена от', 'Narx dan') + ' ' + num(t.rule.v) })[t.rule.t] : (t.rule || tr('Вручную на товаре', 'Tovarda qoʻlda'));
    return `<div class="ad-card"><h2>${tr('Новый топик', 'Yangi teg')}</h2>
      <form class="adm-new" id="tnew"><input name="ru" required placeholder="${tr('Название (RU)', 'Nomi (RU)')}" aria-label="RU"><input name="uz" placeholder="${tr('Название (UZ)', 'Nomi (UZ)')}" aria-label="UZ">
        <select name="tone" aria-label="${tr('Цвет', 'Rang')}">${TONES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
        <label class="adm-num"><input name="disc" type="number" min="0" max="90" placeholder="0" aria-label="${tr('Скидка', 'Chegirma')}"><span>%</span></label>
        <select name="rt" aria-label="${tr('Автоматически', 'Avtomatik')}"><option value="">${tr('Вручную (выбираю товары)', 'Qoʻlda (tovarlarni tanlayman)')}</option><option value="cat">${tr('Авто: категория', 'Avto: kategoriya')}</option><option value="brand">${tr('Авто: бренд', 'Avto: brend')}</option><option value="under">${tr('Авто: цена до', 'Avto: narx gacha')}</option><option value="over">${tr('Авто: цена от', 'Avto: narx dan')}</option></select>
        <select name="rc" aria-label="${tr('Категория', 'Kategoriya')}" hidden>${C.map((c) => `<option value="${c.id}">${esc(tr(c.ru, c.uz))}</option>`).join('')}</select>
        <input name="rv" placeholder="${tr('Значение', 'Qiymat')}" aria-label="${tr('Значение', 'Qiymat')}" hidden>
        <button class="btn pri">${ic('plus')}${tr('Добавить', 'Qoʻshish')}</button></form>
      <p class="muted small">${tr('Скидка топика действует на все его товары, если у товара нет своей скидки.', 'Teg chegirmasi, agar tovarning oʻz chegirmasi boʻlmasa, uning barcha tovarlariga amal qiladi.')}</p></div>
      <div class="ad-card"><h2>${tr('Все топики', 'Barcha teglar')}</h2><div class="tlist">${window.TOPICS.map((t) => `<div class="trow">
        <span class="tag t-${t.tone}">${esc(tname(t))}${t.disc ? ` −${t.disc}%` : ''}</span>
        <span class="muted">${t.kind === 'auto' ? `${ic('arrows-clockwise')} ${ruleTxt(t)}` : tr('Вручную на товаре', 'Tovarda qoʻlda')}</span>
        <span class="num">${count(t.id)}</span>
        ${t.kind === 'auto' ? `<label class="sw2"><input type="checkbox" data-auto="${esc(t.id)}"${auto[t.id] !== false && (t.custom || auto[t.id]) ? ' checked' : ''}><span></span><i class="vh">${tr('Вкл', 'Yoq')}</i></label>` : '<span></span>'}
        ${t.custom ? `<button class="ib" data-del="${esc(t.id)}" aria-label="${tr('Удалить', 'Oʻchirish')}">${ic('trash')}</button>` : '<span></span>'}</div>`).join('')}</div></div>`;
  }

  const ST = () => ({ new: tr('Новый', 'Yangi'), ok: tr('Подтверждён', 'Tasdiqlangan'), go: tr('Доставляется', 'Yetkazilmoqda'), done: tr('Выполнен', 'Bajarildi'), no: tr('Отменён', 'Bekor qilindi') });
  function orderTable(o, edit) {
    return `<div class="adm-table ord" role="table"><div class="tr th" role="row"><span>№</span><span>${tr('Дата', 'Sana')}</span><span>${tr('Клиент', 'Mijoz')}</span><span>${tr('Сумма', 'Summa')}</span><span>${tr('Статус', 'Holat')}</span></div>
      ${o.map((x, i) => `<div class="tr" role="row"><span class="num">${esc(x.n)}</span><span>${new Date(x.at).toLocaleString(tr('ru-RU', 'uz-UZ'), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><span class="pn"><b>${esc(x.name)}</b><small>${esc(x.phone || '')} ${esc(x.pay || '')}</small></span><span class="num">${num(x.sum)}</span>
      ${edit ? `<select data-ost="${i}" aria-label="${tr('Статус', 'Holat')}">${Object.entries(ST()).map(([k, n]) => `<option value="${k}"${x.st === k ? ' selected' : ''}>${n}</option>`).join('')}</select>` : `<span>${ST()[x.st] || ''}</span>`}</div>`).join('')}</div>`;
  }
  const ord = () => { const o = orders(); return `<div class="ad-card"><h2>${tr('Демо-заказы', 'Demo buyurtmalar')}</h2><p class="muted small">${tr('Заказы из этого браузера. Оплата не проводится.', 'Shu brauzerdan berilgan buyurtmalar. Toʻlov oʻtkazilmaydi.')}</p>${o.length ? orderTable(o, true) : `<p class="muted">${tr('Заказов пока нет.', 'Hozircha buyurtma yoʻq.')}</p>`}</div>`; };
  /* ---------- add / edit a product (photos, names RU+UZ, price, stock, specs, description, topics) ---------- */
  let draft = null; // photos of the form being filled: data URLs, first = main
  const editId = () => (location.hash.split('/')[3] || '');
  const brands = () => [...new Set(window.PROD_ALL.map((p) => p.b).filter(Boolean))].sort();
  const sample = (c) => window.PROD_ALL.find((p) => p.c === c && !p._new) || {};
  const specRow = (k = '', v = '', ku = '', vu = '') => `<div class="srow"><input data-s="k" value="${esc(k)}" placeholder="${tr('Параметр', 'Parametr')}" aria-label="${tr('Параметр', 'Parametr')}"><input data-s="v" value="${esc(v)}" placeholder="${tr('Значение', 'Qiymat')}" aria-label="${tr('Значение', 'Qiymat')}"><input data-s="ku" value="${esc(ku)}" placeholder="${tr('Параметр (UZ)', 'Parametr (UZ)')}" aria-label="UZ"><input data-s="vu" value="${esc(vu)}" placeholder="${tr('Значение (UZ)', 'Qiymat (UZ)')}" aria-label="UZ"><button type="button" class="ib" data-srm aria-label="${tr('Удалить строку', 'Qatorni oʻchirish')}">${ic('x')}</button></div>`;
  const field = (name, label, inner, hint = '') => `<div class="fld"><label for="nf-${name}">${label}</label>${inner}<small class="hint">${hint}</small><small class="err" id="er-${name}" role="alert"></small></div>`;
  function add() {
    const id = editId(), a = data(), cur = id ? (a.add || []).find((x) => x.id === id) : null;
    if (id && !cur) return `<div class="ad-card"><p class="muted">${tr('Этот товар нельзя изменить здесь: редактируются только товары, добавленные в админке.', 'Bu tovarni bu yerda tahrirlab boʻlmaydi.')}</p></div>`;
    const o = (cur && (a.prod || {})[cur.id]) || {};
    const p = cur || { c: 'mse', tags: ['new'] };
    draft = (cur && cur.i ? cur.i.slice() : []);
    const C = window.CAT, sp = cur ? cur.s.map((r, i) => specRow(r[0], r[1], (cur.su[i] || [])[0], (cur.su[i] || [])[1])).join('') : (sample(p.c).s || []).slice(0, 6).map((r, i) => specRow(r[0], '', ((sample(p.c).su || [])[i] || [])[0], '')).join('');
    const mt = window.TOPICS.filter((t) => t.kind === 'manual'), tg = cur ? (o.tags || []) : ['new'];
    return `<form class="ad-card nf" id="nf" novalidate>
      <h2>${cur ? tr('Изменить товар', 'Tovarni tahrirlash') : tr('Новый товар', 'Yangi tovar')}</h2>
      <div class="nf-grid">
        <div class="nf-photos">
          <span class="lbl">${tr('Фото', 'Rasmlar')}</span>
          <div class="drop" id="drop" tabindex="0" role="button" aria-label="${tr('Добавить фото', 'Rasm qoʻshish')}">${ic('image')}<b>${tr('Перетащите фото сюда', 'Rasmni shu yerga torting')}</b><span class="muted">${tr('или нажмите, чтобы выбрать. JPG, PNG, WebP. Первое фото будет главным.', 'yoki tanlash uchun bosing. JPG, PNG, WebP. Birinchi rasm asosiy boʻladi.')}</span><input type="file" id="nf-file" accept="image/*" multiple hidden></div>
          <div class="pics" id="pics"></div>
        </div>
        <div class="nf-main">
          ${field('c', tr('Категория', 'Kategoriya') + ' *', `<select id="nf-c" name="c">${C.map((c) => `<option value="${c.id}"${p.c === c.id ? ' selected' : ''}>${esc(tr(c.ru, c.uz))}</option>`).join('')}</select>`)}
          ${field('b', tr('Бренд', 'Brend') + ' *', `<input id="nf-b" name="b" list="nf-bl" value="${esc(p.b || '')}" autocomplete="off"><datalist id="nf-bl">${brands().map((b) => `<option value="${esc(b)}">`).join('')}</datalist>`)}
          ${field('m', tr('Название (RU)', 'Nomi (RU)') + ' *', `<input id="nf-m" name="m" value="${esc(p.m || '')}">`, tr('Модель без бренда, например: Firebase M6 беспроводная', 'Brendsiz model'))}
          ${field('mu', tr('Название (UZ)', 'Nomi (UZ)'), `<input id="nf-mu" name="mu" value="${esc(cur && cur.mu !== cur.m ? cur.mu : '')}">`, tr('Если пусто, будет как на русском', 'Boʻsh boʻlsa, ruscha nomi olinadi'))}
          ${field('p', tr('Цена, сум', 'Narx, soʻm') + ' *', `<input id="nf-p" name="p" type="number" min="0" step="1000" inputmode="numeric" value="${p.p || ''}">`)}
          ${field('disc', tr('Скидка, %', 'Chegirma, %'), `<input id="nf-disc" name="disc" type="number" min="0" max="90" inputmode="numeric" value="${o.disc || ''}" placeholder="0">`)}
          ${field('stock', tr('Наличие', 'Mavjudlik'), `<select id="nf-stock" name="stock"><option value="in">${tr('В наличии', 'Mavjud')}</option><option value="order"${o.stock === 'order' ? ' selected' : ''}>${tr('Под заказ', 'Buyurtmaga')}</option></select>`)}
          ${field('qty', tr('Количество на складе', 'Ombordagi soni'), `<input id="nf-qty" name="qty" type="number" min="0" step="1" inputmode="numeric" placeholder="∞" value="${o.qty == null ? '' : o.qty}">`, tr('Заказы уменьшают его сами. Пусто = не считать', 'Buyurtmalar uni o‘zi kamaytiradi. Bo‘sh = hisoblanmaydi'))}
          ${field('id', tr('Артикул', 'Artikul'), `<input id="nf-id" name="id" value="${esc(cur ? cur.id : '')}" ${cur ? 'readonly' : ''} placeholder="${tr('Создастся сам', 'Avtomatik')}">`)}
          ${field('big', tr('Крупная надпись на карточке', 'Kartadagi katta yozuv'), `<input id="nf-big" name="big" value="${esc(p.big || '')}" maxlength="14">`, tr('Показывается, пока нет фото. Пусто: первое слово названия', 'Rasm boʻlmasa koʻrinadi'))}
          ${field('sub', tr('Подпись под ней', 'Uning ostidagi yozuv'), `<input id="nf-sub" name="sub" value="${esc(p.sub || '')}" maxlength="24">`)}
          <div class="fld conn"${['mse', 'kbd', 'hph'].includes(p.c) ? '' : ' hidden'}><label for="nf-conn">${tr('Подключение', 'Ulanish')}</label><select id="nf-conn" name="conn"><option value="w">${tr('Проводное', 'Simli')}</option><option value="wl"${(p.f || {}).conn === 'wl' ? ' selected' : ''}>${tr('Беспроводное', 'Simsiz')}</option></select></div>
        </div>
      </div>
      <div class="fld"><span class="lbl">${tr('Характеристики', 'Xususiyatlar')}</span><div class="specs-ed" id="specs-ed">${sp}</div><button type="button" class="btn sec" data-sadd>${ic('plus')}${tr('Строка', 'Qator')}</button></div>
      <div class="nf-two">
        ${field('d', tr('Описание (RU)', 'Tavsif (RU)'), `<textarea id="nf-d" name="d" rows="5">${esc(cur && cur.d ? cur.d[0] : '')}</textarea>`)}
        ${field('du', tr('Описание (UZ)', 'Tavsif (UZ)'), `<textarea id="nf-du" name="du" rows="5">${esc(cur && cur.d ? cur.d[1] : '')}</textarea>`)}
      </div>
      <div class="fld"><span class="lbl">${tr('Топики', 'Teglar')}</span><span class="tg">${mt.map((t) => `<button type="button" class="tag t-${t.tone}${tg.includes(t.id) ? '' : ' off'}" data-ntg="${esc(t.id)}" aria-pressed="${tg.includes(t.id)}">${esc(tname(t))}</button>`).join('')}</span></div>
      <label class="chk"><input type="checkbox" name="vis"${o.hidden ? '' : ' checked'}> ${tr('Показывать на витрине', 'Vitrinada koʻrsatish')}</label>
      <p class="muted small">${tr('Демо: товар и фото хранятся только в этом браузере. Фото сжимаются до 1200 px.', 'Demo: tovar va rasmlar faqat shu brauzerda saqlanadi.')}</p>
      <div class="adm-row"><button class="btn pri">${ic('check')}${cur ? tr('Сохранить', 'Saqlash') : tr('Добавить товар', 'Tovar qoʻshish')}</button><a class="btn sec" href="#/admin/prod">${tr('Отмена', 'Bekor qilish')}</a>${cur ? `<button type="button" class="btn sec danger" data-ndel>${ic('trash')}${tr('Удалить товар', 'Tovarni oʻchirish')}</button>` : ''}</div>
    </form>`;
  }

  // shrink a photo to at most 1200 px and WebP, so it fits in browser storage
  const shrink = (file, max = 1200) => new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/webp', .82)); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('bad image')); };
    img.src = url;
  });

  function addWire(view) {
    const f = $('#nf', view); if (!f) return;
    const pics = $('#pics', f), drop = $('#drop', f), file = $('#nf-file', f);
    const paint = () => { pics.innerHTML = draft.map((src, i) => `<figure class="pic${i === 0 ? ' main' : ''}"><img src="${src}" alt="${tr('Фото', 'Rasm')} ${i + 1}"><figcaption>${i === 0 ? tr('Главное', 'Asosiy') : `<button type="button" class="link" data-pmain="${i}">${tr('Сделать главным', 'Asosiy qilish')}</button>`}</figcaption><button type="button" class="ib" data-prm="${i}" aria-label="${tr('Удалить фото', 'Rasmni oʻchirish')} ${i + 1}">${ic('x')}</button></figure>`).join(''); };
    paint();
    const take = async (files) => {
      const list = [...files].filter((x) => /^image\//.test(x.type)).slice(0, 8 - draft.length);
      if (!list.length) return;
      pics.insertAdjacentHTML('beforeend', list.map(() => '<figure class="pic shim"></figure>').join('')); // shimmer while each photo is prepared
      for (const x of list) { try { draft.push(await shrink(x)); } catch (e) { M().toast(tr('Не удалось открыть фото', 'Rasmni ochib boʻlmadi')); } }
      paint();
    };
    drop.addEventListener('click', () => file.click());
    drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
    file.addEventListener('change', () => { take(file.files); file.value = ''; });
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
    drop.addEventListener('drop', (e) => { e.preventDefault(); take(e.dataTransfer.files); });
    f.addEventListener('click', (e) => {
      const b = e.target.closest('[data-prm],[data-pmain],[data-srm],[data-sadd],[data-ntg],[data-ndel]'); if (!b) return;
      if (b.dataset.prm != null) { draft.splice(+b.dataset.prm, 1); paint(); }
      else if (b.dataset.pmain != null) { draft.unshift(draft.splice(+b.dataset.pmain, 1)[0]); paint(); }
      else if (b.hasAttribute('data-srm')) b.closest('.srow').remove();
      else if (b.hasAttribute('data-sadd')) { $('#specs-ed', f).insertAdjacentHTML('beforeend', specRow()); $('#specs-ed .srow:last-child input', f).focus(); }
      else if (b.dataset.ntg) { const on = b.classList.toggle('off'); b.setAttribute('aria-pressed', !on); }
      else if (b.hasAttribute('data-ndel')) {
        if (!confirm(tr('Удалить этот товар из магазина? Это нельзя отменить.', 'Bu tovar oʻchirilsinmi? Buni qaytarib boʻlmaydi.'))) return;
        const a = data(), id = editId(); a.add = (a.add || []).filter((x) => x.id !== id); if (a.prod) delete a.prod[id]; save(a); draft = null; location.hash = '#/admin/prod';
      }
    });
    f.c.addEventListener('change', () => {
      $('.conn', f).hidden = !['mse', 'kbd', 'hph'].includes(f.c.value);
      const filled = $$('#specs-ed [data-s="v"]', f).some((i) => i.value.trim());
      if (!filled) { const sm = sample(f.c.value); $('#specs-ed', f).innerHTML = (sm.s || []).slice(0, 6).map((r, i) => specRow(r[0], '', ((sm.su || [])[i] || [])[0], '')).join(''); }
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = (n, m) => { const el = $('#er-' + n, f); if (el) el.textContent = m; const i = f[n]; if (i) i.setAttribute('aria-invalid', m ? 'true' : 'false'); return !m; };
      const a = data(); a.add = a.add || []; const cur = editId();
      const idv = (f.id.value.trim() || 'NEW-' + Date.now().toString(36).toUpperCase()).replace(/\s+/g, '-');
      const okB = err('b', f.b.value.trim() ? '' : tr('Укажите бренд', 'Brendni kiriting'));
      const okM = err('m', f.m.value.trim() ? '' : tr('Укажите название', 'Nomini kiriting'));
      const okP = err('p', +f.p.value > 0 ? '' : tr('Укажите цену больше нуля', 'Narxni kiriting'));
      const okI = err('id', !cur && window.PROD_ALL.some((x) => x.id === idv) ? tr('Такой артикул уже есть', 'Bu artikul bor') : '');
      if (!(okB && okM && okP && okI)) { const bad = $('[aria-invalid="true"]', f); bad && bad.focus(); return; }
      const rows = $$('#specs-ed .srow', f).map((r) => Object.fromEntries($$('input', r).map((i) => [i.dataset.s, i.value.trim()]))).filter((r) => r.k && r.v);
      const sm = sample(f.c.value), m = f.m.value.trim(), mu = f.mu.value.trim() || m, b = f.b.value.trim();
      const n = { id: cur || idv, c: f.c.value, b, k: sm.k || '', ku: sm.ku || sm.k || '', m, mu, nu: ((sm.ku || sm.k || '') + ' ' + b + ' ' + mu).trim(), p: Math.round(+f.p.value),
        big: f.big.value.trim() || m.split(' ')[0], sub: f.sub.value.trim(), f: ['mse', 'kbd', 'hph'].includes(f.c.value) ? { conn: f.conn.value } : {},
        s: rows.map((r) => [r.k, r.v]), su: rows.map((r) => [r.ku || r.k, r.vu || r.v]), i: draft.slice(), d: [f.d.value.trim(), f.du.value.trim() || f.d.value.trim()] };
      const at = a.add.findIndex((x) => x.id === n.id); if (at >= 0) a.add[at] = n; else a.add.push(n);
      a.prod = a.prod || {}; const o = a.prod[n.id] = a.prod[n.id] || {};
      o.disc = Math.max(0, Math.min(90, +f.disc.value || 0)); o.stock = f.stock.value; if (f.qty.value === '') delete o.qty; else { o.qty = Math.max(0, Math.round(+f.qty.value || 0)); if (!o.qty) o.stock = 'order'; } o.hidden = !f.vis.checked; o.tags = $$('[data-ntg]', f).filter((x) => !x.classList.contains('off')).map((x) => x.dataset.ntg);
      if (!save(a)) { if (at < 0) a.add.pop(); M().toast(tr('Не хватает места в браузере: удалите часть фото', 'Brauzerda joy yetmadi: rasmlarni kamaytiring')); return; }
      draft = null; M().toast(cur ? tr('Товар сохранён', 'Tovar saqlandi') : tr('Товар добавлен', 'Tovar qoʻshildi'));
      location.hash = '#/admin/prod';
    });
  }

  /* ---------- hero (main banner on the home page): up to 6 slides, each a product + optional own picture + optional heading ---------- */
  const DEF_HERO = [['R52-GX-10241', 'hero/rx9070.webp'], ['R52-GX-9958', 'hero/rtx5070.webp'], ['C47-GX-114', 'hero/360hz.webp'], ['R52-GX-244', 'hero/blackshark-v3.webp']];
  let hd = null; // slides being edited
  const pname = (p) => (p ? (p.b + ' ' + p.m) : '');
  const heroRow = (x, i, n) => {
    const p = window.PROD_ALL.find((q) => q.id === x.id);
    return `<div class="hrow" data-i="${i}">
      <div class="hthumb${x.img ? ' has' : ''}">${x.img ? `<img src="${/^(data:|blob:|https?:)/.test(x.img) ? x.img : "img/" + x.img}" alt="">` : `<span class="muted">${tr('Фото товара', 'Tovar rasmi')}</span>`}</div>
      <div class="hfields">
        <div class="fld"><label for="hp${i}">${tr('Товар', 'Tovar')} *</label><input id="hp${i}" data-h="id" list="hpl" value="${esc(x.id ? x.id + ' — ' + pname(p) : '')}" placeholder="${tr('Начните вводить название или артикул', 'Nom yoki artikulni yozing')}"><small class="err" role="alert">${x.id && !p ? tr('Товар не найден', 'Tovar topilmadi') : ''}</small></div>
        <div class="nf-two"><div class="fld"><label for="hh${i}">${tr('Заголовок (RU)', 'Sarlavha (RU)')}</label><input id="hh${i}" data-h="h0" value="${esc((x.h || [])[0] || '')}" placeholder="${esc(pname(p))}"></div>
        <div class="fld"><label for="hu${i}">${tr('Заголовок (UZ)', 'Sarlavha (UZ)')}</label><input id="hu${i}" data-h="h1" value="${esc((x.h || [])[1] || '')}"></div></div>
        <div class="adm-row"><button type="button" class="btn sec" data-hup="${i}">${ic('image')}${x.img ? tr('Заменить картинку', 'Rasmni almashtirish') : tr('Своя картинка', 'Oʻz rasmi')}</button>${x.img ? `<button type="button" class="link" data-hnoimg="${i}">${tr('Убрать картинку', 'Rasmni olib tashlash')}</button>` : ''}</div>
      </div>
      <div class="hctl"><button type="button" class="ib" data-hmv="${i},-1" aria-label="${tr('Выше', 'Yuqoriga')}"${i === 0 ? ' disabled' : ''}>${ic('caret-down')}</button><button type="button" class="ib" data-hmv="${i},1" aria-label="${tr('Ниже', 'Pastga')}"${i === n - 1 ? ' disabled' : ''}>${ic('caret-down')}</button><button type="button" class="ib" data-hrm="${i}" aria-label="${tr('Удалить слайд', 'Slaydni oʻchirish')}"${n < 2 ? ' disabled' : ''}>${ic('trash')}</button></div>
    </div>`;
  };
  function hero() {
    const a = data(); hd = (a.hero && a.hero.length ? a.hero : DEF_HERO.map(([id, img]) => ({ id, img }))).map((x) => Object.assign({}, x));
    return `<form class="ad-card nf" id="hf" novalidate><h2>${tr('Главный баннер', 'Asosiy banner')}</h2>
      <p class="muted small">${tr('Слайды на главной странице. Своя картинка (баннер, фото товара) подойдёт любая: она займёт весь кадр и получит те же эффекты. Без картинки показывается товар.', 'Bosh sahifadagi slaydlar. Har qanday rasm mos keladi.')}</p>
      <datalist id="hpl">${window.PROD_ALL.filter((p) => !p.hidden).map((p) => `<option value="${esc(p.id + ' — ' + pname(p))}">`).join('')}</datalist>
      <div class="hlist" id="hlist">${hd.map((x, i) => heroRow(x, i, hd.length)).join('')}</div>
      <input type="file" id="hfile" accept="image/*" hidden>
      <div class="adm-row"><button type="button" class="btn sec" data-hadd>${ic('plus')}${tr('Слайд', 'Slayd')}</button><button class="btn pri">${ic('check')}${tr('Сохранить баннер', 'Bannerni saqlash')}</button><button type="button" class="link" data-hdef>${tr('Вернуть как было', 'Asliga qaytarish')}</button><a class="link" href="#/">${tr('Открыть главную', 'Bosh sahifani ochish')}</a></div>
    </form>`;
  }
  function heroWire(view) {
    const f = $('#hf', view); if (!f) return;
    const list = $('#hlist', f), file = $('#hfile', f); let upTo = -1;
    const pull = () => $$('.hrow', list).forEach((r) => { const x = hd[+r.dataset.i]; const v = $('[data-h="id"]', r).value; x.id = v.split(' — ')[0].trim(); x.h = [$('[data-h="h0"]', r).value.trim(), $('[data-h="h1"]', r).value.trim()]; if (!x.h[0] && !x.h[1]) delete x.h; });
    const paint = () => { list.innerHTML = hd.map((x, i) => heroRow(x, i, hd.length)).join(''); };
    f.addEventListener('click', (e) => {
      const b = e.target.closest('[data-hup],[data-hnoimg],[data-hmv],[data-hrm],[data-hadd],[data-hdef]'); if (!b) return;
      pull();
      if (b.dataset.hup != null) { upTo = +b.dataset.hup; file.click(); return; }
      if (b.dataset.hnoimg != null) delete hd[+b.dataset.hnoimg].img;
      if (b.dataset.hmv) { const [i, d] = b.dataset.hmv.split(',').map(Number), j = i + d; if (j >= 0 && j < hd.length) [hd[i], hd[j]] = [hd[j], hd[i]]; }
      if (b.dataset.hrm != null && hd.length > 1) hd.splice(+b.dataset.hrm, 1);
      if (b.hasAttribute('data-hadd')) { if (hd.length >= 6) { M().toast(tr('Не больше 6 слайдов', '6 tadan ortiq emas')); return; } hd.push({ id: '' }); }
      if (b.hasAttribute('data-hdef')) { const a = data(); delete a.hero; save(a); M().toast(tr('Баннер как было', 'Banner asliga qaytdi')); M().rerender(); return; }
      paint();
      if (b.hasAttribute('data-hadd')) $('.hrow:last-child [data-h="id"]', list).focus();
    });
    file.addEventListener('change', async () => {
      const x = file.files[0]; file.value = ''; if (!x || upTo < 0) return;
      const th = $('.hrow[data-i="' + upTo + '"] .hthumb', list); th && th.classList.add('shim');
      try { hd[upTo].img = await shrink(x, 1600); } catch (e) { M().toast(tr('Не удалось открыть фото', 'Rasmni ochib boʻlmadi')); }
      paint();
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault(); pull();
      let bad = null;
      $$('.hrow', list).forEach((r) => { const x = hd[+r.dataset.i], ok = window.PROD_ALL.some((p) => p.id === x.id); $('.err', r).textContent = ok ? '' : tr('Выберите товар из списка', 'Roʻyxatdan tovarni tanlang'); if (!ok && !bad) bad = $('[data-h="id"]', r); });
      if (bad) { bad.focus(); return; }
      const a = data(); a.hero = hd.map((x) => Object.assign({}, x));
      if (!save(a)) { M().toast(tr('Не хватает места в браузере: уберите часть картинок', 'Brauzerda joy yetmadi')); return; }
      M().toast(tr('Баннер сохранён', 'Banner saqlandi'));
    });
  }

  function set() {
    const ny = document.documentElement.classList.contains('ny');
    return `<div class="ad-card"><h2>${tr('Настройки витрины', 'Vitrina sozlamalari')}</h2>
      <div class="trow"><span>${ic('snowflake')} ${tr('Новогодний режим (снег, гирлянда)', 'Yangi yil rejimi (qor, gulchambar)')}</span><label class="sw2"><input type="checkbox" data-set="ny"${ny ? ' checked' : ''}><span></span><i class="vh">NY</i></label></div>
      <div class="trow"><span>${ic('trash')} ${tr('Сбросить все изменения админки', 'Admin oʻzgarishlarini tiklash')}</span><button class="btn sec" data-adm="reset">${tr('Сбросить', 'Tiklash')}</button></div></div>` + socialCard();
  }

  /* ---------- staff, roles and access ----------
     The owner invites people by their Google (Gmail) address and gives each one a role. A role is a list of permissions,
     so the panel shows a person only the sections they may change. Three roles are ready; the owner can tick
     permissions or add another role. DEMO: there is no real Google sign-in yet. The invite is a link the owner copies,
     and "Sign in with Google" asks for the address; everything stays in this browser. The real version checks the
     Google account on the server and refuses the change there too, not only in the page. */
  const PERMS = [['prod', tr('Цены, скидки, топики товаров', 'Narx, chegirma, tovar teglari')], ['stock', tr('Наличие и количество', 'Mavjudlik va soni')], ['add', tr('Добавлять и удалять товары', 'Tovar qoʻshish va oʻchirish')], ['hero', tr('Главный баннер', 'Asosiy banner')], ['topics', tr('Топики и скидки', 'Teglar va chegirmalar')], ['conn', tr('Telegram-бот и AI-агент', 'Telegram-bot va AI-agent')], ['orders', tr('Заказы', 'Buyurtmalar')], ['set', tr('Настройки и соцсети', 'Sozlamalar va ijtimoiy tarmoqlar')]];
  const ROLE0 = [
    { id: 'manager', ru: 'Менеджер', uz: 'Menejer', p: ['prod', 'stock', 'add', 'hero', 'topics', 'orders', 'set'] },
    { id: 'content', ru: 'Контент-менеджер', uz: 'Kontent menejer', p: ['prod', 'add', 'hero', 'topics'] },
    { id: 'sales', ru: 'Продажи и склад', uz: 'Savdo va ombor', p: ['orders', 'stock'] },
  ];
  const WHO = 'mcd-admin-who';
  const roles = () => data().roles || ROLE0.map((r) => ({ ...r, p: r.p.slice() }));
  const rname = (r) => (r ? (tr('ru', 'uz') === 'uz' ? r.uz || r.ru : r.ru) : '');
  const staffList = () => data().staff || [];
  const whoEmail = () => { try { return localStorage.getItem(WHO) || ''; } catch (e) { return ''; } };
  const me = () => {
    const em = whoEmail(); if (!em) return { owner: true, name: tr('Вы', 'Siz'), p: PERMS.map((x) => x[0]) };
    const s = staffList().find((x) => x.email === em); const r = s && roles().find((x) => x.id === s.role);
    return s ? { owner: false, email: em, name: s.name || em, role: r, p: r ? r.p : [] } : null;
  };
  const can = (perm) => { const m = me(); return !!m && (m.owner || m.p.includes(perm)); };
  const TABPERM = { dash: () => true, prod: () => can('prod') || can('stock'), add: () => can('add'), hero: () => can('hero'), topics: () => can('topics'), orders: () => can('orders'), bot: () => can('conn'), ai: () => can('conn'), set: () => can('set'), staff: () => !!(me() || {}).owner };
  const okMail = (s) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s);
  const token = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const joinUrl = (s) => location.href.split('#')[0] + '#/admin/join/' + s.tok;
  const when = (t) => (t ? new Date(t).toLocaleString(tr('ru-RU', 'uz-UZ'), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

  const denied = () => `<div class="ad-card adm-deny">${ic('lock-simple')}<h2>${tr('Нет доступа', 'Ruxsat yoʻq')}</h2><p class="muted">${tr('Этот раздел не входит в вашу роль. Попросите владельца добавить доступ.', 'Bu boʻlim rolingizga kirmaydi. Egasidan ruxsat soʻrang.')}</p></div>`;

  function staff() {
    const R = roles(), S = staffList();
    const opt = (sel) => R.map((r) => `<option value="${esc(r.id)}"${r.id === sel ? ' selected' : ''}>${esc(rname(r))}</option>`).join('');
    const used = (id) => S.some((s) => s.role === id);
    return `<div class="ad-card"><h2>${ic('user-plus')} ${tr('Пригласить сотрудника', 'Xodimni taklif qilish')}</h2>
      <p class="muted">${tr('Сотрудник входит своим Google-аккаунтом (Gmail) и видит только разделы своей роли.', 'Xodim Google akkaunti (Gmail) bilan kiradi va faqat roli boʻlimlarini koʻradi.')}</p>
      <form id="sinv" class="sinv" novalidate>
        <div class="fld"><label for="s-em">Gmail</label><input id="s-em" name="em" type="email" autocomplete="off" placeholder="name@gmail.com" required><small class="hint">${tr('Gmail или почта Google Workspace', 'Gmail yoki Google Workspace pochtasi')}</small><small class="err" id="er-sem" role="alert"></small></div>
        <div class="fld"><label for="s-nm">${tr('Имя', 'Ism')}</label><input id="s-nm" name="nm" autocomplete="off" placeholder="${tr('Например, Азиз', 'Masalan, Aziz')}"></div>
        <div class="fld"><label for="s-rl">${tr('Роль', 'Rol')}</label><select id="s-rl" name="rl">${opt('content')}</select></div>
        <button class="btn pri" type="submit">${ic('envelope-simple')}${tr('Пригласить', 'Taklif qilish')}</button>
      </form></div>
    <div class="ad-card"><h2>${ic('users-three')} ${tr('Команда', 'Jamoa')} <span class="muted">${S.length + 1}</span></h2>
      <div class="slist">
        <div class="srow2"><span class="av">${ic('lock-simple')}</span><span class="sn"><b>${tr('Владелец', 'Egasi')}</b><small>${tr('Полный доступ, управляет командой', 'Toʻliq ruxsat, jamoani boshqaradi')}</small></span><span class="pill on">${tr('Всё', 'Hammasi')}</span></div>
        ${S.map((s) => `<div class="srow2" data-sid="${esc(s.email)}"><span class="av">${esc((s.name || s.email)[0].toUpperCase())}</span>
          <span class="sn"><b>${esc(s.name || s.email.split('@')[0])}</b><small>${esc(s.email)}</small></span>
          <select data-srole aria-label="${tr('Роль', 'Rol')}: ${esc(s.email)}">${opt(s.role)}</select>
          <span class="pill${s.st === 'active' ? ' on' : ''}">${s.st === 'active' ? tr('Активен', 'Faol') + (s.last ? ' · ' + when(s.last) : '') : tr('Приглашён', 'Taklif qilingan')}</span>
          <span class="sact">${s.st === 'active' ? '' : `<button class="ib" type="button" data-scopy title="${tr('Скопировать ссылку-приглашение', 'Taklif havolasini nusxalash')}" aria-label="${tr('Скопировать ссылку-приглашение', 'Taklif havolasini nusxalash')}">${ic('link-simple')}</button>`}<button class="ib" type="button" data-sdel title="${tr('Убрать доступ', 'Ruxsatni olib tashlash')}" aria-label="${tr('Убрать доступ', 'Ruxsatni olib tashlash')}: ${esc(s.email)}">${ic('trash')}</button></span></div>`).join('')}
      </div>
      ${S.length ? '' : `<p class="muted">${tr('Пока никого. Пригласите первого сотрудника выше.', 'Hozircha hech kim yoʻq. Birinchi xodimni yuqorida taklif qiling.')}</p>`}</div>
    <div class="ad-card"><h2>${tr('Роли и доступы', 'Rollar va ruxsatlar')}</h2>
      <p class="muted">${tr('Отметьте, что может менять каждая роль. Изменения сразу действуют для всех сотрудников с этой ролью.', 'Har bir rol nimani oʻzgartira olishini belgilang. Oʻzgarish shu roldagi barcha xodimlarga darhol taʼsir qiladi.')}</p>
      <div class="rmx" style="--n:${R.length}"><div class="rmx-r rmx-h"><span></span>${R.map((r) => `<span>${esc(rname(r))}${ROLE0.some((x) => x.id === r.id) || used(r.id) ? '' : ` <button class="link" type="button" data-rdel="${esc(r.id)}" aria-label="${tr('Удалить роль', 'Rolni oʻchirish')} ${esc(rname(r))}">${ic('x')}</button>`}</span>`).join('')}</div>
        ${PERMS.map(([k, n]) => `<div class="rmx-r"><span>${n}</span>${R.map((r) => `<label class="chk"><input type="checkbox" data-rp="${esc(r.id)}:${k}"${r.p.includes(k) ? ' checked' : ''}><span class="vh">${esc(rname(r))}: ${n}</span></label>`).join('')}</div>`).join('')}</div>
      <form id="rnew" class="rnew"><label class="vh" for="r-nm">${tr('Новая роль', 'Yangi rol')}</label><input id="r-nm" name="nm" required placeholder="${tr('Новая роль, например «Склад»', 'Yangi rol, masalan «Ombor»')}"><button class="btn sec" type="submit">${ic('plus')}${tr('Добавить роль', 'Rol qoʻshish')}</button></form></div>`;
  }

  function join() {
    const tok = location.hash.split('/')[3] || '', s = staffList().find((x) => x.tok === tok), r = s && roles().find((x) => x.id === s.role);
    if (!s) return `<div class="wrap adm"><div class="adm-login panel"><div class="okc">${ic('lock-simple')}</div><h1 tabindex="-1">${tr('Приглашение не найдено', 'Taklif topilmadi')}</h1><p class="muted">${tr('Ссылка устарела или доступ убрали. Попросите владельца прислать новую.', 'Havola eskirgan yoki ruxsat olib tashlangan. Egasidan yangisini soʻrang.')}</p><a class="link" href="#/">${tr('В магазин', 'Doʻkonga')}</a></div></div>`;
    return `<div class="wrap adm"><div class="adm-login panel"><div class="okc">${ic('user-plus')}</div>
      <h1 tabindex="-1">${tr('Вас пригласили в админку MYCOM', 'Sizni MYCOM admin paneliga taklif qilishdi')}</h1>
      <p class="muted">${tr('Роль', 'Rol')}: <b>${esc(rname(r))}</b>. ${tr('Войдите Google-аккаунтом', 'Google akkaunti bilan kiring')} <b>${esc(s.email)}</b>.</p>
      <button class="btn pri gbtn" data-adm="joinin" data-em="${esc(s.email)}">${ic('google-logo')}${tr('Войти через Google (демо)', 'Google orqali kirish (demo)')}</button>
      <a class="link" href="#/">${tr('В магазин', 'Doʻkonga')}</a></div></div>`;
  }
  const signIn = (em) => {
    const a = data(), s = (a.staff || []).find((x) => x.email === em); if (!s) return false;
    s.st = 'active'; s.last = Date.now(); save(a);
    try { localStorage.setItem(WHO, em); } catch (e) {} setOn(true); return true;
  };
  // fields a role may not change are shown but locked (the real server refuses them as well)
  const lockFields = (view) => {
    if (can('prod') && can('stock')) return;
    const off = (sel) => $$(sel, view).forEach((x) => { x.disabled = true; x.title = tr('Нет доступа по вашей роли', 'Rolingiz boʻyicha ruxsat yoʻq'); });
    if (!can('prod')) off('.adm-table [data-f=price], .adm-table [data-f=disc], .adm-table [data-f=vis], .adm-table [data-tg], [data-adm=bulk], [data-adm=bulk0], #bkD, #bkC');
    if (!can('stock')) off('.adm-table [data-f=qty], .adm-table [data-f=stock]');
  };

  /* ---------- social links shown in the store footer ---------- */
  function socialCard() {
    return `<div class="ad-card"><h2>${tr('Соцсети в подвале сайта', 'Sayt pastidagi ijtimoiy tarmoqlar')}</h2>
      <p class="muted">${tr('Кнопки ведут на эти страницы. Выключенная или пустая кнопка не показывается.', 'Tugmalar shu sahifalarga olib boradi. Oʻchirilgan yoki boʻsh tugma koʻrsatilmaydi.')}</p>
      ${D().social().map((s) => `<div class="trow soc-row"><label for="soc-${s.k}">${ic(s.i)} ${s.n}</label><input id="soc-${s.k}" type="url" inputmode="url" data-soc="${s.k}" value="${esc(s.url)}" placeholder="https://"><small class="err" id="er-soc-${s.k}" role="alert"></small><label class="sw2"><input type="checkbox" data-socon="${s.k}"${s.on ? ' checked' : ''}><span></span><i class="vh">${tr('Показывать', 'Koʻrsatish')} ${s.n}</i></label></div>`).join('')}</div>`;
  }

  /* ---------- connections: Telegram bot and AI agent ----------
     Everything here is a settings form for the future server. Secrets (bot token, AI key) are checked for shape and then
     thrown away: the page keeps only the last 4 characters, because anything saved in a browser can be read by anyone
     who opens it. The real panel sends them once to the server. Other fields save when you leave them. */
  const TGDEF = { user: '', chats: '', nNew: true, nStatus: false, nLow: true, secret: null };
  const AIDEF = { name: 'MYCOM Assistant', prov: 'claude', model: '', site: true, tg: false, tone: 'friendly', cProd: true, cSetup: true, cOrder: false, human: '', prompt: '', secret: null };
  const cfg = (k) => Object.assign({}, k === 'bot' ? TGDEF : AIDEF, data()[k] || {});
  const chatIds = (s) => String(s || '').split(/[\s,;]+/).filter(Boolean);
  const okChat = (s) => /^(-?\d{5,16}|@[A-Za-z]\w{4,31})$/.test(s);
  const okUser = (s) => /^@?[A-Za-z]\w{4,31}$/.test(s);
  const steps = (k) => {
    const c = cfg(k);
    const L = k === 'bot'
      ? [[!!c.user, tr('Имя бота', 'Bot nomi')], [!!c.secret, tr('Токен', 'Token')], [!!chatIds(c.chats).length, tr('Кому писать', 'Kimga yozish')]]
      : [[!!c.secret, tr('API-ключ', 'API kalit')], [c.site || c.tg, tr('Где отвечает', 'Qayerda javob beradi')], [!!c.prompt.trim(), tr('Инструкция', 'Koʻrsatma')]];
    return L.map(([ok, n]) => `<li class="${ok ? 'ok' : ''}">${ic(ok ? 'check' : 'minus')}<span>${n}</span><i class="vh">${ok ? tr('готово', 'tayyor') : tr('не заполнено', 'toʻldirilmagan')}</i></li>`).join('') + `<li>${ic('lock-simple')}<span>${tr('Запуск: нужен сервер', 'Ishga tushirish: server kerak')}</span></li>`;
  };
  const stepCard = (k) => `<div class="ad-card"><ol class="csteps" id="csteps" data-k="${k}">${steps(k)}</ol></div>`;
  const secretForm = (k, label, ph, hint) => {
    const x = cfg(k).secret;
    return `<form class="fld csec" data-sec="${k}" novalidate>${x
      ? `<span class="lbl">${label}</span><div class="csaved"><span class="num">•••• ${esc(x)}</span><button class="btn sec" type="button" data-secdel="${k}">${tr('Заменить', 'Almashtirish')}</button></div>`
      : `<label for="sec-${k}">${label}</label><div class="adm-row"><input id="sec-${k}" name="v" type="password" autocomplete="off" spellcheck="false" placeholder="${ph}"><button class="btn pri" type="submit">${tr('Проверить', 'Tekshirish')}</button></div>`}
      <small class="hint">${hint}</small><small class="err" role="alert"></small></form>`;
  };
  const cIn = (k, f, label, ph, hint) => `<div class="fld"><label for="c-${k}-${f}">${label}</label><input id="c-${k}-${f}" data-cfg="${k}.${f}" value="${esc(cfg(k)[f])}" placeholder="${ph}" autocomplete="off" spellcheck="false">${hint ? `<small class="hint">${hint}</small>` : ''}<small class="err" role="alert"></small></div>`;
  const cSel = (k, f, label, list) => `<div class="fld"><label for="c-${k}-${f}">${label}</label><select id="c-${k}-${f}" data-cfg="${k}.${f}">${list.map(([v, n]) => `<option value="${v}"${cfg(k)[f] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
  const cSw = (k, f, n, d) => `<div class="crow"><span><b>${n}</b><small>${d}</small></span><label class="sw2"><input type="checkbox" data-cfg="${k}.${f}"${cfg(k)[f] ? ' checked' : ''}><span></span><i class="vh">${n}</i></label></div>`;
  const noSecret = () => tr('В демо ключ не сохраняется: остаются только последние 4 символа.', 'Demoda kalit saqlanmaydi: faqat oxirgi 4 belgi qoladi.');

  function bot() {
    const o = orders()[0];
    const lines = o ? (o.items || []).slice(0, 3).map((i) => { const p = window.PROD_ALL.find((x) => x.id === i.id); return p ? `${esc(p.b + ' ' + p.m)} × ${esc(i.q || 1)}<br>` : ''; }).join('') : `${tr('Название товара', 'Tovar nomi')} × 1<br>`;
    return `${stepCard('bot')}
    <div class="cgrid"><div class="ad-card"><h2>${tr('Регистрация бота', 'Botni roʻyxatdan oʻtkazish')}</h2>
        <p class="muted small">${tr('Создайте бота в Telegram у @BotFather командой /newbot. Он пришлёт имя и токен.', 'Telegramda @BotFather orqali /newbot buyrugʻi bilan bot yarating. U nom va token yuboradi.')} <a class="link" href="https://t.me/BotFather" target="_blank" rel="noopener">${tr('Открыть BotFather', 'BotFatherni ochish')}</a></p>
        ${cIn('bot', 'user', tr('Имя бота', 'Bot nomi'), '@mycom_orders_bot', tr('Заканчивается на bot', 'Oxiri bot bilan tugaydi'))}
        ${secretForm('bot', tr('Токен бота', 'Bot tokeni'), '123456789:AA…', noSecret())}
        ${cIn('bot', 'chats', tr('Кому отправлять', 'Kimga yuborish'), '-1001234567890, 123456789', tr('ID чатов или групп через запятую. В группу бота нужно добавить.', 'Chat yoki guruh ID lari, vergul bilan. Botni guruhga qoʻshish kerak.'))}</div>
      <div class="ad-card"><h2>${tr('О чём сообщать', 'Nima haqida xabar berish')}</h2>
        <div class="crows">${cSw('bot', 'nNew', tr('Новый заказ', 'Yangi buyurtma'), tr('Состав, сумма и телефон', 'Tarkibi, summasi va telefon'))}
        ${cSw('bot', 'nStatus', tr('Смена статуса', 'Holat oʻzgarishi'), tr('Кто и какой статус поставил', 'Kim qaysi holatni qoʻydi'))}
        ${cSw('bot', 'nLow', tr('Товар заканчивается', 'Tovar tugayapti'), tr('Осталось 3 штуки или меньше', '3 dona yoki kamroq qoldi'))}</div>
        <div class="tgmsg"><small>${tr('Пример сообщения', 'Xabar namunasi')}</small><div><b>${tr('Новый заказ', 'Yangi buyurtma')} ${esc(o ? o.n : '№ 0000')}</b><br>${lines}${tr('Сумма', 'Summa')}: ${o ? num(o.sum) : '0'} ${tr('сум', 'soʻm')}</div></div></div></div>`;
  }

  function ai() {
    return `${stepCard('ai')}
    <div class="cgrid"><div class="ad-card"><h2>${tr('Регистрация агента', 'Agentni roʻyxatdan oʻtkazish')}</h2>
        ${cIn('ai', 'name', tr('Имя агента', 'Agent nomi'), 'MYCOM Assistant', tr('Так он представится покупателю', 'Xaridorga shunday tanishtiradi'))}
        <div class="nf-two">${cSel('ai', 'prov', tr('Сервис', 'Xizmat'), [['claude', 'Claude (Anthropic)'], ['openai', 'OpenAI'], ['gemini', 'Google Gemini'], ['other', tr('Другой', 'Boshqa')]])}
        ${cIn('ai', 'model', tr('Модель', 'Model'), tr('По умолчанию', 'Standart'), '')}</div>
        ${secretForm('ai', tr('API-ключ', 'API kalit'), 'sk-…', noSecret() + ' ' + tr('Сервис берёт оплату за запросы.', 'Xizmat soʻrovlar uchun haq oladi.'))}</div>
      <div class="ad-card"><h2>${tr('Где и что он делает', 'Qayerda va nima qiladi')}</h2>
        <div class="crows">${cSw('ai', 'site', tr('Чат на сайте', 'Saytdagi chat'), tr('Кнопка чата в магазине', 'Doʻkonda chat tugmasi'))}
        ${cSw('ai', 'tg', tr('Telegram-бот', 'Telegram-bot'), tr('Отвечает клиентам в вашем боте', 'Botingizda mijozlarga javob beradi'))}
        ${cSw('ai', 'cProd', tr('Отвечает о товарах', 'Tovarlar haqida javob beradi'), tr('Цены и наличие берёт из каталога', 'Narx va mavjudlikni katalogdan oladi'))}
        ${cSw('ai', 'cSetup', tr('Собирает сетап под бюджет', 'Byudjetga mos setap yigʻadi'), tr('Только из товаров магазина', 'Faqat doʻkon tovarlaridan'))}
        ${cSw('ai', 'cOrder', tr('Принимает заказ', 'Buyurtma qabul qiladi'), tr('Менеджер подтверждает вручную', 'Menejer qoʻlda tasdiqlaydi'))}</div></div></div>
    <div class="ad-card"><h2>${tr('Как он отвечает', 'Qanday javob beradi')}</h2>
      <div class="nf-two">${cSel('ai', 'tone', tr('Тон', 'Ohang'), [['friendly', tr('Дружелюбный', 'Samimiy')], ['short', tr('Коротко и по делу', 'Qisqa va aniq')], ['expert', tr('Эксперт', 'Ekspert')]])}
      ${cIn('ai', 'human', tr('Кому передать разговор', 'Suhbatni kimga oʻtkazish'), '@username', tr('Telegram сотрудника, если агент не знает ответа', 'Agent javobni bilmasa, xodim Telegrami'))}</div>
      <div class="fld"><label for="c-ai-prompt">${tr('Инструкция для агента', 'Agent uchun koʻrsatma')}</label><textarea id="c-ai-prompt" data-cfg="ai.prompt" rows="6" maxlength="4000" placeholder="${tr('Например: сначала спроси бюджет и игры, затем предложи 2 варианта.', 'Masalan: avval byudjet va oʻyinlarni soʻra, keyin 2 ta variant taklif qil.')}">${esc(cfg('ai').prompt)}</textarea>
      <small class="hint">${tr('Напишите, как приветствовать, что спрашивать и о чём не говорить.', 'Qanday salomlashish, nimani soʻrash va nima haqida gapirmaslikni yozing.')}</small></div></div>`;
  }
  // saves one field in place: no re-render, so the text being typed and the next click are never lost
  function saveCfg(el) {
    const [k, f] = el.dataset.cfg.split('.'); let v = el.type === 'checkbox' ? el.checked : el.value.trim();
    const fld = el.closest('.fld'), er = fld && fld.querySelector('.err'); let bad = '';
    if (v && k === 'bot' && f === 'user' && !(okUser(v) && /bot$/i.test(v))) bad = tr('Имя латиницей, в конце bot: @mycom_orders_bot', 'Lotin harflarida, oxirida bot: @mycom_orders_bot');
    if (v && k === 'bot' && f === 'chats' && !chatIds(v).every(okChat)) bad = tr('ID состоит из цифр (у группы с минусом) или @имя', 'ID raqamlardan iborat (guruhda minus bilan) yoki @nom');
    if (v && k === 'ai' && f === 'human' && !okUser(v)) bad = tr('Нужно имя вида @username', '@username koʻrinishidagi nom kerak');
    if (er) er.textContent = bad;
    if (bad) { el.setAttribute('aria-invalid', 'true'); return; }
    el.removeAttribute('aria-invalid');
    if ((f === 'user' || f === 'human') && v && v[0] !== '@') { v = '@' + v; el.value = v; }
    const a = data(); (a[k] = a[k] || {})[f] = v; save(a);
    const s = $('#csteps'); if (s) s.innerHTML = steps(s.dataset.k);
    if (el.type !== 'checkbox') M().toast(tr('Сохранено', 'Saqlandi'));
  }
  function saveSecret(f) {
    const k = f.dataset.sec, inp = f.querySelector('input'); if (!inp) return;
    const v = inp.value.trim(), ok = k === 'bot' ? /^\d{6,12}:[A-Za-z0-9_-]{30,60}$/.test(v) : /^\S{20,300}$/.test(v);
    if (!ok) {
      inp.setAttribute('aria-invalid', 'true');
      f.querySelector('.err').textContent = k === 'bot' ? tr('Токен выглядит так: 123456789:AA… Скопируйте его целиком из BotFather.', 'Token shunday koʻrinadi: 123456789:AA… BotFatherdan toʻliq nusxalang.') : tr('Ключ слишком короткий или с пробелами. Скопируйте его целиком.', 'Kalit juda qisqa yoki boʻsh joyli. Toʻliq nusxalang.');
      inp.focus(); return;
    }
    const a = data(); (a[k] = a[k] || {}).secret = v.slice(-4); inp.value = ''; save(a);
    M().toast(tr('Формат верный. Сам ключ не сохранён', 'Format toʻgʻri. Kalitning oʻzi saqlanmadi')); M().rerender();
  }

  function wire(view) {
    const f = $("#tnew", view);
    f && f.addEventListener("submit", submitTopic);
    if (view._adm) return; view._adm = 1;
    view.addEventListener('submit', (e) => {
      const f = e.target; if (f.dataset.sec) { e.preventDefault(); if (can('conn')) saveSecret(f); return; }
      if (!['glog', 'sinv', 'rnew'].includes(f.id)) return; e.preventDefault();
      if (f.id === 'glog') { const em = f.em.value.trim().toLowerCase(), er = $('#er-gem'); if (!okMail(em)) { f.em.setAttribute('aria-invalid', 'true'); er.textContent = tr('Введите адрес Gmail', 'Gmail manzilini kiriting'); f.em.focus(); return; } if (!signIn(em)) { f.em.setAttribute('aria-invalid', 'true'); er.textContent = tr('Этот адрес не приглашён. Попросите владельца прислать приглашение.', 'Bu manzil taklif qilinmagan. Egasidan taklif soʻrang.'); f.em.focus(); return; } location.hash = '#/admin'; M().rerender(); return; }
      if (!(me() || {}).owner) return;
      if (f.id === 'sinv') { const em = f.em.value.trim().toLowerCase(), er = $('#er-sem'), a = data(); a.staff = a.staff || []; const bad = !okMail(em) ? tr('Проверьте адрес: name@gmail.com', 'Manzilni tekshiring: name@gmail.com') : a.staff.some((x) => x.email === em) ? tr('Этот сотрудник уже в команде', 'Bu xodim allaqachon jamoada') : ''; if (bad) { f.em.setAttribute('aria-invalid', 'true'); er.textContent = bad; f.em.focus(); return; } const s = { email: em, name: f.nm.value.trim(), role: f.rl.value, st: 'invited', tok: token(), at: Date.now() }; a.staff.push(s); save(a); refresh(); const u = joinUrl(s); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => M().toast(tr('Приглашение создано, ссылка скопирована', 'Taklif yaratildi, havola nusxalandi')), () => M().toast(tr('Приглашение создано', 'Taklif yaratildi'))); return; }
      if (f.id === 'rnew') { const n = f.nm.value.trim(); if (!n) return; const a = data(); a.roles = roles(); a.roles.push({ id: 'r' + Date.now().toString(36), ru: n, uz: n, p: [] }); save(a); refresh(); }
    });
    const refresh = () => { M() && M().rerender(); };
    view.addEventListener('change', (e) => {
      const el = e.target, row = el.closest('.tr[data-id]');
      if (el.dataset.cfg) { if (can('conn')) saveCfg(el); return; }
      if (el.dataset.soc) {
        const v = el.value.trim(), er = $('#er-soc-' + el.dataset.soc); if (v && !/^https:\/\/[^\s.]+\.[^\s]+$/.test(v)) { el.setAttribute('aria-invalid', 'true'); er.textContent = tr('Нужна ссылка, которая начинается с https://', 'https:// bilan boshlanadigan havola kerak'); return; }
        el.removeAttribute('aria-invalid'); er.textContent = ''; const a = data(); a.social = a.social || {}; (a.social[el.dataset.soc] = a.social[el.dataset.soc] || {}).url = v; save(a); M().toast(tr('Ссылка сохранена', 'Havola saqlandi')); refresh(); return;
      }
      if (el.dataset.socon) { const a = data(); a.social = a.social || {}; (a.social[el.dataset.socon] = a.social[el.dataset.socon] || {}).off = !el.checked; save(a); refresh(); return; }
      if (el.dataset.srole != null) { const a = data(), s = (a.staff || []).find((x) => x.email === el.closest('[data-sid]').dataset.sid); if (s) { s.role = el.value; save(a); M().toast(tr('Роль изменена', 'Rol oʻzgartirildi')); } refresh(); return; }
      if (el.dataset.rp) { if (!(me() || {}).owner) return; const [rid, k] = el.dataset.rp.split(':'), a = data(); a.roles = roles(); const r = a.roles.find((x) => x.id === rid); if (r) r.p = el.checked ? [...new Set(r.p.concat(k))] : r.p.filter((x) => x !== k); save(a); refresh(); return; }
      if (row && el.dataset.f) {
        if (!can(el.dataset.f === 'qty' || el.dataset.f === 'stock' ? 'stock' : 'prod')) { refresh(); return; }
        const a = data(); a.prod = a.prod || {}; const o = a.prod[row.dataset.id] = a.prod[row.dataset.id] || {};
        if (el.dataset.f === 'price') o.price = Math.max(0, +el.value || 0);
        if (el.dataset.f === 'disc') o.disc = Math.max(0, Math.min(90, +el.value || 0));
        if (el.dataset.f === 'stock') o.stock = el.value;
        if (el.dataset.f === 'qty') { if (el.value === '') delete o.qty; else { o.qty = Math.max(0, Math.round(+el.value || 0)); if (o.qty > 0 && o.stock === 'order') o.stock = 'in'; } }
        if (el.dataset.f === 'vis') o.hidden = !el.checked;
        save(a); refresh(); return;
      }
      if (el.dataset.auto) { const a = data(); a.auto = a.auto || {}; a.auto[el.dataset.auto] = el.checked; save(a); refresh(); return; }
      if (el.dataset.ost != null) { const o = orders(), x = o[+el.dataset.ost]; const was = x.st; x.st = el.value;
        if (el.value === 'no' && was !== 'no' && x.taken) { D().take(x.items, 1); x.taken = false; } else if (was === 'no' && el.value !== 'no' && !x.taken) x.taken = D().take(x.items, -1);
        setOrders(o); M().toast(tr('Статус обновлён', 'Holat yangilandi')); return; }
      if (el.dataset.set === 'ny') { const b = document.querySelector('[data-ny]'); b && b.click(); return; }
      if (el.id === 'ac') { fc = el.value; refresh(); }
      if (el.name === 'rt') { const f = el.form; f.rc.hidden = el.value !== 'cat'; f.rv.hidden = !el.value || el.value === 'cat'; f.rv.type = el.value === 'under' || el.value === 'over' ? 'number' : 'text'; }
    });
    view.addEventListener('input', (e) => { if (e.target.id === 'aq') { q = e.target.value; clearTimeout(wire.t); wire.t = setTimeout(() => { refresh(); const i = $('#aq'); if (i) { i.focus(); i.setSelectionRange(q.length, q.length); } }, 250); } });
    view.addEventListener('click', (e) => {
      const mb = e.target.closest('[data-adm=menu]');
      if (mb) { mb.setAttribute('aria-expanded', String(mb.closest('.adm-side').classList.toggle('open'))); return; }
      const sd = e.target.closest('[data-secdel]');
      if (sd) { if (!can('conn')) return; const a = data(), k = sd.dataset.secdel; if (a[k]) a[k].secret = null; save(a); refresh(); const i = $('#sec-' + k); if (i) i.focus(); return; }
      const sb = e.target.closest('[data-scopy],[data-sdel],[data-rdel]');
      if (sb && (me() || {}).owner) {
        const a = data();
        if (sb.dataset.rdel) { a.roles = roles().filter((r) => r.id !== sb.dataset.rdel); save(a); refresh(); return; }
        const em = sb.closest('[data-sid]').dataset.sid, s = (a.staff || []).find((x) => x.email === em); if (!s) return;
        if (sb.hasAttribute('data-scopy')) { const u = joinUrl(s); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => M().toast(tr('Ссылка скопирована. Отправьте её сотруднику', 'Havola nusxalandi. Uni xodimga yuboring')), () => prompt(tr('Скопируйте ссылку', 'Havolani nusxalang'), u)); return; }
        if (confirm(tr('Убрать доступ у ' + em + '?', em + ' ruxsatini olib tashlaysizmi?'))) { a.staff = a.staff.filter((x) => x.email !== em); save(a); M().toast(tr('Доступ убран', 'Ruxsat olib tashlandi')); refresh(); }
        return;
      }
      const b = e.target.closest('[data-adm],[data-tg],[data-del]'); if (!b) return;
      const act = b.dataset.adm;
      if (act === 'in') { try { localStorage.removeItem(WHO); } catch (x) {} setOn(true); refresh(); return; }
      if (act === 'joinin') { signIn(b.dataset.em); location.hash = '#/admin'; return; }
      if (act === 'out') { setOn(false); try { localStorage.removeItem(WHO); } catch (x) {} location.hash = '#/'; return; }
      if ((act === 'bulk' || act === 'bulk0') && !can('prod')) return;
      if (b.dataset.tg && !can('prod')) return;
      if (act === 'reset') { if (confirm(tr('Сбросить цены, скидки и топики?', 'Narx, chegirma va teglarni tiklaysizmi?'))) { save({}); refresh(); } return; }
      if (act === 'bulk' || act === 'bulk0') {
        const c = $('#bkC').value, d = act === 'bulk0' ? 0 : Math.max(0, Math.min(90, +$('#bkD').value || 0)); const a = data(); a.prod = a.prod || {};
        window.PROD_ALL.filter((p) => !c || p.c === c).forEach((p) => { (a.prod[p.id] = a.prod[p.id] || {}).disc = d; });
        save(a); M().toast(d ? tr(`Скидка ${d}% применена`, `${d}% chegirma qoʻllandi`) : tr('Скидки убраны', 'Chegirmalar olib tashlandi')); refresh(); return;
      }
      if (b.dataset.tg) {
        const id = b.closest('.tr').dataset.id, a = data(); a.prod = a.prod || {}; const o = a.prod[id] = a.prod[id] || {}; o.tags = o.tags || [];
        o.tags = o.tags.includes(b.dataset.tg) ? o.tags.filter((x) => x !== b.dataset.tg) : o.tags.concat(b.dataset.tg); save(a); refresh(); return;
      }
      if (b.dataset.del) { const a = data(); a.topics = (a.topics || []).filter((t) => t.id !== b.dataset.del); save(a); refresh(); }
    });
  }
  function submitTopic(e) {
      const f = e.target; e.preventDefault(); const a = data(); a.topics = a.topics || [];
      const rt = f.rt.value, rule = rt ? { t: rt, v: rt === 'cat' ? f.rc.value : rt === 'under' || rt === 'over' ? +f.rv.value || 0 : f.rv.value.trim() } : null;
      if (rule && rule.t !== 'cat' && !rule.v) { f.rv.focus(); return; }
      a.topics.push({ id: 't' + Date.now().toString(36), ru: f.ru.value.trim(), uz: f.uz.value.trim() || f.ru.value.trim(), tone: f.tone.value, disc: Math.max(0, Math.min(90, +f.disc.value || 0)), rule });
      save(a); M().toast(tr('Топик добавлен', 'Teg qoʻshildi')); M().rerender();
  }

  // signed-in admin sees a small glass shortcut back to the panel on every store page
  const fab = () => { let b = document.getElementById("admfab"); const show = isOn() && !location.hash.startsWith("#/admin"); if (!show) { b && b.remove(); return; } if (!b) { b = document.createElement("a"); b.id = "admfab"; b.href = "#/admin"; document.body.appendChild(b); } b.innerHTML = ic("wrench") + "<span>" + tr("Админ", "Admin") + "</span>"; };
  addEventListener("hashchange", fab); addEventListener("storage", fab); document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fab) : fab();
  window.ADMIN = { render: (v, t) => { render(v, t); fab(); } };
})();
