/* ==========================================================
   EventSchool - charts.js
   Tiny chart helpers (no library). Bars and columns are plain
   divs with a % size, the donut is an SVG circle trick.
   ========================================================== */

const Charts = {
  // horizontal bars: [{label, value, color, note}]
  bars(items, { format = v => v, max } = {}) {
    if (!items.length) return '<p class="muted small">Nothing to show yet.</p>';
    const top = max || Math.max(...items.map(i => i.value), 1);
    return `<div class="hbars">${items.map(i => `
      <div class="hbar">
        <div class="hbar-label"><span>${esc(i.label)}</span><b>${esc(format(i.value))}</b></div>
        <div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(2, (i.value / top) * 100)}%;background:${i.color || 'var(--orange)'}"></div></div>
        ${i.note ? `<div class="hbar-note">${esc(i.note)}</div>` : ''}
      </div>`).join('')}</div>`;
  },

  // donut: [{label, value, color}]
  donut(items, centerTop = '', centerBottom = '') {
    const total = items.reduce((t, i) => t + i.value, 0);
    const R = 15.915; // circumference = 100, makes the maths easy
    let offset = 25;
    const rings = total ? items.filter(i => i.value > 0).map(i => {
      const part = (i.value / total) * 100;
      const ring = `<circle r="${R}" cx="21" cy="21" fill="none" stroke="${i.color}" stroke-width="6" stroke-dasharray="${part} ${100 - part}" stroke-dashoffset="${offset}"/>`;
      offset -= part;
      return ring;
    }).join('') : '';
    return `<div class="donut-wrap">
      <svg viewBox="0 0 42 42" class="donut" aria-hidden="true">
        <circle r="${R}" cx="21" cy="21" fill="none" stroke="var(--line)" stroke-width="6"/>${rings}
        <text x="21" y="21" class="donut-big">${esc(centerTop)}</text>
        <text x="21" y="26.5" class="donut-small">${esc(centerBottom)}</text>
      </svg>
      <ul class="legend">${items.map(i => `<li><i style="background:${i.color}"></i>${esc(i.label)} <b>${esc(i.value)}</b></li>`).join('')}</ul>
    </div>`;
  },

  // grouped columns: items [{label, values:[n,n]}], series [{name,color}]
  columns(items, series, { format = v => v } = {}) {
    if (!items.length) return '<p class="muted small">Nothing to show yet.</p>';
    const top = Math.max(1, ...items.flatMap(i => i.values));
    return `<div class="cols">
      <div class="cols-grid">${items.map(i => `
        <div class="col-group" title="${esc(i.label)}">
          <div class="col-bars">${i.values.map((v, k) => `<div class="col-bar" style="height:${Math.max(1.5, (v / top) * 100)}%;background:${series[k].color}"><span>${esc(format(v))}</span></div>`).join('')}</div>
          <div class="col-label">${esc(i.label)}</div>
        </div>`).join('')}
      </div>
      <ul class="legend inline">${series.map(s => `<li><i style="background:${s.color}"></i>${esc(s.name)}</li>`).join('')}</ul>
    </div>`;
  }
};
