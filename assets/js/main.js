(function () {
  'use strict';

  const catalog = window.paperCatalog;
  const deadlines = window.paperDeadlines || [];
  const venues = new Map(catalog.conferences.map((venue) => [venue.id, venue]));
  const beijingTime = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const beijingDate = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const byId = (id) => document.getElementById(id);
  const normalize = (value) => value.normalize('NFKC').trim().toLowerCase();
  const matches = (text, query) => normalize(query).split(/\s+/).every((term) => normalize(text).includes(term));
  const meetingText = (venue) => [venue.name, venue.aliases, venue.field, venue.note, 'CCF-' + venue.grade].join(' ');
  const gradeLabel = (grade) => grade === 'none' ? '未列入' : 'CCF-' + grade;
  const savedKey = 'paper-guide:saved-venues';

  function node(tag, label, className) {
    const element = document.createElement(tag);
    if (label) element.textContent = label;
    if (className) element.className = className;
    return element;
  }

  function link(label, href, className) {
    const anchor = node('a', label, className);
    anchor.href = href;
    return anchor;
  }

  function button(label, className) {
    const control = node('button', label, className);
    control.type = 'button';
    return control;
  }

  function gradeBadge(grade) {
    return node('span', gradeLabel(grade), 'lv lv-' + grade.toLowerCase());
  }

  function datedEvents(records) {
    return records.flatMap((record) => record.events.map((event) => {
      const time = Date.parse(event.time);
      return { record, event, time, day: beijingDate.format(time), venue: venues.get(record.venue) };
    })).sort((a, b) => a.time - b.time);
  }

  const scheduled = datedEvents(deadlines);

  function calendarLink(record, venue) {
    return 'deadline.html?' + new URLSearchParams({
      q: venue.name, view: 'list', status: 'all', record: record.id
    }) + '#calendar';
  }

  function timeLabel(event, label) {
    const time = node('time', label || beijingTime.format(Date.parse(event.time)) + ' 北京时间');
    time.dateTime = event.time;
    return time;
  }

  function initUpcoming() {
    const section = byId('upcoming');
    if (!section) return;
    const direction = byId('upcomingDirection');
    const results = byId('upcomingResults');
    const all = byId('upcomingCalendar');
    function render() {
      const now = Date.now();
      const end = now + 30 * 86400000;
      const entries = scheduled.filter(({ time, venue }) => time > now && time <= end
        && (!direction.value || venue.dir === direction.value));
      const list = entries.slice(0, 6).map(({ record, event, venue, day, time }) => {
        const item = node('li');
        const entry = link('', calendarLink(record, venue), 'upcoming-entry');
        const date = timeLabel(event, day.slice(5).replace('-', ' / '));
        const info = node('div', '', 'upcoming-event');
        info.append(node('strong', venue.name + ' ' + record.edition),
          node('span', event.label + ' · ' + beijingTime.format(time).slice(-5)));
        const arrow = node('span', '↗', 'upcoming-arrow');
        arrow.setAttribute('aria-hidden', 'true');
        entry.append(date, info, arrow);
        item.append(entry);
        return item;
      });
      results.replaceChildren(...list);
      if (!list.length) results.append(node('li', '未来 30 天内暂无符合条件的已核实节点。', 'empty-state'));
      byId('upcomingCount').textContent = '找到 ' + entries.length + ' 个节点，显示 ' + list.length + ' 个。';
      all.href = 'deadline.html?' + new URLSearchParams({
        status: 'upcoming', ...(direction.value && { dir: direction.value })
      }) + '#calendar';
    }
    direction.addEventListener('change', render);
    section.hidden = false;
    render();
  }
  initUpcoming();

  function initComparison(table) {
    const dialog = byId('compareDialog');
    const bar = byId('compareBar');
    const picks = byId('comparePicks');
    const count = byId('compareCount');
    const open = byId('compareOpen');
    const selected = new Set();
    const controls = [...table.querySelectorAll('[data-compare]')];
    const limit = 3;

    function render() {
      bar.hidden = !selected.size;
      count.textContent = '已选 ' + selected.size + ' / ' + limit + ' 个';
      open.disabled = selected.size < 2;
      for (const control of controls) {
        control.checked = selected.has(control.value);
        control.disabled = selected.size >= limit && !control.checked;
      }
      picks.replaceChildren(...[...selected].map((id) => {
        const item = node('li');
        const remove = button(venues.get(id).name + ' ×', 'chip');
        remove.setAttribute('aria-label', '移除 ' + venues.get(id).name);
        remove.addEventListener('click', () => {
          selected.delete(id);
          render();
          const control = controls.find((item) => item.value === id && !item.closest('tr').hidden);
          (picks.querySelector('button') || control || byId('confSearch')).focus({ preventScroll: true });
        });
        item.append(remove);
        return item;
      }));
    }

    table.addEventListener('change', (event) => {
      const control = event.target.closest('[data-compare]');
      if (!control) return;
      if (control.checked && selected.size < limit) selected.add(control.value);
      if (!control.checked) selected.delete(control.value);
      render();
    });

    open.addEventListener('click', () => {
      const now = Date.now();
      const columns = [...selected].map((id) => {
        const history = scheduled.filter(({ record }) => record.venue === id);
        const next = history.find(({ time }) => time > now);
        const latestPaper = history.findLast(({ event }) => /全文提交|ARR 投稿/.test(event.label));
        return { venue: venues.get(id), entry: next || latestPaper || history.at(-1), next,
          pending: deadlines.find((record) => record.venue === id && !record.events.length) };
      });
      const headings = node('tr');
      for (const label of ['比较项目', ...columns.map(({ venue }) => venue.name)]) {
        const cell = node('th', label);
        cell.scope = 'col';
        headings.append(cell);
      }
      const head = node('thead');
      head.append(headings);
      const fields = [
        ['所属方向', ({ venue }) => venue.field],
        ['CCF 等级', ({ venue }) => gradeBadge(venue.grade)],
        ['已核实投稿节点', ({ entry, next }) => {
          if (!entry) return '暂无可核实日期';
          const info = node('div', '', 'compare-event');
          info.append(node('strong', entry.record.edition + ' · ' + entry.event.label + (next ? '' : '（已截止）')),
            timeLabel(entry.event), node('span', entry.record.track));
          return info;
        }],
        ['官方来源', ({ venue, entry, pending }) => {
          if (!entry && !pending) return '暂无征稿记录';
          const links = node('div', '', 'compare-event');
          const record = entry?.record || pending;
          links.append(link('官方页面', record.source, 'table-action'),
            link('查看投稿日历', calendarLink(record, venue), 'table-action'));
          return links;
        }]
      ];
      const body = node('tbody');
      for (const [label, value] of fields) {
        const row = node('tr');
        const heading = node('th', label);
        heading.scope = 'row';
        row.append(heading);
        for (const column of columns) {
          const cell = node('td');
          cell.append(value(column));
          row.append(cell);
        }
        body.append(row);
      }
      const comparison = node('table');
      comparison.append(head, body);
      byId('compareResults').replaceChildren(comparison);
      dialog.showModal();
    });
    dialog.addEventListener('close', () => open.focus({ preventScroll: true }));
    render();
  }

  function readList(key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(saved) ? saved.filter((item) => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveList(key, values) {
    try {
      localStorage.setItem(key, JSON.stringify([...values]));
      return true;
    } catch {
      return false;
    }
  }

  function updateURL(fields) {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(fields)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, '', url.href);
  }

  function shareControls() {
    const status = node('span', '', 'share-status');
    status.setAttribute('role', 'status');
    const share = button('分享筛选链接', 'btn btn-ghost');
    share.dataset.share = '';
    return { share, status };
  }

  document.addEventListener('click', async (event) => {
    const share = event.target.closest('[data-share]');
    if (!share) return;
    const url = new URL(location.href);
    url.hash = share.dataset.anchor || '';
    if (share.dataset.view) {
      url.searchParams.set('view', share.dataset.view);
      if (share.dataset.month) url.searchParams.set('month', share.dataset.month);
      else url.searchParams.delete('month');
    }
    const parent = share.parentElement;
    let status = parent.querySelector('.share-status');
    if (!status) {
      status = shareControls().status;
      parent.append(status);
    }
    parent.querySelector('.share-url')?.remove();
    if (url.protocol === 'file:') {
      status.textContent = '请通过网站地址打开此页后再分享。';
      return;
    }
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = '已复制链接。';
    } catch {
      const input = node('input', '', 'share-url');
      input.value = url.href;
      input.readOnly = true;
      input.setAttribute('aria-label', '当前筛选链接');
      parent.append(input);
      input.select();
      status.textContent = '请复制已选中的链接。';
    }
  });

  const header = byId('header');
  const nav = byId('nav');
  const toggle = byId('navToggle');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  if (nav && toggle) {
    function setMenu(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    }
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]') && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (!header.contains(event.target)) setMenu(false);
    });
  }
  if (byId('year')) byId('year').textContent = String(new Date().getFullYear());

  const meetingTable = byId('confTable');
  if (meetingTable) {
    const calendarVenues = new Set(deadlines.map((record) => record.venue));
    const rows = catalog.conferences.map((venue) => {
      const row = node('tr');
      row.dataset.dir = venue.dir;
      row.dataset.lv = venue.grade;
      row.dataset.search = meetingText(venue);
      const name = node('th');
      name.scope = 'row';
      name.id = 'venue-' + venue.id;
      const compare = node('label', '', 'compare-option');
      const choice = node('input');
      choice.type = 'checkbox';
      choice.value = venue.id;
      choice.dataset.compare = '';
      choice.setAttribute('aria-label', '选择对比 ' + venue.name);
      compare.append(choice, node('span', venue.name));
      name.append(compare);
      const grade = node('td');
      const source = link('', catalog.official, 'source-badge');
      source.setAttribute('aria-label', venue.name + '：' + gradeLabel(venue.grade) + '，查阅 CCF 正式目录');
      source.append(gradeBadge(venue.grade));
      grade.append(source);
      const note = node('td', venue.note);
      if (calendarVenues.has(venue.id)) {
        const url = 'deadline.html?q=' + encodeURIComponent(venue.name) + '#calendar';
        note.append(link('截稿日历', url, 'table-action'));
      }
      row.append(name, node('td', venue.field), grade, note);
      return row;
    });
    meetingTable.tBodies[0].append(...rows);
    initComparison(meetingTable);
  }

  const journalTable = byId('journalTable');
  if (journalTable) {
    for (const journal of catalog.journals) {
      const row = node('tr');
      const name = node('th');
      name.id = 'journal-' + journal.id;
      name.scope = 'row';
      name.append(link(journal.name, journal.url, 'table-action'));
      const grade = node('td');
      grade.append(gradeBadge('A'));
      row.append(name, node('td', journal.full), grade, node('td', journal.jif || '查阅期刊主页'), node('td', journal.field));
      journalTable.tBodies[0].append(row);
    }
  }

  function initTableFilter({ tableId, searchId, countId, emptyId, unit, filters, anchor, tips }) {
    const table = byId(tableId);
    if (!table) return;
    const search = byId(searchId);
    const count = byId(countId);
    const empty = byId(emptyId);
    const tip = byId('dirTip');
    const rows = Array.from(table.tBodies[0].rows);
    const params = new URLSearchParams(location.search);
    const sets = Object.entries(filters).map(([key, id]) => {
      const buttons = [...byId(id).querySelectorAll('.chip')];
      const initial = params.get(key);
      return { key, buttons, value: buttons.some((item) => item.dataset[key] === initial) ? initial : 'all' };
    });
    search.value = params.get('q') || '';
    count.setAttribute('role', 'status');

    const actions = node('div', '', 'filter-actions');
    const reset = button('清除筛选', 'btn btn-ghost');
    const { share, status } = shareControls();
    share.dataset.anchor = anchor;
    actions.append(reset, share, status);
    count.parentElement.insertAdjacentElement('afterend', actions);

    function apply(writeURL = true) {
      const state = { q: search.value.trim() };
      for (const { key, buttons, value } of sets) {
        state[key] = value === 'all' ? '' : value;
        for (const item of buttons) {
          const active = item.dataset[key] === value;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        }
      }
      let total = 0;
      for (const row of rows) {
        const show = sets.every(({ key, value }) => value === 'all' || row.dataset[key] === value)
          && matches(row.dataset.search || row.textContent, state.q);
        row.hidden = !show;
        if (show) total += 1;
      }
      count.textContent = '找到 ' + total + ' ' + unit;
      empty.hidden = total !== 0;
      if (tip && tips) {
        tip.textContent = tips[state.dir] || '';
        tip.hidden = !tip.textContent;
      }
      if (writeURL) updateURL(state);
    }
    for (const set of sets) {
      for (const item of set.buttons) {
        item.addEventListener('click', () => {
          set.value = item.dataset[set.key];
          apply();
        });
      }
    }
    search.addEventListener('input', () => apply());
    reset.addEventListener('click', () => {
      search.value = '';
      for (const set of sets) set.value = 'all';
      apply();
      search.focus();
    });
    apply(false);
  }

  initTableFilter({
    tableId: 'confTable', searchId: 'confSearch', countId: 'confCount', emptyId: 'confEmpty',
    unit: '个会议', filters: { dir: 'dirChips', lv: 'lvChips' }, anchor: 'confs',
    tips: {
      ml: '理论方向可查看 COLT、AISTATS、JMLR。综合方向可查看 AAAI 与 IJCAI。',
      cv: 'CVPR 每年举办，ICCV 与 ECCV 通常隔年交替。请根据对应届次的征稿范围和日历排期。',
      nlp: 'ACL 与 EMNLP 的 ARR 投稿与会议 Commitment 是两个环节，请分别查阅当届征稿页。',
      dm: 'KDD 涵盖论文、数据集和应用等赛道。不同轮次和赛道可能各有安排。',
      robot: '可按机器人系统、控制或学习方法选会，分别查看 ICRA、IROS、CoRL 的征稿范围。',
      speech: '可按信号处理、语音语言技术和自动语音识别查看 ICASSP、Interspeech、ASRU。'
    }
  });
  initTableFilter({
    tableId: 'glossaryTable', searchId: 'glossarySearch', countId: 'glossaryCount', emptyId: 'glossaryEmpty',
    unit: '条术语', filters: { cat: 'glossaryChips' }, anchor: 'terms'
  });

  function initSearch() {
    const opener = document.querySelector('[data-open-search]');
    if (!opener) return;
    const entries = [
      ['投稿日历', '日期、截稿、CFP、AoE、北京时间', 'deadline.html#calendar'],
      ['投稿前自查清单', '格式、匿名、作者、伦理、复现', 'submit.html#checklist'],
      ['文献检索实操', '关键词、布尔检索、滚雪球、综述', 'search.html'],
      ['论文阅读方法', '三遍阅读法、阅读笔记、论文结构', 'index.html#method'],
      ['论文写作与排版', '引言、摘要、图表、LaTeX、IMRaD', 'writing.html'],
      ['投稿与返修', 'rebuttal、审稿、录用、终稿、camera-ready', 'submit.html'],
      ['学术规范与 AI 使用伦理', '生成式 AI、披露、引用、版权、署名', 'ethics.html'],
      ['学术评价体系', 'CCF 目录、中科院分区、JCR、影响因子', 'index.html#ranking'],
      ['术语速查', '预印本、DOI、学术术语、英文', 'glossary.html']
    ];
    const items = [
      ...entries.map(([name, description, href]) => ({ name, description, href, category: '指南', text: name + ' ' + description })),
      ...catalog.conferences.map((venue) => ({
        name: venue.name, description: venue.field + ' · ' + gradeLabel(venue.grade),
        href: 'index.html?q=' + encodeURIComponent(venue.name) + '#confs', category: '会议', text: meetingText(venue)
      })),
      ...catalog.journals.map((journal) => ({
        name: journal.name, description: journal.full, href: 'index.html#journal-' + journal.id,
        category: '期刊', text: [journal.name, journal.full, journal.field].join(' ')
      }))
    ];
    const dialog = node('dialog', '', 'search-dialog');
    dialog.setAttribute('aria-labelledby', 'searchDialogHeading');
    dialog.innerHTML = `
      <div class="dialog-head">
        <h2 id="searchDialogHeading">站内查找</h2>
        <form method="dialog"><button type="submit" class="btn btn-ghost">关闭</button></form>
      </div>
      <label class="sr-only" for="siteQuery">搜索会议、期刊和指南</label>
      <input type="search" id="siteQuery" placeholder="输入会议、期刊或主题" autocomplete="off" autofocus>
      <p class="filter-count" role="status"></p>
      <ul class="search-results"></ul>
    `;
    document.body.append(dialog);
    const input = dialog.querySelector('input');
    const status = dialog.querySelector('[role="status"]');
    const results = dialog.querySelector('.search-results');
    let returnFocus;

    function render() {
      const query = normalize(input.value);
      const found = query ? items.filter((item) => matches(item.text, query)) : items.slice(0, 6);
      if (query) {
        const score = (item) => {
          const title = normalize(item.name);
          return title === query ? 0 : title.startsWith(query) ? 1 : title.includes(query) ? 2 : 3;
        };
        found.sort((a, b) => score(a) - score(b));
      }
      status.textContent = query
        ? (found.length ? '找到 ' + found.length + ' 项' + (found.length > 12 ? '，显示前 12 项' : '') : '未找到结果，试试简称或更短的关键词。')
        : '常用入口';
      results.replaceChildren(...found.slice(0, 12).map((item) => {
        const row = node('li');
        const hit = link('', item.href);
        hit.append(node('strong', item.name), node('span', item.description, 'result-description'),
          node('span', item.category, 'result-type'));
        row.append(hit);
        return row;
      }));
    }
    function show(query, trigger) {
      if (dialog.open) return;
      returnFocus = trigger;
      input.value = query;
      render();
      dialog.showModal();
      input.focus();
      input.select();
    }
    opener.hidden = false;
    opener.addEventListener('click', () => show('', opener));
    const hero = byId('heroSearch');
    hero?.addEventListener('submit', (event) => {
      event.preventDefault();
      show(byId('heroQuery').value, byId('heroQuery'));
    });
    input.addEventListener('input', render);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        results.querySelector('a')?.focus();
      }
      if (event.key === 'Enter') results.querySelector('a')?.click();
    });
    results.addEventListener('click', (event) => {
      if (event.target.closest('a')) dialog.close();
    });
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (returnFocus === opener && !opener.getClientRects().length) toggle.focus();
      else returnFocus?.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        show('', document.activeElement);
      }
    });
  }
  initSearch();

  function initChecklist() {
    const form = byId('submissionChecklist');
    if (!form) return;
    const key = 'paper-guide:submission-checklist';
    const boxes = [...form.querySelectorAll('input[type="checkbox"]')];
    const progress = byId('checklistProgress');
    const summary = byId('checklistStatus');
    const saved = new Set(readList(key));
    for (const box of boxes) box.checked = saved.has(box.value);
    function render(persist) {
      const complete = boxes.filter((box) => box.checked).map((box) => box.value);
      progress.value = complete.length;
      summary.textContent = '已完成 ' + complete.length + ' / ' + boxes.length + ' 项';
      if (persist && !saveList(key, complete)) summary.textContent += ' · 当前浏览器无法保存进度';
    }
    form.addEventListener('change', () => render(true));
    form.addEventListener('reset', (event) => {
      event.preventDefault();
      for (const box of boxes) box.checked = false;
      render(true);
    });
    render(false);
  }
  initChecklist();

  function calendarFile(record, venue, events) {
    const compact = (date) => new Date(date).toISOString().replace(/[-:]|\.\d{3}/g, '');
    const escape = (value) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, '\\$&');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AI Paper Guide//Submission Calendar//ZH', 'CALSCALE:GREGORIAN'];
    const stamp = compact(Date.now());
    for (const event of events) {
      const index = record.events.indexOf(event);
      lines.push('BEGIN:VEVENT', 'UID:' + record.id + '-' + index + '@ai-paper-guide',
        'DTSTAMP:' + stamp, 'DTSTART:' + compact(event.time),
        'SUMMARY:' + escape(venue.name + ' ' + record.edition + ' ' + event.label + '（' + record.track + '）'),
        'DESCRIPTION:' + escape(event.date + '\n' + record.source), 'URL:' + record.source, 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const encoder = new TextEncoder();
    const folded = lines.map((line) => {
      let result = '';
      let length = 0;
      for (const char of line) {
        const bytes = encoder.encode(char).length;
        if (length + bytes > 75) {
          result += '\r\n ';
          length = 1;
        }
        result += char;
        length += bytes;
      }
      return result;
    });
    const file = new Blob([folded.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const anchor = link('', url);
    anchor.download = record.id + '.ics';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function shiftMonth(month, offset) {
    const date = new Date(month + '-01T00:00:00Z');
    date.setUTCMonth(date.getUTCMonth() + offset);
    return date.toISOString().slice(0, 7);
  }

  function renderMonth(month, entries, pending, selectedDay, onSelect) {
    const pool = new Map();
    for (const entry of entries) {
      if (!entry.day.startsWith(month + '-')) continue;
      if (!pool.has(entry.day)) pool.set(entry.day, []);
      pool.get(entry.day).push(entry);
    }
    const headline = byId('monthHeading');
    headline.textContent = Number(month.slice(0, 4)) + ' 年 ' + Number(month.slice(5)) + ' 月';
    const today = beijingDate.format(Date.now());
    const first = new Date(month + '-01T00:00:00Z');
    const start = (first.getUTCDay() + 6) % 7;
    const total = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    const active = selectedDay?.startsWith(month + '-') ? selectedDay : pool.keys().next().value;
    const weeks = [];
    for (let i = 0; i < Math.ceil((start + total) / 7) * 7; i += 1) {
      if (i % 7 === 0) weeks.push(node('tr'));
      const dayNumber = i - start + 1;
      const cell = node('td');
      weeks.at(-1).append(cell);
      if (dayNumber < 1 || dayNumber > total) {
        cell.className = 'month-outside';
        continue;
      }
      const day = month + '-' + String(dayNumber).padStart(2, '0');
      const items = pool.get(day) || [];
      const tile = button('', 'month-day');
      tile.dataset.day = day;
      tile.setAttribute('aria-pressed', String(active === day));
      tile.setAttribute('aria-label', day + '，' + items.length + ' 个投稿节点');
      if (today === day) tile.setAttribute('aria-current', 'date');
      tile.append(node('span', String(dayNumber), 'month-day-number'));
      if (items.length) {
        tile.append(node('span', String(items.length), 'month-day-count'));
        for (const item of items.slice(0, 2)) {
          tile.append(node('span', item.venue.name + ' · ' + item.event.label, 'month-day-event'));
        }
      }
      tile.addEventListener('click', () => onSelect(day));
      cell.append(tile);
    }
    byId('monthDays').replaceChildren(...weeks);
    const agenda = byId('dayAgenda');
    const items = pool.get(active) || [];
    agenda.replaceChildren(node('h3', active ? active + ' · 北京时间' : '本月投稿节点'));
    if (items.length) {
      const list = node('ul');
      for (const { record, venue, event } of items) {
        const line = node('li', '', 'agenda-row');
        const detail = node('div', '', 'agenda-info');
        detail.append(node('strong', venue.name + ' ' + record.edition + ' · ' + event.label),
          timeLabel(event), node('span', '官方时间 · ' + event.date));
        line.append(detail, link('查看投稿记录', calendarLink(record, venue), 'table-action'));
        list.append(line);
      }
      agenda.append(list);
    } else {
      agenda.append(node('p', active ? '当天暂无符合筛选条件的已核实节点。' : '本月暂无符合筛选条件的已核实节点。'));
    }
    const pendingBox = byId('monthPending');
    pendingBox.hidden = !pending.length;
    if (pending.length) {
      byId('monthPendingTitle').textContent = '待确认的会议（' + pending.length + '）';
      byId('monthPendingList').replaceChildren(...pending.map(({ record, venue }) => {
        const row = node('li');
        row.append(link(venue.name + ' · ' + (record.edition || '下一届'), calendarLink(record, venue), 'table-action'));
        return row;
      }));
    }
    return [...pool.values()].flat().length;
  }

  function initCalendar() {
    const form = byId('calendarFilters');
    if (!form) return;
    const results = byId('calendarResults');
    const count = byId('calendarCount');
    const monthView = byId('monthView');
    const viewControls = byId('calendarView');
    const share = form.querySelector('[data-share]');
    const params = new URLSearchParams(location.search);
    const controls = ['q', 'dir', 'lv', 'status'];
    for (const name of controls) {
      const control = form.elements.namedItem(name);
      const value = params.get(name) || '';
      if (control.tagName === 'INPUT' || [...control.options].some((option) => option.value === value)) {
        control.value = value;
      }
    }
    const onlySaved = form.elements.namedItem('saved');
    onlySaved.checked = params.get('saved') === '1';
    const saved = new Set(readList(savedKey));
    const statusLabels = { upcoming: '即将到来', past: '已截止', pending: '待确认' };
    const localView = matchMedia('(max-width: 650px)').matches ? 'list' : 'month';
    let view = ['list', 'month'].includes(params.get('view')) ? params.get('view') : localView;
    const requestedMonth = params.get('month') || '';
    let month = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(requestedMonth) ? requestedMonth : '';
    let monthPinned = Boolean(month);
    let selectedDay;
    let highlighted = params.get('record') || '';
    let saveNotice = '';
    viewControls.hidden = false;

    function card(record, venue, status, remaining, now, open) {
      const details = node('details', '', 'deadline-record');
      details.dataset.record = record.id;
      details.open = open;
      const summary = node('summary');
      const content = node('div', '', 'record-title');
      const title = node('strong', venue.name + ' · ' + (record.edition || '下一届'));
      content.append(title, node('span', record.track + ' · ' + venue.field, 'record-track'));
      const badges = node('div', '', 'record-badges');
      badges.append(gradeBadge(venue.grade), node('span', statusLabels[status], 'state state-' + status));
      summary.append(content, badges);
      details.append(summary);
      if (remaining.length) {
        const first = remaining[0];
        const hours = Math.ceil((Date.parse(first.time) - now) / 3600000);
        const distance = hours <= 24 ? '约 ' + hours + ' 小时' : '约 ' + Math.ceil(hours / 24) + ' 天';
        content.append(node('span', first.label + ' · ' + beijingTime.format(new Date(first.time)) + '（北京） · ' + distance, 'record-next'));
      }

      const body = node('div', '', 'record-body');
      if (record.events.length) {
        const list = node('ul', '', 'deadline-events');
        for (const event of record.events) {
          const eventRow = node('li');
          eventRow.append(node('strong', event.label), timeLabel(event), node('span', '官方时间 · ' + event.date));
          if (Date.parse(event.time) <= now) eventRow.classList.add('event-past');
          list.append(eventRow);
        }
        body.append(list);
      } else {
        body.append(node('p', '本站尚未核对到该届主会投稿日程。可先关注官方页面。'));
      }
      const actions = node('div', '', 'record-actions');
      actions.append(link('查看官方来源', record.source, 'table-action'));
      const favorite = button('', 'btn btn-ghost');
      favorite.dataset.favorite = venue.id;
      setFavoriteLabel(favorite, venue.id);
      favorite.addEventListener('click', () => {
        if (saved.has(venue.id)) saved.delete(venue.id);
        else saved.add(venue.id);
        const persisted = saveList(savedKey, saved);
        saveNotice = persisted ? ' · ' + (saved.has(venue.id) ? '已收藏 ' : '已取消收藏 ') + venue.name : ' · 当前浏览器无法保存收藏';
        if (onlySaved.checked && !saved.has(venue.id)) {
          render();
          onlySaved.focus();
        } else {
          for (const item of results.querySelectorAll('[data-favorite]')) setFavoriteLabel(item, item.dataset.favorite);
          count.textContent = count.dataset.total + saveNotice;
        }
      });
      actions.append(favorite);
      if (remaining.length) {
        const download = button('导出日历 .ics', 'btn btn-ghost');
        download.addEventListener('click', () => {
          const future = remaining.filter((event) => Date.parse(event.time) > Date.now());
          if (future.length) calendarFile(record, venue, future);
          else render();
        });
        actions.append(download);
      }
      body.append(actions, node('p', '来源核验日期 · ' + record.checked, 'source-note'));
      details.append(body);
      return details;
    }
    function setFavoriteLabel(control, venue) {
      const selected = saved.has(venue);
      control.textContent = selected ? '已收藏' : '收藏会议';
      control.setAttribute('aria-pressed', String(selected));
    }

    function render(writeURL = false) {
      const now = Date.now();
      const state = Object.fromEntries(controls.map((name) => [name, form.elements.namedItem(name).value.trim()]));
      state.saved = onlySaved.checked ? '1' : '';
      const open = new Set([...results.querySelectorAll('details[open]')].map((item) => item.dataset.record));
      const available = deadlines.flatMap((record) => {
        const venue = venues.get(record.venue);
        const remaining = record.events.filter((event) => Date.parse(event.time) > now);
        const status = remaining.length ? 'upcoming' : record.events.length ? 'past' : 'pending';
        if (state.status ? state.status !== 'all' && state.status !== status : status === 'past') return [];
        if ((state.saved && !saved.has(venue.id)) || (state.dir && state.dir !== venue.dir)
          || (state.lv && state.lv !== venue.grade)
          || !matches(meetingText(venue) + ' ' + record.track + ' ' + (record.edition || ''), state.q)) return [];
        return [{ record, venue, status, remaining }];
      });
      const order = { upcoming: 0, pending: 1, past: 2 };
      available.sort((a, b) => order[a.status] - order[b.status]
        || (a.status === 'upcoming' ? Date.parse(a.remaining[0].time) - Date.parse(b.remaining[0].time) : 0)
        || (a.status === 'past' ? Date.parse(b.record.events.at(-1).time) - Date.parse(a.record.events.at(-1).time) : 0)
        || a.venue.name.localeCompare(b.venue.name));
      const showMonth = view === 'month';
      for (const control of viewControls.querySelectorAll('[data-view]')) {
        const active = control.dataset.view === view;
        control.setAttribute('aria-pressed', String(active));
        control.classList.toggle('is-active', active);
      }
      results.hidden = showMonth;
      monthView.hidden = !showMonth;
      share.dataset.view = view;
      share.dataset.month = '';
      if (showMonth) {
        const included = new Set(available.map(({ record }) => record.id));
        const entries = scheduled.filter(({ record, time }) => included.has(record.id)
          && (time > now || ['all', 'past'].includes(state.status)));
        if (!month) {
          const anchor = state.status === 'past' ? entries.at(-1) : entries.find(({ time }) => time > now);
          month = anchor?.day.slice(0, 7) || beijingDate.format(now).slice(0, 7);
        }
        const pending = available.filter(({ status }) => status === 'pending');
        const total = renderMonth(month, entries, pending, selectedDay, (day) => {
          selectedDay = day;
          render();
          byId('monthDays').querySelector('[data-day="' + day + '"]').focus({ preventScroll: true });
        });
        share.dataset.month = month;
        byId('prevMonth').disabled = month === '1000-01';
        byId('nextMonth').disabled = month === '9999-12';
        count.textContent = '本月 ' + total + ' 个已核实节点' + (pending.length ? ' · ' + pending.length + ' 个届次待确认' : '');
        if (writeURL) updateURL({ ...state, view, month, record: '' });
        return;
      }
      if (writeURL) updateURL({ ...state, view, month: '', record: highlighted });
      count.dataset.total = '找到 ' + available.length + ' 条投稿记录';
      count.textContent = count.dataset.total + saveNotice;
      const groups = new Map();
      for (const { record, venue, status, remaining } of available) {
        const event = remaining[0] || record.events.at(-1);
        const date = event ? beijingDate.format(Date.parse(event.time)) : '';
        const label = date ? date + ' · ' + (status === 'past' ? '已截止' : '北京时间') : '日期待确认';
        if (!groups.has(label)) {
          const group = node('section', '', 'calendar-list-group');
          group.append(node('h3', label));
          groups.set(label, group);
        }
        groups.get(label).append(card(record, venue, status, remaining, now,
          open.has(record.id) || record.id === highlighted || (available.length === 1 && !!state.q)));
      }
      results.replaceChildren(...groups.values());
      if (!available.length) {
        results.append(node('p', state.saved ? '当前筛选下没有收藏记录。可清除筛选或返回日历收藏会议。'
          : '没有符合条件的投稿记录，可清除筛选或查看历史记录。', 'empty-state'));
      }
    }

    form.addEventListener('input', () => {
      saveNotice = '';
      highlighted = '';
      selectedDay = '';
      if (!monthPinned) month = '';
      render(true);
    });
    form.addEventListener('submit', (event) => event.preventDefault());
    form.addEventListener('reset', (event) => {
      event.preventDefault();
      for (const name of controls) form.elements.namedItem(name).value = '';
      onlySaved.checked = false;
      saveNotice = '';
      highlighted = '';
      selectedDay = '';
      month = '';
      monthPinned = false;
      render(true);
      form.elements.namedItem('q').focus();
    });
    viewControls.addEventListener('click', (event) => {
      const control = event.target.closest('[data-view]');
      if (!control || control.dataset.view === view) return;
      view = control.dataset.view;
      highlighted = '';
      render(true);
    });
    for (const [id, offset] of [['prevMonth', -1], ['currentMonth', 0], ['nextMonth', 1]]) {
      byId(id).addEventListener('click', () => {
        month = offset ? shiftMonth(month, offset) : beijingDate.format(Date.now()).slice(0, 7);
        monthPinned = true;
        selectedDay = '';
        render(true);
      });
    }
    render();
  }
  initCalendar();
})();
