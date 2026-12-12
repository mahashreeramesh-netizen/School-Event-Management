/* ==========================================================
   EventSchool - events.js
   Event listing (search + filters), create / edit form and
   the event detail page with tabs.
   ========================================================== */

const EventsPage = {
  filters: { q: '', cat: '', status: '', when: 'upcoming', view: 'cards' },
  detailTab: 'overview',
  presetDate: '',
  formDirty: false,

  filtered() {
    const f = this.filters;
    const T = todayStr();
    const q = f.q.toLowerCase();
    let list = Store.all('events').filter(e =>
      (!q || (e.title + ' ' + e.venue + ' ' + e.description).toLowerCase().includes(q)) &&
      (!f.cat || e.category === f.cat) &&
      (!f.status || e.status === f.status) &&
      (f.when === 'all' || (f.when === 'upcoming' ? eventEnd(e) >= T : eventEnd(e) < T)));
    list.sort((a, b) => f.when === 'past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
    return list;
  },

  exportCSV(list) {
    const csv = toCSV(list, [
      { label: 'Title', value: 'title' }, { label: 'Category', value: 'category' },
      { label: 'Date', value: 'date' }, { label: 'End date', value: 'end_date' },
      { label: 'Time', value: e => `${fmtTime(e.start_time)} - ${fmtTime(e.end_time)}` },
      { label: 'Venue', value: 'venue' }, { label: 'Status', value: 'status' },
      { label: 'Max participants', value: 'max_participants' },
      { label: 'Registered', value: e => regsFor(e.id).length }, { label: 'Budget (INR)', value: 'budget' }
    ]);
    downloadFile('eventschool-events.csv', csv);
  },

  // deletes an event and everything linked to it
  async deleteEvent(id) {
    const e = Store.get('events', id);
    if (!e) return;
    const ok = await askConfirm(`Delete "${e.title}"? Its registrations, schedule, volunteers, resources, budget entries, photos and feedback will also be removed.`);
    if (!ok) return;
    ['registrations', 'schedules', 'resources', 'volunteers', 'budget', 'gallery', 'feedback'].forEach(c =>
      Store.where(c, x => x.event_id === id).forEach(x => Store.remove(c, x.id)));
    Store.remove('events', id);
    Store.log(`${Auth.user().name} deleted the event ${e.title}`, 'fa-trash');
    toast('Event deleted');
    location.hash = '#events';
  },

  setStatus(id, status) {
    const e = Store.get('events', id);
    if (!e || e.status === status) return;
    Store.put('events', { ...e, status });
    Store.log(`${Auth.user().name} changed ${e.title} to "${status}"`, STATUS_ICON[status] || 'fa-flag');
    if (status === 'Cancelled' || status === 'Open for Registration') {
      Reports.autoNotice(e, status === 'Cancelled'
        ? { subject: `${e.title} has been cancelled`, body: `Sorry, ${e.title} planned for ${fmtDate(e.date)} is cancelled. We will share a new date soon.` }
        : { subject: `Registrations open: ${e.title}`, body: `Registrations are now open for ${e.title} on ${fmtDate(e.date)} at ${e.venue}. Seats: ${e.max_participants}.` });
    }
    toast(`Status changed to ${status}`);
  },

  // other events at the same venue that overlap in date + time
  clashes(data, ignoreId) {
    const start = timeToMin(data.start_time), end = timeToMin(data.end_time);
    const dEnd = data.end_date || data.date;
    return Store.all('events').filter(e => e.id !== ignoreId && e.status !== 'Cancelled' &&
      e.venue.trim().toLowerCase() === data.venue.trim().toLowerCase() &&
      e.date <= dEnd && eventEnd(e) >= data.date &&
      timeToMin(e.start_time) < end && timeToMin(e.end_time) > start);
  }
};

/* ---------- event listing ---------- */
Pages.events = {
  title: 'All Events',
  render(el) {
    const f = EventsPage.filters;
    const list = EventsPage.filtered();
    const canEdit = Auth.can('manage-events');

    el.innerHTML = `
      ${pageHead('Events', `${Store.all('events').length} events this academic year`,
        `<button class="btn ghost" id="ev-export"><i class="fa-solid fa-file-csv"></i> Export CSV</button>
         ${canEdit ? '<a class="btn primary" href="#create-event"><i class="fa-solid fa-plus"></i> Create event</a>' : ''}`)}
      <div class="filters card">
        <div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="ev-q" type="search" placeholder="Search by title, venue..." value="${esc(f.q)}"></div>
        <select id="ev-cat" aria-label="Category"><option value="">All categories</option>${Object.keys(CATEGORIES).map(c => `<option ${c === f.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <select id="ev-status" aria-label="Status"><option value="">Any status</option>${STATUSES.map(s => `<option ${s === f.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <div class="seg" role="group" aria-label="Date">
          ${['upcoming', 'past', 'all'].map(w => `<button data-when="${w}" class="${f.when === w ? 'on' : ''}">${w[0].toUpperCase() + w.slice(1)}</button>`).join('')}
        </div>
        <div class="seg" role="group" aria-label="View">
          <button data-view="cards" class="${f.view === 'cards' ? 'on' : ''}" aria-label="Card view"><i class="fa-solid fa-grip"></i></button>
          <button data-view="table" class="${f.view === 'table' ? 'on' : ''}" aria-label="Table view"><i class="fa-solid fa-table-list"></i></button>
        </div>
      </div>
      <p class="result-count">${list.length} event${list.length === 1 ? '' : 's'} found</p>
      ${!list.length ? emptyState('No events match these filters. Try "All" dates or clear the search.', 'fa-calendar-xmark') :
        f.view === 'cards' ? `<div class="ev-grid">${list.map(eventCard).join('')}</div>` : eventTable(list)}`;

    $('#ev-q', el).addEventListener('input', debounce(e => { f.q = e.target.value; Router.draw(); }, 250));
    $('#ev-cat', el).onchange = e => { f.cat = e.target.value; Router.draw(); };
    $('#ev-status', el).onchange = e => { f.status = e.target.value; Router.draw(); };
    $$('[data-when]', el).forEach(b => b.onclick = () => { f.when = b.dataset.when; Router.draw(); });
    $$('[data-view]', el).forEach(b => b.onclick = () => { f.view = b.dataset.view; Router.draw(); });
    $('#ev-export', el).onclick = () => EventsPage.exportCSV(list);
    $$('[data-register]', el).forEach(b => b.onclick = () => People.openRegister(b.dataset.register));
  }
};

function eventCard(e) {
  const n = regsFor(e.id).length;
  const full = n >= e.max_participants;
  const canReg = e.status === 'Open for Registration' && Auth.can('register');
  return `<article class="ev-card" style="--c:${categoryInfo(e.category).color}">
    <a class="ev-art" href="#event-${esc(e.id)}" tabindex="-1" aria-hidden="true">${eventArt(e)}</a>
    <div class="ev-body">
      ${dateBlock(e.date, e.end_date)}
      <div class="ev-main">
        <div class="ev-tags">${catChip(e.category)}${statusPill(e.status)}</div>
        <h3><a href="#event-${esc(e.id)}">${esc(e.title)}</a></h3>
        <p class="ev-meta"><i class="fa-regular fa-clock"></i> ${fmtTime(e.start_time)} - ${fmtTime(e.end_time)}</p>
        <p class="ev-meta"><i class="fa-solid fa-location-dot"></i> ${esc(e.venue)}</p>
      </div>
    </div>
    <div class="ev-foot">
      <div class="seats"><div class="seat-bar"><i style="width:${pct(n, e.max_participants)}%"></i></div><span>${n} / ${e.max_participants} seats${full ? ' &middot; <b>Full</b>' : ''}</span></div>
      ${canReg && !full ? `<button class="btn sm primary" data-register="${esc(e.id)}">Register</button>` : `<a class="btn sm ghost" href="#event-${esc(e.id)}">View</a>`}
    </div>
  </article>`;
}

function eventTable(list) {
  return `<div class="card table-card"><table class="table stack">
    <thead><tr><th>Event</th><th>Date</th><th>Venue</th><th>Category</th><th>Status</th><th>Seats</th></tr></thead>
    <tbody>${list.map(e => `<tr>
      <td><a class="strong-link" href="#event-${esc(e.id)}">${esc(e.title)}</a></td>
      <td>${fmtDate(e.date)}${e.end_date ? ' - ' + fmtDate(e.end_date) : ''}<br><small class="muted">${fmtTime(e.start_time)} - ${fmtTime(e.end_time)}</small></td>
      <td>${esc(e.venue)}</td><td>${catChip(e.category)}</td><td>${statusPill(e.status)}</td>
      <td>${regsFor(e.id).length}/${e.max_participants}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- create / edit ---------- */
Pages['create-event'] = {
  title: id => (id ? 'Edit Event' : 'Create Event'),
  perm: 'manage-events',
  keepWhileEditing: true,
  isDirty: () => EventsPage.formDirty,

  render(el, id) {
    const editing = id ? Store.get('events', id) : null;
    if (id && !editing) { el.innerHTML = emptyState('That event does not exist any more.', 'fa-ghost'); return; }
    const e = editing || { title: '', description: '', category: 'Academic', date: EventsPage.presetDate || addDays(todayStr(), 7), end_date: '', start_time: '09:00', end_time: '13:00', venue: '', status: 'Planning', max_participants: 100, budget: 10000, image: '' };
    EventsPage.presetDate = '';
    EventsPage.formDirty = false;
    const venues = [...new Set(Store.all('events').map(x => x.venue))].sort();
    let cover = e.image || '';

    el.innerHTML = `
      ${pageHead(editing ? 'Edit event' : 'Create a new event', editing ? esc(editing.title) : 'Fill in the details - you can add the schedule, volunteers and budget after saving.')}
      <form id="ev-form" class="card form-card" novalidate>
        <div class="form-grid">
          <label class="span2">Event title *<input name="title" required maxlength="80" value="${esc(e.title)}" placeholder="e.g. Annual Science Fair 2026"></label>
          <label class="span2">Description *<textarea name="description" rows="4" required placeholder="What is happening, who should come, anything to bring...">${esc(e.description)}</textarea></label>
          <label>Category *<select name="category">${Object.keys(CATEGORIES).map(c => `<option ${c === e.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
          <label>Status<select name="status">${STATUSES.map(s => `<option ${s === e.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
          <label>Date *<input type="date" name="date" required value="${esc(e.date)}"></label>
          <label>End date <small>(only for multi-day events)</small><input type="date" name="end_date" value="${esc(e.end_date)}"></label>
          <label>Start time *<input type="time" name="start_time" required value="${esc(e.start_time)}"></label>
          <label>End time *<input type="time" name="end_time" required value="${esc(e.end_time)}"></label>
          <label>Venue *<input name="venue" list="venue-list" required value="${esc(e.venue)}" placeholder="e.g. School Auditorium"><datalist id="venue-list">${venues.map(v => `<option value="${esc(v)}">`).join('')}</datalist></label>
          <label>Max participants *<input type="number" name="max_participants" min="1" max="5000" required value="${esc(e.max_participants)}"></label>
          <label>Planned budget (₹)<input type="number" name="budget" min="0" step="500" value="${esc(e.budget)}"></label>
          <div class="cover-field">
            <span class="label">Cover picture <small>(optional)</small></span>
            <div class="cover-preview" id="cover-preview"></div>
            <div class="row gap">
              <label class="btn ghost sm file-btn"><i class="fa-solid fa-upload"></i> Upload<input type="file" accept="image/*" id="cover-file" hidden></label>
              <button type="button" class="btn ghost sm" id="cover-clear">Use category picture</button>
            </div>
          </div>
        </div>
        <div class="warn" id="clash-warn" hidden></div>
        <p class="form-error" id="ev-error" role="alert"></p>
        <div class="form-actions">
          <a class="btn ghost" href="${editing ? '#event-' + esc(editing.id) : '#events'}">Cancel</a>
          <button class="btn primary" type="submit"><i class="fa-solid fa-floppy-disk"></i> ${editing ? 'Save changes' : 'Create event'}</button>
        </div>
      </form>`;

    const form = $('#ev-form', el);
    const preview = () => {
      const cat = form.category.value;
      $('#cover-preview', el).innerHTML = Art.picture(cover, categoryInfo(cat).art, editing ? editing.id : 'new', 'Cover');
    };
    preview();
    form.addEventListener('input', () => { EventsPage.formDirty = true; });
    form.category.addEventListener('change', preview);
    $('#cover-file', el).addEventListener('change', async ev => {
      try { cover = await shrinkImage(ev.target.files[0], 1000); preview(); EventsPage.formDirty = true; }
      catch (err) { toast(err.message, 'error'); }
    });
    $('#cover-clear', el).onclick = () => { cover = ''; preview(); };

    let clashAccepted = false;
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      const d = formData(form);
      const err = $('#ev-error', el);
      err.textContent = '';
      if (!d.title || !d.description || !d.venue || !d.date || !d.start_time || !d.end_time) { err.textContent = 'Please fill all the fields marked with *'; return; }
      if (d.end_date && d.end_date < d.date) { err.textContent = 'End date cannot be before the start date.'; return; }
      if (d.end_date === d.date) d.end_date = '';
      if (timeToMin(d.end_time) <= timeToMin(d.start_time)) { err.textContent = 'End time has to be after the start time.'; return; }
      const max = parseInt(d.max_participants, 10);
      if (!max || max < 1) { err.textContent = 'Max participants should be at least 1.'; return; }
      if (editing && max < regsFor(editing.id).length) { err.textContent = `There are already ${regsFor(editing.id).length} registrations, so max participants cannot be lower than that.`; return; }
      if (!editing && d.date < todayStr() && d.status !== 'Completed') { err.textContent = 'The date is in the past. Pick a future date or mark the event Completed.'; return; }

      const clash = EventsPage.clashes(d, editing && editing.id);
      if (clash.length && !clashAccepted) {
        const w = $('#clash-warn', el);
        w.hidden = false;
        w.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> <span><b>${esc(d.venue)}</b> is already booked for <b>${esc(clash[0].title)}</b> (${fmtDate(clash[0].date)}, ${fmtTime(clash[0].start_time)} - ${fmtTime(clash[0].end_time)}). Press save again if you still want to go ahead.</span>`;
        clashAccepted = true;
        return;
      }

      const item = {
        ...(editing || { id: newId('e'), created_at: new Date().toISOString(), organizer_id: Auth.user().id }),
        title: d.title, description: d.description, category: d.category, status: d.status,
        date: d.date, end_date: d.end_date || '', start_time: d.start_time, end_time: d.end_time,
        venue: d.venue, max_participants: max, budget: Math.max(0, Number(d.budget) || 0), image: cover
      };
      EventsPage.formDirty = false;
      Store.put('events', item);
      Store.log(`${Auth.user().name} ${editing ? 'updated' : 'created'} ${item.title}`, editing ? 'fa-pen' : 'fa-calendar-plus');
      if (!editing && item.status === 'Open for Registration') {
        Reports.autoNotice(item, { subject: `New event: ${item.title}`, body: `${item.title} on ${fmtDate(item.date)} at ${item.venue}. Registrations are open - ${item.max_participants} seats.` });
      }
      toast(editing ? 'Changes saved' : 'Event created!');
      location.hash = '#event-' + item.id;
    });
  }
};

/* ---------- event detail ---------- */
const DETAIL_TABS = [
  { id: 'overview', label: 'Overview', icon: 'fa-circle-info' },
  { id: 'schedule', label: 'Schedule', icon: 'fa-clock' },
  { id: 'registrations', label: 'Registrations', icon: 'fa-clipboard-list' },
  { id: 'volunteers', label: 'Volunteers', icon: 'fa-people-group', perm: 'manage-volunteers' },
  { id: 'resources', label: 'Resources', icon: 'fa-box-archive', perm: 'manage-resources' },
  { id: 'budget', label: 'Budget', icon: 'fa-indian-rupee-sign', perm: 'view-budget' },
  { id: 'photos', label: 'Photos', icon: 'fa-images' },
  { id: 'feedback', label: 'Feedback', icon: 'fa-star' }
];

Pages['event-detail'] = {
  title: id => { const e = Store.get('events', id); return e ? e.title : 'Event'; },
  render(el, id) {
    const e = Store.get('events', id);
    if (!e) { el.innerHTML = emptyState('This event was deleted or never existed. <a href="#events">Back to events</a>', 'fa-ghost'); return; }
    const tabs = DETAIL_TABS.filter(t => !t.perm || Auth.can(t.perm));
    if (!tabs.find(t => t.id === EventsPage.detailTab)) EventsPage.detailTab = 'overview';
    const tab = EventsPage.detailTab;
    const regs = regsFor(e.id);
    const checked = regs.filter(r => r.check_in_status === 'Checked In').length;
    const canEdit = Auth.can('manage-events');
    const info = categoryInfo(e.category);
    const count = {
      schedule: Store.where('schedules', s => s.event_id === e.id).length,
      registrations: regs.length,
      volunteers: Store.where('volunteers', v => v.event_id === e.id).length,
      resources: Store.where('resources', r => r.event_id === e.id).length,
      photos: Store.where('gallery', g => g.event_id === e.id).length,
      feedback: Store.where('feedback', f => f.event_id === e.id).length
    };

    el.innerHTML = `
      <a href="#events" class="back"><i class="fa-solid fa-arrow-left"></i> All events</a>
      <div class="detail-hero" style="--c:${info.color}">
        <div class="hero-art">${eventArt(e)}</div>
        <div class="hero-info">
          <div class="ev-tags">${catChip(e.category)}${statusPill(e.status)}</div>
          <h1>${esc(e.title)}</h1>
          <ul class="facts">
            <li><i class="fa-regular fa-calendar"></i> ${fmtDay(e.date)}${e.end_date ? ' to ' + fmtDay(e.end_date) : ''}</li>
            <li><i class="fa-regular fa-clock"></i> ${fmtTime(e.start_time)} - ${fmtTime(e.end_time)}</li>
            <li><i class="fa-solid fa-location-dot"></i> ${esc(e.venue)}</li>
            <li><i class="fa-solid fa-user-tie"></i> Organised by ${esc(userName(e.organizer_id))}</li>
          </ul>
          <div class="hero-actions">
            ${e.status === 'Open for Registration' && Auth.can('register') ? `<button class="btn primary" id="d-register" ${regs.length >= e.max_participants ? 'disabled' : ''}><i class="fa-solid fa-user-plus"></i> ${regs.length >= e.max_participants ? 'Event full' : 'Register participant'}</button>` : ''}
            ${canEdit ? `
              <select id="d-status" aria-label="Change status" class="status-select">${STATUSES.map(s => `<option ${s === e.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
              <a class="btn ghost" href="#edit-${esc(e.id)}"><i class="fa-solid fa-pen"></i> Edit</a>
              <button class="btn ghost danger-text" id="d-delete"><i class="fa-solid fa-trash"></i> Delete</button>` : ''}
          </div>
        </div>
      </div>

      <div class="mini-stats">
        <div><b>${regs.length}<small>/${e.max_participants}</small></b><span>registered</span></div>
        <div><b>${checked}</b><span>checked in</span></div>
        <div><b>${seatsLeft(e)}</b><span>seats left</span></div>
        <div><b>${count.volunteers}</b><span>volunteers</span></div>
      </div>

      <div class="tabbar" role="tablist">${tabs.map(t => `<button role="tab" data-dtab="${t.id}" class="${t.id === tab ? 'active' : ''}"><i class="fa-solid ${t.icon}"></i> ${t.label}${count[t.id] !== undefined ? `<em>${count[t.id]}</em>` : ''}</button>`).join('')}</div>
      <div class="tab-body" id="d-body"></div>`;

    const body = $('#d-body', el);
    switch (tab) {
      case 'overview': renderOverview(body, e); break;
      case 'schedule': Planning.scheduleBlock(body, e.id); break;
      case 'registrations': People.regBlock(body, e.id); break;
      case 'volunteers': People.volunteerBlock(body, e.id); break;
      case 'resources': Planning.resourceBlock(body, e.id); break;
      case 'budget': Planning.budgetBlock(body, e.id); break;
      case 'photos': Planning.galleryBlock(body, e.id); break;
      case 'feedback': Planning.feedbackBlock(body, e.id); break;
    }

    $$('[data-dtab]', el).forEach(b => b.onclick = () => { EventsPage.detailTab = b.dataset.dtab; Router.draw(); });
    const reg = $('#d-register', el); if (reg) reg.onclick = () => People.openRegister(e.id);
    const st = $('#d-status', el); if (st) st.onchange = () => EventsPage.setStatus(e.id, st.value);
    const del = $('#d-delete', el); if (del) del.onclick = () => EventsPage.deleteEvent(e.id);
  }
};

function renderOverview(body, e) {
  const sessions = Store.where('schedules', s => s.event_id === e.id).sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));
  const regs = regsFor(e.id);
  const types = PARTICIPANT_TYPES.map((t, i) => ({ label: t, value: regs.filter(r => r.participant_type === t).length, color: ['#F97316', '#2563EB', '#16A34A', '#9333EA', '#DB2777'][i] }));
  const fb = Store.where('feedback', f => f.event_id === e.id);
  const avg = fb.length ? (sum(fb, f => f.rating) / fb.length).toFixed(1) : null;
  const daysLeft = daysBetween(todayStr(), e.date);
  body.innerHTML = `
    <div class="overview-grid">
      <div class="card">
        <h3>About this event</h3>
        <p class="desc">${esc(e.description).replace(/\n/g, '<br>')}</p>
        ${daysLeft > 0 && e.status !== 'Cancelled' ? `<p class="countdown"><i class="fa-solid fa-hourglass-half"></i> ${daysLeft} day${daysLeft > 1 ? 's' : ''} to go</p>` : ''}
        ${avg ? `<p class="countdown"><i class="fa-solid fa-star"></i> Rated ${avg} / 5 by ${fb.length} people</p>` : ''}
        <h3 class="mt">Running order</h3>
        ${sessions.length ? `<ol class="run-order">${sessions.slice(0, 6).map(s => `<li><time>${fmtTime(s.start_time)}</time><span>${esc(s.session_title)}<small>${esc(s.speaker)}</small></span></li>`).join('')}</ol>` : '<p class="muted">No sessions added yet.</p>'}
      </div>
      <div class="card">
        <h3>Who is coming</h3>
        ${Charts.donut(types, regs.length, 'people')}
      </div>
    </div>`;
}
