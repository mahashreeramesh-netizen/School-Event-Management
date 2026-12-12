/* ==========================================================
   EventSchool - planning.js
   Schedule planning, resources, budget tracking, the photo
   gallery and feedback collection.
   Each module has a full page + a "block" used inside the
   event detail tabs.
   ========================================================== */

const Planning = {
  schedEvent: '',
  resFilters: { event: '', type: '', status: '' },
  budFilters: { event: '', type: '' },
  galEvent: '',
  fbEvent: '',

  defaultEvent() {
    const T = todayStr();
    const next = Store.all('events').filter(e => eventEnd(e) >= T && e.status !== 'Cancelled').sort((a, b) => a.date.localeCompare(b.date))[0];
    return next ? next.id : (Store.all('events')[0] || {}).id || '';
  },

  /* =============== SCHEDULE =============== */
  openSession(eventId, existing) {
    const e = Store.get('events', eventId);
    const s = existing || { date: e.date, session_title: '', speaker: '', start_time: e.start_time, end_time: e.end_time, location: e.venue };
    openModal({
      title: existing ? 'Edit session' : 'Add a session',
      body: `<form id="ss-form" class="form-grid" novalidate>
        <p class="span2 modal-sub"><i class="fa-solid fa-calendar"></i> ${esc(e.title)}</p>
        <label class="span2">Session title *<input name="session_title" required value="${esc(s.session_title)}" placeholder="e.g. Prize distribution"></label>
        <label>Speaker / in-charge<input name="speaker" value="${esc(s.speaker)}"></label>
        <label>Location<input name="location" value="${esc(s.location)}"></label>
        <label>Date<input type="date" name="date" value="${esc(s.date)}" min="${esc(e.date)}" max="${esc(eventEnd(e))}"></label>
        <span></span>
        <label>Starts *<input type="time" name="start_time" value="${esc(s.start_time)}" required></label>
        <label>Ends *<input type="time" name="end_time" value="${esc(s.end_time)}" required></label>
        <p class="form-error span2" id="ss-error"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">${existing ? 'Save' : 'Add session'}</button></div>
      </form>`,
      onOpen(root) {
        $('#ss-form', root).addEventListener('submit', ev => {
          ev.preventDefault();
          const d = formData(ev.target);
          const err = $('#ss-error', root);
          if (!d.session_title) { err.textContent = 'Give the session a title.'; return; }
          if (timeToMin(d.end_time) <= timeToMin(d.start_time)) { err.textContent = 'End time must be after the start time.'; return; }
          if (d.date < e.date || d.date > eventEnd(e)) { err.textContent = 'Date must be within the event dates.'; return; }
          const item = { ...(existing || { id: newId('s'), event_id: eventId }), ...d, speaker: d.speaker || '-' };
          Store.put('schedules', item);
          Store.log(`${Auth.user().name} ${existing ? 'updated' : 'added'} the session "${item.session_title}" to ${e.title}`, 'fa-clock');
          closeModal();
          toast(existing ? 'Session updated' : 'Session added');
        });
      }
    });
  },

  // timeline for one event, grouped by day, with overlap warnings
  timeline(eventId) {
    const list = Store.where('schedules', s => s.event_id === eventId).sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));
    if (!list.length) return emptyState('No sessions yet. Add the first one to build the running order.', 'fa-clock');
    const canEdit = Auth.can('manage-schedule');
    const days = [...new Set(list.map(s => s.date))];
    return days.map(day => {
      const items = list.filter(s => s.date === day);
      return `<div class="tl-day"><h4>${fmtDay(day)}</h4><ol class="timeline">${items.map(s => {
        const clash = items.find(o => o.id !== s.id && o.location && o.location === s.location && timeToMin(o.start_time) < timeToMin(s.end_time) && timeToMin(o.end_time) > timeToMin(s.start_time));
        return `<li class="${clash ? 'clash' : ''}">
          <time>${fmtTime(s.start_time)}<small>${fmtTime(s.end_time)}</small></time>
          <div class="tl-card">
            <b>${esc(s.session_title)}</b>
            <span><i class="fa-solid fa-user"></i> ${esc(s.speaker)} &nbsp; <i class="fa-solid fa-location-dot"></i> ${esc(s.location || '-')}</span>
            ${clash ? `<span class="clash-note"><i class="fa-solid fa-triangle-exclamation"></i> Overlaps with "${esc(clash.session_title)}" in the same place</span>` : ''}
            ${canEdit ? `<div class="tl-actions"><button class="icon-btn sm" data-edit-ss="${esc(s.id)}" aria-label="Edit"><i class="fa-solid fa-pen"></i></button><button class="icon-btn sm" data-del-ss="${esc(s.id)}" aria-label="Delete"><i class="fa-solid fa-trash"></i></button></div>` : ''}
          </div></li>`;
      }).join('')}</ol></div>`;
    }).join('');
  },

  wireTimeline(root) {
    $$('[data-edit-ss]', root).forEach(b => b.onclick = () => { const s = Store.get('schedules', b.dataset.editSs); Planning.openSession(s.event_id, s); });
    $$('[data-del-ss]', root).forEach(b => b.onclick = async () => {
      const s = Store.get('schedules', b.dataset.delSs);
      if (s && await askConfirm(`Delete the session "${s.session_title}"?`)) { Store.remove('schedules', s.id); toast('Session deleted'); }
    });
  },

  scheduleBlock(body, eventId) {
    body.innerHTML = `<div class="card"><div class="card-head"><h3>Running order</h3>
      ${Auth.can('manage-schedule') ? '<button class="btn primary sm" id="sb-add"><i class="fa-solid fa-plus"></i> Add session</button>' : ''}</div>
      ${Planning.timeline(eventId)}</div>`;
    const add = $('#sb-add', body); if (add) add.onclick = () => Planning.openSession(eventId);
    Planning.wireTimeline(body);
  },

  /* =============== RESOURCES =============== */
  openResource(eventId, existing) {
    const r = existing || { event_id: eventId || '', resource_name: '', type: 'Equipment', quantity: 1, status: 'Requested', cost: 0 };
    openModal({
      title: existing ? 'Edit resource' : 'Add a resource',
      body: `<form id="rs-form" class="form-grid" novalidate>
        <label class="span2">Event *<select name="event_id">${eventOptions(r.event_id)}</select></label>
        <label class="span2">Resource *<input name="resource_name" required value="${esc(r.resource_name)}" placeholder="e.g. Projector, Seminar Hall, chart paper"></label>
        <label>Type<select name="type">${RESOURCE_TYPES.map(t => `<option ${t === r.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Quantity<input type="number" name="quantity" min="1" value="${esc(r.quantity)}"></label>
        <label>Status<select name="status">${RESOURCE_STATUS.map(t => `<option ${t === r.status ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Cost (₹, if any)<input type="number" name="cost" min="0" value="${esc(r.cost)}"></label>
        <p class="form-error span2" id="rs-error"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">${existing ? 'Save' : 'Add'}</button></div>
      </form>`,
      onOpen(root) {
        $('#rs-form', root).addEventListener('submit', ev => {
          ev.preventDefault();
          const d = formData(ev.target);
          if (!d.resource_name) { $('#rs-error', root).textContent = 'What is the resource called?'; return; }
          // venue double booking check
          if (d.type === 'Venue') {
            const e = Store.get('events', d.event_id);
            const other = Store.where('resources', x => x.type === 'Venue' && x.id !== (existing && existing.id) && x.status !== 'Returned' &&
              x.resource_name.toLowerCase() === d.resource_name.toLowerCase() && x.event_id !== d.event_id)
              .map(x => Store.get('events', x.event_id)).find(o => o && o.status !== 'Cancelled' && o.date <= eventEnd(e) && eventEnd(o) >= e.date);
            if (other) { $('#rs-error', root).textContent = `${d.resource_name} is already booked for ${other.title} on ${fmtDate(other.date)}.`; return; }
          }
          const item = { ...(existing || { id: newId('rs') }), ...d, quantity: Math.max(1, parseInt(d.quantity, 10) || 1), cost: Math.max(0, Number(d.cost) || 0) };
          Store.put('resources', item);
          Store.log(`${Auth.user().name} ${existing ? 'updated' : 'requested'} ${item.quantity} x ${item.resource_name} for ${eventName(item.event_id)}`, 'fa-box');
          closeModal();
          toast('Resource saved');
        });
      }
    });
  },

  resourceTable(list, showEvent) {
    if (!list.length) return emptyState('No resources listed.', 'fa-box-open');
    const icon = { Venue: 'fa-building', Equipment: 'fa-plug', Material: 'fa-paperclip', Transport: 'fa-bus', Food: 'fa-utensils' };
    return `<div class="table-card"><table class="table stack">
      <thead><tr><th>Resource</th>${showEvent ? '<th>Event</th>' : ''}<th>Type</th><th>Qty</th><th>Cost</th><th>Status</th><th></th></tr></thead>
      <tbody>${list.map(r => `<tr>
        <td><b>${esc(r.resource_name)}</b></td>
        ${showEvent ? `<td><a href="#event-${esc(r.event_id)}">${esc(eventName(r.event_id))}</a></td>` : ''}
        <td><span class="rtype"><i class="fa-solid ${icon[r.type] || 'fa-box'}"></i> ${esc(r.type)}</span></td>
        <td>${esc(r.quantity)}</td><td>${r.cost ? rupees(r.cost) : '-'}</td>
        <td><select class="mini-select rs-${esc(r.status.split(' ')[0].toLowerCase())}" data-rs-status="${esc(r.id)}" aria-label="Status">${RESOURCE_STATUS.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
        <td class="row-actions"><button class="icon-btn sm" data-edit-rs="${esc(r.id)}" aria-label="Edit"><i class="fa-solid fa-pen"></i></button><button class="icon-btn sm" data-del-rs="${esc(r.id)}" aria-label="Delete"><i class="fa-solid fa-trash"></i></button></td>
      </tr>`).join('')}</tbody></table></div>`;
  },

  wireResources(root) {
    $$('[data-rs-status]', root).forEach(s => s.onchange = () => {
      const r = Store.get('resources', s.dataset.rsStatus);
      Store.put('resources', { ...r, status: s.value });
      Store.log(`${r.resource_name} for ${eventName(r.event_id)} is now ${s.value}`, 'fa-box');
    });
    $$('[data-edit-rs]', root).forEach(b => b.onclick = () => Planning.openResource(null, Store.get('resources', b.dataset.editRs)));
    $$('[data-del-rs]', root).forEach(b => b.onclick = async () => {
      const r = Store.get('resources', b.dataset.delRs);
      if (r && await askConfirm(`Remove ${r.resource_name}?`)) { Store.remove('resources', r.id); toast('Resource removed'); }
    });
  },

  resourceBlock(body, eventId) {
    const list = Store.where('resources', r => r.event_id === eventId);
    body.innerHTML = `<div class="card"><div class="card-head"><h3>Venues, equipment & materials</h3><button class="btn primary sm" id="rb-add-res"><i class="fa-solid fa-plus"></i> Add</button></div>${Planning.resourceTable(list)}</div>`;
    $('#rb-add-res', body).onclick = () => Planning.openResource(eventId);
    Planning.wireResources(body);
  },

  /* =============== BUDGET =============== */
  openBudget(eventId, existing) {
    const b = existing || { event_id: eventId || '', category: 'Decoration', description: '', amount: '', type: 'Expense', date: todayStr() };
    openModal({
      title: existing ? 'Edit entry' : 'Add income / expense',
      body: `<form id="bd-form" class="form-grid" novalidate>
        <div class="span2 seg big" role="group">${['Expense', 'Income'].map(t => `<label class="seg-opt"><input type="radio" name="type" value="${t}" ${t === b.type ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
        <label class="span2">Event *<select name="event_id">${eventOptions(b.event_id)}</select></label>
        <label>Category<select name="category">${BUDGET_CATEGORIES.map(c => `<option ${c === b.category ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label>Amount (₹) *<input type="number" name="amount" min="1" value="${esc(b.amount)}" required></label>
        <label class="span2">Description *<input name="description" value="${esc(b.description)}" placeholder="e.g. Trophies from Sri Ganesh Stores"></label>
        <label>Date<input type="date" name="date" value="${esc(b.date)}"></label>
        <p class="form-error span2" id="bd-error"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">${existing ? 'Save' : 'Add entry'}</button></div>
      </form>`,
      onOpen(root) {
        $('#bd-form', root).addEventListener('submit', ev => {
          ev.preventDefault();
          const d = formData(ev.target);
          const amount = Number(d.amount);
          if (!amount || amount <= 0) { $('#bd-error', root).textContent = 'Enter an amount above zero.'; return; }
          if (!d.description) { $('#bd-error', root).textContent = 'Add a short description.'; return; }
          const item = { ...(existing || { id: newId('b') }), ...d, amount };
          Store.put('budget', item);
          const e = Store.get('events', item.event_id);
          Store.log(`${Auth.user().name} added ${item.type === 'Income' ? 'income' : 'an expense'} of ${rupees(amount)} to ${e ? e.title : ''}`, 'fa-indian-rupee-sign');
          if (e && item.type === 'Expense') {
            const spent = sum(Store.where('budget', x => x.event_id === e.id && x.type === 'Expense'), x => x.amount);
            if (spent > e.budget) toast(`Heads up: ${e.title} is ${rupees(spent - e.budget)} over budget`, 'error');
          }
          closeModal();
          toast('Saved');
        });
      }
    });
  },

  budgetNumbers(eventId) {
    const e = Store.get('events', eventId);
    const list = Store.where('budget', b => b.event_id === eventId);
    const income = sum(list.filter(b => b.type === 'Income'), b => b.amount);
    const spent = sum(list.filter(b => b.type === 'Expense'), b => b.amount);
    return { allocated: e ? Number(e.budget) || 0 : 0, income, spent, list };
  },

  entriesTable(list, showEvent) {
    if (!list.length) return emptyState('No money in or out yet.', 'fa-wallet');
    const canEdit = Auth.can('manage-budget');
    return `<div class="table-card"><table class="table stack">
      <thead><tr><th>Date</th><th>Description</th>${showEvent ? '<th>Event</th>' : ''}<th>Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${list.map(b => `<tr>
        <td>${fmtDate(b.date)}</td><td>${esc(b.description)}</td>
        ${showEvent ? `<td><a href="#event-${esc(b.event_id)}">${esc(eventName(b.event_id))}</a></td>` : ''}
        <td>${esc(b.category)}</td>
        <td class="num ${b.type === 'Income' ? 'plus' : 'minus'}">${b.type === 'Income' ? '+' : '-'} ${rupees(b.amount)}</td>
        <td class="row-actions">${canEdit ? `<button class="icon-btn sm" data-edit-bd="${esc(b.id)}" aria-label="Edit"><i class="fa-solid fa-pen"></i></button><button class="icon-btn sm" data-del-bd="${esc(b.id)}" aria-label="Delete"><i class="fa-solid fa-trash"></i></button>` : ''}</td>
      </tr>`).join('')}</tbody></table></div>`;
  },

  wireBudget(root) {
    $$('[data-edit-bd]', root).forEach(b => b.onclick = () => Planning.openBudget(null, Store.get('budget', b.dataset.editBd)));
    $$('[data-del-bd]', root).forEach(b => b.onclick = async () => {
      const x = Store.get('budget', b.dataset.delBd);
      if (x && await askConfirm(`Delete "${x.description}" (${rupees(x.amount)})?`)) { Store.remove('budget', x.id); toast('Entry deleted'); }
    });
  },

  budgetBlock(body, eventId) {
    const n = Planning.budgetNumbers(eventId);
    const left = n.allocated - n.spent;
    const cats = BUDGET_CATEGORIES.map(c => ({ label: c, value: sum(n.list.filter(b => b.type === 'Expense' && b.category === c), b => b.amount) })).filter(c => c.value);
    body.innerHTML = `
      <div class="money-row">
        <div><span>Planned budget</span><b>${rupees(n.allocated)}</b></div>
        <div><span>Money in</span><b class="plus">${rupees(n.income)}</b></div>
        <div><span>Spent</span><b class="minus">${rupees(n.spent)}</b></div>
        <div class="${left < 0 ? 'over' : ''}"><span>${left < 0 ? 'Over budget' : 'Left to spend'}</span><b>${rupees(Math.abs(left))}</b></div>
      </div>
      <div class="budget-meter"><i style="width:${pct(n.spent, n.allocated)}%" class="${left < 0 ? 'over' : ''}"></i></div>
      <div class="overview-grid">
        <div class="card"><div class="card-head"><h3>Entries</h3>${Auth.can('manage-budget') ? '<button class="btn primary sm" id="bb-add"><i class="fa-solid fa-plus"></i> Add</button>' : ''}</div>
          ${Planning.entriesTable(n.list.slice().sort((a, b) => b.date.localeCompare(a.date)))}</div>
        <div class="card"><h3>Where the money went</h3>${Charts.bars(cats.sort((a, b) => b.value - a.value), { format: rupees })}</div>
      </div>`;
    const add = $('#bb-add', body); if (add) add.onclick = () => Planning.openBudget(eventId);
    Planning.wireBudget(body);
  },

  /* =============== GALLERY =============== */
  openUpload(eventId) {
    openModal({
      title: 'Upload photos',
      body: `<form id="up-form" class="form-grid" novalidate>
        <label class="span2">Event *<select name="event_id">${eventOptions(eventId)}</select></label>
        <label class="span2 drop" id="drop"><i class="fa-solid fa-cloud-arrow-up"></i><span>Click to choose photos or drop them here</span><small>JPG / PNG - resized automatically</small><input type="file" accept="image/*" multiple id="up-files" hidden></label>
        <div class="span2 up-preview" id="up-preview"></div>
        <label class="span2">Caption<input name="caption" placeholder="e.g. Class 7 winning the relay"></label>
        <p class="form-error span2" id="up-error"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" id="up-btn">Upload</button></div>
      </form>`,
      onOpen(root) {
        let files = [];
        const show = () => { $('#up-preview', root).innerHTML = files.map(f => `<img src="${f}" alt="">`).join(''); };
        const take = async list => {
          for (const f of Array.from(list).slice(0, 6)) {
            try { files.push(await shrinkImage(f)); } catch (err) { $('#up-error', root).textContent = err.message; }
          }
          show();
        };
        $('#up-files', root).addEventListener('change', e => take(e.target.files));
        const drop = $('#drop', root);
        drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
        drop.addEventListener('dragleave', () => drop.classList.remove('over'));
        drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files); });
        $('#up-form', root).addEventListener('submit', ev => {
          ev.preventDefault();
          const d = formData(ev.target);
          if (!files.length) { $('#up-error', root).textContent = 'Choose at least one photo.'; return; }
          files.forEach((src, i) => Store.put('gallery', { id: newId('g') + i, event_id: d.event_id, image_url: src, caption: d.caption || 'Photo from ' + eventName(d.event_id), upload_date: todayStr(), uploaded_by: Auth.user().id }));
          Store.log(`${Auth.user().name} uploaded ${files.length} photo${files.length > 1 ? 's' : ''} to ${eventName(d.event_id)}`, 'fa-image');
          closeModal();
          toast('Photos uploaded');
        });
      }
    });
  },

  photoGrid(list) {
    if (!list.length) return emptyState('No photos yet. Be the first to add one!', 'fa-camera');
    return `<div class="gallery">${list.map((g, i) => `
      <figure class="photo" data-photo="${i}" tabindex="0">
        <div class="photo-img">${Art.picture(g.image_url, 'party', g.id, g.caption)}</div>
        <figcaption><span>${esc(g.caption)}</span><small>${esc(eventName(g.event_id))} &middot; ${fmtDate(g.upload_date)}</small></figcaption>
      </figure>`).join('')}</div>`;
  },

  wireGallery(root, list) {
    $$('[data-photo]', root).forEach(f => {
      const open = () => Planning.lightbox(list, Number(f.dataset.photo));
      f.onclick = open;
      f.onkeydown = e => { if (e.key === 'Enter') open(); };
    });
  },

  lightbox(list, index) {
    let i = index;
    openModal({
      title: 'Photo',
      wide: true,
      body: `<div class="lightbox"><div class="lb-img" id="lb-img"></div>
        <div class="lb-bar"><button class="icon-btn" id="lb-prev" aria-label="Previous"><i class="fa-solid fa-chevron-left"></i></button>
        <div class="lb-cap" id="lb-cap"></div>
        <button class="icon-btn" id="lb-next" aria-label="Next"><i class="fa-solid fa-chevron-right"></i></button></div>
        <div class="form-actions" id="lb-actions"></div></div>`,
      onOpen(root) {
        const draw = () => {
          const g = list[i];
          $('#lb-img', root).innerHTML = Art.picture(g.image_url, 'party', g.id, g.caption);
          $('#lb-cap', root).innerHTML = `<b>${esc(g.caption)}</b><small>${esc(eventName(g.event_id))} &middot; by ${esc(userName(g.uploaded_by))} &middot; ${fmtDate(g.upload_date)} &middot; ${i + 1}/${list.length}</small>`;
          const me = Auth.user();
          $('#lb-actions', root).innerHTML = (me.id === g.uploaded_by || Auth.can('manage-events')) ? '<button class="btn ghost sm danger-text" id="lb-del"><i class="fa-solid fa-trash"></i> Delete photo</button>' : '';
          const del = $('#lb-del', root);
          if (del) del.onclick = () => { Store.remove('gallery', g.id); closeModal(); toast('Photo deleted'); };
        };
        const step = n => { i = (i + n + list.length) % list.length; draw(); };
        $('#lb-prev', root).onclick = () => step(-1);
        $('#lb-next', root).onclick = () => step(1);
        root.onkeydown = e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); };
        draw();
        $('#lb-next', root).focus();
      }
    });
  },

  galleryBlock(body, eventId) {
    const list = Store.where('gallery', g => g.event_id === eventId).sort((a, b) => b.upload_date.localeCompare(a.upload_date));
    body.innerHTML = `<div class="card"><div class="card-head"><h3>${list.length} photos</h3>${Auth.can('upload-photo') ? '<button class="btn primary sm" id="gb-up"><i class="fa-solid fa-upload"></i> Upload</button>' : ''}</div>${Planning.photoGrid(list)}</div>`;
    const up = $('#gb-up', body); if (up) up.onclick = () => Planning.openUpload(eventId);
    Planning.wireGallery(body, list);
  },

  /* =============== FEEDBACK =============== */
  openFeedback(eventId) {
    const u = Auth.user();
    const done = Store.all('events').filter(e => e.status === 'Completed' || e.status === 'In Progress');
    openModal({
      title: 'Share feedback',
      body: `<form id="fb-form" class="form-grid" novalidate>
        <label class="span2">Event *<select name="event_id">${done.map(e => `<option value="${esc(e.id)}" ${e.id === eventId ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}</select></label>
        <label>Name<input name="name" value="${esc(u.name)}"></label>
        <label>I am a<select name="participant_type">${PARTICIPANT_TYPES.map(t => `<option>${t}</option>`).join('')}</select></label>
        <fieldset class="span2 stars-input"><legend>Rating *</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" id="star${n}" value="${n}"><label for="star${n}" title="${n} star${n > 1 ? 's' : ''}"><i class="fa-solid fa-star"></i></label>`).join('')}</fieldset>
        <label class="span2">Comments<textarea name="comment" rows="3" placeholder="What went well? What should we change next time?"></textarea></label>
        <p class="form-error span2" id="fb-error"></p>
        <div class="form-actions span2"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">Send feedback</button></div>
      </form>`,
      onOpen(root) {
        $('#fb-form', root).addEventListener('submit', ev => {
          ev.preventDefault();
          const d = formData(ev.target);
          if (!d.event_id) { $('#fb-error', root).textContent = 'Feedback opens once an event has started.'; return; }
          if (!d.rating) { $('#fb-error', root).textContent = 'Please pick a star rating.'; return; }
          Store.put('feedback', { id: newId('f'), event_id: d.event_id, name: d.name || 'Anonymous', participant_type: d.participant_type, rating: Number(d.rating), comment: d.comment, date: todayStr() });
          Store.log(`${d.name || 'Someone'} rated ${eventName(d.event_id)} ${d.rating}/5`, 'fa-star');
          closeModal();
          toast('Thank you for the feedback!');
        });
      }
    });
  },

  stars(n) {
    return `<span class="stars" aria-label="${n} out of 5">${[1, 2, 3, 4, 5].map(i => `<i class="fa-${i <= Math.round(n) ? 'solid' : 'regular'} fa-star"></i>`).join('')}</span>`;
  },

  feedbackList(list) {
    if (!list.length) return emptyState('No feedback yet.', 'fa-comment-dots');
    return `<ul class="fb-list">${list.map(f => `<li>
      <div class="fb-top"><b>${esc(f.name)}</b><small>${esc(f.participant_type)} &middot; ${fmtDate(f.date)}</small>${Planning.stars(f.rating)}</div>
      ${f.comment ? `<p>${esc(f.comment)}</p>` : ''}
      <small class="muted">${esc(eventName(f.event_id))}</small></li>`).join('')}</ul>`;
  },

  feedbackBlock(body, eventId) {
    const list = Store.where('feedback', f => f.event_id === eventId).sort((a, b) => b.date.localeCompare(a.date));
    const e = Store.get('events', eventId);
    const canGive = e.status === 'Completed' || e.status === 'In Progress';
    const avg = list.length ? sum(list, f => f.rating) / list.length : 0;
    body.innerHTML = `<div class="card"><div class="card-head"><h3>${list.length ? `${avg.toFixed(1)} / 5 ${Planning.stars(avg)}` : 'Feedback'}</h3>
      ${canGive ? '<button class="btn primary sm" id="fbb-add"><i class="fa-solid fa-star"></i> Give feedback</button>' : '<small class="muted">Opens when the event starts</small>'}</div>
      ${Planning.feedbackList(list)}</div>`;
    const add = $('#fbb-add', body); if (add) add.onclick = () => Planning.openFeedback(eventId);
  }
};

/* ---------- Schedule page ---------- */
Pages.schedule = {
  title: 'Schedule Planning',
  render(el) {
    if (!Store.get('events', Planning.schedEvent)) Planning.schedEvent = Planning.defaultEvent();
    const e = Store.get('events', Planning.schedEvent);
    el.innerHTML = `
      ${pageHead('Schedule planning', 'Sessions, speakers and timings for each event. Overlapping sessions in the same place are flagged.',
        e && Auth.can('manage-schedule') ? '<button class="btn primary" id="sc-add"><i class="fa-solid fa-plus"></i> Add session</button>' : '')}
      <div class="filters card"><select id="sc-event" aria-label="Event">${eventOptions(Planning.schedEvent)}</select>
        ${e ? `<span class="filter-note">${fmtDay(e.date)}${e.end_date ? ' - ' + fmtDay(e.end_date) : ''} &middot; ${esc(e.venue)}</span>` : ''}</div>
      <div class="card">${e ? Planning.timeline(e.id) : emptyState('Create an event first.')}</div>`;
    $('#sc-event', el).onchange = ev => { Planning.schedEvent = ev.target.value; Router.draw(); };
    const add = $('#sc-add', el); if (add) add.onclick = () => Planning.openSession(e.id);
    Planning.wireTimeline(el);
  }
};

/* ---------- Resources page ---------- */
Pages.resources = {
  title: 'Resource Management',
  perm: 'manage-resources',
  render(el) {
    const f = Planning.resFilters;
    const all = Store.all('resources');
    const list = all.filter(r => (!f.event || r.event_id === f.event) && (!f.type || r.type === f.type) && (!f.status || r.status === f.status))
      .sort((a, b) => eventName(a.event_id).localeCompare(eventName(b.event_id)));
    el.innerHTML = `
      ${pageHead('Resources', 'Venues, equipment and materials booked for each event.', '<button class="btn primary" id="rs-add"><i class="fa-solid fa-plus"></i> Add resource</button>')}
      <div class="status-strip">${RESOURCE_STATUS.map(s => `<button data-rs-filter="${s}" class="${f.status === s ? 'on' : ''}"><b>${all.filter(r => r.status === s).length}</b><span>${s}</span></button>`).join('')}</div>
      <div class="filters card">
        <select id="rs-event" aria-label="Event">${eventOptions(f.event, 'All events')}</select>
        <select id="rs-type" aria-label="Type"><option value="">All types</option>${RESOURCE_TYPES.map(t => `<option ${t === f.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
        ${f.status ? `<button class="btn ghost sm" id="rs-clear">Clear "${esc(f.status)}"</button>` : ''}
      </div>
      <div class="card">${Planning.resourceTable(list, true)}</div>`;
    $('#rs-event', el).onchange = e => { f.event = e.target.value; Router.draw(); };
    $('#rs-type', el).onchange = e => { f.type = e.target.value; Router.draw(); };
    $$('[data-rs-filter]', el).forEach(b => b.onclick = () => { f.status = f.status === b.dataset.rsFilter ? '' : b.dataset.rsFilter; Router.draw(); });
    const c = $('#rs-clear', el); if (c) c.onclick = () => { f.status = ''; Router.draw(); };
    $('#rs-add', el).onclick = () => Planning.openResource(f.event);
    Planning.wireResources(el);
  }
};

/* ---------- Budget page ---------- */
Pages.budget = {
  title: 'Budget Tracking',
  perm: 'view-budget',
  render(el) {
    const f = Planning.budFilters;
    const events = Store.all('events').filter(e => e.status !== 'Cancelled');
    const all = Store.all('budget');
    const income = sum(all.filter(b => b.type === 'Income'), b => b.amount);
    const spent = sum(all.filter(b => b.type === 'Expense'), b => b.amount);
    const planned = sum(events, e => e.budget);
    const perEvent = events.map(e => ({ e, ...Planning.budgetNumbers(e.id) })).sort((a, b) => a.e.date.localeCompare(b.e.date));
    const cats = BUDGET_CATEGORIES.map(c => ({ label: c, value: sum(all.filter(b => b.type === 'Expense' && b.category === c), b => b.amount) })).filter(c => c.value).sort((a, b) => b.value - a.value);
    const entries = all.filter(b => (!f.event || b.event_id === f.event) && (!f.type || b.type === f.type)).sort((a, b) => b.date.localeCompare(a.date));

    el.innerHTML = `
      ${pageHead('Budget', 'Money in and out for every event, in rupees.',
        `<button class="btn ghost" id="bd-export"><i class="fa-solid fa-file-csv"></i> Export CSV</button>
         ${Auth.can('manage-budget') ? '<button class="btn primary" id="bd-add"><i class="fa-solid fa-plus"></i> Add entry</button>' : ''}`)}
      <div class="money-row">
        <div><span>Planned (all events)</span><b>${rupees(planned)}</b></div>
        <div><span>Money in</span><b class="plus">${rupees(income)}</b></div>
        <div><span>Spent so far</span><b class="minus">${rupees(spent)}</b></div>
        <div><span>Cash in hand</span><b>${rupees(income - spent)}</b></div>
      </div>
      <div class="overview-grid">
        <div class="card">
          <h3>Event by event</h3>
          <div class="hbars">${perEvent.map(x => {
            const p = pct(x.spent, x.allocated); const over = x.spent > x.allocated;
            return `<div class="hbar"><div class="hbar-label"><a href="#event-${esc(x.e.id)}">${esc(x.e.title)}</a><b class="${over ? 'minus' : ''}">${rupees(x.spent)} / ${rupees(x.allocated)}</b></div>
              <div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(2, p)}%;background:${over ? 'var(--red)' : categoryInfo(x.e.category).color}"></div></div></div>`;
          }).join('')}</div>
        </div>
        <div class="card"><h3>Spending by category</h3>${Charts.bars(cats, { format: rupees })}</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>All entries</h3>
          <div class="row gap"><select id="bd-event" aria-label="Event">${eventOptions(f.event, 'All events')}</select>
          <select id="bd-type" aria-label="Type"><option value="">In + out</option><option ${f.type === 'Income' ? 'selected' : ''}>Income</option><option ${f.type === 'Expense' ? 'selected' : ''}>Expense</option></select></div></div>
        ${Planning.entriesTable(entries, true)}
      </div>`;
    $('#bd-event', el).onchange = e => { f.event = e.target.value; Router.draw(); };
    $('#bd-type', el).onchange = e => { f.type = e.target.value; Router.draw(); };
    const add = $('#bd-add', el); if (add) add.onclick = () => Planning.openBudget(f.event);
    $('#bd-export', el).onclick = () => downloadFile('eventschool-budget.csv', toCSV(entries, [
      { label: 'Date', value: 'date' }, { label: 'Event', value: b => eventName(b.event_id) }, { label: 'Type', value: 'type' },
      { label: 'Category', value: 'category' }, { label: 'Description', value: 'description' }, { label: 'Amount (INR)', value: 'amount' }]));
    Planning.wireBudget(el);
  }
};

/* ---------- Gallery page ---------- */
Pages.gallery = {
  title: 'Photo Gallery',
  render(el) {
    const list = Store.all('gallery').filter(g => !Planning.galEvent || g.event_id === Planning.galEvent).sort((a, b) => b.upload_date.localeCompare(a.upload_date));
    el.innerHTML = `
      ${pageHead('Photo gallery', 'Memories from our events. Click a photo to view it bigger.',
        Auth.can('upload-photo') ? '<button class="btn primary" id="gl-up"><i class="fa-solid fa-upload"></i> Upload photos</button>' : '')}
      <div class="filters card"><select id="gl-event" aria-label="Event">${eventOptions(Planning.galEvent, 'All events')}</select><span class="filter-note">${list.length} photos</span></div>
      ${Planning.photoGrid(list)}`;
    $('#gl-event', el).onchange = e => { Planning.galEvent = e.target.value; Router.draw(); };
    const up = $('#gl-up', el); if (up) up.onclick = () => Planning.openUpload(Planning.galEvent);
    Planning.wireGallery(el, list);
  }
};

/* ---------- Feedback page ---------- */
Pages.feedback = {
  title: 'Feedback',
  render(el) {
    const all = Store.all('feedback');
    const rated = Store.all('events').map(e => {
      const fb = all.filter(f => f.event_id === e.id);
      return { e, n: fb.length, avg: fb.length ? sum(fb, f => f.rating) / fb.length : 0 };
    }).filter(x => x.n).sort((a, b) => b.avg - a.avg);
    const list = all.filter(f => !Planning.fbEvent || f.event_id === Planning.fbEvent).sort((a, b) => b.date.localeCompare(a.date));
    el.innerHTML = `
      ${pageHead('Feedback', 'What students, parents and teachers said after each event.', '<button class="btn primary" id="fb-add"><i class="fa-solid fa-star"></i> Give feedback</button>')}
      <div class="overview-grid">
        <div class="card"><h3>Event ratings</h3>
          ${rated.length ? `<ul class="rating-list">${rated.map(x => `<li><a href="#event-${esc(x.e.id)}">${esc(x.e.title)}</a>${Planning.stars(x.avg)}<b>${x.avg.toFixed(1)}</b><small>${x.n} review${x.n > 1 ? 's' : ''}</small></li>`).join('')}</ul>` : emptyState('No ratings yet.')}
        </div>
        <div class="card"><div class="card-head"><h3>Comments</h3><select id="fb-event" aria-label="Event">${eventOptions(Planning.fbEvent, 'All events')}</select></div>${Planning.feedbackList(list)}</div>
      </div>`;
    $('#fb-event', el).onchange = e => { Planning.fbEvent = e.target.value; Router.draw(); };
    $('#fb-add', el).onclick = () => Planning.openFeedback(Planning.fbEvent);
  }
};
