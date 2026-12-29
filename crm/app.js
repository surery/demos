(() => {
  const STAGES = [
    { id: 'new', label: 'Новые' },
    { id: 'work', label: 'В работе' },
    { id: 'quote', label: 'Расчёт сметы' },
    { id: 'won', label: 'Оплачено' },
  ];

  const CHANNEL_COLORS = {
    'Telegram-бот': '#0F766E',
    'Сайт': '#2563EB',
    'Авито': '#D97706',
    'Kwork': '#7C3AED',
  };

  const SIMULATED_BOT_LEADS = [
    { client: 'Дмитрий Волков', contact: '@dvolkov_spb', title: 'Telegram-бот записи в автосервис + Google Sheets', budget: 18000, source: 'Telegram-бот' },
    { client: 'Анна Кравцова', contact: '@akravtsova', title: 'Лендинг студии дизайна интерьера с квизом', budget: 24000, source: 'Telegram-бот' },
    { client: 'Сергей Морозов', contact: '+7 (921) 440-18-92', title: 'Парсер цен конкурентов на Python + отчёт в Telegram', budget: 12000, source: 'Telegram-бот' },
    { client: 'Елена Белова', contact: '@ebelova_clinic', title: 'Перенос сайта на Linux VPS, настройка Nginx и SSL', budget: 6500, source: 'Telegram-бот' },
  ];

  let nextId = 109;
  let simIndex = 0;
  let draggedId = null;
  let activeLeadId = null;

  let leads = [
    {
      id: 101, client: 'Алексей Смирнов', contact: '@asmirnov_b2b', title: 'Корпоративный сайт и каталог продукции',
      budget: 48000, source: 'Сайт', stage: 'won', created: 'Сегодня, 09:15',
      tasks: [{ text: 'Согласовать структуру каталога', done: true }, { text: 'Выгрузить на VPS и настроить SSL', done: true }],
      chat: [{ from: 'client', text: 'Нужен B2B-каталог с формой запроса оптового прайса.' }, { from: 'me', text: 'Сделаем под ключ с адаптивом за 7 дней.' }],
    },
    {
      id: 102, client: 'Ольга Петрова', contact: '@opetrova_ev', title: 'Промо-лендинг + Telegram-бот для билетов',
      budget: 32000, source: 'Telegram-бот', stage: 'won', created: 'Вчера, 18:40',
      tasks: [{ text: 'Подключить оплату ЮKassa', done: true }, { text: 'Проверить выдачу QR-билетов', done: true }],
      chat: [{ from: 'client', text: 'Нужен сайт и бот для продажи билетов на вечеринку.' }, { from: 'me', text: 'Оплата и бот готовы, тесты прошли.' }],
    },
    {
      id: 103, client: 'Максим Орлов', contact: '+7 (911) 802-33-19', title: 'Лендинг ремонта квартир с калькулятором',
      budget: 22000, source: 'Авито', stage: 'quote', created: 'Сегодня, 10:05',
      tasks: [{ text: 'Показать демо первого экрана', done: true }, { text: 'Согласовать тарифы квиза до 500 м²', done: false }],
      chat: [{ from: 'client', text: 'Хотим светлый сайт по ремонту квартир, как у крупных студий.' }, { from: 'me', text: 'Скинул живое демо с 3D-моделью и квизом!' }],
    },
    {
      id: 104, client: 'Ирина Громова', contact: '@igromova', title: 'Бот уведомлений о заявках с сайта в CRM',
      budget: 9500, source: 'Kwork', stage: 'work', created: 'Сегодня, 10:22',
      tasks: [{ text: 'Настроить вебхук с форм сайта', done: true }, { text: 'Добавить экспорт в CSV', done: false }],
      chat: [{ from: 'client', text: 'Заявки с сайта теряются в почте, хотим в Telegram.' }],
    },
    {
      id: 105, client: 'Павел Зайцев', contact: '@pzaitsev', title: 'Настройка Ubuntu VPS, Nginx и бэкапов БД',
      budget: 5500, source: 'Kwork', stage: 'work', created: 'Сегодня, 10:48',
      tasks: [{ text: 'Выпустить SSL Let’s Encrypt', done: true }, { text: 'Поставить крон-бэкап PostgreSQL', done: false }],
      chat: [{ from: 'client', text: 'Нужно перенести проект без простоя.' }],
    },
    {
      id: 106, client: 'Марина Соколова', contact: '@msokolova', title: 'Правки адаптивной вёрстки интернет-магазина',
      budget: 4500, source: 'Авито', stage: 'new', created: 'Сегодня, 11:10',
      tasks: [{ text: 'Проверить шапку и корзину на iPhone', done: false }],
      chat: [{ from: 'client', text: 'На телефоне съезжает кнопка корзины, посмотрите?' }],
    },
    {
      id: 107, client: 'Артём Кузнецов', contact: '@akuznetsov_dev', title: 'Скрипт автоматизации Google Таблиц на Python',
      budget: 14000, source: 'Telegram-бот', stage: 'new', created: 'Сегодня, 11:24',
      tasks: [{ text: 'Подключить Google Sheets API', done: false }],
      chat: [{ from: 'client', text: 'Нужно автоматически собирать сводный отчёт раз в день.' }],
    },
    {
      id: 108, client: 'Виктория Лебедева', contact: '@vlebedeva', title: 'Редизайн главной страницы клиники',
      budget: 28000, source: 'Сайт', stage: 'quote', created: 'Сегодня, 11:32',
      tasks: [{ text: 'Подготовить прототип записи к врачу', done: false }],
      chat: [{ from: 'client', text: 'Ищем разработчика на обновление сайта стоматологии.' }],
    },
  ];

  let activeView = 'kanban';
  let activeSource = 'all';
  let searchQuery = '';

  const botLogEl = document.getElementById('bot-log');
  const kanbanBoardEl = document.getElementById('kanban-board');
  const leadsTbodyEl = document.getElementById('leads-tbody');
  const toastStackEl = document.getElementById('toast-stack');

  const fmtRub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;
  const nowTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    toastStackEl.append(t);
    setTimeout(() => t.remove(), 3400);
  }

  function addBotLog(text) {
    const li = document.createElement('li');
    const timeSpan = document.createElement('span');
    timeSpan.className = 'bot-log-time';
    timeSpan.textContent = nowTime();
    li.append(timeSpan, document.createTextNode(text));
    botLogEl.prepend(li);
    while (botLogEl.children.length > 5) botLogEl.lastElementChild.remove();
  }

  function getFilteredLeads() {
    return leads.filter((l) => {
      const matchSource = activeSource === 'all' || l.source === activeSource;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery = !q ||
        l.client.toLowerCase().includes(q) ||
        l.title.toLowerCase().includes(q) ||
        l.contact.toLowerCase().includes(q);
      return matchSource && matchQuery;
    });
  }

  function updateKPIs() {
    const total = leads.length;
    const newCount = leads.filter((l) => l.stage === 'new').length;
    const wonLeads = leads.filter((l) => l.stage === 'won');
    const pipelineSum = leads.filter((l) => l.stage !== 'won').reduce((s, l) => s + l.budget, 0);
    const wonSum = wonLeads.reduce((s, l) => s + l.budget, 0);
    const conv = total ? Math.round((wonLeads.length / total) * 100) : 0;

    document.getElementById('nav-count').textContent = String(total);
    document.getElementById('kpi-total').textContent = String(total);
    document.getElementById('kpi-new-count').textContent = `${newCount} в колонке «Новые»`;
    document.getElementById('kpi-pipeline').textContent = fmtRub(pipelineSum);
    document.getElementById('kpi-won').textContent = fmtRub(wonSum);
    document.getElementById('kpi-won-count').textContent = `${wonLeads.length} закрытых сделок`;
    document.getElementById('kpi-conv').textContent = `${conv}%`;
  }

  function moveLead(leadId, newStage) {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.stage === newStage) return;
    lead.stage = newStage;
    const stageLabel = STAGES.find((s) => s.id === newStage)?.label || newStage;
    addBotLog(`#${lead.id} (${lead.client}) -> «${stageLabel}»`);
    showToast(`Сделка #${lead.id} перенесена в «${stageLabel}»`);
    renderAll();
  }

  function renderKanban(filtered) {
    kanbanBoardEl.replaceChildren();
    STAGES.forEach((stage) => {
      const col = document.createElement('div');
      col.className = 'kanban-col';
      col.dataset.stage = stage.id;

      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('is-drag-over');
      });
      col.addEventListener('dragleave', () => col.classList.remove('is-drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('is-drag-over');
        if (draggedId != null) {
          moveLead(draggedId, stage.id);
          draggedId = null;
        }
      });

      const items = filtered.filter((l) => l.stage === stage.id);

      const head = document.createElement('div');
      head.className = 'col-head';
      const title = document.createElement('span');
      title.className = 'col-title';
      title.textContent = stage.label;
      const count = document.createElement('span');
      count.className = 'col-count';
      count.textContent = String(items.length);
      head.append(title, count);
      col.append(head);

      items.forEach((lead) => {
        const card = document.createElement('article');
        card.className = 'lead-card';
        card.draggable = true;

        card.addEventListener('dragstart', () => {
          draggedId = lead.id;
          card.classList.add('is-dragging');
        });
        card.addEventListener('dragend', () => {
          card.classList.remove('is-dragging');
          draggedId = null;
        });
        card.addEventListener('click', (e) => {
          if (e.target.closest('select')) return;
          openDrawer(lead.id);
        });

        const top = document.createElement('div');
        top.className = 'lead-top';
        const src = document.createElement('span');
        src.className = 'source-badge';
        src.textContent = lead.source;
        const budget = document.createElement('span');
        budget.className = 'lead-budget';
        budget.textContent = fmtRub(lead.budget);
        top.append(src, budget);

        const titleEl = document.createElement('div');
        titleEl.className = 'lead-title';
        titleEl.textContent = lead.title;

        const clientEl = document.createElement('div');
        clientEl.className = 'lead-client';
        clientEl.textContent = `${lead.client} · ${lead.contact}`;

        const actions = document.createElement('div');
        actions.className = 'lead-actions';

        const sel = document.createElement('select');
        sel.className = 'stage-select';
        sel.setAttribute('aria-label', `Этап для заявки ${lead.id}`);
        STAGES.forEach((s) => {
          const opt = document.createElement('option');
          opt.value = s.id;
          opt.textContent = s.label;
          if (s.id === lead.stage) opt.selected = true;
          sel.append(opt);
        });
        sel.addEventListener('change', () => moveLead(lead.id, sel.value));

        const openHint = document.createElement('span');
        openHint.className = 'lead-open-hint';
        openHint.textContent = 'Открыть ->';

        actions.append(sel, openHint);
        card.append(top, titleEl, clientEl, actions);
        col.append(card);
      });

      kanbanBoardEl.append(col);
    });
  }

  function renderTable(filtered) {
    leadsTbodyEl.replaceChildren();
    filtered.forEach((lead) => {
      const tr = document.createElement('tr');
      tr.addEventListener('click', () => openDrawer(lead.id));
      const stageLabel = STAGES.find((s) => s.id === lead.stage)?.label || lead.stage;
      [`#${lead.id}`, `${lead.client} (${lead.contact})`, lead.title, lead.source, fmtRub(lead.budget), stageLabel, lead.created]
        .forEach((txt, idx) => {
          const td = document.createElement('td');
          if (idx === 3) {
            const b = document.createElement('span');
            b.className = 'source-badge';
            b.textContent = txt;
            td.append(b);
          } else {
            td.textContent = txt;
          }
          tr.append(td);
        });
      leadsTbodyEl.append(tr);
    });
  }

  // SVG Revenue Area Chart + Donut Chart
  function renderSVGCharts() {
    const revWrap = document.getElementById('revenue-chart-wrap');
    revWrap.replaceChildren();
    const wonSum = leads.filter((l) => l.stage === 'won').reduce((s, l) => s + l.budget, 0);
    const pts = [18000, 26000, 21000, 34000, 42000, 38000, Math.max(25000, wonSum)];
    const labels = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Сегодня'];
    const weekSum = pts.reduce((a, b) => a + b, 0);
    document.getElementById('chart-week-total').textContent = `+${fmtRub(weekSum)}`;

    const maxV = Math.max(...pts) * 1.15;
    const W = 520;
    const H = 200;
    const padX = 28;
    const padY = 24;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const coords = pts.map((v, i) => [
      padX + (i * (W - padX * 2)) / (pts.length - 1),
      H - padY - (v / maxV) * (H - padY * 2),
    ]);

    const defs = document.createElementNS(ns, 'defs');
    const grad = document.createElementNS(ns, 'linearGradient');
    grad.id = 'revGrad';
    grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0');
    grad.setAttribute('x2', '0'); grad.setAttribute('y2', '1');
    const s1 = document.createElementNS(ns, 'stop');
    s1.setAttribute('offset', '0%'); s1.setAttribute('stop-color', '#0F766E'); s1.setAttribute('stop-opacity', '0.32');
    const s2 = document.createElementNS(ns, 'stop');
    s2.setAttribute('offset', '100%'); s2.setAttribute('stop-color', '#0F766E'); s2.setAttribute('stop-opacity', '0.02');
    grad.append(s1, s2);
    defs.append(grad);
    svg.append(defs);

    const areaD = `M ${coords[0][0]} ${H - padY} ` + coords.map((c) => `L ${c[0]} ${c[1]}`).join(' ') + ` L ${coords[coords.length - 1][0]} ${H - padY} Z`;
    const area = document.createElementNS(ns, 'path');
    area.setAttribute('d', areaD);
    area.setAttribute('fill', 'url(#revGrad)');
    svg.append(area);

    const lineD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c[0]} ${c[1]}`).join(' ');
    const line = document.createElementNS(ns, 'path');
    line.setAttribute('d', lineD);
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', 'var(--accent)');
    line.setAttribute('stroke-width', '3');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-linejoin', 'round');
    svg.append(line);

    coords.forEach(([cx, cy], i) => {
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('cx', cx); dot.setAttribute('cy', cy); dot.setAttribute('r', '5');
      dot.setAttribute('fill', 'var(--surface)'); dot.setAttribute('stroke', 'var(--accent)'); dot.setAttribute('stroke-width', '3');
      const title = document.createElementNS(ns, 'title');
      title.textContent = `${labels[i]}: ${fmtRub(pts[i])}`;
      dot.append(title);
      svg.append(dot);

      const txt = document.createElementNS(ns, 'text');
      txt.setAttribute('x', cx); txt.setAttribute('y', H - 4);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', '11');
      txt.setAttribute('fill', 'var(--ink-muted)');
      txt.textContent = labels[i];
      svg.append(txt);
    });
    revWrap.append(svg);

    // Donut chart
    const donutWrap = document.getElementById('donut-chart-wrap');
    const donutLegend = document.getElementById('donut-legend');
    donutWrap.replaceChildren();
    donutLegend.replaceChildren();

    const channels = Object.keys(CHANNEL_COLORS);
    const sums = channels.map((ch) => ({
      ch,
      color: CHANNEL_COLORS[ch],
      sum: leads.filter((l) => l.source === ch).reduce((s, l) => s + l.budget, 0),
    }));
    const grand = Math.max(1, sums.reduce((s, x) => s + x.sum, 0));

    const dSvg = document.createElementNS(ns, 'svg');
    dSvg.setAttribute('viewBox', '0 0 120 120');
    const R = 44;
    const C = 2 * Math.PI * R;
    let offset = 0;

    sums.forEach((item) => {
      const frac = item.sum / grand;
      const seg = document.createElementNS(ns, 'circle');
      seg.setAttribute('cx', '60'); seg.setAttribute('cy', '60'); seg.setAttribute('r', String(R));
      seg.setAttribute('fill', 'none');
      seg.setAttribute('stroke', item.color);
      seg.setAttribute('stroke-width', '16');
      seg.setAttribute('stroke-dasharray', `${frac * C} ${C}`);
      seg.setAttribute('stroke-dashoffset', String(-offset));
      seg.setAttribute('transform', 'rotate(-90 60 60)');
      dSvg.append(seg);
      offset += frac * C;

      const row = document.createElement('div');
      row.className = 'legend-row';
      const left = document.createElement('span');
      left.className = 'legend-left';
      const dot = document.createElement('span');
      dot.className = 'legend-dot';
      dot.style.background = item.color;
      left.append(dot, document.createTextNode(item.ch));
      const pct = document.createElement('strong');
      pct.textContent = `${Math.round(frac * 100)}%`;
      row.append(left, pct);
      donutLegend.append(row);
    });
    donutWrap.append(dSvg);
  }

  function renderBars(container, entries) {
    container.replaceChildren();
    const maxVal = Math.max(1, ...entries.map((e) => e.value));
    entries.forEach((entry) => {
      const wrap = document.createElement('div');
      const head = document.createElement('div');
      head.className = 'bar-row-head';
      const l = document.createElement('span'); l.textContent = entry.label;
      const r = document.createElement('span'); r.textContent = entry.meta;
      head.append(l, r);
      const track = document.createElement('div');
      track.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = 'bar-fill';
      fill.style.width = `${Math.round((entry.value / maxVal) * 100)}%`;
      track.append(fill);
      wrap.append(head, track);
      container.append(wrap);
    });
  }

  function renderAnalytics() {
    renderSVGCharts();
    const channels = ['Telegram-бот', 'Сайт', 'Авито', 'Kwork'];
    renderBars(document.getElementById('channel-bars'), channels.map((ch) => {
      const grp = leads.filter((l) => l.source === ch);
      const sum = grp.reduce((s, l) => s + l.budget, 0);
      return { label: ch, value: sum, meta: `${grp.length} шт. · ${fmtRub(sum)}` };
    }));
    renderBars(document.getElementById('stage-bars'), STAGES.map((st) => {
      const grp = leads.filter((l) => l.stage === st.id);
      const sum = grp.reduce((s, l) => s + l.budget, 0);
      return { label: st.label, value: grp.length, meta: `${grp.length} шт. · ${fmtRub(sum)}` };
    }));
  }

  function renderAll() {
    updateKPIs();
    const filtered = getFilteredLeads();
    renderKanban(filtered);
    renderTable(filtered);
    renderAnalytics();
  }

  // Slide-over Drawer
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const drawerStage = document.getElementById('drawer-stage');
  const drawerBudget = document.getElementById('drawer-budget');
  const drawerTasks = document.getElementById('drawer-tasks');
  const drawerChat = document.getElementById('drawer-chat');

  function openDrawer(leadId) {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    activeLeadId = leadId;
    document.getElementById('drawer-source').textContent = `${lead.source} · #${lead.id}`;
    document.getElementById('drawer-title').textContent = lead.title;
    document.getElementById('drawer-client').textContent = `${lead.client} · ${lead.contact} · ${lead.created}`;

    drawerStage.replaceChildren();
    STAGES.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.label;
      if (s.id === lead.stage) opt.selected = true;
      drawerStage.append(opt);
    });
    drawerBudget.value = String(lead.budget);

    drawerTasks.replaceChildren();
    (lead.tasks || []).forEach((task) => {
      const lbl = document.createElement('label');
      lbl.className = `task-item${task.done ? ' is-done' : ''}`;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = task.done;
      cb.addEventListener('change', () => {
        task.done = cb.checked;
        lbl.classList.toggle('is-done', task.done);
      });
      const sp = document.createElement('span');
      sp.textContent = task.text;
      lbl.append(cb, sp);
      drawerTasks.append(lbl);
    });

    renderDrawerChat(lead);
    drawerBackdrop.hidden = false;
  }

  function renderDrawerChat(lead) {
    drawerChat.replaceChildren();
    (lead.chat || []).forEach((m) => {
      const b = document.createElement('div');
      b.className = `tg-msg ${m.from === 'me' ? 'tg-msg-user' : 'tg-msg-bot'}`;
      b.textContent = m.text;
      drawerChat.append(b);
    });
    drawerChat.scrollTop = drawerChat.scrollHeight;
  }

  drawerStage.addEventListener('change', () => {
    if (activeLeadId != null) moveLead(activeLeadId, drawerStage.value);
  });
  drawerBudget.addEventListener('change', () => {
    const lead = leads.find((l) => l.id === activeLeadId);
    if (!lead) return;
    lead.budget = Math.max(500, Number(drawerBudget.value) || lead.budget);
    renderAll();
    showToast(`Бюджет сделки #${lead.id} обновлён: ${fmtRub(lead.budget)}`);
  });

  document.getElementById('drawer-reply-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('drawer-reply-input');
    const txt = input.value.trim();
    const lead = leads.find((l) => l.id === activeLeadId);
    if (!txt || !lead) return;
    lead.chat.push({ from: 'me', text: txt });
    input.value = '';
    renderDrawerChat(lead);
    addBotLog(`Ответ отправлен клиенту ${lead.client}`);
    showToast(`Сообщение отправлено в Telegram (${lead.contact})`);
  });

  document.getElementById('close-drawer-btn').addEventListener('click', () => { drawerBackdrop.hidden = true; });
  drawerBackdrop.addEventListener('click', (e) => { if (e.target === drawerBackdrop) drawerBackdrop.hidden = true; });

  // Live Interactive Telegram Bot Simulator
  const tgMessagesEl = document.getElementById('tg-messages');
  function appendTgMsg(text, who) {
    const div = document.createElement('div');
    div.className = `tg-msg ${who === 'user' ? 'tg-msg-user' : 'tg-msg-bot'}`;
    div.textContent = text;
    tgMessagesEl.append(div);
    tgMessagesEl.scrollTop = tgMessagesEl.scrollHeight;
  }

  function handleBotUserMessage(text) {
    appendTgMsg(text, 'user');
    const numMatch = text.replace(/\s+/g, '').match(/(\d{4,6})/);
    const budget = numMatch ? Number(numMatch[1]) : 18000;
    const shortTitle = text.length > 52 ? `${text.slice(0, 52)}...` : text;

    setTimeout(() => {
      const lead = {
        id: nextId++,
        client: 'Демо-клиент Telegram',
        contact: '@demo_client',
        title: shortTitle,
        budget,
        source: 'Telegram-бот',
        stage: 'new',
        created: `Только что (${nowTime()})`,
        tasks: [{ text: 'Отправить КП и живые примеры работ', done: false }],
        chat: [
          { from: 'client', text },
          { from: 'me', text: `Заявка #${nextId - 1} принята! Ориентир ${fmtRub(budget)}, передал менеджеру в CRM.` },
        ],
      };
      leads.unshift(lead);
      appendTgMsg(`Принято! Создана заявка #${lead.id} (бюджет ${fmtRub(budget)}). Карточка уже появилась в колонке «Новые» на Канбан-доске!`, 'bot');
      addBotLog(`Telegram-бот создал лид #${lead.id} (${fmtRub(budget)})`);
      showToast(`Новый лид #${lead.id} из Telegram-бота (+${fmtRub(budget)})`);
      renderAll();
    }, 450);
  }

  document.querySelectorAll('.tg-quick-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleBotUserMessage(btn.dataset.prompt));
  });
  document.getElementById('tg-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('tg-chat-input');
    const val = inp.value.trim();
    if (!val) return;
    inp.value = '';
    handleBotUserMessage(val);
  });

  // Navigation
  const viewTitles = {
    kanban: 'Воронка заявок (Drag & Drop)',
    table: 'Таблица всех заявок',
    analytics: 'Аналитика, выручка и источники',
    bot: 'Живой симулятор Telegram-бота',
  };

  function switchView(v) {
    activeView = v;
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.view === v));
    document.getElementById('view-title').textContent = viewTitles[v];
    document.getElementById('main-toolbar').classList.toggle('is-hidden', v === 'analytics' || v === 'bot');
    ['kanban', 'table', 'analytics', 'bot'].forEach((id) => {
      document.getElementById(`view-${id}`).classList.toggle('is-hidden', id !== v);
    });
  }

  document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));
  document.getElementById('jump-to-kanban-btn').addEventListener('click', () => switchView('kanban'));

  // Theme Toggle
  document.getElementById('theme-toggle').addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
    html.dataset.theme = next;
    showToast(next === 'dark' ? 'Включена тёмная тема' : 'Включена светлая тема');
  });

  // Filters & search
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeSource = chip.dataset.source;
      document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      renderAll();
    });
  });
  document.getElementById('search-input').addEventListener('input', (e) => { searchQuery = e.target.value; renderAll(); });

  // Quick simulate button in sidebar
  document.getElementById('simulate-bot-btn').addEventListener('click', () => {
    const tpl = SIMULATED_BOT_LEADS[simIndex % SIMULATED_BOT_LEADS.length];
    simIndex += 1;
    const newLead = {
      id: nextId++,
      ...tpl,
      stage: 'new',
      created: `Только что (${nowTime()})`,
      tasks: [{ text: 'Связаться с клиентом в Telegram', done: false }],
      chat: [{ from: 'client', text: tpl.title }],
    };
    leads.unshift(newLead);
    addBotLog(`Новый лид #${newLead.id} от ${newLead.client} (${fmtRub(newLead.budget)})`);
    showToast(`Пришла заявка #${newLead.id} из Telegram (${fmtRub(newLead.budget)})`);
    renderAll();
  });

  // CSV Export
  document.getElementById('export-csv-btn').addEventListener('click', () => {
    const header = ['ID', 'Клиент', 'Контакт', 'Задача', 'Канал', 'Бюджет', 'Статус', 'Создана'];
    const rows = getFilteredLeads().map((l) => [
      l.id, l.client, l.contact, l.title, l.source, l.budget,
      STAGES.find((s) => s.id === l.stage)?.label || l.stage, l.created,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'leadflow_leads.csv'; a.click();
    URL.revokeObjectURL(url);
    showToast('Файл leadflow_leads.csv сохранён');
  });

  // New Lead Dialog
  const leadDialog = document.getElementById('lead-dialog');
  document.getElementById('open-new-lead-btn').addEventListener('click', () => leadDialog.showModal());
  document.getElementById('close-lead-dialog').addEventListener('click', () => leadDialog.close());
  leadDialog.addEventListener('click', (e) => { if (e.target === leadDialog) leadDialog.close(); });
  document.getElementById('new-lead-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const lead = {
      id: nextId++,
      client: document.getElementById('lead-client').value.trim(),
      contact: document.getElementById('lead-contact').value.trim(),
      title: document.getElementById('lead-title').value.trim(),
      budget: Number(document.getElementById('lead-budget').value) || 10000,
      source: document.getElementById('lead-source').value,
      stage: 'new',
      created: `Только что (${nowTime()})`,
      tasks: [{ text: 'Уточнить ТЗ и подготовить оценку', done: false }],
      chat: [{ from: 'client', text: document.getElementById('lead-title').value.trim() }],
    };
    leads.unshift(lead);
    addBotLog(`Создана заявка #${lead.id} (${lead.source})`);
    showToast(`Заявка #${lead.id} добавлена в воронку`);
    e.target.reset();
    leadDialog.close();
    renderAll();
  });

  appendTgMsg('Здравствуйте! Я демо-бот LeadFlow. Опишите любую задачу и бюджет — я сразу создам заявку в CRM и покажу, как работает связка.', 'bot');
  addBotLog('Вебхук Telegram-бота активен (aiogram 3 + PostgreSQL)');
  addBotLog('Заявка #107 от Артёма Кузнецова принята за 1,1 сек');
  renderAll();
})();
