/* MyCom Light (prototype D). Real MyCom catalogue sample (115 products, RU + UZ), hash routes:
   #/  #/c/<cat>  #/p/<sku>  #/compare  #/fav  #/checkout  #/info  #/all
   Cart, favourites and compare live in localStorage only. Orders and payments are a clearly labelled demo. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const store = { get(k, d) { try { const v = localStorage.getItem('mcd-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('mcd-' + k, JSON.stringify(v)); } catch (e) {} } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="icons.svg#i-${n}"/></svg>`;

  /* ---------- language ---------- */
  let L = root.lang === 'uz' ? 'uz' : 'ru';
  const T = {
    skip: ['К содержанию', 'Asosiy qismga'], catalog: ['Каталог', 'Katalog'], search: ['Поиск', 'Qidirish'],
    sph: ['Монитор до 3 млн, rtx 5060, клава…', '3 mln gacha monitor, rtx 5060…'], cart: ['Корзина', 'Savat'], fav: ['Избранное', 'Saralangan'],
    compare: ['Сравнение', 'Taqqoslash'], home: ['Главная', 'Bosh sahifa'], all: ['Все товары', 'Barcha tovarlar'],
    inStock: ['В наличии', 'Mavjud'], toCart: ['В корзину', 'Savatga'], inCart: ['В корзине', 'Savatda'], added: ['Добавлено в корзину', 'Savatga qoʻshildi'],
    h1: ['Техника для игр и работы. <em>Под ваш бюджет.</em>', 'Oʻyin va ish uchun texnika. <em>Byudjetingizga mos.</em>'],
    lead: ['Игровые ПК, видеокарты, мониторы и периферия. По Ташкенту привезём в день заказа, если оформить до 18:00.', 'Oʻyin kompyuterlari, videokartalar, monitorlar va periferiya. Toshkent boʻylab 18:00 gacha buyurtma bersangiz, shu kuni yetkazamiz.'],
    goCat: ['Смотреть каталог', 'Katalogni koʻrish'], goSetup: ['Собрать сетап', 'Setap yigʻish'],
    f1: ['С 2006 года', '2006-yildan beri'], f2: ['Возврат 30 дней', '30 kunda qaytarish'], f3: ['Payme, Click, Uzum, Paylov', 'Payme, Click, Uzum, Paylov'],
    cats: ['Категории', 'Kategoriyalar'], setup: ['Сетап под бюджет', 'Byudjetga mos setap'],
    setupP: ['Двигайте ползунок: подберём ПК, монитор и периферию из того, что есть в наличии.', 'Polzunokni suring: mavjud tovarlardan kompyuter, monitor va periferiya tanlaymiz.'],
    budget: ['Бюджет', 'Byudjet'], total: ['Итого', 'Jami'], left: ['Остаётся', 'Qoladi'], addAll: ['Всё в корзину', 'Hammasini savatga'], addedAll: ['Сетап добавлен в корзину', 'Setap savatga qoʻshildi'],
    rail: ['Мониторы 240 Гц и выше', '240 Hz va undan yuqori monitorlar'], railP: ['Для киберспорта: плавная картинка в быстрых играх.', 'Kibersport uchun: tez oʻyinlarda silliq tasvir.'],
    ladder: ['Видеокарты: от простой к мощной', 'Videokartalar: oddiydan kuchliga'], allGpu: ['Все видеокарты', 'Barcha videokartalar'], allMon: ['Все мониторы', 'Barcha monitorlar'],
    serv: ['Доставка, возврат, гарантия', 'Yetkazish, qaytarish, kafolat'],
    s1: ['Сегодня по Ташкенту', 'Bugun Toshkent boʻylab'], s1p: ['Yandex Express, если заказать до 18:00. Тариф оплачивает покупатель. Или BTS за 24 часа.', 'Yandex Express, 18:00 gacha buyurtma qilinsa. Tarifni xaridor toʻlaydi. Yoki BTS orqali 24 soatda.'],
    s2: ['В регионы за 2-5 дней', 'Viloyatlarga 2-5 kunda'], s2p: ['Отправляем через BTS по всему Узбекистану.', 'Butun Oʻzbekiston boʻylab BTS orqali joʻnatamiz.'],
    s3: ['Возврат 30 дней', '30 kunda qaytarish'], s3p: ['Для товара надлежащего качества. Проверить заказ можно при курьере.', 'Sifatli tovar uchun. Buyurtmani kuryer oldida tekshirish mumkin.'],
    s4: ['Гарантия производителя', 'Ishlab chiqaruvchi kafolati'], s4p: ['Принесите в магазин или позвоните: диагностика, затем сервисный центр.', 'Doʻkonga olib keling yoki qoʻngʻiroq qiling: diagnostika, soʻng servis markazi.'],
    sort: ['Сортировка', 'Saralash'], sAsc: ['Сначала дешевле', 'Avval arzonlari'], sDesc: ['Сначала дороже', 'Avval qimmatlari'], sName: ['По названию', 'Nomi boʻyicha'],
    filters: ['Фильтры', 'Filtrlar'], brand: ['Бренд', 'Brend'], priceTo: ['Цена до', 'Narx, gacha'], reset: ['Сбросить', 'Tozalash'], show: ['Показать', 'Koʻrsatish'],
    grid: ['Плиткой', 'Plitka'], list: ['Списком', 'Roʻyxat'],
    empty: ['Ничего не нашли', 'Hech narsa topilmadi'], emptyP: ['Сбросьте фильтры или измените запрос.', 'Filtrlarni tozalang yoki soʻrovni oʻzgartiring.'],
    specs: ['Характеристики', 'Xususiyatlar'], desc: ['Описание', 'Tavsif'], similar: ['Похожие товары', 'Oʻxshash tovarlar'], sku: ['Артикул', 'Artikul'],
    toFav: ['В избранное', 'Saralanganlarga'], toCmp: ['Сравнить', 'Taqqoslash'], buy: ['В корзину', 'Savatga'],
    today: ['Закажите до 18:00, и курьер Yandex привезёт сегодня', '18:00 gacha buyurtma bering, Yandex kuryeri bugun olib keladi'],
    tomorrow: ['Сейчас после 18:00: привезём завтра', 'Hozir 18:00 dan keyin: ertaga olib kelamiz'],
    regions: ['В регионы BTS, 2-5 дней', 'Viloyatlarga BTS, 2-5 kun'], ret: ['Возврат 30 дней, гарантия производителя', '30 kunda qaytarish, ishlab chiqaruvchi kafolati'],
    cmpEmpty: ['Добавьте товары из одной категории: до 4 штук.', 'Bitta kategoriyadan 4 tagacha tovar qoʻshing.'], onlyDiff: ['Только различия', 'Faqat farqlar'], remove: ['Убрать', 'Olib tashlash'],
    cmpReset: ['Сравнение начато заново: другая категория', 'Taqqoslash qaytadan boshlandi: boshqa kategoriya'], cmpMax: ['В сравнении уже 4 товара', 'Taqqoslashda allaqachon 4 ta tovar'], cmpGo: ['Сравнить', 'Taqqoslash'],
    favEmpty: ['Здесь появятся товары, которые вы отметите сердцем.', 'Yurakcha bilan belgilagan tovarlar shu yerda chiqadi.'],
    cartEmpty: ['Корзина пуста', 'Savat boʻsh'], cartEmptyP: ['Добавьте товар, и он появится здесь.', 'Tovar qoʻshing, u shu yerda paydo boʻladi.'], toCatalog: ['В каталог', 'Katalogga'],
    checkout: ['Оформить заказ', 'Buyurtma berish'], close: ['Закрыть', 'Yopish'], less: ['Меньше', 'Kamroq'], more: ['Больше', 'Koʻproq'],
    coTitle: ['Оформление заказа', 'Buyurtmani rasmiylashtirish'], who: ['Получатель', 'Qabul qiluvchi'], name: ['Имя', 'Ism'], phone: ['Телефон', 'Telefon'],
    addr: ['Адрес доставки', 'Yetkazish manzili'], dlv: ['Доставка', 'Yetkazish'], pay: ['Оплата', 'Toʻlov'],
    d1: ['Yandex Express по Ташкенту', 'Toshkent boʻylab Yandex Express'], d1p: ['Сегодня при заказе до 18:00, по тарифу Yandex', '18:00 gacha bugun, Yandex tarifi boʻyicha'],
    d2: ['BTS по Ташкенту', 'Toshkent boʻylab BTS'], d2p: ['За 24 часа', '24 soatda'], d3: ['BTS в регионы', 'Viloyatlarga BTS'], d3p: ['2-5 дней, по тарифу BTS', '2-5 kun, BTS tarifi boʻyicha'],
    payP: ['После подтверждения менеджер пришлёт ссылку на оплату. На оплату 20 минут.', 'Tasdiqdan soʻng menejer toʻlov havolasini yuboradi. Toʻlov uchun 20 daqiqa.'],
    demo: ['Это демо: деньги не списываются, заказ никуда не отправляется. Настоящие данные вводить не нужно.', 'Bu demo: pul yechilmaydi, buyurtma hech qayerga yuborilmaydi. Haqiqiy maʼlumot kiritish shart emas.'],
    fillTest: ['Заполнить тестовыми данными', 'Test maʼlumotlari bilan toʻldirish'], confirm: ['Подтвердить демо-заказ', 'Demo buyurtmani tasdiqlash'],
    errName: ['Введите имя', 'Ismni kiriting'], errPhone: ['Номер в формате +998 XX XXX-XX-XX', 'Raqam +998 XX XXX-XX-XX koʻrinishida'], errAddr: ['Укажите адрес', 'Manzilni kiriting'],
    goods: ['Товары', 'Tovarlar'], dlvCost: ['Доставка', 'Yetkazish'], byTariff: ['по тарифу', 'tarif boʻyicha'],
    done: ['Демо-заказ принят', 'Demo buyurtma qabul qilindi'], doneP: ['Так будет выглядеть статус заказа. В настоящем магазине менеджер перезвонит в течение 15 минут.', 'Buyurtma holati shunday koʻrinadi. Haqiqiy doʻkonda menejer 15 daqiqa ichida qoʻngʻiroq qiladi.'],
    st1: ['Заказ принят', 'Buyurtma qabul qilindi'], st2: ['Звонок менеджера, 15 минут', 'Menejer qoʻngʻirogʻi, 15 daqiqa'], st3: ['Оплата по ссылке, 20 минут', 'Havola orqali toʻlov, 20 daqiqa'], st4: ['Передан в доставку', 'Yetkazishga topshirildi'],
    back: ['Вернуться в магазин', 'Doʻkonga qaytish'], info: ['Покупателям', 'Xaridorlarga'], contacts: ['Контакты', 'Aloqa'],
    store: ['ТЦ Малика, Малая кольцевая дорога 59, блок А, магазин 21, Ташкент', 'Malika savdo markazi, Kichik halqa yoʻli 59, A blok, 21-doʻkon, Toshkent'],
    hours: ['Ежедневно 10:00-18:00, заказы на сайте круглосуточно', 'Har kuni 10:00-18:00, saytda buyurtma kecha-kunduz'],
    foot: ['Демо-версия нового сайта MYCOM. Заказы и оплата не настоящие.', 'MYCOM yangi saytining demo versiyasi. Buyurtma va toʻlovlar haqiqiy emas.'],
    sound: ['Звук', 'Ovoz'], ny: ['Новый год', 'Yangi yil'], theme: ['Тема', 'Mavzu'], tLight: ['светлая', 'yorugʻ'], tDark: ['тёмная', 'qorongʻi'], tSys: ['как в системе', 'tizimdagidek'],
    lang: ['Oʻzbekcha', 'Русский'], found: ['Найдено', 'Topildi'], notFound: ['Ничего не нашли. Попробуйте короче или другим словом.', 'Hech narsa topilmadi. Qisqaroq yoki boshqa soʻz bilan urinib koʻring.'],
    sHint: ['Понимает опечатки, забытую раскладку, латиницу и бюджет', 'Xatolar, klaviatura tartibi, lotin va byudjetni tushunadi'], try: ['Попробуйте', 'Sinab koʻring'],
    nTypo: ['исправили опечатку', 'xato tuzatildi'], nLayout: ['раскладка', 'klaviatura tartibi'], nMax: ['до', 'gacha'], nMin: ['от', 'dan'], showAll: ['Показать все', 'Hammasini koʻrsatish'],
    fitCpu: ['Нужна материнская плата с сокетом', 'Kerakli ona plata soketi'], fitGpu: ['Рекомендуемый блок питания', 'Tavsiya etilgan quvvat bloki'], ask: ['Не уверены, что подойдёт? Напишите в Telegram @mycomuz, проверим до оплаты.', 'Mos kelishiga ishonchingiz komilmi? Telegram @mycomuz ga yozing, toʻlovdan oldin tekshiramiz.'],
    prev: ['Назад', 'Orqaga'], next: ['Вперёд', 'Oldinga'], wl: ['Беспроводные', 'Simsiz'], w: ['Проводные', 'Simli'],
  };
  const t = (k) => (T[k] ? T[k][L === 'uz' ? 1 : 0] : k);
  const FV = { wl: ['Беспроводная', 'Simsiz'], w: ['Проводная', 'Simli'], silent: ['Тихие клики', 'Ovozsiz'], white: ['Белый', 'Oq'], black: ['Чёрный', 'Qora'], pink: ['Розовый', 'Pushti'], yellow: ['Жёлтый', 'Sariq'], green: ['Зелёный', 'Yashil'], pu: ['Экокожа', 'Ekocharm'], fabric: ['Ткань', 'Mato'], TKL: ['Компактная', 'Ixcham'], 108: ['Полноразмерная', 'Toʻliq oʻlchamli'] };
  const FK = { chip: ['Чип', 'Chip'], vram: ['Память', 'Xotira'], cpu: ['Процессор', 'Protsessor'], ram: ['Оперативная память', 'Operativ xotira'], hz: ['Частота', 'Chastota'], res: ['Разрешение', 'Ruxsat'], panel: ['Матрица', 'Matritsa'], size: ['Диагональ', 'Diagonal'], socket: ['Сокет', 'Soket'], line: ['Линейка', 'Seriya'], form: ['Формат', 'Format'], conn: ['Подключение', 'Ulanish'], quiet: ['Клики', 'Bosish'], color: ['Цвет', 'Rang'], mat: ['Обивка', 'Qoplama'] };
  const fv = (v) => (FV[v] ? FV[v][L === 'uz' ? 1 : 0] : uzu(v));
  // units and colours in RU strings shown to UZ readers
  const uzu = (s) => (L !== 'uz' ? s : String(s).replace(/ГБ/g, 'GB').replace(/Гц/g, 'Hz').replace(/(\d) ?кг/g, '$1 kg').replace(/(\d) ?мм/g, '$1 mm').replace(/(\d) г\b/g, '$1 g').replace(/^до (.+)$/, '$1 gacha').replace(/^бело-серая$/, 'oq-kulrang').replace(/^бел\S*$/, 'oq').replace(/^ч[её]рн\S*$/, 'qora').replace(/^розов\S*$/, 'pushti').replace(/^ж[её]лт\S*$/, 'sariq').replace(/ без батарейки/, ' batareyasiz').replace(/^Minecraft Edition$/, 'Minecraft Edition'));
  const nf = new Intl.NumberFormat('ru-RU');
  const money = (n) => `${nf.format(n).replace(/\s/g, '\u00a0')}\u00a0<small>${L === 'uz' ? 'soʻm' : 'сум'}</small>`;
  const moneyT = (n) => `${nf.format(n)} ${L === 'uz' ? 'soʻm' : 'сум'}`;
  const mln = (n) => (n / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + (L === 'uz' ? ' mln' : ' млн');
  const count = (n) => { if (L === 'uz') return n + ' ta tovar'; const a = n % 10, b = n % 100; return n + ' ' + (a === 1 && b !== 11 ? 'товар' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'товара' : 'товаров'); };

  /* ---------- data ---------- */
  const P = window.PROD, C = window.CAT;
  const byId = Object.fromEntries((window.PROD_ALL || P).map((p) => [p.id, p]));
  const cat = (id) => C.find((c) => c.id === id || c.slug === id);
  const cname = (c) => (L === 'uz' ? c.uz : c.ru);
  // UZ kind and model come from the UZ product name around the brand
  P.forEach((p) => { if (p.ku && p.mu) return; let i = p.b ? p.nu.toLowerCase().indexOf((p.b === 'Progaming' ? 'pro gaming' : p.b === 'AVTech' ? 'avt' : p.b).toLowerCase()) : -1; if (i < 0) { const j = p.nu.indexOf(p.m.split(' ')[0]); if (j > 0) { p.ku = p.nu.slice(0, j).trim(); p.mu = p.nu.slice(j); return; } } p.ku = i > 0 ? p.nu.slice(0, i).trim() : p.k; p.mu = i > 0 ? p.nu.slice(i).replace(new RegExp('^' + (p.b === 'Progaming' ? 'Pro Gaming' : p.b === 'AVTech' ? 'AVT' : p.b) + '\\s*', 'i'), '') : p.nu; });
  const kind = (p) => (L === 'uz' ? p.ku : p.k);
  const title = (p) => { const m = L === 'uz' ? p.mu : p.m; return (p.b && p.b !== 'Progaming' && p.b !== 'Mycom' ? p.b + ' ' : p.b === 'Progaming' ? 'PROGAMING ' : p.b === 'Mycom' ? 'MYCOM ' : '') + m; };
  const specs = (p) => (L === 'uz' && p.su.length ? p.su : p.s);
  const DESC_URL = 'desc.js';

  /* ---------- state ---------- */
  let cart = store.get('cart', []).filter((i) => byId[i.id]);
  let favs = store.get('fav', []).filter((id) => byId[id]);
  let cmp = store.get('cmp', []).filter((id) => byId[id]);
  let sound = store.get('sound', false);
  let view = store.get('view', 'grid');
  const md = new Date(), mo = md.getMonth(), dd = md.getDate();
  let ny = store.get('ny', (mo === 11 && dd >= 15) || (mo === 0 && dd <= 14));
  const fstate = {};

  /* ---------- small helpers ---------- */
  const vt = (fn) => { if (!document.startViewTransition || reduce.matches) { fn(); return Promise.resolve(); } try { const tr = document.startViewTransition(fn); tr.ready.catch(() => {}); tr.updateCallbackDone.catch(() => {}); return tr.finished.catch(() => {}); } catch (e) { fn(); return Promise.resolve(); } };
  let toastT;
  const toast = (m) => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2400); };
  let actx;
  const beep = (f = 660, d = 0.06) => { if (!sound) return; try { actx = actx || new AudioContext(); const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.08, actx.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d + 0.02); } catch (e) {} };
  const tashHour = () => +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Tashkent' }).format(new Date());

  /* ---------- plate: photo if one exists in img/ (or one added in the admin), else the key spec ---------- */
  const imgSrc = (f) => (/^(data:|blob:|https?:)/.test(f) ? f : 'img/' + f);
  const plate = (p, { big = false, vtn = '' } = {}) => {
    const c = cat(p.c), k = uzu(p.big || p.m.split(' ')[0]);
    const ims = p.i || [];
    // a card with several photos: the customer can flip through them right on the card (swipe, hover, arrows) without opening it
    if (!big && ims.length > 1) {
      const n = ims.length, nm = esc(title(p));
      return `<div class="plate ph-${p.c} has-img multi">${ic(c.ic, 'cat')}<div class="gs" data-gs>${ims.map((f, i) => `<div class="gi"><img src="${esc(imgSrc(f))}" alt="${nm}, ${L === 'uz' ? 'rasm' : 'фото'} ${i + 1}/${n}" loading="lazy" decoding="async"></div>`).join('')}</div>` +
        (n <= 7 ? `<div class="gs-dots" aria-hidden="true">${ims.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : `<div class="gs-n" aria-hidden="true"><b>1</b>/${n}</div>`) +
        `<button type="button" class="gs-b prev" data-gsb="-1" tabindex="-1" aria-hidden="true">${ic('caret-right')}</button><button type="button" class="gs-b next" data-gsb="1" tabindex="-1" aria-hidden="true">${ic('caret-right')}</button></div>`;
    }
    const img = p.i && p.i[0] ? `<img src="${esc(imgSrc(p.i[0]))}" alt="${esc(title(p))}" loading="${big ? 'eager' : 'lazy'}" decoding="async">` : '';
    return `<div class="plate ph-${p.c}${img ? ' has-img' : ''}"${vtn ? ` style="view-transition-name:${vtn}"` : ''}>${ic(c.ic, 'cat')}<span class="k" style="--n:${Math.max(4, k.length)}" aria-hidden="true">${esc(k)}</span>${p.sub ? `<span class="s" aria-hidden="true">${esc(uzu(p.sub))}</span>` : ''}${img}</div>`;
  };
  const topicName = (id) => { const x = (window.TOPICS || []).find((t) => t.id === id); return x ? (L === 'uz' ? x.uz || x.ru : x.ru) : ''; };
  const topicTone = (id) => ((window.TOPICS || []).find((t) => t.id === id) || {}).tone || 'cy';
  const tagsHtml = (p, max = 2) => (p.tags && p.tags.length ? `<div class="tags">${p.tags.slice(0, max).map((id) => `<span class="tag t-${topicTone(id)}">${id === 'sale' && p.disc ? `−${p.disc}%` : esc(topicName(id))}</span>`).join('')}</div>` : '');
  const priceHtml = (p) => `<span class="price">${money(p.p)}</span>${p.p0 ? `<s class="old">${moneyT(p.p0)}</s>` : ''}`;
  const inCart = (id) => cart.some((i) => i.id === id);
  const card = (p) => `<article class="card${p.tags && p.tags.length ? ' lit' : ''}${p.disc ? ' sale' : ''}" data-id="${p.id}">${p.tags && p.tags.length ? '<span class="aura" aria-hidden="true"></span><span class="halo" aria-hidden="true"></span>' : ''}${plate(p)}${tagsHtml(p)}<a class="cover" href="#/p/${p.id}" aria-label="${esc(title(p))}"></a>
    <button class="fav" aria-pressed="${favs.includes(p.id)}" data-fav="${p.id}" aria-label="${t('toFav')}">${ic(favs.includes(p.id) ? 'heart-fill' : 'heart')}</button>
    <div class="meta"><span class="kind">${esc(kind(p))}</span><span class="nm">${esc(title(p))}</span><span class="specline">${esc(specs(p).slice(0, 4).map((s) => s[1]).join(', '))}</span></div>
    <div class="row"><span class="pwrap">${priceHtml(p)}</span><button class="add${inCart(p.id) ? ' done' : ''}" data-add="${p.id}" aria-label="${inCart(p.id) ? t('inCart') : t('toCart')}: ${esc(title(p))}">${ic(inCart(p.id) ? 'check' : 'plus')}</button></div></article>`;

  /* ---------- chrome ---------- */
  const themeIc = () => ({ light: 'sun', dark: 'moon', system: 'circle-half' }[root.dataset.mode || 'system']);
  const themeLabel = () => `${t('theme')}: ${t({ light: 'tLight', dark: 'tDark', system: 'tSys' }[root.dataset.mode || 'system'])}`;
  function chrome() {
    document.title = L === 'uz' ? 'MYCOM: Toshkentda kompyuterlar va butlovchi qismlar' : 'MYCOM: компьютеры и комплектующие в Ташкенте';
    $('.skip').textContent = t('skip');
    $('#top').innerHTML = `<div class="wrap hwrap"><div class="bar">
      <a class="logo" href="#/" aria-label="MYCOM, ${t('home')}"><img src="logo.svg" alt="MYCOM" width="77" height="30"></a>
      <button class="catbtn" aria-expanded="false" aria-controls="mega">${ic('squares-four')}${t('catalog')}</button>
      <button class="sfield" data-search>${ic('magnifying-glass')}<span>${t('sph')}</span><kbd>/</kbd></button>
      <div class="tools">
        <button class="ib m-only" data-search aria-label="${t('search')}" style="display:none">${ic('magnifying-glass')}</button>
        <button class="ib lang" data-lang aria-label="${L === 'uz' ? 'RU' : 'UZ'}: ${t('lang')}">${L === 'uz' ? 'RU' : 'UZ'}</button>
        <button class="ib" data-themebtn title="${themeLabel()}" aria-label="${themeLabel()}">${ic(themeIc())}</button>
        <a class="ib hide-m" href="#/compare" aria-label="${t('compare')}">${ic('scales')}<span class="ct" data-ct="cmp"></span></a>
        <a class="ib hide-m" href="#/fav" aria-label="${t('fav')}">${ic('heart')}<span class="ct" data-ct="fav"></span></a>
        <button class="ib hide-m" data-cart aria-label="${t('cart')}">${ic('shopping-bag')}<span class="ct" data-ct="cart"></span></button>
      </div></div>
      <div class="garland" aria-hidden="true"><i></i></div>
      <nav class="mega" id="mega" aria-label="${t('catalog')}">${C.map((c) => `<a href="#/c/${c.slug}">${ic(c.ic)}<span><b>${esc(cname(c))}</b><small>${count(c.n)}</small></span></a>`).join('')}</nav></div>`;
    if (matchMedia('(max-width: 767px)').matches) $('.m-only').style.display = '';
    $('#tabs').innerHTML = [['#/', 'house', 'home'], ['#/all', 'squares-four', 'catalog'], [null, 'magnifying-glass', 'search'], ['#/fav', 'heart', 'fav', 'fav'], [null, 'shopping-bag', 'cart', 'cart']]
      .map(([h, i, k, ct]) => (h ? `<a href="${h}">${ic(i)}<span>${t(k)}</span>${ct ? `<span class="ct" data-ct="${ct}"></span>` : ''}</a>` : `<button ${k === 'search' ? 'data-search' : 'data-cart'}>${ic(i)}<span>${t(k)}</span>${ct ? `<span class="ct" data-ct="${ct}"></span>` : ''}</button>`)).join('');
    $('#foot').innerHTML = `<div class="wrap"><div class="fgrid">
      <div><img src="logo.svg" alt="MYCOM" width="92" height="36" style="height:36px;width:auto;margin-bottom:14px"><p>${t('store')}</p><p>${t('hours')}</p>${(() => { const so = window.ADMDATA ? window.ADMDATA.social().filter((s) => s.on && s.url) : []; return so.length ? `<div class="fsoc" role="list" aria-label="${L === 'uz' ? 'Ijtimoiy tarmoqlar' : 'Мы в соцсетях'}">${so.map((s) => `<a role="listitem" class="soc soc-${s.k}" href="${esc(s.url)}" target="_blank" rel="noopener" aria-label="MYCOM ${s.n}" title="${s.n}">${ic(s.i)}</a>`).join('')}</div>` : ''; })()}</div>
      <div><h3>${t('catalog')}</h3>${C.slice(0, 6).map((c) => `<a href="#/c/${c.slug}">${esc(cname(c))}</a>`).join('')}</div>
      <div><h3>${t('info')}</h3><a href="#/info">${t('dlv')}</a><a href="#/info">${L === 'uz' ? 'Qaytarish va kafolat' : 'Возврат и гарантия'}</a><a href="#/compare">${t('compare')}</a><a href="#/fav">${t('fav')}</a><a href="#/admin">${L === 'uz' ? 'Admin panel' : 'Админ-панель'}</a></div>
      <div><h3>${t('contacts')}</h3><a href="tel:+998900068008">+998 90 006-80-08</a><a href="mailto:info@mycom.uz">info@mycom.uz</a><a href="https://t.me/mycomuz" rel="noopener" target="_blank">Telegram @mycomuz</a></div></div>
      <div class="fbot"><span><span class="demo">DEMO</span> ${t('foot')}</span><span style="display:flex;gap:18px">
      <button class="sw" data-sound aria-pressed="${sound}">${ic(sound ? 'speaker-high' : 'speaker-slash')}${t('sound')}</button>
      <button class="sw" data-ny aria-pressed="${ny}">${ic('snowflake')}${t('ny')}</button></span></div></div>`;
    root.classList.toggle('ny', ny);
    counts();
  }
  function counts() {
    const n = { cart: cart.reduce((a, i) => a + i.q, 0) || '', fav: favs.length || '', cmp: cmp.length || '' };
    $$('[data-ct]').forEach((e) => { const v = String(n[e.dataset.ct]); if (e.textContent !== v) { e.textContent = v; const b = e.parentElement; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } });
    store.set('cart', cart); store.set('fav', favs); store.set('cmp', cmp);
    cmpBar();
  }

  /* ---------- home ---------- */
  /* hero slides: set in the admin (product + optional own picture + optional heading), else these four */
  // default banner: the store's own hero renders (img/hero), each tied to its product; the admin can replace them
  const DEF_HERO = [['R52-GX-10241', 'hero/rx9070.webp'], ['R52-GX-9958', 'hero/rtx5070.webp'], ['C47-GX-114', 'hero/360hz.webp'], ['R52-GX-244', 'hero/blackshark-v3.webp']];
  const heroSlides = () => {
    const cfg = window.ADMDATA ? window.ADMDATA.read().hero : null;
    const pick = (list) => list.map((x) => Object.assign({}, x, { p: byId[x.id] })).filter((x) => x.p && !x.p.hidden);
    const out = cfg && cfg.length ? pick(cfg) : [];
    return out.length ? out : pick(DEF_HERO.map(([id, img]) => ({ id, img })));
  };
  let HERO = heroSlides();
  let heroI = 0, heroT = 0;
  function home() {
    HERO = heroSlides(); if (heroI >= HERO.length) heroI = 0;
    const tiles = C.map((c) => { const ex = P.find((p) => p.c === c.id && p.big); return `<a class="tile t-${c.id}" href="#/c/${c.slug}">${ic(c.ic)}<span><b>${esc(cname(c))}</b><small>${count(c.n)}</small></span><span class="ghost" aria-hidden="true">${esc(uzu(ex ? ex.big : ''))}</span></a>`; }).join('');
    const mons = P.filter((p) => p.c === 'mon' && parseInt(p.big) >= 240).sort((a, b) => a.p - b.p);
    const gpus = P.filter((p) => p.c === 'gpu').sort((a, b) => a.p - b.p);
    const gmax = gpus[gpus.length - 1].p;
    return `<div class="wrap">
      <section class="hero"><div>
        <h1>${t('h1')}</h1><p class="lead">${t('lead')}</p>
        <div class="cta"><a class="btn pri big" href="#/all">${t('goCat')}${ic('arrow-right')}</a><a class="btn sec big" href="#setup">${t('goSetup')}</a></div>
        <div class="facts"><span>${ic('storefront')}${t('f1')}</span><span>${ic('arrows-clockwise')}${t('f2')}</span><span>${ic('credit-card')}${t('f3')}</span></div>
      </div>
      <div class="stage" id="stage" aria-roledescription="carousel"><span class="aura" aria-hidden="true"></span><div id="stg"></div><canvas class="orbit" aria-hidden="true"></canvas>
        <div class="picks" role="tablist" aria-label="MYCOM" style="grid-template-columns:repeat(${HERO.length},minmax(0,1fr))">${HERO.map((s, i) => `<button role="tab" aria-selected="${i === heroI}" data-hero="${i}"><b>${esc(uzu(s.p.big))}</b><small>${mln(s.p.p)}</small></button>`).join('')}</div></div>
      </section>
      <section class="sec" aria-labelledby="h-cats"><div class="sec-h"><h2 id="h-cats">${t('cats')}</h2><a class="link" href="#/all">${t('all')}${ic('arrow-right')}</a></div><div class="bento">${tiles}</div></section>
      <section class="smoke" id="smoke" aria-label="MYCOM"><canvas></canvas><p class="sm-cap"><b>MYCOM</b> ${L === 'uz' ? 'tutunni kursor bilan tarqating' : 'проведите курсором, чтобы развеять дым'}</p></section>
      <section class="sec" id="setup" aria-labelledby="h-setup"><div class="sec-h"><div><h2 id="h-setup">${t('setup')}</h2><p>${t('setupP')}</p></div></div>
        <div class="setup"><div class="ctl"><label for="bud" class="muted">${t('budget')}</label><output id="budo" for="bud"></output>
          <input class="range" type="range" id="bud" min="11000000" max="33000000" step="500000" value="${store.get('budget', 18000000)}">
          <div class="range-l"><span>11 ${L === 'uz' ? 'mln' : 'млн'}</span><span>33 ${L === 'uz' ? 'mln' : 'млн'}</span></div>
          <div class="sum"><div><span class="muted">${t('total')}</span><b class="price" id="kitT"></b></div><div><span class="muted">${t('left')}</span><span class="num" id="kitL"></span></div>
          <button class="btn pri" id="kitAdd">${ic('shopping-bag')}${t('addAll')}</button></div></div>
          <div class="kit" id="kit"></div></div></section>
      <section class="sec" aria-labelledby="h-rail"><div class="sec-h"><div><h2 id="h-rail">${t('rail')}</h2><p>${t('railP')}</p></div>
        <div class="rail-ctl"><button class="ib" data-rail="-1" aria-label="${t('prev')}">${ic('arrow-left')}</button><button class="ib" data-rail="1" aria-label="${t('next')}">${ic('arrow-right')}</button><a class="link" href="#/c/igrovye-monitory" style="margin-left:8px">${t('allMon')}${ic('arrow-right')}</a></div></div>
        <div class="rail" id="rail">${mons.map(card).join('')}</div></section>
      <section class="sec" aria-labelledby="h-lad"><div class="sec-h"><h2 id="h-lad">${t('ladder')}</h2><a class="link" href="#/c/videokarty">${t('allGpu')}${ic('arrow-right')}</a></div>
        <div class="ladder">${gpus.filter((p, i, a) => a.findIndex((x) => x.big === p.big) === i).map((p) => `<a href="#/p/${p.id}" style="--t:${(0.15 + 0.85 * p.p / gmax).toFixed(2)}"><span class="tier"></span><span class="chipn">${esc(p.big)}</span><span class="mem">${esc(uzu(p.sub))}</span><span class="md">${esc(title(p))}</span><span class="price">${money(p.p)}</span><button class="add${inCart(p.id) ? ' done' : ''}" data-add="${p.id}" aria-label="${t('toCart')}: ${esc(title(p))}">${ic(inCart(p.id) ? 'check' : 'plus')}</button></a>`).join('')}</div></section>
      <section class="sec" aria-labelledby="h-serv"><div class="sec-h"><h2 id="h-serv">${t('serv')}</h2><a class="link" href="#/info">${t('info')}${ic('arrow-right')}</a></div>
        <div class="serv">${[['truck', 's1'], ['package', 's2'], ['arrows-clockwise', 's3'], ['shield-check', 's4']].map(([i, k]) => `<div>${ic(i)}<b>${t(k)}</b><p>${t(k + 'p')}</p></div>`).join('')}</div></section></div>`;
  }
  function heroPaint(first) {
    const sl = HERO[heroI], box = $('#stg'); if (!box || !sl) return; const p = sl.p;
    const pic = sl.img ? `<div class="plate cover has-img"><img src="${esc(imgSrc(sl.img))}" alt="${esc(title(p))}" decoding="async"></div>` : plate(p, { big: true });
    const head = sl.h && (L === 'uz' ? sl.h[1] || sl.h[0] : sl.h[0]) || title(p);
    const html = `<div class="hplate">${pic}<i class="hc tl"></i><i class="hc tr"></i><i class="hc bl"></i><i class="hc br"></i><span class="scan" aria-hidden="true"></span></div><div class="info"><div><div class="kind">${esc(kind(p))}</div><div class="nm">${esc(head)}</div></div><div class="acts"><span class="price" style="align-self:center;margin-right:8px">${money(p.p)}</span><a class="btn sec" href="#/p/${p.id}" aria-label="${esc(title(p))}">${ic('arrow-right')}</a><button class="btn pri" data-add="${p.id}" aria-label="${t('toCart')}: ${esc(title(p))}">${ic('shopping-bag')}</button></div></div>`;
    $$('.picks [role=tab]').forEach((b, i) => b.setAttribute('aria-selected', i === heroI));
    if (first || reduce.matches) { box.innerHTML = html; return; }
    const st = $('#stage'); st.classList.add('swap'); setTimeout(() => { box.innerHTML = html; requestAnimationFrame(() => st.classList.remove('swap')); }, 220);
  }
  let heroPre = 0; // the other slides' pictures load ahead, so a slide never changes to an empty frame
  const heroLoad = () => { if (heroPre) return; heroPre = 1; setTimeout(() => HERO.forEach((s) => { const f = s.img || (s.p.i && s.p.i[0]); if (f) new Image().src = imgSrc(f); }), 1200); };
  function heroAuto() { heroLoad(); clearInterval(heroT); if (reduce.matches) return; heroT = setInterval(() => { if (!$('#stage') || $('#stage').matches(':hover,:focus-within') || document.hidden) return; heroI = (heroI + 1) % HERO.length; heroPaint(); }, 6500); }
  /* setup by budget: choose the strongest PC that leaves room for the rest, then fill monitor, keyboard, headset, mouse */
  function kitPick(b) {
    const by = (c) => P.filter((p) => p.c === c).sort((a, z) => a.p - z.p);
    const cheap = (c) => by(c)[0].p;
    const pick = (c, cap) => { const l = by(c).filter((p) => p.p <= cap); return l.length ? l[l.length - 1] : by(c)[0]; };
    const rest = ['mon', 'kbd', 'hph', 'mse'].reduce((a, c) => a + cheap(c), 0);
    const pc = pick('pc', Math.max(b * 0.74, Math.min(b - rest, b * 0.74)));
    let left = b - pc.p; const out = [pc];
    for (const [c, share] of [['mon', 0.62], ['kbd', 0.45], ['hph', 0.75], ['mse', 1]]) { const others = ['mon', 'kbd', 'hph', 'mse'].slice(['mon', 'kbd', 'hph', 'mse'].indexOf(c) + 1).reduce((a, x) => a + cheap(x), 0); const p = pick(c, Math.max(cheap(c), (left - others) * share)); out.push(p); left -= p.p; }
    return out;
  }
  let kit = [];
  function kitPaint() {
    const r = $('#bud'); if (!r) return; const b = +r.value; store.set('budget', b);
    $('#budo').innerHTML = money(b); r.setAttribute('aria-valuetext', moneyT(b));
    kit = kitPick(b); const tot = kit.reduce((a, p) => a + p.p, 0);
    const k = $('#kit'); k.classList.remove('fresh'); void k.offsetWidth; k.classList.add('fresh');
    k.innerHTML = kit.map((p) => `<a href="#/p/${p.id}">${plate(p)}<span class="t"><small>${esc(cname(cat(p.c)))}</small><b>${esc(title(p))}</b></span><span class="p">${money(p.p)}</span></a>`).join('');
    $('#kitT').innerHTML = money(tot); $('#kitL').innerHTML = money(Math.max(0, b - tot));
  }

  /* ---------- category / all ---------- */
  const FKEYS = { gpu: ['chip', 'vram'], pc: ['chip', 'cpu', 'ram'], mon: ['hz', 'size', 'res', 'panel'], cpu: ['line', 'socket'], lap: ['ram'], kbd: ['form', 'conn'], mse: ['conn', 'quiet'], hph: ['conn', 'color'], chr: ['mat'], cas: ['color'] };
  function listOf(cid) {
    const st = fstate[cid] || (fstate[cid] = { sort: 'asc', f: {}, max: 0 });
    let l = P.filter((p) => !cid || cid === 'all' || p.c === cid);
    const pmax = Math.max(...l.map((p) => p.p));
    for (const k in st.f) if (st.f[k].length) l = l.filter((p) => st.f[k].includes(k === 'brand' ? p.b : p.f[k]));
    if (st.max) l = l.filter((p) => p.p <= st.max);
    l.sort(st.sort === 'desc' ? (a, b) => b.p - a.p : st.sort === 'name' ? (a, b) => title(a).localeCompare(title(b)) : (a, b) => a.p - b.p);
    return { l, st, pmax };
  }
  function filtersHTML(cid) {
    const base = P.filter((p) => cid === 'all' || p.c === cid), st = fstate[cid];
    const facet = (k, vals) => vals.length < 2 ? '' : `<fieldset><legend>${k === 'brand' ? t('brand') : FK[k][L === 'uz' ? 1 : 0]}</legend><div class="chips">${vals.map(([v, n]) => `<button class="chip" data-fk="${k}" data-fv="${esc(v)}" aria-pressed="${(st.f[k] || []).includes(v)}">${esc(k === 'brand' ? v : fv(v))} <small>${n}</small></button>`).join('')}</div></fieldset>`;
    const tally = (get) => { const m = new Map(); base.forEach((p) => { const v = get(p); if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m].sort((a, b) => (typeof a[0] === 'string' ? a[0].localeCompare(b[0], undefined, { numeric: true }) : 0)); };
    const pmax = Math.max(...base.map((p) => p.p)), pmin = Math.min(...base.map((p) => p.p));
    const step = pmax > 5e6 ? 500000 : 50000;
    const keys = cid === 'all' ? [] : FKEYS[cid] || [];
    return `<div class="dh fhead" style="padding:0;border:0;display:none"><h2>${t('filters')}</h2><button class="ib" data-fclose aria-label="${t('close')}">${ic('x')}</button></div>
      ${cid === 'all' ? `<fieldset><legend>${t('cats')}</legend><div class="chips">${C.map((c) => `<a class="chip" href="#/c/${c.slug}">${esc(cname(c))}</a>`).join('')}</div></fieldset>` : ''}
      <fieldset><legend>${t('priceTo')}</legend><output class="price" id="pmo">${money(st.max || pmax)}</output><input class="range" type="range" id="pmax" min="${Math.ceil(pmin / step) * step}" max="${Math.ceil(pmax / step) * step}" step="${step}" value="${st.max || Math.ceil(pmax / step) * step}" aria-label="${t('priceTo')}"></fieldset>
      ${facet('brand', tally((p) => p.b))}${keys.map((k) => facet(k, tally((p) => p.f[k]))).join('')}
      <div style="display:flex;gap:8px"><button class="btn sec sm" data-freset>${t('reset')}</button><button class="btn pri sm fshow" data-fclose style="display:none;flex:1"></button></div>`;
  }
  function catPage(cid) {
    const c = cid === 'all' ? null : cat(cid);
    const id = c ? c.id : 'all';
    listOf(id);
    return `<div class="wrap"><nav class="crumbs" aria-label="breadcrumbs"><a href="#/">${t('home')}</a>${ic('caret-right')}<span aria-current="page">${c ? esc(cname(c)) : t('all')}</span></nav>
      <div class="ph"><div><h1 tabindex="-1">${c ? esc(cname(c)) : t('all')}</h1><p id="cnt"></p></div></div>
      <div class="catlay"><aside class="filters" id="filters" aria-label="${t('filters')}">${filtersHTML(id)}</aside>
      <div><div class="toolbar"><span class="cnt" id="cnt2"></span><button class="btn sec sm fbtn" data-fopen>${ic('sliders-horizontal')}${t('filters')}</button>
        <label class="vh" for="sort">${t('sort')}</label><select class="sel" id="sort"><option value="asc">${t('sAsc')}</option><option value="desc">${t('sDesc')}</option><option value="name">${t('sName')}</option></select>
        <div class="seg" role="group" aria-label="${t('grid')} / ${t('list')}"><button data-view="grid" aria-pressed="${view === 'grid'}" aria-label="${t('grid')}">${ic('squares-four')}</button><button data-view="list" aria-pressed="${view === 'list'}" aria-label="${t('list')}">${ic('list')}</button></div></div>
      <div class="grid ${view === 'list' ? 'list' : ''}" id="plist" data-cat="${id}"></div></div></div></div>`;
  }
  function listPaint(animate) {
    const g = $('#plist'); if (!g) return; const id = g.dataset.cat; const { l, st } = listOf(id);
    $('#sort').value = st.sort;
    const run = () => { g.innerHTML = l.length ? l.map(card).join('') : `<div class="empty" style="grid-column:1/-1"><b>${t('empty')}</b><span>${t('emptyP')}</span><button class="btn sec" data-freset>${t('reset')}</button></div>`; $$('.card', g).forEach((e) => { e.style.viewTransitionName = 'c' + e.dataset.id.replace(/\W/g, ''); }); };
    $('#cnt').textContent = count(P.filter((p) => id === 'all' || p.c === id).length); $('#cnt2').textContent = `${t('found')}: ${l.length}`;
    const fs = $('.fshow'); if (fs) fs.textContent = `${t('show')} ${l.length}`;
    if (animate && document.startViewTransition && !reduce.matches) { const tr = document.startViewTransition(run); tr.ready.catch(() => {}); tr.finished.then(() => $$('.card', g).forEach((e) => (e.style.viewTransitionName = ''))).catch(() => {}); } else { run(); $$('.card', g).forEach((e) => (e.style.viewTransitionName = '')); }
  }

  /* ---------- product ---------- */
  let descLoad;
  const loadDesc = () => descLoad || (descLoad = new Promise((ok) => { const s = document.createElement('script'); s.src = DESC_URL; s.onload = ok; s.onerror = ok; document.head.append(s); }));
  function product(id) {
    const p = byId[id]; if (!p) return notFound();
    const c = cat(p.c), sp = specs(p), sr = Object.fromEntries(p.s);
    const sim = P.filter((x) => x.c === p.c && x.id !== p.id).sort((a, b) => Math.abs(a.p - p.p) - Math.abs(b.p - p.p)).slice(0, 8);
    const fit = p.c === 'cpu' && sr['Сокет'] ? `<div class="note">${t('fitCpu')} <b>${esc(sr['Сокет'])}</b>${sr['Тип памяти'] ? `, ${L === 'uz' ? 'xotira' : 'память'} <b>${esc(sr['Тип памяти'])}</b>` : ''}. ${t('ask')}</div>` : p.c === 'gpu' && sr['Рекомендуемый БП'] ? `<div class="note">${t('fitGpu')}: <b>${esc(uzu(sr['Рекомендуемый БП']).replace('Вт', 'W'))}</b>. ${t('ask')}</div>` : '';
    const hrs = tashHour();
    return `<div class="wrap"><nav class="crumbs" aria-label="breadcrumbs"><a href="#/">${t('home')}</a>${ic('caret-right')}<a href="#/c/${c.slug}">${esc(cname(c))}</a>${ic('caret-right')}<span aria-current="page">${esc(p.big || title(p))}</span></nav>
      <div class="pp"><div class="gal">${plate(p, { big: true, vtn: 'pplate' })}${p.i && p.i.length > 1 ? `<div class="thumbs">${p.i.map((f, i) => `<button aria-pressed="${i === 0}" data-img="${esc(f)}" aria-label="${i + 1}"><div class="plate has-img"><img src="${esc(imgSrc(f))}" alt="" loading="lazy"></div></button>`).join('')}</div>` : ''}</div>
      <div class="buy"><div><div class="kind"><span>${esc(kind(p))}</span><span>${t('sku')} ${esc(p.id)}</span></div><h1 tabindex="-1">${esc(title(p))}</h1></div>
        <div class="keys">${sp.slice(0, 4).map((s) => `<div><small>${esc(s[0])}</small><b title="${esc(s[1])}">${esc(s[1])}</b></div>`).join('')}</div>
        <div class="pr"><span class="pwrap">${priceHtml(p)}</span><span class="stock${p.stock === 'order' ? ' order' : ''}">${p.stock === 'order' ? (L === 'uz' ? 'Buyurtma asosida' : 'Под заказ') : t('inStock')}</span></div>${tagsHtml(p, 4)}
        <div class="acts"><button class="btn pri big" data-add="${p.id}" id="buyBtn">${ic('shopping-bag')}<span>${inCart(p.id) ? t('inCart') : t('buy')}</span></button>
          <button class="btn sec" data-fav="${p.id}" aria-pressed="${favs.includes(p.id)}" aria-label="${t('toFav')}">${ic(favs.includes(p.id) ? 'heart-fill' : 'heart')}</button>
          <button class="btn sec" data-cmp="${p.id}" aria-pressed="${cmp.includes(p.id)}" aria-label="${t('toCmp')}">${ic('scales')}</button></div>
        ${fit}
        <div class="deliv"><div>${ic('truck')}<span><b>${hrs < 18 && hrs >= 0 ? t('today') : t('tomorrow')}</b></span></div><div>${ic('package')}<span>${t('regions')}</span></div><div>${ic('shield-check')}<span>${t('ret')}</span></div></div></div></div>
      <div class="pblock"><section aria-labelledby="h-sp"><h2 id="h-sp" style="font-size:24px;margin-bottom:14px">${t('specs')}</h2><div class="specs"><dl>${sp.map((s) => `<dt>${esc(s[0])}</dt><dd>${esc(s[1])}</dd>`).join('')}</dl></div></section>
        <section aria-labelledby="h-ds"><h2 id="h-ds" style="font-size:24px;margin-bottom:14px">${t('desc')}</h2><div class="descr" id="descr"><p class="muted">…</p></div></section></div>
      <section class="sec" aria-labelledby="h-sim"><div class="sec-h"><h2 id="h-sim">${t('similar')}</h2><a class="link" href="#/c/${c.slug}">${esc(cname(c))}${ic('arrow-right')}</a></div><div class="rail">${sim.map(card).join('')}</div></section>
      <div class="mbar" id="mbar"><span class="price">${money(p.p)}</span><button class="btn pri" data-add="${p.id}">${ic('shopping-bag')}${t('buy')}</button></div></div>`;
  }
  function productAfter(id) {
    loadDesc().then(() => { const d = (byId[id] && byId[id].d) || (window.DESC && window.DESC[id]); const box = $('#descr'); if (!box) return; const txt = d ? d[L === 'uz' ? 1 : 0] || d[0] : ''; box.innerHTML = txt ? txt.split(/(?<=\.)\s+(?=[А-ЯA-ZЁOʻ])/).reduce((a, s, i) => { const k = Math.floor(i / 3); (a[k] = a[k] || []).push(s); return a; }, []).map((g) => `<p>${esc(g.join(' '))}</p>`).join('') : ''; });
    const b = $('#buyBtn'), m = $('#mbar');
    if (b && m && 'IntersectionObserver' in window) new IntersectionObserver(([e], ob) => { if (!b.isConnected) { ob.disconnect(); return; } m.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0); }).observe(b);
  }

  /* ---------- compare / fav / checkout / info ---------- */
  function cmpPage() {
    const items = cmp.map((id) => byId[id]);
    if (!items.length) return `<div class="wrap"><div class="ph" style="padding-top:28px"><h1 tabindex="-1">${t('compare')}</h1></div><div class="empty">${ic('scales')}<b>${t('compare')}</b><span>${t('cmpEmpty')}</span><a class="btn pri" href="#/all">${t('toCatalog')}</a></div></div>`;
    const keys = [...new Set(items.flatMap((p) => specs(p).map((s) => s[0])))];
    const val = (p, k) => (specs(p).find((s) => s[0] === k) || [, '-'])[1];
    const only = store.get('cmpDiff', false);
    const rows = keys.map((k) => { const v = items.map((p) => val(p, k)); const diff = new Set(v).size > 1; return only && !diff ? '' : `<tr class="${diff && items.length > 1 ? 'diff' : ''}"><th scope="row">${esc(k)}</th>${v.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`; }).join('');
    return `<div class="wrap"><div class="ph" style="padding-top:28px"><div><h1 tabindex="-1">${t('compare')}</h1><p>${esc(cname(cat(items[0].c)))}, ${count(items.length)}</p></div>
      <label class="chip" style="cursor:pointer"><input type="checkbox" id="onlyDiff" ${only ? 'checked' : ''} style="accent-color:var(--cy)"> ${t('onlyDiff')}</label></div>
      <div class="cmp"><table><thead><tr><th></th>${items.map((p) => `<td><a href="#/p/${p.id}">${plate(p)}<b>${esc(title(p))}</b></a><div class="price" style="margin-top:6px">${money(p.p)}</div><div style="display:flex;gap:10px;align-items:center;margin-top:8px"><button class="btn pri sm" data-add="${p.id}">${ic('shopping-bag')}${t('buy')}</button><button class="rm" data-cmp="${p.id}">${ic('x')}${t('remove')}</button></div></td>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  function favPage() {
    const items = favs.map((id) => byId[id]);
    return `<div class="wrap"><div class="ph" style="padding-top:28px"><div><h1 tabindex="-1">${t('fav')}</h1>${items.length ? `<p>${count(items.length)}</p>` : ''}</div></div>
      ${items.length ? `<div class="grid">${items.map(card).join('')}</div>` : `<div class="empty">${ic('heart')}<b>${t('fav')}</b><span>${t('favEmpty')}</span><a class="btn pri" href="#/all">${t('toCatalog')}</a></div>`}</div>`;
  }
  const cartTotal = () => cart.reduce((a, i) => a + byId[i.id].p * i.q, 0);
  function checkout() {
    if (!cart.length) return `<div class="wrap"><div class="empty" style="margin-top:40px">${ic('shopping-bag')}<b>${t('cartEmpty')}</b><span>${t('cartEmptyP')}</span><a class="btn pri" href="#/all">${t('toCatalog')}</a></div></div>`;
    const dl = [['yx', 'd1', 'd1p'], ['bts', 'd2', 'd2p'], ['reg', 'd3', 'd3p']];
    return `<div class="wrap"><div class="ph" style="padding-top:28px"><h1 tabindex="-1">${t('coTitle')}</h1></div>
      <form class="co" id="coForm" novalidate><div style="display:grid;gap:14px">
        <div class="note">${t('demo')} <button type="button" class="link" id="fillTest" style="margin-left:4px">${t('fillTest')}</button></div>
        <div class="panel"><h2>${t('who')}</h2><div class="two">
          <div class="fld"><label for="f-n">${t('name')}</label><input id="f-n" name="n" autocomplete="off" aria-describedby="e-n"><span class="err" id="e-n"></span></div>
          <div class="fld"><label for="f-t">${t('phone')}</label><input id="f-t" name="t" inputmode="tel" autocomplete="off" placeholder="+998" aria-describedby="e-t"><span class="err" id="e-t"></span></div></div></div>
        <div class="panel"><h2>${t('dlv')}</h2><div class="opts">${dl.map(([v, a, b], i) => `<label><input type="radio" name="d" value="${v}" ${i ? '' : 'checked'}><span><b>${t(a)}</b><small>${t(b)}</small></span><span class="muted" style="font-size:14px">${t('byTariff')}</span></label>`).join('')}</div>
          <div class="fld"><label for="f-a">${t('addr')}</label><input id="f-a" name="a" autocomplete="off" aria-describedby="e-a"><span class="err" id="e-a"></span></div></div>
        <div class="panel"><h2>${t('pay')}</h2><div class="opts pay">${['Payme', 'Click', 'Uzum', 'Paylov'].map((x, i) => `<label><input type="radio" name="p" value="${x}" ${i ? '' : 'checked'}><b>${x}</b></label>`).join('')}</div><p class="muted" style="margin:0;font-size:14px">${t('payP')}</p></div></div>
      <aside class="panel" style="position:sticky;top:calc(var(--hd) + 18px)"><h2>${t('cart')}</h2>
        <div>${cart.map((i) => { const p = byId[i.id]; return `<div class="li">${plate(p)}<div><div class="nm">${esc(title(p))}</div><div class="ctr"><span class="muted num">${i.q} × ${moneyT(p.p)}</span></div></div></div>`; }).join('')}</div>
        <div class="df" style="padding:0;border:0"><div class="tot"><span class="muted">${t('goods')}</span><span class="num">${money(cartTotal())}</span></div><div class="tot"><span class="muted">${t('dlvCost')}</span><span>${t('byTariff')}</span></div>
        <div class="tot"><b>${t('total')}</b><span class="price">${money(cartTotal())}</span></div><button class="btn pri big" type="submit">${t('confirm')}</button></div></aside></form></div>`;
  }
  function donePage() {
    const o = store.get('lastOrder', null);
    return `<div class="wrap"><div class="done"><span class="okc">${ic('check')}</span><h1 tabindex="-1" style="font-size:34px">${t('done')}</h1>${o ? `<p class="price">№ ${esc(o.n)}, ${money(o.sum)}</p>` : ''}<p class="muted">${t('doneP')}</p>
      <ol class="steps"><li class="on">${t('st1')}</li><li>${t('st2')}</li><li>${t('st3')}</li><li>${t('st4')}</li></ol><a class="btn pri" href="#/">${t('back')}</a></div></div>`;
  }
  function infoPage() {
    const ru = L !== 'uz';
    return `<div class="wrap"><div class="ph" style="padding-top:28px"><h1 tabindex="-1">${t('info')}</h1></div><div class="info">
      <div class="panel"><h2>${t('dlv')}</h2><ul><li>${t('s1p')}</li><li>${t('s2p')} ${t('d3p')}.</li><li>${ru ? 'Заказ можно проверить при курьере.' : 'Buyurtmani kuryer oldida tekshirish mumkin.'}</li></ul></div>
      <div class="panel"><h2>${t('pay')}</h2><ul><li>Payme, Click, Uzum, Paylov.</li><li>${t('payP')}</li><li>${ru ? 'Наличные и рассрочка не принимаются.' : 'Naqd pul va muddatli toʻlov qabul qilinmaydi.'}</li></ul></div>
      <div class="panel"><h2>${ru ? 'Возврат' : 'Qaytarish'}</h2><p>${t('s3p')}</p></div>
      <div class="panel"><h2>${ru ? 'Гарантия' : 'Kafolat'}</h2><p>${t('s4p')}</p></div>
      <div class="panel" style="grid-column:1/-1"><h2>${t('contacts')}</h2><p>${t('store')}<br>${t('hours')}<br><a class="link" href="tel:+998900068008">+998 90 006-80-08</a> · <a class="link" href="https://t.me/mycomuz" target="_blank" rel="noopener">Telegram @mycomuz</a></p></div></div></div>`;
  }
  const notFound = () => `<div class="wrap"><div class="empty" style="margin-top:40px"><b>404</b><span>${t('empty')}</span><a class="btn pri" href="#/">${t('home')}</a></div></div>`;

  /* ---------- drawer: cart ---------- */
  let scrim, drawer, pal, lastFocus;
  function ensureLayers() {
    if (scrim) return;
    scrim = document.createElement('div'); scrim.className = 'scrim'; document.body.append(scrim);
    drawer = document.createElement('aside'); drawer.className = 'drawer'; drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-labelledby', 'dh-c'); document.body.append(drawer);
    pal = document.createElement('div'); pal.className = 'palette'; pal.setAttribute('role', 'dialog'); pal.setAttribute('aria-modal', 'true'); pal.setAttribute('aria-label', t('search')); document.body.append(pal);
    scrim.addEventListener('click', closeAll);
  }
  function cartPaint() {
    const items = cart.map((i) => ({ ...i, p: byId[i.id] }));
    drawer.innerHTML = `<div class="dh"><h2 id="dh-c">${t('cart')}</h2><button class="ib" data-close aria-label="${t('close')}">${ic('x')}</button></div>
      <div class="db">${items.length ? items.map((i) => `<div class="li">${plate(i.p)}<div><a class="nm" href="#/p/${i.id}">${esc(title(i.p))}</a><div class="ctr"><span class="qty"><button data-q="-1" data-id="${i.id}" aria-label="${t('less')}">${ic(i.q > 1 ? 'minus' : 'trash')}</button><output>${i.q}</output><button data-q="1" data-id="${i.id}" aria-label="${t('more')}">${ic('plus')}</button></span><b class="num">${money(i.p.p * i.q)}</b></div></div></div>`).join('') : `<div class="empty" style="border:0">${ic('shopping-bag')}<b>${t('cartEmpty')}</b><span>${t('cartEmptyP')}</span><a class="btn pri" href="#/all" data-close>${t('toCatalog')}</a></div>`}</div>
      ${items.length ? `<div class="df"><div class="tot"><span class="muted">${t('total')}</span><span class="price">${money(cartTotal())}</span></div><a class="btn pri big" href="#/checkout" data-close>${t('checkout')}</a></div>` : ''}`;
  }
  function openCart() { ensureLayers(); document.body.classList.add('dlg'); lastFocus = document.activeElement; cartPaint(); scrim.classList.add('on'); drawer.classList.add('on'); setTimeout(() => $('[data-close]', drawer).focus(), 40); }
  function closeAll() { document.body.classList.remove('dlg'); if (!scrim) return; scrim.classList.remove('on'); drawer.classList.remove('on'); pal.classList.remove('on'); $('.mega')?.classList.remove('open'); $('.catbtn')?.setAttribute('aria-expanded', 'false'); const f = $('#filters.sheet'); if (f) { f.classList.remove('sheet'); } if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); lastFocus = null; }

  /* ---------- search palette ---------- */
  const HINTS = ['монитор до 3 млн', 'rtx 5o6o', 'vsim', 'klaviatura', 'наушники беспроводные', '7800x3d'];
  function openSearch(q = '') {
    ensureLayers(); lastFocus = document.activeElement;
    pal.innerHTML = `<div class="in">${ic('magnifying-glass')}<input type="search" id="sq" role="combobox" aria-expanded="true" aria-controls="sres" aria-autocomplete="list" placeholder="${t('sph')}" autocomplete="off" spellcheck="false" aria-label="${t('search')}"><button class="ib" data-close aria-label="${t('close')}">${ic('x')}</button></div><div class="res" id="sres" role="listbox" aria-label="${t('search')}"></div>`;
    scrim.classList.add('on'); pal.classList.add('on');
    const inp = $('#sq'); inp.value = q; inp.focus(); let act = -1;
    const run = () => {
      const v = inp.value.trim(), box = $('#sres'); act = -1;
      if (!v) { box.innerHTML = `<p class="hint">${t('sHint')}</p><div class="sugg">${HINTS.map((h) => `<button class="chip" data-h="${esc(h)}">${esc(h)}</button>`).join('')}</div><p class="hint">${t('cats')}</p>${C.map((c) => `<a class="opt c" role="option" href="#/c/${c.slug}" data-go><span class="ci">${ic(c.ic)}</span><span><b>${esc(cname(c))}</b><small>${count(c.n)}</small></span></a>`).join('')}`; return; }
      const r = window.smartSearch(v);
      const notes = r.notes.map(([k, x]) => (k === 'max' ? `${t('nMax')} ${mln(x)}`.replace(/^gacha (.*)$/, '$1 gacha') : k === 'min' ? `${t('nMin')} ${mln(x)}` : `${t(k === 'typo' ? 'nTypo' : 'nLayout')}: ${x}`));
      const top = r.items.slice(0, 8);
      box.innerHTML = (notes.length ? `<p class="snote">${esc(notes.join(', '))}</p>` : '') + (r.cats.length ? r.cats.slice(0, 2).map((c) => `<a class="opt c" role="option" id="so-c${c.id}" href="#/c/${c.slug}" data-go><span class="ci">${ic(c.ic)}</span><span><b>${esc(cname(c))}</b><small>${count(c.n)}</small></span></a>`).join('') : '') +
        (top.length ? top.map((p) => `<a class="opt" role="option" id="so-${p.id}" href="#/p/${p.id}" data-go>${plate(p)}<span><b>${esc(title(p))}</b><small>${esc(kind(p))}</small></span><span class="price" style="font-size:15px">${money(p.p)}</span></a>`).join('') + `<p class="hint">${t('found')}: ${r.items.length}</p>` : `<p class="hint">${t('notFound')}</p>`);
    };
    const opts = () => $$('#sres [role=option]');
    const setAct = (i) => { const o = opts(); act = Math.max(0, Math.min(o.length - 1, i)); o.forEach((e, k) => e.setAttribute('aria-selected', k === act)); if (o[act]) { inp.setAttribute('aria-activedescendant', o[act].id || ''); o[act].scrollIntoView({ block: 'nearest' }); } };
    inp.addEventListener('input', run);
    inp.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAct(act + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); setAct(act - 1); } else if (e.key === 'Enter') { const o = opts()[act] || opts()[0]; if (o) { e.preventDefault(); o.click(); } } });
    pal.addEventListener('click', (e) => { const h = e.target.closest('[data-h]'); if (h) { inp.value = h.dataset.h; run(); inp.focus(); } if (e.target.closest('[data-go]')) closeAll(); });
    run();
  }

  /* ---------- actions ---------- */
  function fly(fromEl) {
    if (reduce.matches || !fromEl) return;
    const target = [...$$('[data-cart]')].find((b) => b.offsetParent !== null); if (!target) return;
    const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
    const g = fromEl.cloneNode(true); g.removeAttribute('style');
    g.style.cssText = `position:fixed;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;z-index:70;pointer-events:none;margin:0;border-radius:12px`;
    document.body.append(g);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 60}px) scale(.45)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.06)`, opacity: 0.4 }], { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)' }).onfinish = () => g.remove();
  }
  function add(id, btn) {
    const f = cart.find((i) => i.id === id); if (f) f.q++; else cart.push({ id, q: 1 });
    counts(); beep(880); toast(`${t('added')}: ${byId[id].b} ${byId[id].big || ''}`.trim());
    const host = btn && (btn.closest('.card,.stage,.pp,.ladder a') || null);
    fly(host && $('.plate', host));
    $$(`[data-add="${CSS.escape(id)}"]`).forEach((b) => { if (b.classList.contains('add')) { b.classList.add('done'); b.innerHTML = ic('check'); b.setAttribute('aria-label', `${t('inCart')}: ${title(byId[id])}`); } });
    const bb = $('#buyBtn span'); if (bb && btn && btn.closest('.pp,.mbar')) bb.textContent = t('inCart');
  }
  function toggleFav(id) {
    favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]; counts(); beep(favs.includes(id) ? 740 : 520);
    $$(`[data-fav="${CSS.escape(id)}"]`).forEach((b) => { b.setAttribute('aria-pressed', favs.includes(id)); b.innerHTML = ic(favs.includes(id) ? 'heart-fill' : 'heart'); });
  }
  function toggleCmp(id) {
    const p = byId[id];
    if (cmp.includes(id)) cmp = cmp.filter((x) => x !== id);
    else { if (cmp.length && byId[cmp[0]].c !== p.c) { cmp = []; toast(t('cmpReset')); } if (cmp.length >= 4) { toast(t('cmpMax')); return; } cmp.push(id); }
    counts(); $$(`[data-cmp="${CSS.escape(id)}"]`).forEach((b) => b.setAttribute('aria-pressed', cmp.includes(id)));
    if (location.hash === '#/compare') render();
  }
  addEventListener('hashchange', () => cmpBar());
  function cmpBar() {
    let bar = $('.cmpbar'); if (!bar) { bar = document.createElement('div'); bar.className = 'cmpbar'; document.body.append(bar); }
    const show = cmp.length > 0 && /^#\/(c\/|p\/|all)/.test(location.hash);
    bar.innerHTML = `<span>${ic('scales')} ${t('compare')}: ${cmp.length}/4</span><a class="btn pri" href="#/compare">${t('cmpGo')}</a>`;
    bar.classList.toggle('on', show);
  }

  /* ---------- router ---------- */
  const scrolls = {};
  let curHash = null;
  function render() {
    const h = location.hash || '#/'; const parts = h.slice(2).split('/');
    if (curHash) scrolls[curHash] = scrollY;
    // same page drawn again (a setting, a filter, an admin edit): keep the scroll place and the focused field, no entrance animation
    const same = h === curHash, keepY = scrollY, keepF = same ? focusKey() : null;
    if (same) document.documentElement.classList.add('no-rise');
    const [r, a] = parts; let html, after, cls = 'r-' + (r || 'home');
    if (!r) { html = home(); after = () => { heroPaint(true); heroAuto(); kitPaint(); }; }
    else if (r === 'c') { const c = cat(a); html = c ? catPage(c.id) : notFound(); after = () => listPaint(false); }
    else if (r === 'all') { html = catPage('all'); after = () => listPaint(false); }
    else if (r === 'p') { html = product(a); after = () => productAfter(a); }
    else if (r === 'compare') html = cmpPage();
    else if (r === 'fav') html = favPage();
    else if (r === 'checkout') html = checkout();
    else if (r === 'done') html = donePage();
    else if (r === 'info') html = infoPage();
    else if (r === 'admin' && window.ADMIN) { document.body.className = 'r-admin'; clearInterval(heroT); $('#view').innerHTML = ''; window.ADMIN.render($('#view'), a); scrollTo(0, same ? keepY : 0); same && focusBack(keepF); settle(); curHash = h; cmpBar(); return; }
    else html = notFound();
    if (r !== '' && r !== undefined) clearInterval(heroT);
    document.body.className = cls;
    $('#view').innerHTML = html; after && after();
    $$('#tabs a').forEach((e) => e.toggleAttribute('aria-current', e.getAttribute('href') === h || (h === '#/' && e.getAttribute('href') === '#/')));
    $$('#tabs a[aria-current]').forEach((e) => e.setAttribute('aria-current', 'page'));
    const back = scrolls[h] != null && navBack; navBack = false;
    scrollTo(0, same ? keepY : back ? scrolls[h] : 0);
    if (same) { focusBack(keepF); settle(); } else if (curHash !== null && !back) { const f = $('#view h1[tabindex]') || $('#view'); f.focus({ preventScroll: true }); }
    curHash = h; cmpBar();
  }
  const settle = () => requestAnimationFrame(() => document.documentElement.classList.remove('no-rise'));
  // a key for the focused control that survives a redraw: its id, or its row + field
  function focusKey() {
    const e = document.activeElement; if (!e || e === document.body || !$('#view').contains(e)) return null;
    if (e.id) return '#' + CSS.escape(e.id);
    const row = e.closest('[data-id]'), attr = ['data-f', 'data-tg', 'data-auto', 'data-ost', 'data-set', 'data-adm', 'name'].find((x) => e.hasAttribute(x));
    if (!attr) return null;
    const own = '[' + attr + '="' + CSS.escape(e.getAttribute(attr)) + '"]';
    return row && row !== e ? '[data-id="' + CSS.escape(row.dataset.id) + '"] ' + own : own;
  }
  function focusBack(k) { if (!k) return; const e = $('#view ' + k); if (e) { e.focus({ preventScroll: true }); if (e.setSelectionRange && /text|search/.test(e.type)) { const n = e.value.length; e.setSelectionRange(n, n); } } }
  /* Back/Forward and an ordinary link both fire popstate. Each history entry carries its number, so an entry that already
     has one means Back/Forward (restore its scroll place) and one without a number is a new page (open it at the top). */
  let navBack = false, navNo = 0, navI = (history.state && history.state.i) || 0;
  try { history.scrollRestoration = 'manual'; if (!history.state) history.replaceState({ i: navI }, ''); } catch (e) {}
  window.navDepth = () => navI;
  addEventListener('popstate', (e) => {
    if (e.state && e.state.i != null) { navBack = true; navI = e.state.i; return; }
    navBack = false; navI++; try { history.replaceState({ i: navI }, ''); } catch (x) {}
  });
  addEventListener('hashchange', () => {
    if (location.hash === '#setup' || location.hash.startsWith('#h-')) return;
    closeAll(); const cardPlate = window.__vtPlate, no = ++navNo; window.__vtPlate = null;
    if (cardPlate) { $$('[style*="pplate"]').forEach((e) => (e.style.viewTransitionName = '')); cardPlate.style.viewTransitionName = 'pplate'; }
    // a click during a running transition ends that one and starts its own, so no page ever opens without its animation
    vt(() => { if (cardPlate) cardPlate.style.viewTransitionName = ''; if (no === navNo) render(); }).then(() => { if (no !== navNo) return; const pp = $('.gal .plate'); if (pp) pp.style.viewTransitionName = ''; });
  });

  /* ---------- events ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, a'); if (!el) return;
    if (el.matches('a.cover') || (el.matches('.kit a, .opt, .ladder a') && !e.target.closest('[data-add]'))) { const h = el.closest('.card,.kit a,.opt,.ladder a'); const pl = h && $('.plate', h); if (pl && /#\/p\//.test(el.getAttribute('href') || '')) window.__vtPlate = pl; }
    if (el.matches('a[href="#setup"]')) { e.preventDefault(); $('#setup').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' }); return; }
    if (el.dataset.add) { e.preventDefault(); e.stopPropagation(); add(el.dataset.add, el); return; }
    if (el.dataset.fav) { e.preventDefault(); toggleFav(el.dataset.fav); return; }
    if (el.dataset.cmp) { e.preventDefault(); toggleCmp(el.dataset.cmp); return; }
    if (el.hasAttribute('data-search')) { openSearch(); return; }
    if (el.hasAttribute('data-cart')) { openCart(); return; }
    if (el.hasAttribute('data-close')) { closeAll(); return; }
    if (el.hasAttribute('data-lang')) { L = L === 'uz' ? 'ru' : 'uz'; root.lang = L; store.set('lang', L); try { localStorage.setItem('mcd-lang', L); } catch (x) {} vt(() => { chrome(); render(); }); return; }
    if (el.hasAttribute('data-themebtn')) { cycleTheme(e); return; }
    if (el.matches('.catbtn')) { const m = $('.mega'); const o = !m.classList.contains('open'); m.classList.toggle('open', o); el.setAttribute('aria-expanded', o); return; }
    if (el.dataset.hero != null) { heroI = +el.dataset.hero; heroPaint(); heroAuto(); return; }
    if (el.dataset.rail) { const r = $('#rail'); r.scrollBy({ left: +el.dataset.rail * r.clientWidth * 0.8, behavior: reduce.matches ? 'auto' : 'smooth' }); return; }
    if (el.dataset.view) { view = el.dataset.view; store.set('view', view); $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view)); vt(() => $('#plist').classList.toggle('list', view === 'list')); return; }
    if (el.dataset.fk) { const id = $('#plist').dataset.cat, st = fstate[id], k = el.dataset.fk, v = el.dataset.fv; st.f[k] = st.f[k] || []; st.f[k] = st.f[k].includes(v) ? st.f[k].filter((x) => x !== v) : [...st.f[k], v]; el.setAttribute('aria-pressed', st.f[k].includes(v)); listPaint(true); return; }
    if (el.hasAttribute('data-freset')) { const id = $('#plist').dataset.cat; fstate[id] = { sort: fstate[id].sort, f: {}, max: 0 }; const sheet = $('#filters').classList.contains('sheet'); $('#filters').innerHTML = filtersHTML(id); if (sheet) sheetUi(true); listPaint(true); return; }
    if (el.hasAttribute('data-fopen')) { ensureLayers(); lastFocus = el; const f = $('#filters'); f.classList.add('sheet'); sheetUi(true); scrim.classList.add('on'); listPaint(false); setTimeout(() => $('[data-fclose]', f).focus(), 30); return; }
    if (el.hasAttribute('data-fclose')) { sheetUi(false); closeAll(); return; }
    if (el.dataset.q) { const i = cart.find((x) => x.id === el.dataset.id); i.q += +el.dataset.q; if (i.q < 1) cart = cart.filter((x) => x !== i); counts(); cartPaint(); const nb = $(`[data-q="${el.dataset.q}"][data-id="${CSS.escape(el.dataset.id)}"]`, drawer) || $('[data-close]', drawer); nb.focus(); return; }
    if (el.dataset.img) { const g = $('.gal .plate img'); if (g) g.src = imgSrc(el.dataset.img); $$('.thumbs button').forEach((b) => b.setAttribute('aria-pressed', b === el)); return; }
    if (el.hasAttribute('data-sound')) { sound = !sound; store.set('sound', sound); el.setAttribute('aria-pressed', sound); el.innerHTML = ic(sound ? 'speaker-high' : 'speaker-slash') + t('sound'); beep(660); return; }
    if (el.hasAttribute('data-ny')) { ny = !ny; store.set('ny', ny); root.classList.toggle('ny', ny); el.setAttribute('aria-pressed', ny); return; }
    if (el.id === 'kitAdd') { kit.forEach((p) => { const f = cart.find((i) => i.id === p.id); if (f) f.q++; else cart.push({ id: p.id, q: 1 }); }); counts(); beep(880); toast(t('addedAll')); fly($('#kit .plate')); return; }
    if (el.id === 'fillTest') { $('#f-n').value = L === 'uz' ? 'Test xaridor' : 'Тестовый покупатель'; $('#f-t').value = '+998 00 000-00-00'; $('#f-a').value = L === 'uz' ? 'Toshkent, test manzil' : 'Ташкент, тестовый адрес'; return; }
    if (!el.closest('.mega') && !el.matches('.catbtn')) { $('.mega')?.classList.remove('open'); }
  });
  function sheetUi(on) { const f = $('#filters'); if (!f) return; const hd = $('.fhead', f), sh = $('.fshow', f); if (hd) hd.style.display = on ? 'flex' : 'none'; if (sh) sh.style.display = on ? '' : 'none'; }
  document.addEventListener('input', (e) => {
    if (e.target.id === 'bud') kitPaint();
    if (e.target.id === 'pmax') { const id = $('#plist').dataset.cat; fstate[id].max = +e.target.value; $('#pmo').innerHTML = money(+e.target.value); clearTimeout(window.__pm); window.__pm = setTimeout(() => listPaint(true), 120); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'sort') { const id = $('#plist').dataset.cat; fstate[id].sort = e.target.value; listPaint(true); }
    if (e.target.id === 'onlyDiff') { store.set('cmpDiff', e.target.checked); render(); }
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'coForm') return; e.preventDefault();
    const f = e.target, n = f.n.value.trim(), ph = f.t.value.replace(/[^\d+]/g, ''), a = f.a.value.trim(); let ok = true, first = null;
    const set = (id, msg) => { const box = $('#f-' + id).parentElement; box.classList.toggle('bad', !!msg); $('#e-' + id).textContent = msg || ''; $('#f-' + id).setAttribute('aria-invalid', !!msg); if (msg) { ok = false; first = first || $('#f-' + id); } };
    set('n', n.length < 2 ? t('errName') : ''); set('t', /^\+?998\d{9}$/.test(ph) ? '' : t('errPhone')); set('a', a.length < 4 ? t('errAddr') : '');
    if (!ok) { first.focus(); return; }
    const num = 'D-' + String(Date.now()).slice(-6);
    store.set('lastOrder', { n: num, sum: cartTotal() }); store.set('orders', [{ n: num, sum: cartTotal(), at: Date.now(), name: n, phone: f.t.value.trim(), addr: a, items: cart.map((i) => ({ id: i.id, q: i.q, p: byId[i.id].p })), dl: (f.querySelector('[name=d]:checked') || {}).value || '', pay: (f.querySelector('[name=p]:checked') || {}).value || '', st: 'new', taken: !!(window.ADMDATA && window.ADMDATA.take(cart.map((i) => ({ id: i.id, q: i.q })), -1)) }].concat(store.get('orders', [])).slice(0, 50)); cart = []; counts(); beep(990, 0.12); location.hash = '#/done';
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    if (e.key === 'Tab' && scrim && (drawer.classList.contains('on') || pal.classList.contains('on') || $('#filters.sheet'))) { const box = drawer.classList.contains('on') ? drawer : pal.classList.contains('on') ? pal : $('#filters.sheet'); const f = $$('a[href],button,input,select', box).filter((x) => x.offsetParent !== null); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
  });

  /* ---------- theme: light / dark / system with a circular reveal ---------- */
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const resolve = (m) => (m === 'dark' || (m === 'system' && mq.matches) ? 'dark' : 'light');
  function setMode(m, ev) {
    try { localStorage.setItem('mcd-theme', m); } catch (x) {}
    const next = resolve(m);
    const apply = () => { root.dataset.mode = m; root.dataset.theme = next; $$('[data-themebtn]').forEach((b) => { b.innerHTML = ic(themeIc()); b.title = themeLabel(); b.setAttribute('aria-label', themeLabel()); }); $('meta[name=theme-color]').content = next === 'dark' ? '#0B0F14' : '#E4F0F8'; };
    if (next === root.dataset.theme) { apply(); toast(themeLabel()); return; }
    // one soft morph: every colour token is a registered @property that eases over ~0.9s (see fx.css); the silk follows
    root.classList.add('theme-morph'); apply(); clearTimeout(setMode.t); setMode.t = setTimeout(() => root.classList.remove('theme-morph'), 1000); toast(themeLabel());
  }
  const cycleTheme = (ev) => setMode({ system: 'light', light: 'dark', dark: 'system' }[root.dataset.mode || 'system'], ev);
  mq.addEventListener('change', () => { if ((root.dataset.mode || 'system') === 'system') setMode('system'); });
  $('meta[name=theme-color]').content = root.dataset.theme === 'dark' ? '#0B0F14' : '#E4F0F8';

  /* ---------- start ---------- */
  chrome(); render();
  matchMedia('(max-width: 767px)').addEventListener('change', chrome);
  window.MCD = { smart: window.smartSearch, P, kitPick, money, moneyT, plate, ic, esc, cname, cat, title, kind, toast, store, tagsHtml, topicName, C, lang: () => L, rerender: () => { (window.PROD_ALL || P).forEach((x) => { byId[x.id] = x; if (!x.ku) { x.ku = x.k; x.mu = x.m; } }); chrome(); render(); } };
})();
