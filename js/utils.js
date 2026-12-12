/* ==========================================================
   EventSchool - utils.js
   Little helper functions I kept needing everywhere:
   DOM shortcuts, escaping, dates, ids, toasts, the modal,
   CSV export and password hashing.
   ========================================================== */

// every page module registers itself here: Pages['events'] = { title, render }
const Pages = {};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// always escape anything typed by a user before putting it into innerHTML
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ---------- storage ----------
   localStorage can throw (private mode, blocked iframes) so I wrap it
   and fall back to a plain object in memory. */
function memoryStorage() {
  const data = {};
  return {
    getItem: k => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: k => { delete data[k]; }
  };
}
function safeStorage(name) {
  try {
    const s = window[name];
    s.setItem('__es_test', '1');
    s.removeItem('__es_test');
    return s;
  } catch (e) {
    return memoryStorage();
  }
}
const LS = safeStorage('localStorage');

/* ---------- ids ---------- */
function newId(prefix) {
  return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* ---------- dates ----------
   Dates are saved as 'YYYY-MM-DD' strings. new Date('2026-12-11') is
   parsed as UTC which shifts the day in India, so I parse by hand. */
function parseDate(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function todayStr() { return toDateStr(new Date()); }
function addDays(str, n) {
  const d = parseDate(str);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}
function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function fmtDate(str) {
  const d = parseDate(str);
  if (!d) return '-';
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
function fmtDay(str) {
  const d = parseDate(str);
  return d ? `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}` : '-';
}
// "14:30" -> "2:30 PM"
function fmtTime(t) {
  if (!t) return '';
  let [h, m] = t.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
}
function timeToMin(t) {
  const [h, m] = (t || '0:0').split(':').map(Number);
  return h * 60 + m;
}
// "3 min ago" style text for the activity feed
function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 45) return 'just now';
  if (diff < 3600) return Math.round(diff / 60) + ' min ago';
  if (diff < 86400) return Math.round(diff / 3600) + ' hr ago';
  if (diff < 86400 * 7) return Math.round(diff / 86400) + ' d ago';
  return fmtDate(iso.slice(0, 10));
}

/* ---------- money (Indian format) ---------- */
function rupees(n) {
  return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
}

/* ---------- small things ---------- */
function initials(name) {
  return String(name || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}
function pct(a, b) {
  return b ? Math.min(100, Math.round((a / b) * 100)) : 0;
}
function sum(list, fn) {
  return list.reduce((t, x) => t + (Number(fn(x)) || 0), 0);
}
function groupCount(list, fn) {
  const out = {};
  list.forEach(x => { const k = fn(x); out[k] = (out[k] || 0) + 1; });
  return out;
}

/* ---------- password hashing ----------
   Not real security (it is a frontend project) but at least the
   passwords are not saved as plain text. */
async function hashPassword(pw) {
  const text = 'eventschool::' + pw;
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // fallback for very old browsers / file:// in some setups
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return 'x' + (h >>> 0).toString(16);
}

/* ---------- toast messages ---------- */
function toast(msg, type = 'ok') {
  const box = $('#toasts');
  if (!box) return;
  const icons = { ok: 'fa-circle-check', error: 'fa-circle-exclamation', info: 'fa-bell', live: 'fa-tower-broadcast' };
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;
  el.innerHTML = `<i class="fa-solid ${icons[type] || icons.ok}"></i><span></span>`;
  el.querySelector('span').textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), 3600);
  setTimeout(() => el.remove(), 4000);
}

/* ---------- modal ----------
   openModal({title, body, wide, onOpen}) - body is an html string.
   I could not use confirm() because it is blocked in some embeds,
   so askConfirm() returns a promise instead. */
function openModal({ title, body, wide = false, onOpen }) {
  const root = $('#modal');
  root.innerHTML = `
    <div class="modal-card ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <h3 id="modal-title"></h3>
        <button class="icon-btn" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">${body}</div>
    </div>`;
  $('#modal-title', root).textContent = title;
  root.hidden = false;
  document.body.classList.add('no-scroll');
  root.onclick = e => { if (e.target === root || e.target.closest('[data-close]')) closeModal(); };
  if (onOpen) onOpen(root);
  const first = root.querySelector('input, select, textarea');
  if (first) setTimeout(() => first.focus(), 50);
}
function closeModal() {
  const root = $('#modal');
  root.hidden = true;
  root.innerHTML = '';
  document.body.classList.remove('no-scroll');
  document.dispatchEvent(new Event('modalclosed'));
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

function askConfirm(message, okText = 'Yes, delete') {
  return new Promise(resolve => {
    openModal({
      title: 'Are you sure?',
      body: `<p class="confirm-text"></p>
        <div class="form-actions">
          <button class="btn ghost" data-close>Cancel</button>
          <button class="btn danger" id="confirm-yes"></button>
        </div>`,
      onOpen(root) {
        $('.confirm-text', root).textContent = message;
        $('#confirm-yes', root).textContent = okText;
        $('#confirm-yes', root).onclick = () => { closeModal(); resolve(true); };
        root.addEventListener('click', e => { if (e.target.closest('[data-close]')) resolve(false); });
      }
    });
  });
}

/* ---------- forms ---------- */
function formData(form) {
  const out = {};
  new FormData(form).forEach((v, k) => { out[k] = typeof v === 'string' ? v.trim() : v; });
  return out;
}

/* ---------- CSV + downloads ---------- */
function toCSV(rows, columns) {
  const cell = v => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const head = columns.map(c => cell(c.label)).join(',');
  const body = rows.map(r => columns.map(c => cell(typeof c.value === 'function' ? c.value(r) : r[c.value])).join(','));
  return [head, ...body].join('\n');
}
function downloadFile(filename, content, mime = 'text/csv') {
  const blob = new Blob([content], { type: mime + ';charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- images ----------
   Photos are shrunk before saving so localStorage / the database
   does not fill up after a few uploads. */
function shrinkImage(file, maxSide = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('Please choose an image file'));
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Could not read that image'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read that file'));
    reader.readAsDataURL(file);
  });
}

function debounce(fn, ms = 200) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

/* On phones the tables turn into cards (see .stack in style.css).
   This copies each column heading into a data-l attribute so the
   CSS can show the label next to every value. */
new MutationObserver(() => {
  document.querySelectorAll('table.stack td:not([data-l])').forEach(td => {
    const table = td.closest('table');
    const head = table && table.tHead && table.tHead.rows[0];
    td.dataset.l = head && head.cells[td.cellIndex] ? head.cells[td.cellIndex].textContent : '';
  });
}).observe(document.documentElement, { childList: true, subtree: true });
