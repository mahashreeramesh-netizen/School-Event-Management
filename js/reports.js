/* ==========================================================
   EventSchool - reports.js
   Reports (event / attendance / budget), CSV + print export,
   and the simulated email notices.
   No real emails are sent - they are saved in a list so we
   can show what would have gone out.
   ========================================================== */

const Reports = {
  tab: 'attendance',
  eventId: '',
  emailOpen: '',

  // used by other modules: saves a "sent" email if notices are on
  autoNotice(e, { to, subject, body }, single = false) {
    if (!Store.settings().emailNotifications) return;
    Store.put('notifications', {
      id: newId('n'), to: to || (single ? '' : 'All registered participants'),
      subject, body, event_id: e.id, sent_at: new Date().toISOString(), sent_by: Auth.user() ? Auth.user().id : '', auto: true
    });
  },

  attendanceRows() {
    return Store.all('events').filter(e => e.status !== 'Planning').sort((a, b) => a.date.localeCompare(b.date)).map(e => {
      const regs = regsFor(e.id);
      const inn = regs.filter(r => r.check_in_status === 'Checked In').length;
      return { e, regs: regs.length, inn, rate: pct(inn, regs.length), fill: pct(regs.length, e.max_participants) };
    });
  },

  budgetRows() {
    return Store.all('events').sort((a, b) => a.date.localeCompare(b.date)).map(e => ({ e, ...Planning.budgetNumbers(e.id) }));
  }
};

Pages.reports = {
  title: 'Reports',
  perm: 'view-reports',
  render(el) {
    const tab = Reports.tab;
    el.innerHTML = `
      ${pageHead('Reports', 'Attendance, budget and per-event reports. Export as CSV or print / save as PDF.',
        `<button class="btn ghost" id="rp-print"><i class="fa-solid fa-print"></i> Print / PDF</button>
         <button class="btn primary" id="rp-csv"><i class="fa-solid fa-file-csv"></i> Export CSV</button>`)}
      <div class="tabbar">${[['attendance', 'Attendance', 'fa-user-check'], ['budget', 'Budget', 'fa-indian-rupee-sign'], ['event', 'Event report', 'fa-file-lines'], ['analytics', 'Analytics', 'fa-chart-pie']]
        .map(([id, label, icon]) => `<button data-rtab="${id}" class="${tab === id ? 'active' : ''}"><i class="fa-solid ${icon}"></i> ${label}</button>`).join('')}</div>
      <div id="rp-body" class="print-area"></div>`;
    const body = $('#rp-body', el);
    let csv = () => '';

    if (tab === 'attendance') {
      const rows = Reports.attendanceRows();
      const done = rows.filter(r => r.e.status === 'Completed' || r.e.status === 'In Progress');
      const totalReg = sum(done, r => r.regs), totalIn = sum(done, r => r.inn);
      body.innerHTML = `
        <div class="money-row"><div><span>Events held / running</span><b>${done.length}</b></div><div><span>Registered (held)</span><b>${totalReg}</b></div><div><span>Turned up</span><b>${totalIn}</b></div><div><span>Attendance rate</span><b>${pct(totalIn, totalReg)}%</b></div></div>
        <div class="card"><h3>Registered vs checked in</h3>${Charts.columns(rows.map(r => ({ label: r.e.title.split(' ').slice(0, 2).join(' '), values: [r.regs, r.inn] })), [{ name: 'Registered', color: '#FDBA74' }, { name: 'Checked in', color: '#EA580C' }])}</div>
        <div class="card table-card"><table class="table stack"><thead><tr><th>Event</th><th>Date</th><th>Status</th><th class="num">Seats</th><th class="num">Registered</th><th class="num">Checked in</th><th class="num">Rate</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td><a href="#event-${esc(r.e.id)}">${esc(r.e.title)}</a></td><td>${fmtDate(r.e.date)}</td><td>${statusPill(r.e.status)}</td><td class="num">${r.e.max_participants}</td><td class="num">${r.regs} <small class="muted">(${r.fill}%)</small></td><td class="num">${r.inn}</td><td class="num"><b>${r.regs ? r.rate + '%' : '-'}</b></td></tr>`).join('')}</tbody></table></div>`;
      csv = () => toCSV(rows, [{ label: 'Event', value: r => r.e.title }, { label: 'Date', value: r => r.e.date }, { label: 'Status', value: r => r.e.status }, { label: 'Seats', value: r => r.e.max_participants }, { label: 'Registered', value: 'regs' }, { label: 'Checked in', value: 'inn' }, { label: 'Attendance %', value: 'rate' }]);
    }

    if (tab === 'budget') {
      const rows = Reports.budgetRows();
      body.innerHTML = `
        <div class="card"><h3>Planned vs spent</h3>${Charts.columns(rows.filter(r => r.e.status !== 'Cancelled').map(r => ({ label: r.e.title.split(' ').slice(0, 2).join(' '), values: [r.allocated, r.spent] })), [{ name: 'Planned', color: '#FED7AA' }, { name: 'Spent', color: '#C2410C' }], { format: v => '₹' + Math.round(v / 1000) + 'k' })}</div>
        <div class="card table-card"><table class="table stack"><thead><tr><th>Event</th><th>Status</th><th class="num">Planned</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Balance</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td><a href="#event-${esc(r.e.id)}">${esc(r.e.title)}</a></td><td>${statusPill(r.e.status)}</td><td class="num">${rupees(r.allocated)}</td><td class="num plus">${rupees(r.income)}</td><td class="num minus">${rupees(r.spent)}</td><td class="num"><b class="${r.allocated - r.spent < 0 ? 'minus' : ''}">${rupees(r.allocated - r.spent)}</b></td></tr>`).join('')}
        <tr class="total"><td>Total</td><td></td><td class="num">${rupees(sum(rows, r => r.allocated))}</td><td class="num">${rupees(sum(rows, r => r.income))}</td><td class="num">${rupees(sum(rows, r => r.spent))}</td><td class="num">${rupees(sum(rows, r => r.allocated - r.spent))}</td></tr></tbody></table></div>`;
      csv = () => toCSV(rows, [{ label: 'Event', value: r => r.e.title }, { label: 'Status', value: r => r.e.status }, { label: 'Planned', value: 'allocated' }, { label: 'Income', value: 'income' }, { label: 'Spent', value: 'spent' }, { label: 'Balance', value: r => r.allocated - r.spent }]);
    }

    if (tab === 'event') {
      if (!Store.get('events', Reports.eventId)) Reports.eventId = (Store.all('events').find(e => e.status === 'Completed') || Store.all('events')[0] || {}).id || '';
      const e = Store.get('events', Reports.eventId);
      if (!e) { body.innerHTML = emptyState('No events yet.'); }
      else {
        const regs = regsFor(e.id), inn = regs.filter(r => r.check_in_status === 'Checked In').length;
        const n = Planning.budgetNumbers(e.id);
        const fb = Store.where('feedback', f => f.event_id === e.id);
        const vols = Store.where('volunteers', v => v.event_id === e.id);
        const sessions = Store.where('schedules', s => s.event_id === e.id).sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));
        body.innerHTML = `
          <div class="filters card no-print"><select id="rp-event" aria-label="Event">${eventOptions(e.id)}</select></div>
          <div class="card report-sheet">
            <div class="sheet-head">${Art.crest(44)}<div><small>${esc(Store.settings().schoolName)} &middot; Event report</small><h2>${esc(e.title)}</h2></div></div>
            <table class="kv"><tr><th>Category</th><td>${esc(e.category)}</td><th>Status</th><td>${esc(e.status)}</td></tr>
              <tr><th>Date</th><td>${fmtDate(e.date)}${e.end_date ? ' - ' + fmtDate(e.end_date) : ''}</td><th>Time</th><td>${fmtTime(e.start_time)} - ${fmtTime(e.end_time)}</td></tr>
              <tr><th>Venue</th><td>${esc(e.venue)}</td><th>Organiser</th><td>${esc(userName(e.organizer_id))}</td></tr></table>
            <div class="money-row"><div><span>Registered</span><b>${regs.length}/${e.max_participants}</b></div><div><span>Attended</span><b>${inn} (${pct(inn, regs.length)}%)</b></div><div><span>Spent</span><b>${rupees(n.spent)}</b></div><div><span>Rating</span><b>${fb.length ? (sum(fb, f => f.rating) / fb.length).toFixed(1) + ' / 5' : '-'}</b></div></div>
            <div class="overview-grid">
              <div><h4>Participants by type</h4>${Charts.bars(PARTICIPANT_TYPES.map(t => ({ label: t, value: regs.filter(r => r.participant_type === t).length })).filter(x => x.value))}</div>
              <div><h4>Programme</h4>${sessions.length ? `<ol class="run-order">${sessions.map(s => `<li><time>${fmtTime(s.start_time)}</time><span>${esc(s.session_title)}<small>${esc(s.speaker)}</small></span></li>`).join('')}</ol>` : '<p class="muted">No sessions.</p>'}</div>
            </div>
            <h4>Volunteers (${vols.length})</h4><p>${vols.map(v => `${esc(v.name)} - ${esc(v.role)}`).join(', ') || '-'}</p>
            <h4>Budget</h4><p>Planned ${rupees(n.allocated)} &middot; Income ${rupees(n.income)} &middot; Spent ${rupees(n.spent)} &middot; Balance ${rupees(n.allocated - n.spent)}</p>
            ${fb.length ? `<h4>What people said</h4><ul class="quote-list">${fb.slice(0, 4).map(f => `<li>"${esc(f.comment)}" <small>- ${esc(f.name)}</small></li>`).join('')}</ul>` : ''}
          </div>`;
        $('#rp-event', body).onchange = ev => { Reports.eventId = ev.target.value; Router.draw(); };
        csv = () => toCSV(regs, [{ label: 'Code', value: 'code' }, { label: 'Name', value: 'participant_name' }, { label: 'Type', value: 'participant_type' }, { label: 'Class', value: 'class_section' }, { label: 'Email', value: 'email' }, { label: 'Phone', value: 'phone' }, { label: 'Check-in', value: 'check_in_status' }]);
      }
    }

    if (tab === 'analytics') {
      const events = Store.all('events');
      const regs = Store.all('registrations');
      const byStatus = STATUSES.map((s, i) => ({ label: s, value: events.filter(e => e.status === s).length, color: ['#94A3B8', '#16A34A', '#2563EB', '#EA580C', '#DC2626'][i] }));
      const byCat = Object.keys(CATEGORIES).map(c => ({ label: c, value: events.filter(e => e.category === c).length, color: CATEGORIES[c].color }));
      const byType = PARTICIPANT_TYPES.map((t, i) => ({ label: t, value: regs.filter(r => r.participant_type === t).length, color: ['#F97316', '#2563EB', '#16A34A', '#9333EA', '#DB2777'][i] }));
      // registrations per week for the last 8 weeks
      const T = todayStr();
      const weeks = Array.from({ length: 8 }, (_, i) => {
        const end = addDays(T, -7 * (7 - i)), start = addDays(end, -6);
        return { label: fmtDate(end).slice(0, 6), values: [regs.filter(r => r.registration_date >= start && r.registration_date <= end).length] };
      });
      body.innerHTML = `
        <div class="overview-grid">
          <div class="card"><h3>Events by status</h3>${Charts.donut(byStatus, events.length, 'events')}</div>
          <div class="card"><h3>Events by category</h3>${Charts.donut(byCat, events.length, 'events')}</div>
          <div class="card"><h3>Who registers</h3>${Charts.donut(byType, regs.length, 'people')}</div>
          <div class="card"><h3>New registrations per week</h3>${Charts.columns(weeks, [{ name: 'Registrations', color: '#F97316' }])}</div>
        </div>`;
      csv = () => toCSV(byCat, [{ label: 'Category', value: 'label' }, { label: 'Events', value: 'value' }]);
    }

    $$('[data-rtab]', el).forEach(b => b.onclick = () => { Reports.tab = b.dataset.rtab; Router.draw(); });
    $('#rp-csv', el).onclick = () => downloadFile(`eventschool-${tab}-report.csv`, csv());
    $('#rp-print', el).onclick = () => window.print();
  }
};

/* ---------- Simulated email notices ---------- */
Pages.emails = {
  title: 'Email Notices',
  perm: 'send-email',
  render(el) {
    const list = Store.all('notifications').slice().sort((a, b) => b.sent_at.localeCompare(a.sent_at));
    const s = Store.settings();
    el.innerHTML = `
      ${pageHead('Email notices', `Simulated - nothing really leaves the app. Automatic notices are <b>${s.emailNotifications ? 'on' : 'off'}</b>${Auth.can('manage-users') ? ' (change it in your profile)' : ''}.`,
        '<button class="btn primary" id="em-new"><i class="fa-solid fa-pen-to-square"></i> New notice</button>')}
      <div class="card mail-list">
        ${list.length ? list.map(n => `
          <details class="mail" ${Reports.emailOpen === n.id ? 'open' : ''} data-mail="${esc(n.id)}">
            <summary><span class="mail-icon"><i class="fa-solid ${n.auto ? 'fa-robot' : 'fa-envelope'}"></i></span>
              <span class="mail-main"><b>${esc(n.subject)}</b><small>To: ${esc(n.to || '-')} &middot; ${esc(eventName(n.event_id))}</small></span>
              <time>${timeAgo(n.sent_at)}</time></summary>
            <div class="mail-body"><p>${esc(n.body)}</p><small class="muted">Sent by ${esc(userName(n.sent_by))}${n.auto ? ' (automatic)' : ''} &middot; ${new Date(n.sent_at).toLocaleString('en-IN')}</small></div>
          </details>`).join('') : emptyState('No notices sent yet.', 'fa-envelope-open')}
      </div>`;
    $$('[data-mail]', el).forEach(d => d.addEventListener('toggle', () => { if (d.open) Reports.emailOpen = d.dataset.mail; }));
    $('#em-new', el).onclick = () => openModal({
      title: 'Send a notice',
      body: `<form id="em-form" class="form-grid" novalidate>
        <label class="span2">Event<select name="event_id">${eventOptions('')}</select></label>
        <label class="span2">Send to<select name="to"><option>All registered participants</option><option>All volunteers</option><option>All parents (Class 6-12)</option><option>All teachers</option></select></label>
        <label class="span2">Subject *<input name="subject" required></label>
        <label class="span2">Message *<textarea name="body" rows="5" required></textarea></label>
        <p class="form-error span2" id="em-error"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary"><i class="fa-solid fa-paper-plane"></i> Send</button></div>
      </form>`,
      onOpen(root) {
        const form = $('#em-form', root);
        form.addEventListener('submit', ev => {
          ev.preventDefault();
          const d = formData(form);
          if (!d.subject || !d.body) { $('#em-error', root).textContent = 'Subject and message are needed.'; return; }
          const count = d.to.startsWith('All registered') ? regsFor(d.event_id).length : d.to.startsWith('All volunteers') ? Store.where('volunteers', v => v.event_id === d.event_id).length : null;
          Store.put('notifications', { id: newId('n'), ...d, sent_at: new Date().toISOString(), sent_by: Auth.user().id });
          Store.log(`${Auth.user().name} sent "${d.subject}" to ${d.to.toLowerCase()}`, 'fa-paper-plane');
          closeModal();
          toast(count !== null ? `Notice "sent" to ${count} people (simulated)` : 'Notice sent (simulated)');
        });
      }
    });
  }
};
