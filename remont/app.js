import { initApartment3D } from './model3d.js';

(() => {
  // 1. Scroll progress bar & Reveal Observer
  const progressBar = document.getElementById('scroll-progress');
  window.addEventListener('scroll', () => {
    const h = document.documentElement;
    const scrolled = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
    progressBar.style.width = `${Math.min(100, Math.max(0, scrolled))}%`;
  }, { passive: true });

  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));

  // Subtle hero parallax on desktop pointer
  const heroFrame = document.getElementById('hero-parallax');
  if (heroFrame && window.matchMedia('(pointer: fine)').matches) {
    heroFrame.addEventListener('pointermove', (e) => {
      const r = heroFrame.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      heroFrame.style.transform = `perspective(1000px) rotateY(${x * 4}deg) rotateX(${-y * 4}deg)`;
    });
    heroFrame.addEventListener('pointerleave', () => {
      heroFrame.style.transform = '';
    });
  }

  // 2. Interactive 3D Apartment Model
  const ROOMS = {
    living: {
      short: 'Гостиная', area: 26,
      title: 'Гостиная-студия',
      desc: 'Выравнивание стен по маякам под покраску Dulux, инженерная доска «английская ёлка», теневой профиль EuroKraab и встроенные трековые светильники.',
      cost: '410 000 ₽',
      days: '18 дней',
      works: [
        'Механизированная штукатурка и шпаклёвка Q4 под покраску',
        'Укладка инженерной доски на двухкомпонентный клей',
        'Скрытый карниз с LED-подсветкой штор и диммированием',
        'Разводка 18 точек электрики, HDMI-кабель-канал под ТВ',
      ],
    },
    kitchen: {
      short: 'Кухня', area: 18,
      title: 'Кухня-столовая',
      desc: 'Подготовка под встраиваемую кухню с точностью до миллиметра: выводы воды, вентиляции, отдельные автоматы на духовой шкаф и индукцию.',
      cost: '320 000 ₽',
      days: '14 дней',
      works: [
        'Тёплый пол под крупноформатный керамогранит 120×60',
        'Отдельные силовые линии 3×4 мм² + УЗО в электрощите',
        'Фартук из керамогранита с эпоксидной затиркой',
        'Скрытый вывод вытяжки в вентканал с обратным клапаном',
      ],
    },
    bedroom: {
      short: 'Спальня', area: 16,
      title: 'Мастер-спальня',
      desc: 'Акустический комфорт и мягкий сценарий света: каркасная шумоизоляция смежной стены, проходные выключатели у кровати и шпонированные рейки.',
      cost: '265 000 ₽',
      days: '12 дней',
      works: [
        'Звукоизоляция стены от соседей (Knauf Acoustic)',
        'Проходные выключатели бра и общего света у изголовья',
        'Ниша под встроенный шкаф в потолок с ровной геометрией',
        'Монтаж декоративной акцентной панели и скрытой подсветки',
      ],
    },
    bath: {
      short: 'Санузел', area: 8,
      title: 'Спа-санузел',
      desc: 'Надёжная коллекторная инженерия Rehau с защитой от протечек Нептун, душевая в строительном исполнении и запилы плитки под 45°.',
      cost: '295 000 ₽',
      days: '16 дней',
      works: [
        'Гидроизоляция пола и мокрых стен в 2 слоя (Mapei)',
        'Коллекторный узел, редукторы давления, фильтры тонкой очистки',
        'Инсталляция Geberit, трап в полу и стеклянная перегородка',
        'Облицовка крупноформатным травертином с эпоксидной затиркой',
      ],
    },
  };

  const viewport3d = document.getElementById('viewport-3d');
  const autoBtn = document.getElementById('model-auto-btn');
  const topBtn = document.getElementById('model-top-btn');
  const resetBtn = document.getElementById('model-reset-btn');

  const pinsBtn = document.getElementById('model-pins-btn');
  const help = document.getElementById('stage-help');
  const hint = help.textContent;
  const layerTabs = document.querySelectorAll('.layer-tab');
  const times = document.querySelectorAll('[data-time]');
  const finishes = document.querySelectorAll('[data-finish]');
  const press = (btn, yes) => btn.setAttribute('aria-pressed', String(yes));
  let viewer3d;
  function renderControls(state) {
    press(autoBtn, state.auto);
    press(topBtn, state.plan);
    press(pinsBtn, state.pins);
    layerTabs.forEach(tab => {
      tab.classList.toggle('is-active', tab.dataset.layer === state.layer);
      press(tab, tab.dataset.layer === state.layer);
    });
    times.forEach(btn => press(btn, state.night === (btn.dataset.time === 'night')));
    help.textContent = state.layer === 'engineering'
      ? 'Красный — отопление · Голубой — вода · Янтарный — электрика'
      : state.plan ? '10.0 м × 6.8 м · Выберите комнату для перехода в 3D' : hint;
  }
  function startViewer() {
    try {
      viewer3d = initApartment3D({
        container: viewport3d, info: ROOMS, onChange: renderControls,
        onRoomSelect: id => {
          selectRoom(({ collector: 'bath', panel: 'living' })[id] || id, false);
          viewer3d.focusRoom(id);
        },
      });
    } catch (error) {
      viewport3d.textContent = 'Для просмотра макета включите WebGL в настройках браузера.';
      viewport3d.closest('.stage-card').querySelectorAll('button').forEach(btn => { btn.disabled = true; });
      help.textContent = 'Стоимость и состав работ доступны в карточках комнат.';
      console.warn('3D-модель недоступна', error);
    }
  }
  const viewerObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    viewerObserver.disconnect();
    startViewer();
  }, { rootMargin: '480px' });
  viewerObserver.observe(viewport3d);

  autoBtn.addEventListener('click', () => viewer3d?.toggleAuto());
  topBtn.addEventListener('click', () => viewer3d?.togglePlan());
  pinsBtn.addEventListener('click', () => viewer3d?.togglePins());
  resetBtn.addEventListener('click', () => viewer3d?.resetCamera());
  times.forEach(btn => btn.addEventListener('click', () => viewer3d?.setTime(btn.dataset.time === 'night')));
  layerTabs.forEach(tab => tab.addEventListener('click', () => viewer3d?.setLayer(tab.dataset.layer)));
  finishes.forEach(btn => btn.addEventListener('click', () => {
    viewer3d?.setStyle(btn.dataset.finish);
    finishes.forEach(other => press(other, other === btn));
  }));

  function selectRoom(roomKey, fly = true) {
    const info = ROOMS[roomKey];
    if (!info) return;
    document.querySelectorAll('.room-pill').forEach((p) => p.classList.toggle('is-active', p.dataset.room === roomKey));
    document.getElementById('room-kicker').textContent = `Выбрана зона · ${info.area} м²`;
    document.getElementById('room-title').textContent = info.title;
    document.getElementById('room-desc').textContent = info.desc;
    document.getElementById('room-cost').textContent = info.cost;
    document.getElementById('room-days').textContent = info.days;
    const ul = document.getElementById('room-works');
    ul.replaceChildren();
    info.works.forEach((w) => {
      const li = document.createElement('li');
      li.textContent = w;
      ul.append(li);
    });
    if (viewer3d && fly) {
      viewer3d.focusRoom(roomKey);
    }
  }

  document.querySelectorAll('.room-pill').forEach((el) => {
    el.addEventListener('click', () => selectRoom(el.dataset.room, true));
  });
  selectRoom('living', false);

  // 3. Before / After Slider
  const baRange = document.getElementById('ba-range');
  const baWrap = document.getElementById('ba-before-wrap');
  const baDivider = document.getElementById('ba-divider');
  function updateBA(val) {
    const pct = Number(val);
    baWrap.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    baDivider.style.left = `${pct}%`;
  }
  baRange.addEventListener('input', (e) => updateBA(e.target.value));
  updateBA(48);

  // 4. Pro Calculator (20 - 500 m2)
  const calc = {
    propertyMult: 1.0,
    propertyLabel: 'Новостройка',
    area: 68,
    bathsExtra: 0,
    bathsLabel: '1 санузел',
    ceilingMult: 1.0,
    ceilingLabel: 'до 2,8 м',
    rate: 15500,
    daysPerM2: 0.85,
    tierLabel: 'Капитальный',
  };

  const areaRange = document.getElementById('area-range');
  const areaNumber = document.getElementById('area-number');
  const calcTotal = document.getElementById('calc-total');
  const calcPerM2 = document.getElementById('calc-per-m2');
  const calcDays = document.getElementById('calc-days');
  const calcParams = document.getElementById('calc-params');
  const calcAddonsList = document.getElementById('calc-addons-list');

  const fmtRub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;
  const pluralDays = (d) => {
    const m10 = d % 10;
    const m100 = d % 100;
    if (m10 === 1 && m100 !== 11) return `${d} день`;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${d} дня`;
    return `${d} дней`;
  };

  function recalculate() {
    // Volume discount for larger objects (>150 m2)
    const volumeFactor = calc.area >= 300 ? 0.91 : calc.area >= 180 ? 0.95 : 1.0;
    let total = (calc.area * calc.rate * calc.propertyMult * calc.ceilingMult * volumeFactor) + calc.bathsExtra;

    const addonNames = [];
    document.querySelectorAll('.addon-check:checked').forEach((cb) => {
      total += Number(cb.dataset.perM2 || 0) * calc.area + Number(cb.dataset.flat || 0);
      addonNames.push(cb.dataset.name);
    });

    total = Math.round(total / 1000) * 1000;
    const perM2 = Math.round(total / calc.area);
    // Larger teams scale down days non-linearly above 120 m2
    const effectiveArea = calc.area > 120 ? 120 + (calc.area - 120) * 0.55 : calc.area;
    const days = Math.max(16, Math.round(effectiveArea * calc.daysPerM2 * (calc.propertyMult > 1.1 ? 1.1 : 1)));

    calcTotal.textContent = fmtRub(total);
    calcPerM2.textContent = `${fmtRub(perM2)} за м² · ${calc.propertyLabel} · ${calc.area} м²`;
    calcDays.textContent = pluralDays(days);
    calcParams.textContent = `${calc.bathsLabel} · ${calc.ceilingLabel}`;
    calcAddonsList.textContent = addonNames.length ? addonNames.join(', ') : 'Базовый пакет';
    document.getElementById('selected-property-label').textContent = calc.propertyLabel;
    document.getElementById('selected-tier-label').textContent = calc.tierLabel;

    const s1 = Math.round((total * 0.30) / 1000) * 1000;
    const s2 = Math.round((total * 0.25) / 1000) * 1000;
    const s3 = Math.round((total * 0.25) / 1000) * 1000;
    const s4 = total - s1 - s2 - s3;
    document.getElementById('stage-1').textContent = fmtRub(s1);
    document.getElementById('stage-2').textContent = fmtRub(s2);
    document.getElementById('stage-3').textContent = fmtRub(s3);
    document.getElementById('stage-4').textContent = fmtRub(s4);
  }

  function setArea(val) {
    const clamped = Math.max(20, Math.min(500, Number(val) || 20));
    calc.area = clamped;
    areaRange.value = String(clamped);
    areaNumber.value = String(clamped);
    document.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.area) === clamped);
    });
    recalculate();
  }

  areaRange.addEventListener('input', (e) => setArea(e.target.value));
  areaNumber.addEventListener('input', (e) => {
    const raw = Number(e.target.value);
    if (raw >= 20 && raw <= 500) setArea(raw);
  });
  areaNumber.addEventListener('blur', (e) => setArea(e.target.value));
  document.querySelectorAll('.preset-btn').forEach((b) => b.addEventListener('click', () => setArea(b.dataset.area)));

  document.querySelectorAll('[data-group="property"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-group="property"]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      calc.propertyMult = Number(btn.dataset.mult);
      calc.propertyLabel = btn.dataset.label;
      recalculate();
    });
  });

  document.querySelectorAll('[data-group="baths"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-group="baths"]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      calc.bathsExtra = Number(btn.dataset.extra);
      calc.bathsLabel = btn.dataset.label;
      recalculate();
    });
  });

  document.querySelectorAll('[data-group="ceiling"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-group="ceiling"]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      calc.ceilingMult = Number(btn.dataset.mult);
      calc.ceilingLabel = btn.dataset.label;
      recalculate();
    });
  });

  document.querySelectorAll('[data-group="tier"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-group="tier"]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      calc.rate = Number(btn.dataset.rate);
      calc.daysPerM2 = Number(btn.dataset.daysPerM2);
      calc.tierLabel = btn.dataset.label;
      recalculate();
    });
  });

  document.querySelectorAll('.addon-check').forEach((cb) => cb.addEventListener('change', recalculate));
  document.getElementById('print-estimate-btn').addEventListener('click', () => window.print());

  document.getElementById('estimate-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const contact = document.getElementById('client-phone').value.trim();
    const fb = document.getElementById('estimate-feedback');
    if (contact.length < 4) {
      fb.textContent = 'Укажите телефон или Telegram, чтобы отправить расчёт.';
      return;
    }
    fb.textContent = `Готово! Подробная смета на ${calcTotal.textContent} (${calc.area} м²) отправлена на ${contact}.`;
    e.target.reset();
  });

  // 5. Portfolio Filters & Case Detail Modal
  const CASES = {
    petrovsky: {
      meta: 'Новостройка · 68 м² · 58 дней',
      title: 'ЖК «Петровский квартал»',
      img: 'img/hero_interior.jpg',
      desc: 'Полный цикл ремонта в монолитной новостройке: перегородки из акустического гипсокартона, новая электрика (62 точки), коллекторная сантехника и чистовая отделка.',
      rows: [
        ['Черновые и подготовительные работы', '315 000 ₽'],
        ['Электрика и сантехника (Rehau / ABB)', '260 000 ₽'],
        ['Чистовая отделка, паркет, покраска', '475 000 ₽'],
      ],
      total: '1 050 000 ₽',
    },
    skandi: {
      meta: 'Кухня-гостиная · 46 м² · 42 дня',
      title: 'ЖК «Сканди Клабб»',
      img: 'img/kitchen_remodel.jpg',
      desc: 'Объединение кухни и гостиной, точный вывод коммуникаций под встроенную мебель, укладка крупноформатного керамогранита и настройка тёплых полов.',
      rows: [
        ['Подготовка стен и стяжка пола', '220 000 ₽'],
        ['Инженерия кухни и тёплый пол', '195 000 ₽'],
        ['Плитка, покраска и монтаж света', '365 000 ₽'],
      ],
      total: '780 000 ₽',
    },
    petrograd: {
      meta: 'Дизайнерский ремонт · 112 м² · 94 дня',
      title: 'Клубный дом на Петроградской',
      img: 'img/bedroom_remodel.jpg',
      desc: 'Реализация авторского дизайн-проекта: скрытые двери в потолок, шпонированные стеновые панели, система тихой приточной вентиляции и 2 санузла.',
      rows: [
        ['Перепланировка и шумоизоляция', '680 000 ₽'],
        ['Инженерия, вентиляция и умный свет', '790 000 ₽'],
        ['Авторская чистовая отделка', '1 170 000 ₽'],
      ],
      total: '2 640 000 ₽',
    },
    moskovsky: {
      meta: 'Санузел под ключ · 7,5 м² · 18 дней',
      title: 'Вторичка на Московском пр.',
      img: 'img/bathroom_remodel.jpg',
      desc: 'Демонтаж старой плитки, замена стояков, монтаж инсталляции Geberit, душевого трапа и облицовка травертином 120×60 со скрытым люком.',
      rows: [
        ['Демонтаж и гидроизоляция', '55 000 ₽'],
        ['Сантехника Rehau и коллекторный узел', '95 000 ₽'],
        ['Керамогранит с запилом 45° и монтаж', '145 000 ₽'],
      ],
      total: '295 000 ₽',
    },
  };

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      const cat = pill.dataset.filter;
      document.querySelectorAll('.project-card').forEach((card) => {
        card.classList.toggle('is-hidden', cat !== 'all' && card.dataset.category !== cat);
      });
    });
  });

  const caseDialog = document.getElementById('case-dialog');
  document.querySelectorAll('[data-open-case]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = CASES[btn.dataset.openCase];
      if (!c) return;
      document.getElementById('case-modal-meta').textContent = c.meta;
      document.getElementById('case-modal-title').textContent = c.title;
      const img = document.getElementById('case-modal-img');
      img.src = c.img;
      img.alt = c.title;
      document.getElementById('case-modal-desc').textContent = c.desc;
      const box = document.getElementById('case-modal-breakdown');
      box.replaceChildren();
      c.rows.forEach(([label, val]) => {
        const row = document.createElement('div');
        row.className = 'case-row';
        const l = document.createElement('span');
        l.textContent = label;
        const v = document.createElement('strong');
        v.textContent = val;
        row.append(l, v);
        box.append(row);
      });
      const tot = document.createElement('div');
      tot.className = 'case-row case-row-total';
      const tl = document.createElement('span');
      tl.textContent = 'Итого по акту';
      const tv = document.createElement('span');
      tv.textContent = c.total;
      tot.append(tl, tv);
      box.append(tot);
      caseDialog.showModal();
    });
  });
  document.getElementById('close-case-dialog').addEventListener('click', () => caseDialog.close());
  caseDialog.addEventListener('click', (e) => { if (e.target === caseDialog) caseDialog.close(); });
  document.getElementById('case-modal-cta').addEventListener('click', () => {
    caseDialog.close();
    document.getElementById('calculator').scrollIntoView({ behavior: 'smooth' });
  });

  // Callback dialog
  const cbDialog = document.getElementById('callback-dialog');
  document.querySelectorAll('[data-open-modal="callback"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('modal-feedback').textContent = '';
      cbDialog.showModal();
    });
  });
  cbDialog.querySelector('[data-close-modal]').addEventListener('click', () => cbDialog.close());
  cbDialog.addEventListener('click', (e) => { if (e.target === cbDialog) cbDialog.close(); });
  document.getElementById('modal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('modal-name').value.trim();
    const contact = document.getElementById('modal-contact').value.trim();
    const fb = document.getElementById('modal-feedback');
    if (!name || contact.length < 4) {
      fb.textContent = 'Заполните имя и контакт для связи.';
      return;
    }
    fb.textContent = `${name}, заявка принята! Инженер свяжется по контакту ${contact} в течение 15 минут.`;
    e.target.reset();
  });

  recalculate();
})();
