(() => {
  const state = {
    propertyMult: 1.0,
    propertyLabel: 'Новостройка',
    area: 54,
    rate: 15500,
    daysPerM2: 0.95,
    tierLabel: 'Капитальный',
  };

  const areaRange = document.getElementById('area-range');
  const areaValue = document.getElementById('area-value');
  const calcTotal = document.getElementById('calc-total');
  const calcPerM2 = document.getElementById('calc-per-m2');
  const calcDays = document.getElementById('calc-days');
  const calcAddonsList = document.getElementById('calc-addons-list');
  const propLabel = document.getElementById('selected-property-label');
  const tierLabel = document.getElementById('selected-tier-label');

  const formatRub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;

  const pluralDays = (d) => {
    const mod10 = d % 10;
    const mod100 = d % 100;
    if (mod10 === 1 && mod100 !== 11) return `${d} день`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${d} дня`;
    return `${d} дней`;
  };

  function recalculate() {
    let base = state.area * state.rate * state.propertyMult;
    const checkedAddons = [...document.querySelectorAll('.addon-check:checked')];
    const addonNames = [];

    checkedAddons.forEach((cb) => {
      const perM2 = Number(cb.dataset.perM2 || 0);
      const flat = Number(cb.dataset.flat || 0);
      base += perM2 * state.area + flat;
      addonNames.push(cb.dataset.name);
    });

    const total = Math.round(base / 1000) * 1000;
    const perM2Final = Math.round(total / state.area);
    const days = Math.max(14, Math.round(state.area * state.daysPerM2 * (state.propertyMult > 1.1 ? 1.12 : 1)));

    calcTotal.textContent = formatRub(total);
    calcPerM2.textContent = `${formatRub(perM2Final)} за м² · ${state.propertyLabel}`;
    calcDays.textContent = pluralDays(days);
    calcAddonsList.textContent = addonNames.length ? addonNames.join(', ') : 'Базовый пакет';
    propLabel.textContent = state.propertyLabel;
    tierLabel.textContent = state.tierLabel;
  }

  document.querySelectorAll('[data-group="property"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-group="property"]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.propertyMult = Number(btn.dataset.mult);
      state.propertyLabel = btn.dataset.label;
      recalculate();
    });
  });

  document.querySelectorAll('[data-group="tier"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-group="tier"]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.rate = Number(btn.dataset.rate);
      state.daysPerM2 = Number(btn.dataset.daysPerM2);
      state.tierLabel = btn.dataset.label;
      recalculate();
    });
  });

  function setArea(val) {
    state.area = Number(val);
    areaRange.value = String(state.area);
    areaValue.textContent = String(state.area);
    document.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.area) === state.area);
    });
    recalculate();
  }

  areaRange.addEventListener('input', (e) => setArea(e.target.value));
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => setArea(btn.dataset.area));
  });

  document.querySelectorAll('.addon-check').forEach((cb) => {
    cb.addEventListener('change', recalculate);
  });

  // Portfolio filters
  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      const cat = pill.dataset.filter;
      document.querySelectorAll('.project-card').forEach((card) => {
        const show = cat === 'all' || card.dataset.category === cat;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  // Estimate form
  const estimateForm = document.getElementById('estimate-form');
  const estimateFeedback = document.getElementById('estimate-feedback');
  estimateForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const contact = document.getElementById('client-phone').value.trim();
    if (contact.length < 4) {
      estimateFeedback.textContent = 'Укажите телефон или Telegram, чтобы мы отправили расчёт.';
      return;
    }
    estimateFeedback.textContent = `Заявка принята! Смета на ${calcTotal.textContent} (${state.area} м²) отправлена на ${contact}.`;
    estimateForm.reset();
  });

  // Native Dialog Modal
  const dialog = document.getElementById('callback-dialog');
  const modalForm = document.getElementById('modal-form');
  const modalFeedback = document.getElementById('modal-feedback');

  document.querySelectorAll('[data-open-modal="callback"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modalFeedback.textContent = '';
      dialog.showModal();
    });
  });

  dialog.querySelector('[data-close-modal]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  modalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('modal-name').value.trim();
    const contact = document.getElementById('modal-contact').value.trim();
    if (!name || contact.length < 4) {
      modalFeedback.textContent = 'Пожалуйста, заполните имя и контакт для связи.';
      return;
    }
    modalFeedback.textContent = `${name}, спасибо! Инженер свяжется с вами по контакту ${contact} в течение 15 минут.`;
    modalForm.reset();
  });

  recalculate();
})();
