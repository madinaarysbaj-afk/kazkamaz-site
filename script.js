(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => n.toLocaleString('ru-RU').replace(/ /g, ' ');

  /* Сюда можно вставить ссылку вида https://www.youtube.com/embed/XXXXXXXXXXX */
  const VIDEO_URL = '';

  /* ---------- Шапка: тень при прокрутке, мобильное меню, активный пункт ---------- */
  const header = $('#siteHeader');
  const nav = $('#mainNav');
  const burger = $('#burger');

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Мәзірді жабу' : 'Мәзірді ашу');
  }
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const links = $$('a[href^="#"]', nav).filter(a => !a.classList.contains('nav-cta'));
  const targets = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && targets.length) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach(t => spy.observe(t));
  }

  /* ---------- Появление блоков при прокрутке (с небольшой очерёдностью) ---------- */
  const countUp = node => {
    const target = Number(node.dataset.count);
    const prefix = node.dataset.prefix || '';
    const suffix = node.dataset.suffix || '';
    const render = v => { node.textContent = prefix + fmt(v) + suffix; };
    if (reduceMotion) { render(target); return; }
    const t0 = performance.now(), dur = 1600;
    const tick = now => {
      const p = Math.min((now - t0) / dur, 1);
      render(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  $$('.cards, .strip-grid, .stats, .mv-grid').forEach(group => {
    $$('.reveal', group).forEach((n, i) => n.style.setProperty('--i', i));
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        $$('[data-count]', e.target).forEach(countUp);
        if (e.target.matches('[data-count]')) countUp(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    $$('.reveal').forEach(n => io.observe(n));
    const heroBadge = $('.exp-badge b[data-count]');
    if (heroBadge) {
      const heroIo = new IntersectionObserver(([e]) => { if (e.isIntersecting) { countUp(heroBadge); heroIo.disconnect(); } }, { threshold: .4 });
      heroIo.observe(heroBadge);
    }
  } else {
    $$('.reveal').forEach(n => n.classList.add('in'));
  }

  /* ---------- Лёгкий 3D-наклон фото в hero (только мышь) ---------- */
  const tilt = $('#tilt');
  const visual = tilt && tilt.closest('.hero-visual');
  if (tilt && visual && !reduceMotion && matchMedia('(hover: hover) and (min-width: 900px)').matches) {
    visual.addEventListener('mousemove', e => {
      const r = visual.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      tilt.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 5}deg)`;
    });
    visual.addEventListener('mouseleave', () => { tilt.style.transform = ''; });
  }

  /* ---------- Диалоги ---------- */
  const openDlg = d => { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); };
  const closeDlg = d => { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); };
  $$('dialog.modal').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d) closeDlg(d); });
    $$('[data-close]', d).forEach(b => b.addEventListener('click', () => closeDlg(d)));
  });

  /* ---------- Бейнешолу ---------- */
  const videoDlg = $('#videoDialog');
  const slot = $('#videoSlot');
  const slotDefault = slot.innerHTML;
  $$('[data-open-video]').forEach(b => b.addEventListener('click', () => {
    if (VIDEO_URL) {
      slot.textContent = '';
      const f = document.createElement('iframe');
      f.src = VIDEO_URL; f.title = 'ҚазКамАз бейнешолуы';
      f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
      slot.appendChild(f);
    }
    openDlg(videoDlg);
  }));
  videoDlg.addEventListener('close', () => { slot.innerHTML = slotDefault; });

  /* ---------- Калькулятор ---------- */
  // base — подача техники (₸), perKm — цена за 1 км (₸). Значения демонстрационные.
  const FLEET = {
    sand: [
      { name: 'Камаз 65115 (15 тонна / 10 м³)', base: 7500, perKm: 1200 },
      { name: 'Камаз 6520 (20 тонна / 12 м³)', base: 9000, perKm: 1450 },
      { name: 'Камаз 6540 (25 тонна / 16 м³)', base: 11000, perKm: 1700 }
    ],
    waste: [
      { name: 'Камаз 65115 самосвал (15 тонна)', base: 10000, perKm: 1300 },
      { name: 'Камаз 6520 самосвал (20 тонна)', base: 12000, perKm: 1550 }
    ],
    heavy: [
      { name: 'Бортты КамАЗ (10 тонна)', base: 8000, perKm: 1100 },
      { name: 'Ауыр трал (40 тонна)', base: 25000, perKm: 2800 }
    ]
  };
  const TYPE_NAME = { sand: 'Құм / Щебень', waste: 'Құрылыс қоқысы', heavy: 'Ауыр жүк / Трал' };
  const money = n => '₸' + n.toLocaleString('en-US');

  const model = $('#calcModel');
  const km = $('#calcKm');
  const kmOut = $('#calcKmOut');
  const totalEl = $('#calcTotal');
  let shown = 0, raf = 0;

  const currentType = () => ($('input[name="type"]:checked') || {}).value || 'sand';
  const currentModel = () => FLEET[currentType()][Number(model.value)] || FLEET[currentType()][0];
  const currentTotal = () => { const m = currentModel(); return m.base + m.perKm * Number(km.value); };

  function fillModels() {
    model.textContent = '';
    FLEET[currentType()].forEach((m, i) => {
      const o = document.createElement('option');
      o.value = String(i); o.textContent = m.name;
      model.appendChild(o);
    });
  }
  function animateTotal(target) {
    cancelAnimationFrame(raf);
    if (reduceMotion) { shown = target; totalEl.textContent = money(target); return; }
    const from = shown, t0 = performance.now(), dur = 380;
    const step = now => {
      const p = Math.min((now - t0) / dur, 1);
      shown = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      totalEl.textContent = money(shown);
      if (p < 1) raf = requestAnimationFrame(step); else { shown = target; }
    };
    raf = requestAnimationFrame(step);
  }
  function recalc() {
    const v = Number(km.value);
    kmOut.textContent = v + ' км';
    km.style.setProperty('--p', ((v - km.min) / (km.max - km.min) * 100).toFixed(1) + '%');
    animateTotal(currentTotal());
  }
  $$('input[name="type"]').forEach(r => r.addEventListener('change', () => { fillModels(); recalc(); }));
  model.addEventListener('change', recalc);
  km.addEventListener('input', recalc);
  $('#calcForm').addEventListener('submit', e => e.preventDefault());
  fillModels();
  shown = currentTotal();
  totalEl.textContent = money(shown);
  recalc();

  /* Кнопки «Толығырақ» на карточках услуг выбирают тип груза в калькуляторе */
  const SERVICE_TYPE = { dump: 'sand', waste: 'waste', heavy: 'heavy' };
  $$('[data-service]').forEach(a => a.addEventListener('click', () => {
    const r = $(`input[name="type"][value="${SERVICE_TYPE[a.dataset.service]}"]`);
    if (r) { r.checked = true; fillModels(); recalc(); }
  }));

  /* ---------- Заказ ---------- */
  const orderDlg = $('#orderDialog');
  const orderForm = $('#orderForm');
  const orderErr = $('#orderError');
  const orderOk = $('#orderOk');
  $('#orderBtn').addEventListener('click', () => {
    $('#orderSum').textContent = `${TYPE_NAME[currentType()]} · ${currentModel().name} · ${km.value} км · ${money(currentTotal())}`;
    orderErr.hidden = true; orderOk.hidden = true;
    openDlg(orderDlg);
    $('#oName').focus();
  });
  orderForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#oName'), phone = $('#oPhone');
    [name, phone].forEach(i => i.closest('.field').classList.remove('invalid'));
    orderErr.hidden = true; orderOk.hidden = true;
    if (name.value.trim().length < 2) {
      name.closest('.field').classList.add('invalid');
      orderErr.textContent = 'Атыңызды жазыңыз.'; orderErr.hidden = false; name.focus(); return;
    }
    if (phone.value.replace(/\D/g, '').length < 10) {
      phone.closest('.field').classList.add('invalid');
      orderErr.textContent = 'Телефон нөмірін толық жазыңыз (кемінде 10 сан).'; orderErr.hidden = false; phone.focus(); return;
    }
    orderOk.textContent = `Рахмет, ${name.value.trim()}! Тапсырыс қабылданды (демо-нұсқа: деректер серверге жіберілмейді).`;
    orderOk.hidden = false;
    orderForm.reset();
  });
})();
