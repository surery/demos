(() => {
  const STAGES = [
    { id: 'new', label: 'Новые' },
    { id: 'work', label: 'В работе' },
    { id: 'quote', label: 'Расчёт сметы' },
    { id: 'won', label: 'Оплачено' },
  ];

  const SIMULATED_BOT_LEADS = [
    { client: 'Дмитрий Волков', contact: '@dvolkov_spb', title: 'Telegram-бот записи в автосервис + Google Sheets', budget: 18000, source: 'Telegram-бот' },
    { client: 'Анна Кравцова', contact: '@akravtsova', title: 'Лендинг студии дизайна интерьера с квизом', budget: 24000, source: 'Telegram-бот' },
    { client: 'Сергей Морозов', contact: '+7 (921) 440-18-92', title: 'Парсер цен конкурентов на Python + отчёт в Telegram', budget: 12000, source: 'Telegram-бот' },
    { client: 'Елена Белова', contact: '@ebelova_clinic', title: 'Перенос сайта на Linux VPS, настройка Nginx и SSL', budget: 6500, source: 'Telegram-бот' },
  ];

  let nextId = 109;
  let simIndex = 0;

  let leads = [
    { id: 101, client: 'Алексей Смирнов', contact: '@asmirnov_b2b', title: 'Корпоративный сайт и каталог продукции', budget: 48000, source: 'Сайт', stage: 'won', created: 'Сегодня, 09:15' },
    { id: 102, client: 'Ольга Петрова', contact: '@opetrova_ev', title: 'Промо-лендинг + Telegram-бот для билетов', budget: 32000, source: 'Telegram-бот', stage: 'won', created: 'Вчера, 18:40' },
    { id: 103, client: 'Максим Орлов', contact: '+7 (911) 802-33-19', title: 'Лендинг ремонта квартир с калькулятором', budget: 22000, source: 'Авито', stage: 'quote', created: 'Сегодня, 10:05' },
    { id: 104, client: 'Ирина Громова', contact: '@igromova', title: 'Бот уведомлений о заявках с сайта в CRM', budget: 9500, source: 'Kwork', stage: 'work', created: 'Сегодня, 10:22' },
    { id: 105, client: 'Павел Зайцев', contact: '@pzaitsev', title: 'Настройка Ubuntu VPS, Docker и бэкапов БД', budget: 5500, source: 'Kwork', stage: 'work', created: 'Сегодня, 10:48' },
    { id: 106, client: 'Марина Соколова', contact: '@msokolova', title: 'Правки адаптивной вёрстки интернет-магазина', budget: 4500, source: 'Авито', stage: 'new', created: 'Сегодня, 11:10' },
    { id: 107, client: 'Артём Кузнецов', contact: '@akuznetsov_dev', title: 'Скрипт автоматизации Google Таблиц на Python', budget: 14000, source: 'Telegram-бот', stage: 'new', created: 'Сегодня, 11:24' },
    { id: 108, client: 'Виктория Лебедева', contact: '@vlebedeva', title: 'Редизайн главной страницы клиники', budget: 28000, source: 'Сайт', stage: 'quote', created: 'Сегодня, 11:32' },
  ];

  let activeView = 'kanban';
  let activeSource = 'all';
  let searchQuery = '';

  const botLogEl = document.getElementById('bot-log');
  const kanbanBoardEl = document.getElementById('kanban-board');
  const leadsTbodyEl = document.getElementById('leads-tbody');
  const channelBarsEl = document.getElementById('channel-bars');
  const stageBarsEl = document.getElementById('stage-bars');

  const formatRub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;
  const nowTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  function addBotLog(text) {
    const li = document.createElement('li');
    const timeSpan = document.createElement('span');
    timeSpan.className = 'bot-log-time';
    timeSpan.textContent = nowTime();
    const msgNode = document.createTextNode(text);
    li.append(timeSpan, msgNode);
    botLogEl.prepend(li);
    while (botLogEl.children.length > 5) {
      botLogEl.lastElementChild.remove();
    }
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

    document.getElementById('kpi-total').textContent = String(total);
    document.getElementById('kpi-new-count').textContent = `${newCount} в колонке «Новые»`;
    document.getElementById('kpi-pipeline').textContent = formatRub(pipelineSum);
    document.getElementById('kpi-won').textContent = formatRub(wonSum);
    document.getElementById('kpi-won-count').textContent = `${wonLeads.length} закрытых сделок`;
    document.getElementById('kpi-conv').textContent = `${conv}%`;
  }

  function renderKanban(filtered) {
    kanbanBoardEl.replaceChildren();
    STAGES.forEach((stage) => {
      const col = document.createElement('div');
      col.className = 'kanban-col';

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

        const top = document.createElement('div');
        top.className = 'lead-top';
        const src = document.createElement('span');
        src.className = 'source-badge';
        src.textContent = lead.source;
        const budget = document.createElement('span');
        budget.className = 'lead-budget';
        budget.textContent = formatRub(lead.budget);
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
        sel.addEventListener('change', () => {
          lead.stage = sel.value;
          const stageLabel = STAGES.find((s) => s.id === sel.value)?.label || sel.value;
          addBotLog(`Заявка #${lead.id} (${lead.client}) -> «${stageLabel}»`);
          renderAll();
        });

        const timeEl = document.createElement('span');
        timeEl.className = 'lead-time';
        timeEl.textContent = lead.created;

        actions.append(sel, timeEl);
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
      const stageLabel = STAGES.find((s) => s.id === lead.stage)?.label || lead.stage;
      const cells = [
        `#${lead.id}`,
        `${lead.client} (${lead.contact})`,
        lead.title,
        lead.source,
        formatRub(lead.budget),
        stageLabel,
        lead.created,
      ];
      cells.forEach((txt, idx) => {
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

  function renderBars(container, entries) {
    container.replaceChildren();
    const maxVal = Math.max(1, ...entries.map((e) => e.value));
    entries.forEach((entry) => {
      const wrap = document.createElement('div');
      const head = document.createElement('div');
      head.className = 'bar-row-head';
      const l = document.createElement('span');
      l.textContent = entry.label;
      const r = document.createElement('span');
      r.textContent = entry.meta;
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
    const channels = ['Telegram-бот', 'Сайт', 'Авито', 'Kwork'];
    const channelEntries = channels.map((ch) => {
      const group = leads.filter((l) => l.source === ch);
      const sum = group.reduce((s, l) => s + l.budget, 0);
      return { label: ch, value: sum, meta: `${group.length} шт. · ${formatRub(sum)}` };
    });
    renderBars(channelBarsEl, channelEntries);

    const stageEntries = STAGES.map((st) => {
      const group = leads.filter((l) => l.stage === st.id);
      const sum = group.reduce((s, l) => s + l.budget, 0);
      return { label: st.label, value: group.length, meta: `${group.length} шт. · ${formatRub(sum)}` };
    });
    renderBars(stageBarsEl, stageEntries);
  }

  function renderAll() {
    updateKPIs();
    const filtered = getFilteredLeads();
    renderKanban(filtered);
    renderTable(filtered);
    renderAnalytics();
  }

  // Navigation
  const viewTitles = {
    kanban: 'Воронка заявок',
    table: 'Таблица всех заявок',
    analytics: 'Аналитика по каналам',
  };

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeView = btn.dataset.view;
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      document.getElementById('view-title').textContent = viewTitles[activeView];
      document.getElementById('view-kanban').classList.toggle('is-hidden', activeView !== 'kanban');
      document.getElementById('view-table').classList.toggle('is-hidden', activeView !== 'table');
      document.getElementById('view-analytics').classList.toggle('is-hidden', activeView !== 'analytics');
    });
  });

  // Filters & search
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeSource = chip.dataset.source;
      document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      renderAll();
    });
  });

  document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderAll();
  });

  // Simulate Telegram Bot Lead
  document.getElementById('simulate-bot-btn').addEventListener('click', () => {
    const tpl = SIMULATED_BOT_LEADS[simIndex % SIMULATED_BOT_LEADS.length];
    simIndex += 1;
    const newLead = {
      id: nextId++,
      ...tpl,
      stage: 'new',
      created: `Только что (${nowTime()})`,
    };
    leads.unshift(newLead);
    addBotLog(`Новая заявка #${newLead.id} от ${newLead.client} (${formatRub(newLead.budget)})`);
    renderAll();
  });

  // CSV Export
  document.getElementById('export-csv-btn').addEventListener('click', () => {
    const header = ['ID', 'Клиент', 'Контакт', 'Задача', 'Канал', 'Бюджет', 'Статус', 'Создана'];
    const rows = getFilteredLeads().map((l) => [
      l.id,
      l.client,
      l.contact,
      l.title,
      l.source,
      l.budget,
      STAGES.find((s) => s.id === l.stage)?.label || l.stage,
      l.created,
    ]);
    const csv = '\uFEFF' + [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(';'))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leadflow_leads.csv';
    a.click();
    URL.revokeObjectURL(url);
    addBotLog('Выгружен отчёт leadflow_leads.csv');
  });

  // New Lead Dialog
  const leadDialog = document.getElementById('lead-dialog');
  document.getElementById('open-new-lead-btn').addEventListener('click', () => leadDialog.showModal());
  document.getElementById('close-lead-dialog').addEventListener('click', () => leadDialog.close());
  leadDialog.addEventListener('click', (e) => {
    if (e.target === leadDialog) leadDialog.close();
  });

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
    };
    leads.unshift(lead);
    addBotLog(`Добавлена заявка #${lead.id} (${lead.source}, ${formatRub(lead.budget)})`);
    e.target.reset();
    leadDialog.close();
    renderAll();
  });

  addBotLog('Вебхук Telegram-бота подключён (aiogram 3 + PostgreSQL)');
  addBotLog('Заявка #107 от Артёма Кузнецова принята за 1,2 сек');
  renderAll();
})();
