/* ==========================================================
   EventSchool - store.js
   The data layer. Every page reads and writes through Store
   instead of touching localStorage directly.

   - Data lives in JavaScript arrays (one per collection), as the
     task sheet asks, and is saved to localStorage.
   - If another tab changes something, the browser fires a
     "storage" event and we reload that collection, so two tabs
     (say the registration desk and the dashboard) stay in sync.
   - If a cloud adapter is set on window.EventSchoolCloud, the
     same arrays are synced with an online database instead
     (I used this for the hosted demo).
   ========================================================== */

const Store = (() => {
  const COLLECTIONS = ['users', 'events', 'registrations', 'schedules', 'resources', 'volunteers', 'budget', 'gallery', 'feedback', 'notifications', 'activity', 'settings'];
  const PREFIX = 'eventschool.';
  const DATA_VERSION = '3';

  const data = {};
  const listeners = [];
  let backend = null;

  COLLECTIONS.forEach(c => { data[c] = []; });

  function emit(coll, source) {
    listeners.forEach(fn => {
      try { fn(coll, source); } catch (err) { console.error(err); }
    });
  }

  /* ----- localStorage version ----- */
  const local = {
    name: 'local',
    async init() {
      if (LS.getItem(PREFIX + 'version') !== DATA_VERSION) await this.seed();
      COLLECTIONS.forEach(c => {
        try { data[c] = JSON.parse(LS.getItem(PREFIX + c)) || []; } catch (e) { data[c] = []; }
      });
      // another tab saved something
      window.addEventListener('storage', e => {
        if (!e.key || !e.key.startsWith(PREFIX)) return;
        const coll = e.key.slice(PREFIX.length);
        if (!COLLECTIONS.includes(coll)) return;
        try { data[coll] = JSON.parse(e.newValue) || []; } catch (err) { data[coll] = []; }
        emit(coll, 'remote');
      });
    },
    async seed() {
      const seed = await SeedData.build(hashPassword);
      COLLECTIONS.forEach(c => LS.setItem(PREFIX + c, JSON.stringify(seed[c] || [])));
      LS.setItem(PREFIX + 'version', DATA_VERSION);
    },
    save(coll) {
      try { LS.setItem(PREFIX + coll, JSON.stringify(data[coll])); }
      catch (e) { toast('Browser storage is full - try deleting some photos.', 'error'); }
    },
    write(coll) { this.save(coll); },
    remove(coll) { this.save(coll); }
  };

  return {
    COLLECTIONS,

    async init() {
      if (window.EventSchoolCloud) {
        try {
          backend = await window.EventSchoolCloud.connect({
            collections: COLLECTIONS,
            setCollection(coll, items) { data[coll] = items; emit(coll, 'remote'); }
          });
        } catch (err) {
          console.warn('Online database not reachable, using browser storage', err);
          backend = null;
        }
      }
      if (!backend) {
        backend = local;
        await local.init();
      }
      return backend.name;
    },

    mode() { return backend ? backend.name : 'local'; },
    all(coll) { return data[coll] || []; },
    get(coll, id) { return (data[coll] || []).find(x => String(x.id) === String(id)) || null; },
    where(coll, fn) { return (data[coll] || []).filter(fn); },

    // add or update one item (matched by id)
    put(coll, item) {
      const list = data[coll].slice();
      const i = list.findIndex(x => String(x.id) === String(item.id));
      if (i >= 0) list[i] = item; else list.push(item);
      data[coll] = list;
      const p = backend.write(coll, item);
      if (p && p.catch) p.catch(err => { console.error(err); toast('Could not save - check your connection', 'error'); });
      emit(coll, 'self');
      return item;
    },

    remove(coll, id) {
      data[coll] = data[coll].filter(x => String(x.id) !== String(id));
      const p = backend.remove(coll, id);
      if (p && p.catch) p.catch(err => { console.error(err); toast('Could not delete - check your connection', 'error'); });
      emit(coll, 'self');
    },

    onChange(fn) { listeners.push(fn); },

    settings() {
      return data.settings.find(s => s.id === 'app') || { id: 'app', schoolName: 'Our School', academicYear: '2026-27', city: '', emailNotifications: true };
    },

    // writes an entry to the "staffroom log" (activity feed)
    log(text, icon = 'fa-circle-info') {
      const u = Auth.user();
      this.put('activity', { id: newId('a'), text, icon, at: new Date().toISOString(), user_id: u ? u.id : '' });
      // keep the log short
      const extra = data.activity.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(80);
      extra.forEach(a => this.remove('activity', a.id));
    },

    async resetDemo() {
      COLLECTIONS.forEach(c => LS.removeItem(PREFIX + c));
      LS.removeItem(PREFIX + 'version');
      await local.seed();
      COLLECTIONS.forEach(c => { data[c] = JSON.parse(LS.getItem(PREFIX + c)) || []; emit(c, 'self'); });
    }
  };
})();
