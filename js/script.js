/* ==========================================================
   EventSchool - script.js
   Main file: starts the app, login screen, sidebar, router,
   top bar (search, dark mode, activity), dashboard + calendar.
   The other modules (events.js, people.js, planning.js,
   reports.js) add their pages to the Pages object.
   ========================================================== */


/* ---------- shared bits of html used on many pages ---------- */
const STATUS_CLASS = {
  'Planning': 'st-planning', 'Open for Registration': 'st-open', 'In Progress': 'st-live',
  'Completed': 'st-done', 'Cancelled': 'st-cancel'
};
const STATUS_ICON = {
  'Planning': 'fa-pencil', 'Open for Registration': 'fa-door-open', 'In Progress': 'fa-play',
  'Completed': 'fa-check', 'Cancelled': 'fa-ban'
};
function statusPill(s) {
  return `<span class="pill ${STATUS_CLASS[s] || ''}"><i class="fa-solid ${STATUS_ICON[s] || 'fa-circle'}"></i>${esc(s)}</span>`;
}
function catChip(c) {
  const info = categoryInfo(c);
  return `<span class="cat" style="--c:${info.color};--cs:${info.soft}"><i class="fa-solid ${info.icon}"></i>${esc(c)}</span>`;
}
// the little tear-off calendar block used on event cards
function dateBlock(str, end) {
  const d = parseDate(str);
  if (!d) return '';
  const e = end && end !== str ? parseDate(end) : null;
  return `<div class="dateblock"><span class="db-m">${MONTHS[d.getMonth()]}</span><span class="db-d">${d.getDate()}${e ? '<small>-' + e.getDate() + '</small>' : ''}</span><span class="db-w">${DAYS[d.getDay()]}</span></div>`;
}
function pageHead(title, sub, actions = '') {
  return `<div class="page-head"><div><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="head-actions">${actions}</div></div>`;
}
function emptyState(text, icon = 'fa-thumbtack') {
  return `<div class="empty"><i class="fa-solid ${icon}"></i><p>${text}</p></div>`;
}
function eventName(id) {
  const e = Store.get('events', id);
  return e ? e.title : 'Deleted event';
}
function userName(id) {
  const u = Store.get('users', id);
  return u ? u.name : '-';
}
// <option>s for an event picker
function eventOptions(selected = '', allLabel = '') {
  const list = Store.all('events').slice().sort((a, b) => b.date.localeCompare(a.date));
  return (allLabel ? `<option value="">${esc(allLabel)}</option>` : '') +
    list.map(e => `<option value="${esc(e.id)}" ${e.id === selected ? 'selected' : ''}>${esc(e.title)} (${fmtDate(e.date)})</option>`).join('');
}
function eventEnd(e) { return e.end_date || e.date; }
function eventArt(e) { return Art.picture(e.image, categoryInfo(e.category).art, e.id, e.title); }
function regsFor(id) { return Store.where('registrations', r => r.event_id === id); }
function seatsLeft(e) { return Math.max(0, (Number(e.max_participants) || 0) - regsFor(e.id).length); }

/* ---------- navigation ---------- */
const NAV = [
  { group: 'Overview', items: [
    { id: 'dashboard', label: 'Dashboard', icon: 'fa-house' },
    { id: 'calendar', label: 'Calendar', icon: 'fa-calendar-days' }] },
  { group: 'Events', items: [
    { id: 'events', label: 'All Events', icon: 'fa-list-ul' },
    { id: 'create-event', label: 'Create Event', icon: 'fa-calendar-plus', perm: 'manage-events' },
    { id: 'registrations', label: 'Registrations', icon: 'fa-clipboard-list' },
    { id: 'check-in', label: 'Check-in Desk', icon: 'fa-clipboard-check' }] },
  { group: 'Planning', items: [
    { id: 'schedule', label: 'Schedule', icon: 'fa-clock' },
    { id: 'resources', label: 'Resources', icon: 'fa-box-archive', perm: 'manage-resources' },
    { id: 'volunteers', label: 'Volunteers', icon: 'fa-people-group', perm: 'manage-volunteers' },
    { id: 'my-tasks', label: 'My Tasks', icon: 'fa-list-check', role: 'Volunteer' },
    { id: 'budget', label: 'Budget', icon: 'fa-indian-rupee-sign', perm: 'view-budget' }] },
  { group: 'Memories', items: [
    { id: 'gallery', label: 'Photo Gallery', icon: 'fa-images' },
    { id: 'feedback', label: 'Feedback', icon: 'fa-star' }] },
  { group: 'Office', items: [
    { id: 'reports', label: 'Reports', icon: 'fa-chart-column', perm: 'view-reports' },
    { id: 'emails', label: 'Email Notices', icon: 'fa-envelope', perm: 'send-email' },
    { id: 'users', label: 'Users & Roles', icon: 'fa-user-gear', perm: 'manage-users' }] }
];

function allowedNav(item) {
  if (item.perm && !Auth.can(item.perm)) return false;
  if (item.role && Auth.user().role !== item.role) return false;
  return true;
}

function renderNav(active) {
  $('#nav-links').innerHTML = NAV.map(g => {
    const items = g.items.filter(allowedNav);
    if (!items.length) return '';
    return `<div class="nav-group"><p>${g.group}</p><ul>${items.map(i => `
      <li><a href="#${i.id}" class="${i.id === active ? 'active' : ''}"><i class="fa-solid ${i.icon}"></i><span>${i.label}</span>${i.id === 'my-tasks' ? myTaskBadge() : ''}</a></li>`).join('')}</ul></div>`;
  }).join('');
}
function myTaskBadge() {
  const u = Auth.user();
  const open = Store.where('volunteers', v => v.email === u.email).flatMap(v => v.assigned_tasks).filter(t => !t.done).length;
  return open ? `<em class="nav-count">${open}</em>` : '';
}

/* ---------- router ----------
   Routes are plain hashes: #events, #event-e1, #edit-e1 ... */
const Router = {
  current: null,
  param: null,
  pending: false,

  parse() {
    const h = (location.hash || '#dashboard').slice(1);
    if (h.startsWith('event-')) return { page: 'event-detail', param: h.slice(6), nav: 'events' };
    if (h.startsWith('edit-')) return { page: 'create-event', param: h.slice(5), nav: 'events' };
    return { page: Pages[h] ? h : 'dashboard', param: null, nav: Pages[h] ? h : 'dashboard' };
  },

  go() {
    if (!Auth.user()) return;
    const { page, param, nav } = this.parse();
    const def = Pages[page];
    if (def.perm && !Auth.can(def.perm)) {
      toast('Your role cannot open that page', 'error');
      location.hash = '#dashboard';
      return;
    }
    const changed = this.current !== page || this.param !== param;
    this.current = page;
    this.param = param;
    $$('.page').forEach(s => { s.hidden = s.id !== page; });
    renderNav(nav);
    this.draw();
    if (changed) window.scrollTo(0, 0);
    closeSidebar();
  },

  // draws the current page again (after data changes) keeping focus
  draw() {
    const def = Pages[this.current];
    if (!def) return;
    const section = $('#' + this.current);
    const active = document.activeElement;
    const focusId = active && active.id && section.contains(active) ? active.id : null;
    const caret = focusId && 'selectionStart' in active ? active.selectionStart : null;
    $('#page-title').textContent = typeof def.title === 'function' ? def.title(this.param) : def.title;
    def.render(section, this.param);
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el) { el.focus(); try { if (caret !== null) el.setSelectionRange(caret, caret); } catch (e) {} }
    }
  },

  // called when data changes; waits if a modal or form is in use
  refresh() {
    if (!Auth.user() || !this.current) return;
    const def = Pages[this.current];
    if (!$('#modal').hidden || (def && def.keepWhileEditing && def.isDirty && def.isDirty())) {
      this.pending = true;
      return;
    }
    this.pending = false;
    this.draw();
    renderNav(this.parse().nav);
  }
};

/* ---------- dashboard ---------- */
Pages.dashboard = {
  title: 'Dashboard',
  render(el) {
    const u = Auth.user();
    const T = todayStr();
    const events = Store.all('events');
    const regs = Store.all('registrations');
    const active = events.filter(e => e.status !== 'Cancelled');
    const upcoming = active.filter(e => eventEnd(e) >= T && e.status !== 'Completed').sort((a, b) => a.date.localeCompare(b.date));
    const thisWeek = upcoming.filter(e => daysBetween(T, e.date) <= 7);
    const live = events.filter(e => e.status === 'In Progress');
    const checked = regs.filter(r => r.check_in_status === 'Checked In').length;
    const budget = Store.all('budget');
    const allocated = sum(active, e => e.budget);
    const spent = sum(budget.filter(b => b.type === 'Expense'), b => b.amount);
    const hour = new Date().getHours();
    const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

    const cats = Object.keys(CATEGORIES).map(c => ({
      label: c, color: categoryInfo(c).color,
      value: regs.filter(r => { const e = Store.get('events', r.event_id); return e && e.category === c; }).length
    })).sort((a, b) => b.value - a.value);

    const budgetRows = active.filter(e => e.status !== 'Completed').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5).map(e => {
      const sp = sum(budget.filter(b => b.event_id === e.id && b.type === 'Expense'), b => b.amount);
      return { label: e.title, value: sp, note: `${rupees(sp)} of ${rupees(e.budget)} used`, color: sp > e.budget ? 'var(--red)' : categoryInfo(e.category).color, max: e.budget };
    });

    const myTasks = u.role === 'Volunteer'
      ? Store.where('volunteers', v => v.email === u.email).flatMap(v => v.assigned_tasks.map(t => ({ ...t, vid: v.id, ev: v.event_id }))).filter(t => !t.done)
      : [];

    el.innerHTML = `
      <div class="hello">
        <div>
          <h1>${hello}, ${esc(u.name.split(' ')[0])}</h1>
          <p>${thisWeek.length ? `${thisWeek.length} event${thisWeek.length > 1 ? 's' : ''} coming up this week${live.length ? ` and <b>${live.length} running right now</b>` : ''}.` : 'No events in the next 7 days - a good time to plan the next one.'}</p>
        </div>
        <div class="hello-actions">
          ${Auth.can('manage-events') ? '<a class="btn primary" href="#create-event"><i class="fa-solid fa-plus"></i> New event</a>' : ''}
          <a class="btn ghost" href="#check-in"><i class="fa-solid fa-clipboard-check"></i> Check-in desk</a>
        </div>
      </div>

      <div class="reportcard">
        <div><span>Upcoming events</span><b>${upcoming.length}</b><small>${live.length} in progress</small></div>
        <div><span>Registrations</span><b>${regs.length}</b><small>across ${events.length} events</small></div>
        <div><span>Checked in</span><b>${checked}</b><small>${pct(checked, regs.length)}% attendance</small></div>
        ${Auth.can('view-budget')
          ? `<div><span>Budget used</span><b>${rupees(spent)}</b><small>of ${rupees(allocated)} planned</small></div>`
          : `<div><span>Volunteers</span><b>${Store.all('volunteers').length}</b><small>helping out</small></div>`}
      </div>

      <div class="dash-grid">
        <div class="card cal-card">
          <div class="card-head"><h3>${MONTHS_FULL[new Date().getMonth()]} at a glance</h3><a href="#calendar" class="link">Full calendar <i class="fa-solid fa-arrow-right"></i></a></div>
          ${Calendar.month(new Date().getFullYear(), new Date().getMonth(), { mini: true })}
        </div>
        <div class="board">
          <div class="board-head"><h3>Notice board</h3><span>next up</span></div>
          <div class="notes">
            ${upcoming.slice(0, 4).map((e, i) => `
              <a class="note n${i}" href="#event-${esc(e.id)}">
                <span class="pin"></span>
                <span class="note-date">${fmtDay(e.date)}${e.end_date ? ' - ' + fmtDay(e.end_date) : ''}</span>
                <strong>${esc(e.title)}</strong>
                <span class="note-meta"><i class="fa-solid fa-location-dot"></i> ${esc(e.venue)}</span>
                <span class="note-meta"><i class="fa-regular fa-clock"></i> ${fmtTime(e.start_time)} - ${fmtTime(e.end_time)}</span>
                <span class="note-foot">${statusPill(e.status)}<em>${regsFor(e.id).length}/${e.max_participants}</em></span>
              </a>`).join('') || '<p class="board-empty">Nothing pinned yet.</p>'}
          </div>
        </div>
      </div>

      <div class="dash-grid three">
        ${myTasks.length || u.role === 'Volunteer' ? `
        <div class="card">
          <div class="card-head"><h3>My open tasks</h3><a href="#my-tasks" class="link">All tasks</a></div>
          ${myTasks.length ? `<ul class="task-list">${myTasks.slice(0, 6).map(t => `
            <li><label><input type="checkbox" data-task="${esc(t.vid)}|${esc(t.id)}"> <span>${esc(t.text)}</span></label><small>${esc(eventName(t.ev))}</small></li>`).join('')}</ul>` : emptyState('All your tasks are done. Nice!', 'fa-face-smile')}
        </div>` : ''}
        <div class="card">
          <div class="card-head"><h3>Registrations by category</h3></div>
          ${Charts.bars(cats)}
        </div>
        ${Auth.can('view-budget') ? `
        <div class="card">
          <div class="card-head"><h3>Budget check</h3><a href="#budget" class="link">Budget</a></div>
          <div class="hbars">${budgetRows.map(r => `
            <div class="hbar"><div class="hbar-label"><span>${esc(r.label)}</span><b>${pct(r.value, r.max)}%</b></div>
            <div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(2, pct(r.value, r.max))}%;background:${r.color}"></div></div>
            <div class="hbar-note">${esc(r.note)}</div></div>`).join('')}</div>
        </div>` : ''}
        <div class="card">
          <div class="card-head"><h3>Staffroom log</h3><span class="live-tag"><i class="dot"></i> live</span></div>
          ${activityList(7)}
        </div>
      </div>`;

    $$('[data-task]', el).forEach(cb => cb.addEventListener('change', () => {
      const [vid, tid] = cb.dataset.task.split('|');
      People.toggleTask(vid, tid, cb.checked);
    }));
  }
};

function activityList(n = 8) {
  const list = Store.all('activity').slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, n);
  if (!list.length) return emptyState('Nothing has happened yet today.', 'fa-mug-hot');
  return `<ul class="log">${list.map(a => `<li><i class="fa-solid ${esc(a.icon || 'fa-circle-info')}"></i><div><p>${esc(a.text)}</p><small>${timeAgo(a.at)}</small></div></li>`).join('')}</ul>`;
}

/* ---------- calendar ---------- */
const Calendar = {
  year: new Date().getFullYear(),
  mon: new Date().getMonth(),
  selected: todayStr(),

  eventsOn(dateStr) {
    return Store.all('events').filter(e => dateStr >= e.date && dateStr <= eventEnd(e)).sort((a, b) => a.start_time.localeCompare(b.start_time));
  },

  month(y, m, { mini = false } = {}) {
    const first = new Date(y, m, 1);
    const start = new Date(y, m, 1 - first.getDay());
    const T = todayStr();
    let cells = '';
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const ds = toDateStr(d);
      const evs = this.eventsOn(ds);
      const other = d.getMonth() !== m;
      if (i === 35 && other) break; // skip a 6th row when not needed
      cells += `<div class="cal-cell ${other ? 'other' : ''} ${ds === T ? 'today' : ''} ${!mini && ds === this.selected ? 'sel' : ''}" data-day="${ds}" ${mini ? '' : 'tabindex="0" role="button"'}>
        <span class="cal-num">${d.getDate()}</span>
        ${mini
          ? `<span class="cal-dots">${evs.slice(0, 3).map(e => `<i style="background:${categoryInfo(e.category).color}" title="${esc(e.title)}"></i>`).join('')}</span>${evs[0] ? `<a class="cal-mini-ev ${e0cls(evs[0])}" href="#event-${esc(evs[0].id)}" style="--c:${categoryInfo(evs[0].category).color}">${esc(evs[0].title)}</a>` : ''}`
          : evs.slice(0, 3).map(e => `<a class="cal-ev ${e0cls(e)}" href="#event-${esc(e.id)}" style="--c:${categoryInfo(e.category).color}">${esc(e.title)}</a>`).join('') + (evs.length > 3 ? `<span class="cal-more">+${evs.length - 3} more</span>` : '')}
      </div>`;
    }
    return `<div class="cal ${mini ? 'mini' : ''}"><div class="cal-head">${DAYS.map(d => `<span>${d}</span>`).join('')}</div><div class="cal-grid">${cells}</div></div>`;
  }
};
function e0cls(e) { return e.status === 'Cancelled' ? 'cancelled' : ''; }

Pages.calendar = {
  title: 'Event Calendar',
  render(el) {
    const C = Calendar;
    const dayEvents = C.eventsOn(C.selected);
    el.innerHTML = `
      ${pageHead('Event calendar', 'Click a day to see what is happening. Colours follow the event category.',
        Auth.can('manage-events') ? `<a class="btn primary" href="#create-event"><i class="fa-solid fa-plus"></i> New event</a>` : '')}
      <div class="cal-layout">
        <div class="card">
          <div class="cal-toolbar">
            <button class="icon-btn" id="cal-prev" aria-label="Previous month"><i class="fa-solid fa-chevron-left"></i></button>
            <h3>${MONTHS_FULL[C.mon]} ${C.year}</h3>
            <button class="icon-btn" id="cal-next" aria-label="Next month"><i class="fa-solid fa-chevron-right"></i></button>
            <button class="btn ghost sm" id="cal-today">Today</button>
          </div>
          ${C.month(C.year, C.mon)}
          <div class="cat-legend">${Object.keys(CATEGORIES).map(c => `<span><i style="background:${CATEGORIES[c].color}"></i>${esc(c)}</span>`).join('')}</div>
        </div>
        <div class="card day-card">
          <div class="card-head"><h3>${fmtDay(C.selected)}</h3></div>
          ${dayEvents.length ? dayEvents.map(e => `
            <a class="day-ev" href="#event-${esc(e.id)}" style="--c:${categoryInfo(e.category).color}">
              <b>${esc(e.title)}</b>
              <span>${fmtTime(e.start_time)} - ${fmtTime(e.end_time)} &middot; ${esc(e.venue)}</span>
              ${statusPill(e.status)}
            </a>`).join('') : emptyState('No events on this day.', 'fa-calendar')}
          ${Auth.can('manage-events') ? `<a class="btn ghost block" href="#create-event" data-date="${C.selected}" id="cal-add"><i class="fa-solid fa-plus"></i> Add event on this day</a>` : ''}
        </div>
      </div>`;

    const move = n => {
      const d = new Date(C.year, C.mon + n, 1);
      C.year = d.getFullYear(); C.mon = d.getMonth();
      Router.draw();
    };
    $('#cal-prev', el).onclick = () => move(-1);
    $('#cal-next', el).onclick = () => move(1);
    $('#cal-today', el).onclick = () => { const d = new Date(); C.year = d.getFullYear(); C.mon = d.getMonth(); C.selected = todayStr(); Router.draw(); };
    $$('.cal-cell', el).forEach(cell => {
      const pickDay = e => { if (e.target.closest('a')) return; C.selected = cell.dataset.day; Router.draw(); };
      cell.addEventListener('click', pickDay);
      cell.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickDay(e); } });
    });
    const add = $('#cal-add', el);
    if (add) add.addEventListener('click', () => { EventsPage.presetDate = C.selected; });
  }
};

/* ---------- top bar ---------- */
function setupTopBar() {
  // dark mode
  const applyTheme = () => {
    const dark = document.documentElement.dataset.mode === 'dark';
    $('#theme-btn').innerHTML = `<i class="fa-solid ${dark ? 'fa-sun' : 'fa-moon'}"></i>`;
  };
  $('#theme-btn').onclick = () => {
    const dark = document.documentElement.dataset.mode !== 'dark';
    document.documentElement.dataset.mode = dark ? 'dark' : 'light';
    LS.setItem('eventschool.theme', dark ? 'dark' : 'light');
    applyTheme();
  };
  applyTheme();

  // user dropdown
  $('#avatar-btn').onclick = e => { e.stopPropagation(); $('#user-dropdown').hidden = !$('#user-dropdown').hidden; $('#activity-pop').hidden = true; };
  $('#logout-btn').onclick = () => { Auth.logout(); showLogin(); toast('Signed out. See you soon!'); };

  // activity popover
  $('#bell-btn').onclick = e => {
    e.stopPropagation();
    const pop = $('#activity-pop');
    pop.hidden = !pop.hidden;
    $('#user-dropdown').hidden = true;
    if (!pop.hidden) {
      pop.innerHTML = `<div class="card-head"><h3>Latest activity</h3></div>${activityList(10)}`;
      $('#bell-dot').hidden = true;
    }
  };
  document.addEventListener('click', e => {
    if (!e.target.closest('.user-menu')) $('#user-dropdown').hidden = true;
    if (!e.target.closest('#activity-pop') && !e.target.closest('#bell-btn')) $('#activity-pop').hidden = true;
    if (!e.target.closest('.top-search')) $('#search-results').hidden = true;
  });

  // global search
  const input = $('#global-search');
  const box = $('#search-results');
  input.addEventListener('input', debounce(() => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { box.hidden = true; return; }
    const evs = Store.all('events').filter(e => (e.title + ' ' + e.venue + ' ' + e.category).toLowerCase().includes(q)).slice(0, 5);
    const regs = Store.all('registrations').filter(r => (r.participant_name + ' ' + r.code).toLowerCase().includes(q)).slice(0, 5);
    const vols = Auth.can('manage-volunteers') ? Store.all('volunteers').filter(v => v.name.toLowerCase().includes(q)).slice(0, 3) : [];
    box.innerHTML = (evs.length + regs.length + vols.length) ? `
      ${evs.length ? `<p>Events</p>${evs.map(e => `<a href="#event-${esc(e.id)}"><i class="fa-solid ${categoryInfo(e.category).icon}"></i><span>${esc(e.title)}<small>${fmtDate(e.date)}</small></span></a>`).join('')}` : ''}
      ${regs.length ? `<p>Participants</p>${regs.map(r => `<a href="#event-${esc(r.event_id)}" data-tab="registrations"><i class="fa-solid fa-user"></i><span>${esc(r.participant_name)}<small>${esc(r.code)} &middot; ${esc(eventName(r.event_id))}</small></span></a>`).join('')}` : ''}
      ${vols.length ? `<p>Volunteers</p>${vols.map(v => `<a href="#volunteers"><i class="fa-solid fa-hand"></i><span>${esc(v.name)}<small>${esc(v.role)}</small></span></a>`).join('')}` : ''}`
      : '<span class="no-res">No matches</span>';
    box.hidden = false;
  }, 150));
  box.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.dataset.tab) EventsPage.detailTab = a.dataset.tab;
    box.hidden = true;
    input.value = '';
  });
  input.addEventListener('keydown', e => { if (e.key === 'Escape') { box.hidden = true; input.blur(); } });

  // mobile menu
  $('#menu-btn').onclick = () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('show'); };
  $('#scrim').onclick = closeSidebar;

  const d = new Date();
  $('#today-chip').textContent = `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#scrim').classList.remove('show');
}

function fillUserBits() {
  const u = Auth.user();
  if (!u) return;
  $('#top-avatar').textContent = initials(u.name);
  $('#top-name').textContent = u.name;
  $('#top-role').textContent = u.role;
  const s = Store.settings();
  $('#side-school').textContent = s.schoolName;
  $('#login-school').textContent = s.schoolName;
}

/* ---------- login screen ---------- */
function showLogin() {
  $('#app').hidden = true;
  $('#login-screen').hidden = false;
  const s = Store.settings();
  $('#login-school').textContent = s.schoolName;
  const T = todayStr();
  const next = Store.all('events').filter(e => eventEnd(e) >= T && e.status !== 'Cancelled' && e.status !== 'Completed')
    .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  $('#login-notes').innerHTML = next.map((e, i) => `
    <div class="lnote l${i}"><span class="pin"></span><small>${fmtDay(e.date)}</small><b>${esc(e.title)}</b><span>${esc(e.venue)}</span></div>`).join('');
}

function showApp() {
  $('#login-screen').hidden = true;
  $('#app').hidden = false;
  fillUserBits();
  if (!location.hash || location.hash === '#') location.hash = '#dashboard';
  Router.current = null;
  Router.go();
}

function setupLogin() {
  $$('[data-auth-tab]').forEach(btn => btn.addEventListener('click', () => {
    $$('[data-auth-tab]').forEach(b => b.classList.toggle('active', b === btn));
    $('#signin-form').hidden = btn.dataset.authTab !== 'signin';
    $('#signup-form').hidden = btn.dataset.authTab !== 'signup';
  }));
  $$('[data-demo]').forEach(chip => chip.addEventListener('click', () => {
    const [email, pw] = chip.dataset.demo.split('|');
    $$('[data-auth-tab]')[0].click();
    $('#signin-form').email.value = email;
    $('#signin-form').password.value = pw;
    $('#signin-form').querySelector('button[type=submit]').focus();
  }));
  $('.pw-eye').addEventListener('click', () => {
    const inp = $('#signin-form').password;
    inp.type = inp.type === 'password' ? 'text' : 'password';
    $('.pw-eye').innerHTML = `<i class="fa-regular ${inp.type === 'password' ? 'fa-eye' : 'fa-eye-slash'}"></i>`;
  });
  $('#signin-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = formData(e.target);
    $('#signin-error').textContent = '';
    try {
      const u = await Auth.login(f.email, f.password);
      toast(`Welcome back, ${u.name.split(' ')[0]}!`);
      e.target.reset();
      showApp();
    } catch (err) { $('#signin-error').textContent = err.message; }
  });
  $('#signup-form').addEventListener('submit', async e => {
    e.preventDefault();
    $('#signup-error').textContent = '';
    try {
      const u = await Auth.register(formData(e.target));
      toast(`Account created. Hi ${u.name.split(' ')[0]}!`);
      e.target.reset();
      showApp();
    } catch (err) { $('#signup-error').textContent = err.message; }
  });
}

/* ---------- live updates ----------
   When data changes in another tab / another device we redraw
   the page and pop a small toast from the activity log. */
let seenActivity = new Set();
function watchLive() {
  seenActivity = new Set(Store.all('activity').map(a => a.id));
  Store.onChange((coll, source) => {
    if (coll === 'settings' || coll === 'users') fillUserBits();
    if (coll === 'activity') {
      const me = Auth.user();
      const fresh = Store.all('activity').filter(a => !seenActivity.has(a.id));
      fresh.forEach(a => seenActivity.add(a.id));
      if (source === 'remote' && me) {
        fresh.filter(a => a.user_id !== me.id).slice(-2).forEach(a => toast(a.text, 'live'));
        if (fresh.some(a => a.user_id !== me.id)) $('#bell-dot').hidden = false;
      }
    }
    if (!$('#login-screen').hidden) { showLogin(); return; }
    clearTimeout(watchLive.t);
    watchLive.t = setTimeout(() => Router.refresh(), source === 'remote' ? 120 : 0);
  });
  document.addEventListener('modalclosed', () => { if (Router.pending) Router.refresh(); });
}

function setSyncBadge(mode) {
  const b = $('#sync-badge');
  b.classList.toggle('cloud', mode === 'cloud');
  b.querySelector('span').textContent = mode === 'cloud' ? 'Live - synced online' : 'Saved in this browser';
}

/* ---------- start ---------- */
async function start() {
  ['#login-crest', '#side-crest', '#load-crest'].forEach(s => { $(s).innerHTML = Art.crest(s === '#load-crest' ? 56 : 40); });
  const mode = await Store.init();
  setSyncBadge(mode);
  setupLogin();
  setupTopBar();
  watchLive();
  window.addEventListener('hashchange', () => Router.go());
  $('#loading').remove();
  if (Auth.restore()) showApp(); else showLogin();
}
start();
