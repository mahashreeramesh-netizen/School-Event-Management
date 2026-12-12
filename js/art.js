/* ==========================================================
   EventSchool - art.js
   Hand drawn (well, hand coded) SVG pictures so the event
   banners and sample gallery look nice without any image files.
   Uploaded photos are used instead whenever someone adds one.
   ========================================================== */

const CATEGORIES = {
  Academic:        { color: '#2563EB', soft: '#DBEAFE', icon: 'fa-graduation-cap', art: 'board' },
  Cultural:        { color: '#DB2777', soft: '#FCE7F3', icon: 'fa-masks-theater', art: 'stage' },
  Sports:          { color: '#16A34A', soft: '#DCFCE7', icon: 'fa-medal', art: 'track' },
  Workshop:        { color: '#9333EA', soft: '#F3E8FF', icon: 'fa-screwdriver-wrench', art: 'easel' },
  'Parent-Teacher': { color: '#0891B2', soft: '#CFFAFE', icon: 'fa-handshake', art: 'classroom' },
  Celebration:     { color: '#EA580C', soft: '#FFEDD5', icon: 'fa-cake-candles', art: 'party' }
};

// small seeded random so the same picture comes out every time
function seeded(seed) {
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const Art = {
  // school crest used as the logo
  crest(size = 40) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 3 42 9v14c0 11-7.6 18.6-18 22C13.6 41.6 6 34 6 23V9z" fill="#F97316"/>
      <path d="M24 7.5 38 12v11c0 8.6-5.7 14.6-14 17.6C15.7 37.6 10 31.6 10 23V12z" fill="#FFF7ED"/>
      <path d="M14 20c4-1.6 7.3-1.3 10 1 2.7-2.3 6-2.6 10-1v12c-4-1.4-7.3-1.1-10 1-2.7-2.1-6-2.4-10-1z" fill="#F97316"/>
      <path d="M24 21v12" stroke="#FFF7ED" stroke-width="1.6"/>
      <path d="m24 11 1.4 2.9 3.2.4-2.3 2.2.6 3.1-2.9-1.5-2.9 1.5.6-3.1-2.3-2.2 3.2-.4z" fill="#C2410C"/>
    </svg>`;
  },

  // returns an <svg> string for a category (used for banners + sample photos)
  scene(kind, seed = 1, label = '') {
    const r = seeded(kind + seed);
    const fn = this[kind] || this.party;
    return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label || kind)}">${fn.call(this, r)}</svg>`;
  },

  board(r) {
    const sky = ['#FFF4E6', '#EEF2FF', '#FEF9C3'][Math.floor(r() * 3)];
    return `<rect width="400" height="240" fill="${sky}"/>
      <rect y="190" width="400" height="50" fill="#E7C9A5"/>
      <rect x="40" y="30" width="240" height="140" rx="6" fill="#8B5E3C"/>
      <rect x="50" y="40" width="220" height="120" rx="3" fill="#24493B"/>
      <g fill="none" stroke="#F1F5F9" stroke-width="2.2" stroke-linecap="round" opacity=".9">
        <path d="M70 70q8-12 16 0t16 0"/><path d="M115 66h14M122 59v14"/><path d="M140 70h30"/>
        <path d="M70 100l20 0 M80 92 l10 8 -10 8"/><circle cx="130" cy="100" r="12"/><path d="M118 100h24"/>
        <path d="M170 130 l30 -30 30 30z"/><path d="M70 135h60"/>
      </g>
      <rect x="60" y="160" width="40" height="5" fill="#F8FAFC"/>
      <g transform="translate(305 92)">
        <rect x="-6" y="0" width="22" height="16" fill="#CBD5E1"/>
        <path d="M0 16 -14 70h50L22 16z" fill="#A7F3D0" opacity=".9"/>
        <path d="M-10 52h42l4 18h-50z" fill="#34D399"/>
        <circle cx="5" cy="40" r="${4 + r() * 3}" fill="#fff" opacity=".7"/>
        <circle cx="14" cy="30" r="3" fill="#fff" opacity=".6"/>
      </g>
      <rect x="290" y="162" width="70" height="28" rx="3" fill="#B45309"/>
      <rect x="296" y="150" width="56" height="12" rx="2" fill="#2563EB"/>
      <rect x="300" y="140" width="48" height="10" rx="2" fill="#F97316"/>`;
  },

  stage(r) {
    const spot = ['#FDE68A', '#FBCFE8', '#BFDBFE'][Math.floor(r() * 3)];
    const people = Array.from({ length: 3 }, (_, i) => {
      const x = 130 + i * 70 + r() * 10;
      const c = ['#F97316', '#DB2777', '#7C3AED', '#0EA5E9'][Math.floor(r() * 4)];
      return `<circle cx="${x}" cy="${120 + r() * 6}" r="10" fill="#3B2A20"/>
        <path d="M${x - 14} 178 q14 -60 28 0z" fill="${c}"/>
        <path d="M${x - 9} 140 l-16 -${10 + r() * 14} M${x + 9} 140 l16 -${10 + r() * 14}" stroke="#3B2A20" stroke-width="4" stroke-linecap="round"/>`;
    }).join('');
    return `<rect width="400" height="240" fill="#2A1712"/>
      <path d="M200 0 110 190h180z" fill="${spot}" opacity=".35"/>
      <rect y="178" width="400" height="62" fill="#7C2D12"/>
      <rect y="178" width="400" height="6" fill="#9A3412"/>
      ${people}
      <path d="M0 0h110q-10 80 0 200H0z" fill="#B91C1C"/><path d="M400 0H290q10 80 0 200h110z" fill="#B91C1C"/>
      <path d="M0 0h400v26q-50 18-100 0t-100 0-100 0-100 0z" fill="#991B1B"/>
      <g stroke="#7F1D1D" stroke-width="3" opacity=".6"><path d="M30 26v170M60 20v172M335 22v170M368 26v168"/></g>`;
  },

  track(r) {
    const flags = ['#F97316', '#2563EB', '#16A34A', '#E11D48', '#FACC15'];
    const bunting = Array.from({ length: 12 }, (_, i) => `<path d="M${i * 34} 22l17 0-8.5 16z" fill="${flags[(i + Math.floor(r() * 5)) % 5]}"/>`).join('');
    const runners = Array.from({ length: 3 }, (_, i) => {
      const x = 90 + i * 90 + r() * 40, y = 150 + i * 18;
      const c = flags[i];
      return `<g transform="translate(${x} ${y})"><circle r="7" cy="-30" fill="#3B2A20"/>
        <path d="M-5 -22h10l3 18h-16z" fill="${c}"/>
        <path d="M-4 -4 -14 10M4 -4 12 12M-5 -18l-12 6M5 -18l10 -8" stroke="#3B2A20" stroke-width="3.4" stroke-linecap="round"/></g>`;
    }).join('');
    return `<rect width="400" height="240" fill="#BAE6FD"/>
      <circle cx="${330 - r() * 40}" cy="50" r="22" fill="#FDE047"/>
      <rect y="92" width="400" height="148" fill="#4ADE80"/>
      <path d="M0 118h400v122H0z" fill="#EA7A4F"/>
      <g stroke="#FFF7ED" stroke-width="2.5"><path d="M0 140h400M0 162h400M0 184h400M0 206h400"/></g>
      <path d="M0 22h400" stroke="#64748B" stroke-width="1.5"/>${bunting}
      <rect x="40" y="70" width="70" height="26" fill="#F8FAFC"/><path d="M40 70h70l-6-10H46z" fill="#F97316"/>
      ${runners}`;
  },

  easel(r) {
    const wall = ['#FEF3C7', '#E0F2FE', '#FCE7F3'][Math.floor(r() * 3)];
    const blobs = Array.from({ length: 5 }, () => `<circle cx="${130 + r() * 90}" cy="${60 + r() * 70}" r="${8 + r() * 16}" fill="${['#F97316', '#2563EB', '#16A34A', '#DB2777', '#FACC15'][Math.floor(r() * 5)]}" opacity=".85"/>`).join('');
    return `<rect width="400" height="240" fill="${wall}"/>
      <rect y="196" width="400" height="44" fill="#D6B48A"/>
      <path d="M150 210 180 40M250 210 220 40M200 40v170" stroke="#92400E" stroke-width="7" stroke-linecap="round"/>
      <rect x="118" y="44" width="164" height="110" rx="3" fill="#fff" stroke="#E5E7EB" stroke-width="3"/>
      ${blobs}
      <path d="M130 140q40-40 70-10t70-20" stroke="#0F172A" stroke-width="3" fill="none"/>
      <rect x="110" y="152" width="180" height="8" fill="#B45309"/>
      <g transform="translate(316 160)"><ellipse rx="44" ry="26" fill="#F5D0A9"/><circle cx="-20" cy="-6" r="6" fill="#DC2626"/><circle cx="-2" cy="-12" r="6" fill="#2563EB"/><circle cx="16" cy="-6" r="6" fill="#FACC15"/><circle cx="6" cy="8" r="6" fill="#16A34A"/><ellipse cx="-22" cy="10" rx="8" ry="6" fill="${wall}"/></g>
      <g transform="translate(40 120)"><rect width="46" height="76" rx="4" fill="#9333EA"/><rect x="6" y="-30" width="6" height="34" fill="#FACC15"/><rect x="18" y="-38" width="6" height="42" fill="#F97316"/><rect x="30" y="-24" width="6" height="28" fill="#2563EB"/></g>`;
  },

  classroom(r) {
    const desk = (x, y) => `<rect x="${x}" y="${y}" width="70" height="10" rx="2" fill="#B45309"/><path d="M${x + 6} ${y + 10}v26M${x + 64} ${y + 10}v26" stroke="#78350F" stroke-width="4"/>`;
    return `<rect width="400" height="240" fill="#FFF7ED"/>
      <rect y="180" width="400" height="60" fill="#E2C7A6"/>
      <rect x="30" y="28" width="150" height="86" rx="4" fill="#1F4D3E" stroke="#8B5E3C" stroke-width="6"/>
      <text x="52" y="66" fill="#F8FAFC" font-family="Kalam, cursive" font-size="17">PTM today</text>
      <text x="52" y="92" fill="#FDE68A" font-family="Kalam, cursive" font-size="14">Welcome parents!</text>
      <rect x="250" y="34" width="110" height="74" fill="#BAE6FD" stroke="#fff" stroke-width="6"/><path d="M305 34v74M250 71h110" stroke="#fff" stroke-width="4"/>
      ${desk(60, 160)}${desk(160, 168)}${desk(270, 158)}
      <g transform="translate(${180 + r() * 20} 150)"><circle cy="-48" r="11" fill="#3B2A20"/><path d="M-16 0q16-56 32 0z" fill="#0891B2"/></g>
      <g transform="translate(${236 + r() * 14} 152)"><circle cy="-44" r="10" fill="#7C4A2D"/><path d="M-14 0q14-50 28 0z" fill="#F97316"/></g>
      <g transform="translate(${118 + r() * 10} 156)"><circle cy="-34" r="8" fill="#3B2A20"/><path d="M-11 0q11-38 22 0z" fill="#16A34A"/></g>`;
  },

  party(r) {
    const cols = ['#F97316', '#2563EB', '#DB2777', '#16A34A', '#FACC15', '#9333EA'];
    const balloons = Array.from({ length: 6 }, (_, i) => {
      const x = 30 + i * 66 + r() * 20, y = 60 + r() * 60, c = cols[(i + Math.floor(r() * 6)) % 6];
      return `<path d="M${x} ${y + 30}q-6 30 4 60" stroke="#94A3B8" fill="none"/><ellipse cx="${x}" cy="${y}" rx="18" ry="23" fill="${c}"/><ellipse cx="${x - 6}" cy="${y - 8}" rx="4" ry="7" fill="#fff" opacity=".45"/>`;
    }).join('');
    const confetti = Array.from({ length: 26 }, () => {
      const x = r() * 400, y = r() * 230;
      return `<rect x="${x}" y="${y}" width="7" height="3" fill="${cols[Math.floor(r() * 6)]}" transform="rotate(${Math.round(r() * 180)} ${x} ${y})" opacity=".8"/>`;
    }).join('');
    return `<rect width="400" height="240" fill="#FFF1E2"/>${confetti}
      <path d="M0 20q100 40 200 0t200 0" stroke="#C2410C" stroke-width="2" fill="none"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 40 + 10} ${26 + Math.sin(i / 1.6) * 10}l20 2-8 18z" fill="${cols[i % 6]}"/>`).join('')}
      ${balloons}
      <g transform="translate(200 190)"><rect x="-60" y="-34" width="120" height="44" rx="6" fill="#F9A8D4"/><rect x="-60" y="-34" width="120" height="10" rx="5" fill="#fff"/><rect x="-40" y="-64" width="80" height="32" rx="6" fill="#FDBA74"/><rect x="-3" y="-82" width="6" height="18" fill="#2563EB"/><path d="M0 -92q5 6 0 10q-5-4 0-10" fill="#F59E0B"/><rect x="-90" y="10" width="180" height="8" rx="3" fill="#B45309"/></g>`;
  },

  // picture for an event or a gallery item (uploaded data url or our art key)
  picture(src, fallbackKind, seed, label) {
    if (src && /^data:image\//.test(src)) return `<img src="${esc(src)}" alt="${esc(label || '')}" loading="lazy">`;
    let kind = fallbackKind, s = seed;
    if (src && src.startsWith('art:')) { [, kind, s] = src.split(':'); }
    return this.scene(kind || 'party', s || 1, label);
  }
};

function categoryInfo(cat) {
  return CATEGORIES[cat] || CATEGORIES.Celebration;
}
