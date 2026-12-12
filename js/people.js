/* ==========================================================
   EventSchool - people.js
   Registrations, the check-in desk, volunteers, "my tasks"
   for volunteers, users & roles and the profile page.
   ========================================================== */

const People = {
  regFilters: { event: '', type: '', check: '', q: '' },
  volFilter: '',
  deskEvent: '',
  deskQ: '',

  /* ----- registration form (modal) ----- */
  openRegister(eventId, existing) {
    const r = existing || { participant_name: '', participant_type: 'Student', class_section: '', email: '', phone: '' };
    const fixed = !!eventId;
    openModal({
      title: existing ? 'Edit registration' : 'Register a participant',
      body: `<form id="reg-form" class="form-grid" novalidate>
        ${fixed ? `<p class="span2 modal-sub"><i class="fa-solid fa-calendar-check"></i> ${esc(eventName(eventId))}</p>` :
          `<label class="span2">Event *<select name="event_id" required>${Store.all('events').filter(e => e.status === 'Open for Registration' || e.status === 'In Progress').map(e => `<option value="${esc(e.id)}">${esc(e.title)} - ${seatsLeft(e)} seats left</option>`).join('') || '<option value="">No events are open right now</option>'}</select></label>`}
        <label class="span2">Full name *<input name="participant_name" required value="${esc(r.participant_name)}" placeholder="e.g. Rahul Sharma"></label>
        <label>Participant type<select name="participant_type">${PARTICIPANT_TYPES.map(t => `<option ${t === r.participant_type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label id="class-field">Class & section<input name="class_section" value="${esc(r.class_section)}" placeholder="e.g. 9-B"></label>
        <label>Email *<input type="email" name="email" required value="${esc(r.email)}" placeholder="name@email.com"></label>
        <label>Phone *<input name="phone" required value="${esc(r.phone)}" placeholder="+91 98765 43210"></label>
        <p class="form-error span2" id="reg-error" role="alert"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">${existing ? 'Save' : 'Register'}</button></div>
      </form>`,
      onOpen(root) {
        const form = $('#reg-form', root);
        const toggleClass = () => { $('#class-field', root).style.display = form.participant_type.value === 'Student' ? '' : 'none'; };
        form.participant_type.addEventListener('change', toggleClass);
        toggleClass();
        form.addEventListener('submit', ev => {
          ev.preventDefault();
          const d = formData(form);
          const evId = fixed ? eventId : d.event_id;
          const e = Store.get('events', evId);
          const err = $('#reg-error', root);
          if (!e) { err.textContent = 'Please pick an event.'; return; }
          if (!d.participant_name || d.participant_name.length < 3) { err.textContent = 'Please type the full name.'; return; }
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) { err.textContent = 'Please enter a valid email.'; return; }
          if (d.phone.replace(/\D/g, '').length < 10) { err.textContent = 'Phone number should have at least 10 digits.'; return; }
          const dup = regsFor(evId).find(x => x.email.toLowerCase() === d.email.toLowerCase() && x.participant_name.toLowerCase() === d.participant_name.toLowerCase() && (!existing || x.id !== existing.id));
          if (dup) { err.textContent = `${d.participant_name} is already registered (${dup.code}).`; return; }
          if (!existing && regsFor(evId).length >= e.max_participants) { err.textContent = 'Sorry, this event is full.'; return; }
          const item = existing ? { ...existing } : {
            id: newId('r'), event_id: evId, code: People.nextCode(e), registration_date: todayStr(),
            check_in_status: 'Not Checked In', checked_in_at: ''
          };
          Object.assign(item, {
            participant_name: d.participant_name, participant_type: d.participant_type,
            class_section: d.participant_type === 'Student' ? d.class_section : '', email: d.email, phone: d.phone
          });
          Store.put('registrations', item);
          if (!existing) {
            Store.log(`${Auth.user().name} registered ${item.participant_name} for ${e.title}`, 'fa-user-plus');
            Reports.autoNotice(e, { to: item.email, subject: `You are registered for ${e.title}`, body: `Hi ${item.participant_name}, your registration code is ${item.code}. Show it at the check-in desk on ${fmtDate(e.date)}, ${fmtTime(e.start_time)} at ${e.venue}.` }, true);
          }
          closeModal();
          toast(existing ? 'Registration updated' : `Registered! Code ${item.code}`);
        });
      }
    });
  },

  // e.g. "Annual Science Fair" -> ASF-031
  nextCode(e) {
    const prefix = e.title.replace(/[^A-Za-z]+/g, ' ').split(' ').filter(w => w.length > 2).slice(0, 3).map(w => w[0]).join('').toUpperCase().padEnd(3, 'X');
    const nums = regsFor(e.id).map(r => parseInt(String(r.code).split('-')[1], 10) || 0);
    return prefix + '-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
  },

  async removeReg(id) {
    const r = Store.get('registrations', id);
    if (!r || !(await askConfirm(`Remove ${r.participant_name} (${r.code}) from ${eventName(r.event_id)}?`, 'Remove'))) return;
    Store.remove('registrations', id);
    Store.log(`${Auth.user().name} removed ${r.participant_name} from ${eventName(r.event_id)}`, 'fa-user-minus');
    toast('Registration removed');
  },

  toggleCheckIn(id, quiet) {
    const r = Store.get('registrations', id);
    if (!r) return;
    const inNow = r.check_in_status !== 'Checked In';
    Store.put('registrations', { ...r, check_in_status: inNow ? 'Checked In' : 'Not Checked In', checked_in_at: inNow ? new Date().toISOString() : '' });
    if (inNow) Store.log(`${r.participant_name} checked in at ${eventName(r.event_id)}`, 'fa-clipboard-check');
    if (!quiet) toast(inNow ? `${r.participant_name} checked in` : `Check-in undone for ${r.participant_name}`);
  },

  regTable(list, showEvent) {
    if (!list.length) return emptyState('No registrations here yet.', 'fa-clipboard');
    const canEdit = Auth.can('register');
    return `<div class="table-card"><table class="table stack">
      <thead><tr><th>Code</th><th>Name</th>${showEvent ? '<th>Event</th>' : ''}<th>Type</th><th>Contact</th><th>Registered</th><th>Check-in</th><th></th></tr></thead>
      <tbody>${list.map(r => `<tr>
        <td><code>${esc(r.code)}</code></td>
        <td><b>${esc(r.participant_name)}</b>${r.class_section ? `<br><small class="muted">Class ${esc(r.class_section)}</small>` : ''}</td>
        ${showEvent ? `<td><a href="#event-${esc(r.event_id)}">${esc(eventName(r.event_id))}</a></td>` : ''}
        <td><span class="type t-${esc(r.participant_type.split(' ')[0].toLowerCase())}">${esc(r.participant_type)}</span></td>
        <td><small>${esc(r.email)}<br>${esc(r.phone)}</small></td>
        <td>${fmtDate(r.registration_date)}</td>
        <td><button class="check ${r.check_in_status === 'Checked In' ? 'in' : ''}" data-check="${esc(r.id)}" ${Auth.can('check-in') ? '' : 'disabled'}>
          <i class="fa-solid ${r.check_in_status === 'Checked In' ? 'fa-circle-check' : 'fa-circle'}"></i>${r.check_in_status === 'Checked In' ? 'Checked in' : 'Not yet'}</button></td>
        <td class="row-actions">${canEdit ? `<button class="icon-btn sm" data-edit-reg="${esc(r.id)}" aria-label="Edit"><i class="fa-solid fa-pen"></i></button>
          <button class="icon-btn sm" data-del-reg="${esc(r.id)}" aria-label="Remove"><i class="fa-solid fa-trash"></i></button>` : ''}</td>
      </tr>`).join('')}</tbody></table></div>`;
  },

  wireRegTable(root) {
    $$('[data-check]', root).forEach(b => b.onclick = () => People.toggleCheckIn(b.dataset.check));
    $$('[data-edit-reg]', root).forEach(b => b.onclick = () => { const r = Store.get('registrations', b.dataset.editReg); People.openRegister(r.event_id, r); });
    $$('[data-del-reg]', root).forEach(b => b.onclick = () => People.removeReg(b.dataset.delReg));
  },

  exportRegs(list) {
    downloadFile('eventschool-registrations.csv', toCSV(list, [
      { label: 'Code', value: 'code' }, { label: 'Name', value: 'participant_name' },
      { label: 'Event', value: r => eventName(r.event_id) }, { label: 'Type', value: 'participant_type' },
      { label: 'Class', value: 'class_section' }, { label: 'Email', value: 'email' }, { label: 'Phone', value: 'phone' },
      { label: 'Registered on', value: 'registration_date' }, { label: 'Check-in', value: 'check_in_status' }
    ]));
  },

  // registrations tab on the event page
  regBlock(body, eventId) {
    const e = Store.get('events', eventId);
    const list = regsFor(eventId).sort((a, b) => a.code.localeCompare(b.code));
    body.innerHTML = `<div class="card">
      <div class="card-head"><h3>${list.length} registered &middot; ${seatsLeft(e)} seats left</h3>
        <div class="row gap">
          <button class="btn ghost sm" id="rb-export"><i class="fa-solid fa-file-csv"></i> CSV</button>
          ${Auth.can('register') && e.status !== 'Cancelled' && e.status !== 'Completed' ? `<button class="btn primary sm" id="rb-add" ${seatsLeft(e) ? '' : 'disabled'}><i class="fa-solid fa-user-plus"></i> Add</button>` : ''}
        </div></div>
      ${People.regTable(list)}</div>`;
    People.wireRegTable(body);
    $('#rb-export', body).onclick = () => People.exportRegs(list);
    const add = $('#rb-add', body); if (add) add.onclick = () => People.openRegister(eventId);
  },

  /* ----- volunteers ----- */
  openVolunteer(eventId, existing) {
    const v = existing || { event_id: eventId || '', name: '', role: '', contact: '', email: '', availability: 'Full day', assigned_tasks: [] };
    const volUsers = Store.where('users', u => u.role === 'Volunteer');
    openModal({
      title: existing ? 'Edit volunteer' : 'Add a volunteer',
      body: `<form id="vol-form" class="form-grid" novalidate>
        <label class="span2">Event *<select name="event_id">${eventOptions(v.event_id)}</select></label>
        <label>Name *<input name="name" required value="${esc(v.name)}" list="vol-users" placeholder="Volunteer name"><datalist id="vol-users">${volUsers.map(u => `<option value="${esc(u.name)}">`).join('')}</datalist></label>
        <label>Role / duty *<input name="role" required value="${esc(v.role)}" placeholder="e.g. Registration desk"></label>
        <label>Phone *<input name="contact" value="${esc(v.contact)}" placeholder="+91"></label>
        <label>Email <small>(links to their login)</small><input name="email" type="email" value="${esc(v.email)}"></label>
        <label class="span2">Availability<select name="availability">${['Full day', 'Morning', 'Afternoon', 'Evening', 'Not available this week'].map(a => `<option ${a === v.availability ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
        <label class="span2">Tasks <small>(one per line)</small><textarea name="tasks" rows="4" placeholder="Set up the help desk&#10;Collect feedback forms">${esc(v.assigned_tasks.map(t => t.text).join('\n'))}</textarea></label>
        <p class="form-error span2" id="vol-error"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">${existing ? 'Save' : 'Add volunteer'}</button></div>
      </form>`,
      onOpen(root) {
        const form = $('#vol-form', root);
        // fill phone + email when an existing volunteer account is picked
        form.name.addEventListener('change', () => {
          const u = volUsers.find(x => x.name === form.name.value);
          if (u) { form.email.value = u.email; if (!form.contact.value) form.contact.value = u.phone || ''; }
        });
        form.addEventListener('submit', ev => {
          ev.preventDefault();
          const d = formData(form);
          if (!d.name || !d.role || !d.event_id) { $('#vol-error', root).textContent = 'Event, name and role are needed.'; return; }
          const old = existing ? existing.assigned_tasks : [];
          const tasks = d.tasks.split('\n').map(t => t.trim()).filter(Boolean).map((text, i) => {
            const prev = old.find(t => t.text === text);
            return prev || { id: newId('t') + i, text, done: false };
          });
          const item = { ...(existing || { id: newId('v') }), event_id: d.event_id, name: d.name, role: d.role, contact: d.contact, email: d.email.toLowerCase(), availability: d.availability, assigned_tasks: tasks };
          Store.put('volunteers', item);
          Store.log(`${Auth.user().name} ${existing ? 'updated' : 'added'} volunteer ${item.name} (${item.role}) for ${eventName(item.event_id)}`, 'fa-hand');
          closeModal();
          toast(existing ? 'Volunteer updated' : 'Volunteer added');
        });
      }
    });
  },

  toggleTask(vid, tid, done) {
    const v = Store.get('volunteers', vid);
    if (!v) return;
    const tasks = v.assigned_tasks.map(t => t.id === tid ? { ...t, done } : t);
    Store.put('volunteers', { ...v, assigned_tasks: tasks });
    const t = tasks.find(x => x.id === tid);
    if (done && t) Store.log(`${v.name} finished "${t.text}" (${eventName(v.event_id)})`, 'fa-square-check');
  },

  volunteerCards(list) {
    if (!list.length) return emptyState('No volunteers added yet.', 'fa-people-group');
    const canEdit = Auth.can('manage-volunteers');
    return `<div class="vol-grid">${list.map(v => {
      const done = v.assigned_tasks.filter(t => t.done).length;
      return `<div class="vol-card">
        <div class="vol-top"><span class="avatar">${esc(initials(v.name))}</span>
          <div><b>${esc(v.name)}</b><small>${esc(v.role)}</small></div>
          <span class="avail a-${esc(v.availability.split(' ')[0].toLowerCase())}">${esc(v.availability)}</span></div>
        <p class="vol-ev"><i class="fa-solid fa-calendar"></i> <a href="#event-${esc(v.event_id)}">${esc(eventName(v.event_id))}</a></p>
        <p class="vol-ev"><i class="fa-solid fa-phone"></i> ${esc(v.contact || '-')}</p>
        <div class="vol-tasks"><div class="seat-bar"><i style="width:${pct(done, v.assigned_tasks.length)}%"></i></div><small>${done}/${v.assigned_tasks.length} tasks done</small></div>
        <ul class="task-list">${v.assigned_tasks.map(t => `<li><label><input type="checkbox" data-vt="${esc(v.id)}|${esc(t.id)}" ${t.done ? 'checked' : ''} ${canEdit ? '' : 'disabled'}> <span>${esc(t.text)}</span></label></li>`).join('')}</ul>
        ${canEdit ? `<div class="vol-actions"><button class="btn ghost sm" data-edit-vol="${esc(v.id)}"><i class="fa-solid fa-pen"></i> Edit</button><button class="btn ghost sm danger-text" data-del-vol="${esc(v.id)}"><i class="fa-solid fa-trash"></i></button></div>` : ''}
      </div>`;
    }).join('')}</div>`;
  },

  wireVolunteers(root) {
    $$('[data-vt]', root).forEach(cb => cb.onchange = () => { const [v, t] = cb.dataset.vt.split('|'); People.toggleTask(v, t, cb.checked); });
    $$('[data-edit-vol]', root).forEach(b => b.onclick = () => People.openVolunteer(null, Store.get('volunteers', b.dataset.editVol)));
    $$('[data-del-vol]', root).forEach(b => b.onclick = async () => {
      const v = Store.get('volunteers', b.dataset.delVol);
      if (v && await askConfirm(`Remove ${v.name} from ${eventName(v.event_id)}?`, 'Remove')) {
        Store.remove('volunteers', v.id);
        Store.log(`${Auth.user().name} removed volunteer ${v.name}`, 'fa-user-minus');
      }
    });
  },

  volunteerBlock(body, eventId) {
    const list = Store.where('volunteers', v => v.event_id === eventId);
    body.innerHTML = `<div class="card"><div class="card-head"><h3>${list.length} volunteers</h3>
      <button class="btn primary sm" id="vb-add"><i class="fa-solid fa-plus"></i> Add volunteer</button></div>${People.volunteerCards(list)}</div>`;
    $('#vb-add', body).onclick = () => People.openVolunteer(eventId);
    People.wireVolunteers(body);
  }
};

/* ---------- Registrations page ---------- */
Pages.registrations = {
  title: 'Registrations',
  render(el) {
    const f = People.regFilters;
    const q = f.q.toLowerCase();
    const list = Store.all('registrations').filter(r =>
      (!f.event || r.event_id === f.event) && (!f.type || r.participant_type === f.type) &&
      (!f.check || r.check_in_status === f.check) &&
      (!q || (r.participant_name + ' ' + r.code + ' ' + r.email + ' ' + r.phone).toLowerCase().includes(q)))
      .sort((a, b) => b.registration_date.localeCompare(a.registration_date) || a.code.localeCompare(b.code));
    const shown = list.slice(0, 150);
    el.innerHTML = `
      ${pageHead('Registrations', 'Everyone who has signed up for an event - students, teachers, parents and guests.',
        `<button class="btn ghost" id="rg-export"><i class="fa-solid fa-file-csv"></i> Export CSV</button>
         ${Auth.can('register') ? '<button class="btn primary" id="rg-add"><i class="fa-solid fa-user-plus"></i> Register participant</button>' : ''}`)}
      <div class="filters card">
        <div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input id="rg-q" type="search" placeholder="Name, code, email or phone" value="${esc(f.q)}"></div>
        <select id="rg-event" aria-label="Event">${eventOptions(f.event, 'All events')}</select>
        <select id="rg-type" aria-label="Participant type"><option value="">All types</option>${PARTICIPANT_TYPES.map(t => `<option ${t === f.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select id="rg-check" aria-label="Check-in"><option value="">Check-in: any</option><option ${f.check === 'Checked In' ? 'selected' : ''}>Checked In</option><option ${f.check === 'Not Checked In' ? 'selected' : ''}>Not Checked In</option></select>
      </div>
      <p class="result-count">${list.length} registration${list.length === 1 ? '' : 's'}${list.length > shown.length ? ` (showing first ${shown.length} - use the filters)` : ''}</p>
      <div class="card">${People.regTable(shown, true)}</div>`;
    $('#rg-q', el).addEventListener('input', debounce(e => { f.q = e.target.value; Router.draw(); }, 250));
    $('#rg-event', el).onchange = e => { f.event = e.target.value; Router.draw(); };
    $('#rg-type', el).onchange = e => { f.type = e.target.value; Router.draw(); };
    $('#rg-check', el).onchange = e => { f.check = e.target.value; Router.draw(); };
    $('#rg-export', el).onclick = () => People.exportRegs(list);
    const add = $('#rg-add', el); if (add) add.onclick = () => People.openRegister(f.event && Store.get('events', f.event).status === 'Open for Registration' ? f.event : null);
    People.wireRegTable(el);
  }
};

/* ---------- Check-in desk ---------- */
Pages['check-in'] = {
  title: 'Check-in Desk',
  render(el) {
    const T = todayStr();
    const candidates = Store.all('events').filter(e => e.status !== 'Cancelled' && e.status !== 'Planning').sort((a, b) => Math.abs(daysBetween(T, a.date)) - Math.abs(daysBetween(T, b.date)));
    if (!People.deskEvent || !Store.get('events', People.deskEvent)) {
      const live = candidates.find(e => e.status === 'In Progress');
      People.deskEvent = (live || candidates[0] || {}).id || '';
    }
    const e = Store.get('events', People.deskEvent);
    if (!e) { el.innerHTML = pageHead('Check-in desk') + emptyState('No events to check in for.', 'fa-clipboard'); return; }
    const regs = regsFor(e.id);
    const inList = regs.filter(r => r.check_in_status === 'Checked In').sort((a, b) => (b.checked_in_at || '').localeCompare(a.checked_in_at || ''));
    const q = People.deskQ.trim().toLowerCase();
    const matches = q ? regs.filter(r => (r.participant_name + ' ' + r.code + ' ' + r.phone).toLowerCase().includes(q)).slice(0, 8) : [];

    el.innerHTML = `
      ${pageHead('Check-in desk', 'Type a name, registration code or phone number and tap Check in.')}
      <div class="desk">
        <div class="card desk-main">
          <label class="desk-event">Event<select id="desk-event">${candidates.map(x => `<option value="${esc(x.id)}" ${x.id === e.id ? 'selected' : ''}>${esc(x.title)} - ${fmtDate(x.date)}</option>`).join('')}</select></label>
          <div class="desk-search"><i class="fa-solid fa-magnifying-glass"></i><input id="desk-q" type="search" placeholder="e.g. SCI-012 or Rahul" value="${esc(People.deskQ)}" autocomplete="off"></div>
          <div class="desk-results">
            ${q ? (matches.length ? matches.map(r => `
              <div class="desk-row ${r.check_in_status === 'Checked In' ? 'done' : ''}">
                <span class="avatar">${esc(initials(r.participant_name))}</span>
                <div><b>${esc(r.participant_name)}</b><small><code>${esc(r.code)}</code> &middot; ${esc(r.participant_type)}${r.class_section ? ' &middot; ' + esc(r.class_section) : ''}</small></div>
                ${r.check_in_status === 'Checked In'
                  ? `<button class="btn ghost sm" data-desk="${esc(r.id)}">Undo</button>`
                  : `<button class="btn primary" data-desk="${esc(r.id)}"><i class="fa-solid fa-check"></i> Check in</button>`}
              </div>`).join('') : `<p class="muted">Nobody called "${esc(People.deskQ)}" is registered for this event. ${Auth.can('register') && e.status !== 'Completed' ? '<button class="btn sm ghost" id="desk-walkin">Register as walk-in</button>' : ''}</p>`)
              : '<p class="desk-hint"><i class="fa-solid fa-keyboard"></i> Start typing to find a participant.</p>'}
          </div>
        </div>
        <div class="card desk-side">
          <h3>Attendance</h3>
          ${Charts.donut([{ label: 'Checked in', value: inList.length, color: '#16A34A' }, { label: 'Not yet', value: regs.length - inList.length, color: '#FDBA74' }], pct(inList.length, regs.length) + '%', 'arrived')}
          <h3 class="mt">Just arrived</h3>
          ${inList.length ? `<ul class="arrivals">${inList.slice(0, 6).map(r => `<li><b>${esc(r.participant_name)}</b><small>${r.checked_in_at && r.checked_in_at.length > 16 ? timeAgo(r.checked_in_at) : fmtTime((r.checked_in_at || '').slice(11, 16))}</small></li>`).join('')}</ul>` : '<p class="muted">No one yet.</p>'}
        </div>
      </div>`;

    $('#desk-event', el).onchange = ev => { People.deskEvent = ev.target.value; People.deskQ = ''; Router.draw(); };
    $('#desk-q', el).addEventListener('input', debounce(ev => { People.deskQ = ev.target.value; Router.draw(); }, 200));
    $$('[data-desk]', el).forEach(b => b.onclick = () => People.toggleCheckIn(b.dataset.desk));
    const walk = $('#desk-walkin', el);
    if (walk) walk.onclick = () => People.openRegister(e.id, null);
  }
};

/* ---------- Volunteers page ---------- */
Pages.volunteers = {
  title: 'Volunteers',
  perm: 'manage-volunteers',
  render(el) {
    const list = Store.all('volunteers').filter(v => !People.volFilter || v.event_id === People.volFilter);
    const tasks = list.flatMap(v => v.assigned_tasks);
    el.innerHTML = `
      ${pageHead('Volunteer coordination', `${list.length} volunteer assignments &middot; ${tasks.filter(t => t.done).length} of ${tasks.length} tasks done`,
        '<button class="btn primary" id="vl-add"><i class="fa-solid fa-plus"></i> Add volunteer</button>')}
      <div class="filters card"><select id="vl-event" aria-label="Event">${eventOptions(People.volFilter, 'All events')}</select></div>
      ${People.volunteerCards(list)}`;
    $('#vl-event', el).onchange = e => { People.volFilter = e.target.value; Router.draw(); };
    $('#vl-add', el).onclick = () => People.openVolunteer(People.volFilter);
    People.wireVolunteers(el);
  }
};

/* ---------- My tasks (volunteer login) ---------- */
Pages['my-tasks'] = {
  title: 'My Tasks',
  render(el) {
    const u = Auth.user();
    const mine = Store.where('volunteers', v => v.email === u.email.toLowerCase());
    el.innerHTML = `${pageHead('My tasks', 'Tick a task when it is done - the coordinator sees it straight away.')}
      ${mine.length ? `<div class="vol-grid">${mine.map(v => `
        <div class="vol-card">
          <div class="vol-top"><span class="avatar">${esc(initials(u.name))}</span><div><b>${esc(eventName(v.event_id))}</b><small>${esc(v.role)}</small></div><span class="avail">${esc(v.availability)}</span></div>
          <ul class="task-list big">${v.assigned_tasks.map(t => `<li><label><input type="checkbox" data-mt="${esc(v.id)}|${esc(t.id)}" ${t.done ? 'checked' : ''}> <span>${esc(t.text)}</span></label></li>`).join('')}</ul>
          <a class="link" href="#event-${esc(v.event_id)}">Open event <i class="fa-solid fa-arrow-right"></i></a>
        </div>`).join('')}</div>` : emptyState('You have not been given any duties yet. Your coordinator will add you to an event.', 'fa-mug-hot')}`;
    $$('[data-mt]', el).forEach(cb => cb.onchange = () => { const [v, t] = cb.dataset.mt.split('|'); People.toggleTask(v, t, cb.checked); toast(cb.checked ? 'Task marked done' : 'Task re-opened'); });
  }
};

/* ---------- Users & roles (admin) ---------- */
Pages.users = {
  title: 'Users & Roles',
  perm: 'manage-users',
  render(el) {
    const me = Auth.user();
    const users = Store.all('users').slice().sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.name.localeCompare(b.name));
    el.innerHTML = `
      ${pageHead('Users & roles', 'Admins manage everything, coordinators run events, volunteers help on the day.',
        '<button class="btn primary" id="us-add"><i class="fa-solid fa-user-plus"></i> Add user</button>')}
      <div class="role-cards">${ROLES.map(r => `<div><b>${users.filter(u => u.role === r).length}</b><span>${r}${r === 'Coordinator' ? 's' : r === 'Admin' ? 's' : 's'}</span></div>`).join('')}</div>
      <div class="card table-card"><table class="table stack">
        <thead><tr><th>Name</th><th>Email</th><th>Title</th><th>Role</th><th>Joined</th><th></th></tr></thead>
        <tbody>${users.map(u => `<tr>
          <td><span class="who-cell"><span class="avatar sm">${esc(initials(u.name))}</span><b>${esc(u.name)}</b></span></td>
          <td>${esc(u.email)}</td><td>${esc(u.title || '-')}</td>
          <td><select data-role="${esc(u.id)}" ${u.id === me.id ? 'disabled title="You cannot change your own role"' : ''} aria-label="Role">${ROLES.map(r => `<option ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}</select></td>
          <td>${fmtDate((u.created_at || '').slice(0, 10))}</td>
          <td class="row-actions">${u.id !== me.id ? `<button class="icon-btn sm" data-del-user="${esc(u.id)}" aria-label="Delete user"><i class="fa-solid fa-trash"></i></button>` : ''}</td>
        </tr>`).join('')}</tbody></table></div>`;

    $$('[data-role]', el).forEach(s => s.onchange = () => {
      const u = Store.get('users', s.dataset.role);
      Store.put('users', { ...u, role: s.value });
      Store.log(`${me.name} made ${u.name} a ${s.value}`, 'fa-user-shield');
      toast(`${u.name} is now ${s.value}`);
    });
    $$('[data-del-user]', el).forEach(b => b.onclick = async () => {
      const u = Store.get('users', b.dataset.delUser);
      if (u && await askConfirm(`Delete the account of ${u.name}?`)) { Store.remove('users', u.id); toast('User deleted'); }
    });
    $('#us-add', el).onclick = () => openModal({
      title: 'Add a user',
      body: `<form id="nu-form" class="form-grid" novalidate>
        <label class="span2">Full name *<input name="name" required></label>
        <label>Email *<input name="email" type="email" required></label>
        <label>Role<select name="role">${ROLES.map(r => `<option ${r === 'Coordinator' ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        <label>Title<input name="title" placeholder="e.g. Maths teacher"></label>
        <label>Temporary password *<input name="password" required value="welcome123"></label>
        <p class="form-error span2" id="nu-error"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">Add user</button></div>
      </form>`,
      onOpen(root) {
        $('#nu-form', root).addEventListener('submit', async ev => {
          ev.preventDefault();
          const d = formData(ev.target);
          const email = d.email.toLowerCase();
          if (!d.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('#nu-error', root).textContent = 'Name and a valid email please.'; return; }
          if (Store.all('users').some(u => u.email === email)) { $('#nu-error', root).textContent = 'That email already has an account.'; return; }
          if (d.password.length < 6) { $('#nu-error', root).textContent = 'Password needs 6+ characters.'; return; }
          Store.put('users', { id: newId('u'), name: d.name, email, role: d.role, title: d.title, phone: '', password: await hashPassword(d.password), created_at: new Date().toISOString() });
          Store.log(`${me.name} added ${d.name} as ${d.role}`, 'fa-user-plus');
          closeModal();
          toast('User added');
        });
      }
    });
  }
};

/* ---------- Profile ---------- */
Pages.profile = {
  title: 'My Profile',
  keepWhileEditing: true,
  dirty: false,
  isDirty() { return this.dirty; },
  render(el) {
    this.dirty = false;
    const u = Auth.user();
    const s = Store.settings();
    el.innerHTML = `
      ${pageHead('My profile', esc(u.email) + ' &middot; ' + esc(u.role))}
      <div class="overview-grid">
        <form class="card stack-form" id="pf-form">
          <h3>Details</h3>
          <label>Full name<input name="name" value="${esc(u.name)}" required></label>
          <label>Title<input name="title" value="${esc(u.title || '')}"></label>
          <label>Phone<input name="phone" value="${esc(u.phone || '')}"></label>
          <button class="btn primary">Save details</button>
        </form>
        <form class="card stack-form" id="pw-form">
          <h3>Change password</h3>
          <label>Current password<input type="password" name="old" required></label>
          <label>New password<input type="password" name="pw" required minlength="6"></label>
          <p class="form-error" id="pw-error"></p>
          <button class="btn ghost">Update password</button>
        </form>
        ${u.role === 'Admin' ? `
        <form class="card stack-form" id="school-form">
          <h3>School details</h3>
          <label>School name<input name="schoolName" value="${esc(s.schoolName)}"></label>
          <label>Academic year<input name="academicYear" value="${esc(s.academicYear)}"></label>
          <label>City<input name="city" value="${esc(s.city || '')}"></label>
          <label class="check-row"><input type="checkbox" name="emailNotifications" ${s.emailNotifications ? 'checked' : ''}> Send (simulated) email notices automatically</label>
          <button class="btn primary">Save school details</button>
        </form>` : ''}
        ${Store.mode() === 'local' ? `
        <div class="card">
          <h3>Demo data</h3>
          <p class="muted">Messed something up while testing? This puts all the sample events back. Your changes in this browser will be lost.</p>
          <button class="btn ghost danger-text" id="reset-demo"><i class="fa-solid fa-rotate-left"></i> Reset sample data</button>
        </div>` : ''}
      </div>`;

    // do not redraw over a half-typed form when live data arrives
    $$('form', el).forEach(f => f.addEventListener('input', () => { Pages.profile.dirty = true; }));
    $('#pf-form', el).addEventListener('submit', ev => {
      ev.preventDefault();
      const d = formData(ev.target);
      if (d.name.length < 3) return toast('Name is too short', 'error');
      Store.put('users', { ...u, name: d.name, title: d.title, phone: d.phone });
      fillUserBits();
      toast('Profile saved');
    });
    $('#pw-form', el).addEventListener('submit', async ev => {
      ev.preventDefault();
      const d = formData(ev.target);
      if (u.password !== await hashPassword(d.old)) { $('#pw-error', el).textContent = 'Current password is wrong.'; return; }
      if (d.pw.length < 6) { $('#pw-error', el).textContent = 'New password needs 6+ characters.'; return; }
      Store.put('users', { ...u, password: await hashPassword(d.pw) });
      ev.target.reset();
      toast('Password changed');
    });
    const sf = $('#school-form', el);
    if (sf) sf.addEventListener('submit', ev => {
      ev.preventDefault();
      const d = formData(sf);
      Store.put('settings', { ...s, id: 'app', schoolName: d.schoolName || s.schoolName, academicYear: d.academicYear, city: d.city, emailNotifications: sf.emailNotifications.checked });
      fillUserBits();
      toast('School details saved');
    });
    const rd = $('#reset-demo', el);
    if (rd) rd.onclick = async () => {
      if (!(await askConfirm('Reset everything to the sample data?', 'Reset'))) return;
      const id = u.id;
      await Store.resetDemo();
      if (!Store.get('users', id)) { Auth.logout(); showLogin(); return; }
      toast('Sample data restored');
    };
  }
};
