/* ==========================================================================
   Charling — Flores en la pista
   Edita CONFIG para cambiar nombre, fecha, canción, fotos y firma.
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     CONFIGURACIÓN
     ------------------------------------------------------------------------ */
  const CONFIG = {
    name: 'Charling',

    // Pon aquí la fecha en que se hicieron mejores amigos: 'AAAA-MM-DD'
    // Ejemplo: '2021-06-15'. Si queda vacío, se muestra "∞ vueltas juntas".
    startDate: '',

    // Firma de la carta (aparece al final de la hoja)
    signature: 'tu copiloto de siempre',

    // Nuestra canción: coloca el archivo en assets/musica/cupid-twin.mp3
    song: {
      title: 'Cupid',
      detail: 'Twin Version',
      artist: 'FIFTY FIFTY',
      src: 'assets/musica/cupid-twin.mp3',
    },

    // Fotos de la galería: escribe la ruta en src, p. ej. 'assets/fotos/foto-1.jpg'.
    // Si src queda vacío, se muestra un marco de "foto próximamente".
    photos: [
      { src: '', caption: 'La primera vuelta' },
      { src: '', caption: 'Nuestro caos favorito' },
      { src: '', caption: 'Parada en boxes' },
      { src: '', caption: 'El mejor desvío' },
      { src: '', caption: 'Risas sin casco' },
      { src: '', caption: 'La próxima aventura' },
    ],
  };

  /* ------------------------------------------------------------------------
     Utilidades
     ------------------------------------------------------------------------ */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const rand = (a, b) => a + Math.random() * (b - a);
  const esc = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const store = {
    get(key) {
      try {
        return sessionStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        sessionStorage.setItem(key, value);
      } catch {
        /* modo privado o file:// restrictivo: sin problema */
      }
    },
  };

  /* ------------------------------------------------------------------------
     Puerta de largada (intro)
     ------------------------------------------------------------------------ */
  const gate = $('#gate');
  const startPage = () => document.body.classList.add('is-ready');

  if (!gate) {
    startPage();
  } else {
    const skipGate = reduceMotion.matches || store.get('charl-ing-gate') === '1';
    if (skipGate) {
      gate.remove();
      startPage();
    } else {
      gate.classList.add('is-on');
      document.body.classList.add('is-locked');
      store.set('charl-ing-gate', '1');

      let opened = false;
      let timer = 0;
      const onKey = (e) => {
        if (!opened && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
          e.preventDefault();
          openGate();
        }
      };
      function openGate() {
        if (opened) return;
        opened = true;
        window.clearTimeout(timer);
        gate.classList.add('is-open');
        document.body.classList.remove('is-locked');
        window.removeEventListener('keydown', onKey);
        startPage();
        window.setTimeout(() => gate.remove(), 900);
      }
      timer = window.setTimeout(openGate, 1500);
      gate.addEventListener('click', openGate);
      window.addEventListener('keydown', onKey);
    }
  }

  /* ------------------------------------------------------------------------
     Aparecer al hacer scroll
     ------------------------------------------------------------------------ */
  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-in');
                io.unobserve(entry.target);
              }
            }
          },
          { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
        )
      : null;

  function watchReveals() {
    $$('[data-reveal]:not(.is-in)').forEach((el) => {
      if (io) io.observe(el);
      else el.classList.add('is-in');
    });
  }
  watchReveals();

  /* ------------------------------------------------------------------------
     Contador de días y firma
     ------------------------------------------------------------------------ */
  (function initStats() {
    const daysEl = $('#stat-days');
    const labelEl = $('#stat-days-label');
    if (!daysEl || !labelEl) return;

    if (CONFIG.startDate) {
      const start = new Date(CONFIG.startDate + 'T00:00:00');
      if (!Number.isNaN(start.getTime())) {
        const days = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
        daysEl.textContent = days.toLocaleString('es-ES');
        labelEl.textContent = 'días siendo mi copiloto favorita';
      }
    }

    const signature = $('#signature');
    if (signature) signature.textContent = CONFIG.signature;
  })();

  /* ------------------------------------------------------------------------
     Polvo, pétalos y confeti (canvas)
     ------------------------------------------------------------------------ */
  const fx = (() => {
    const empty = { burstPetals() {}, burstDust() {} };
    const canvas = $('#fx');
    if (!canvas || reduceMotion.matches) return empty;

    const ctx = canvas.getContext('2d');
    if (!ctx) return empty;

    const TAU = Math.PI * 2;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let running = false;
    let rafId = 0;
    let last = 0;
    const ambient = [];
    const bursts = [];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      ambient.length = 0;
      const small = W < 700;
      const dustN = small ? 11 : 22;
      const petalN = small ? 5 : 9;
      for (let i = 0; i < dustN; i++) {
        ambient.push({
          kind: 'dust',
          x: rand(0, W),
          y: rand(0, H),
          r: rand(0.8, 2.2),
          vx: rand(-4, 4),
          vy: rand(-11, -3),
          phase: rand(0, TAU),
          alpha: rand(0.16, 0.46),
        });
      }
      for (let i = 0; i < petalN; i++) {
        ambient.push({
          kind: 'petal',
          x: rand(0, W),
          y: rand(0, H),
          r: rand(4, 8.5),
          vy: rand(8, 20),
          sway: rand(10, 26),
          phase: rand(0, TAU),
          rot: rand(0, TAU),
          vr: rand(-0.5, 0.5),
          color: Math.random() < 0.3 ? '#FFD6E0' : '#FF9DB5',
          alpha: rand(0.24, 0.5),
        });
      }
    }

    function drawPetal(x, y, r, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.25, r * 0.62, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min((now - last) / 1000 || 0, 0.033);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, W, H);

      for (const a of ambient) {
        if (a.kind === 'dust') {
          a.x += (a.vx + Math.sin(t * 0.5 + a.phase) * 6) * dt;
          a.y += a.vy * dt;
          if (a.y < -10) {
            a.y = H + 10;
            a.x = rand(0, W);
          }
          if (a.x < -10) a.x = W + 10;
          if (a.x > W + 10) a.x = -10;
          ctx.globalAlpha = a.alpha;
          ctx.fillStyle = '#FFB86B';
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r, 0, TAU);
          ctx.fill();
        } else {
          a.y += a.vy * dt;
          a.x += Math.sin(t * 0.8 + a.phase) * a.sway * dt;
          a.rot += a.vr * dt;
          if (a.y > H + 20) {
            a.y = -20;
            a.x = rand(0, W);
          }
          if (a.x < -20) a.x = W + 20;
          if (a.x > W + 20) a.x = -20;
          drawPetal(a.x, a.y, a.r, a.rot, a.color, a.alpha);
        }
      }
      ctx.globalAlpha = 1;

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.vy += b.grav * dt;
        b.vx *= 1 - Math.min(0.9, b.drag * dt);
        b.vy *= 1 - Math.min(0.9, b.drag * dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vr * dt;
        b.life -= dt;
        const alpha = Math.max(0, Math.min(1, b.life / 0.6)) * 0.95;
        if (alpha > 0) {
          if (b.kind === 'petal') drawPetal(b.x, b.y, b.r, b.rot, b.color, alpha);
          else {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, TAU);
            ctx.fill();
          }
        }
        if (b.life <= 0 || b.y > H + 40) bursts.splice(i, 1);
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(rafId);
    }

    resize();
    seed();
    start();
    window.addEventListener('resize', () => {
      resize();
      seed();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });

    function burstPetals(x, y, count = 48) {
      const colors = ['#FF9DB5', '#FFC2D0', '#FF5C1A', '#F25C78', '#FFD6E0', '#F5EEE4'];
      for (let i = 0; i < count; i++) {
        const ang = rand(-Math.PI * 0.92, -Math.PI * 0.08);
        const speed = rand(140, 520);
        bursts.push({
          kind: 'petal',
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          grav: rand(280, 520),
          drag: 1.4,
          r: rand(4.5, 9.5),
          rot: rand(0, TAU),
          vr: rand(-5, 5),
          life: rand(1.8, 3.2),
          color: colors[(Math.random() * colors.length) | 0],
        });
      }
    }

    function burstDust(x, y, count = 24) {
      for (let i = 0; i < count; i++) {
        const ang = rand(-Math.PI * 0.95, -Math.PI * 0.05);
        const speed = rand(60, 260);
        bursts.push({
          kind: 'dust',
          x: x + rand(-24, 24),
          y: y + rand(-6, 6),
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          grav: rand(60, 160),
          drag: 2.4,
          r: rand(2, 6.5),
          life: rand(0.7, 1.4),
          color: Math.random() < 0.5 ? '#FFB23F' : '#C96A3B',
        });
      }
    }

    return { burstPetals, burstDust };
  })();

  /* ------------------------------------------------------------------------
     JARDÍN: flores que crecen en la pista
     ------------------------------------------------------------------------ */
  const FLOWERS = [
    {
      id: 'margarita',
      name: 'Margarita',
      title: 'Full send',
      text: 'Contigo no existen los planes a medias. Si se te ocurre una locura, ya estás arrancando la moto y yo ya voy de copiloto. Nunca frenes esa chispa.',
      bend: -22,
      w: 158,
      sway: '5.6s',
      rings: [
        { n: 12, rx: 8, ry: 23, dist: 24, fill: '#F7F1E6' },
        { n: 12, rx: 7, ry: 19, dist: 17, fill: '#EFE3D0', offset: 15 },
      ],
      core: { r: 13, fill: '#FFB23F', detail: '#D97B12' },
    },
    {
      id: 'tulipan',
      name: 'Tulipán',
      title: 'Mi mecánica emocional',
      text: 'Cuando se me descompone el ánimo, llegas tú, me revisas las piezas y me dejas como nueva. Aunque no tengas ni idea de mecánica, eso lo arreglas con solo estar.',
      bend: 18,
      w: 138,
      sway: '6.4s',
      rings: [
        { n: 6, rx: 15, ry: 28, dist: 24, fill: ['#FF9DB5', '#FF8AA5'], stroke: '#E8607A', sw: 1.5 },
        { n: 3, rx: 12, ry: 22, dist: 13, fill: '#F25C78', offset: 60 },
      ],
      core: { r: 7, fill: '#FFD166' },
    },
    {
      id: 'girasol',
      name: 'Girasol',
      title: 'Siempre de frente',
      text: 'Igual que el girasol busca el sol, tú siempre encuentras el lado bueno hasta de mis peores días. Y encima me haces reír en el intento.',
      bend: -12,
      w: 172,
      sway: '5.2s',
      rings: [
        { n: 14, rx: 7.5, ry: 26, dist: 28, fill: ['#FFC53D', '#FFB000'] },
        { n: 14, rx: 6.5, ry: 20, dist: 20, fill: '#FFD666', offset: 12.85 },
      ],
      core: { r: 19, fill: '#3A2418', detail: '#7A4B22', dots: true },
    },
    {
      id: 'amapola',
      name: 'Amapola',
      title: 'Reina del polvo',
      text: 'Podemos acabar cubiertos de barro hasta las cejas, pero contigo hasta una caída se convierte en la mejor anécdota de la carrera.',
      bend: 22,
      w: 146,
      sway: '6s',
      rings: [
        { n: 5, rx: 21, ry: 26, dist: 22, fill: ['#FF5C1A', '#FF6B2C'] },
        { n: 5, rx: 14, ry: 18, dist: 12, fill: '#FF7E3E', offset: 36 },
      ],
      core: { r: 11, fill: '#1B1310', detail: '#FFB23F', dots: true },
    },
    {
      id: 'rosa',
      name: 'Rosa',
      title: 'Lealtad a prueba de golpes',
      text: 'Eres la que se queda en el box cuando todos se van: la que aplaude mis victorias y me levanta cuando me estrello. Sin pedir nada a cambio.',
      bend: -18,
      w: 150,
      sway: '6.8s',
      rings: [
        { n: 8, rx: 17, ry: 23, dist: 20, fill: '#C81E45' },
        { n: 8, rx: 13, ry: 17, dist: 13, fill: '#E8395A', offset: 22.5 },
        { n: 5, rx: 9, ry: 11, dist: 6, fill: '#FF7A93', offset: 10 },
      ],
      core: { r: 6, fill: '#8F1230' },
    },
    {
      id: 'cupido',
      name: 'Flor de Cupido',
      title: 'Nuestra canción',
      text: 'Le puse Cupido porque suena a lo nuestro: tonterías, risas y esa canción que ya es nuestra. No sé en qué momento te volviste mi persona favorita, pero qué suerte tuve.',
      bend: 14,
      w: 140,
      sway: '5.8s',
      rings: [
        { n: 5, rx: 19, ry: 23, dist: 21, fill: '#FFA3B8', stroke: '#F47C99', sw: 1.5 },
        { n: 5, rx: 14, ry: 16, dist: 11, fill: '#FFC2D0', offset: 36 },
      ],
      core: { r: 8, fill: '#FFD166', detail: '#F25C78' },
    },
    {
      id: 'cuadros',
      name: 'A cuadros',
      title: 'La meta',
      text: 'No importa cuántas vueltas dé la vida ni por qué caminos nos lleve: siempre te voy a querer en mi podio. Eres mi mejor amiga, Charling, y eso no se gana con una carrera: se gana con todo.',
      bend: 0,
      w: 164,
      sway: '6.2s',
      leaf: 1.05,
      rings: [
        { n: 8, rx: 10, ry: 26, dist: 26, fill: ['#F5EEE4', '#1B1512'], stroke: '#14110F', sw: 1.5 },
        { n: 8, rx: 8, ry: 15, dist: 15, fill: ['#1B1512', '#F5EEE4'], stroke: '#14110F', sw: 1.2, offset: 22.5 },
      ],
      core: { r: 10, fill: '#FF5C1A' },
    },
  ];

  function cubic(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  }

  function flowerSVG(f) {
    const cx = 80;
    const cy = 110;
    const bend = f.bend || 0;

    // Punto de la curva del tallo en t
    const stemPoint = (t) => [
      cubic(cx, cx + bend, cx + bend, cx, t),
      cubic(314, 254, 170, 112, t),
    ];
    const [lx1, ly1] = stemPoint(0.44);
    const [lx2, ly2] = stemPoint(0.66);
    const leafScale = f.leaf || 1;

    let petals = '';
    let k = 0;
    for (const ring of f.rings) {
      for (let i = 0; i < ring.n; i++) {
        const angle = (ring.offset || 0) + (360 / ring.n) * i;
        const fill = Array.isArray(ring.fill) ? ring.fill[i % ring.fill.length] : ring.fill;
        const stroke = ring.stroke ? ` stroke="${ring.stroke}" stroke-width="${ring.sw || 1.5}"` : '';
        petals += `<ellipse class="petal" cx="${cx}" cy="${(cy - ring.dist).toFixed(1)}" rx="${ring.rx}" ry="${ring.ry}" fill="${fill}"${stroke} style="--a:${angle.toFixed(2)}deg;--d:${k * 11}ms"/>`;
        k++;
      }
    }

    const c = f.core;
    let detail = '';
    if (c.detail) {
      if (c.dots) {
        const dots = [0, 72, 144, 216, 288]
          .map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const rr = c.r * 0.55;
            return `<circle class="core-detail" cx="${(cx + Math.cos(rad) * rr).toFixed(1)}" cy="${(cy + Math.sin(rad) * rr).toFixed(1)}" r="${(c.r * 0.13).toFixed(1)}" fill="${c.detail}"/>`;
          })
          .join('');
        detail = dots;
      } else {
        detail = `<circle class="core-detail" cx="${cx}" cy="${cy}" r="${(c.r * 0.42).toFixed(1)}" fill="${c.detail}"/>`;
      }
    }

    return `<svg viewBox="0 0 160 320" aria-hidden="true" focusable="false">
      <path d="M ${cx} 314 C ${cx + bend} 254, ${cx + bend} 170, ${cx} 112" fill="none" stroke="#5E7A33" stroke-width="6" stroke-linecap="round"/>
      <path d="M ${cx - 9} 314 q -9 -15 -19 -19 M ${cx + 4} 314 q 3 -18 14 -24 M ${cx - 2} 314 q -2 -13 -8 -22" fill="none" stroke="#7FA650" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(${lx1.toFixed(1)} ${ly1.toFixed(1)}) rotate(-24) scale(${leafScale})">
        <path d="M0 0 C 12 -17, 36 -17, 50 -3 C 36 10, 14 11, 0 0Z" fill="#7FA650"/>
        <path d="M4 0 L 42 -2" stroke="#55702E" stroke-width="2" stroke-linecap="round" opacity=".6"/>
      </g>
      <g transform="translate(${lx2.toFixed(1)} ${ly2.toFixed(1)}) rotate(24) scale(${-leafScale} ${leafScale})">
        <path d="M0 0 C 12 -17, 36 -17, 50 -3 C 36 10, 14 11, 0 0Z" fill="#6B9340"/>
        <path d="M4 0 L 42 -2" stroke="#4F6A2B" stroke-width="2" stroke-linecap="round" opacity=".6"/>
      </g>
      <ellipse class="bud" cx="${cx}" cy="${cy - 4}" rx="11" ry="21" fill="#5E7A33"/>
      ${petals}
      <circle class="core" cx="${cx}" cy="${cy}" r="${c.r}" fill="${c.fill}"/>
      ${detail}
    </svg>`;
  }

  (function initGarden() {
    const flowersEl = $('#flowers');
    if (!flowersEl) return;

    const noteBody = $('#note-body');
    const noteTag = $('#note-tag');
    const noteTitle = $('#note-title');
    const noteText = $('#note-text');
    const noteEl = $('#note');
    const countEl = $('#garden-count');
    const bloomAllBtn = $('#bloom-all');
    const doneEl = $('#garden-done');
    const stageEl = $('.garden__stage');
    const total = FLOWERS.length;
    const blossomed = new Set();
    let celebrated = false;

    const labelFor = (f, bloomed) =>
      bloomed
        ? `${f.name}: ${f.title}. Ya floreció. Pulsa para volver a leer su mensaje.`
        : `${f.name}, sin florecer. Toca para descubrir su mensaje.`;

    flowersEl.innerHTML = FLOWERS.map(
      (f, i) =>
        `<button class="flower" type="button" data-id="${f.id}" aria-pressed="false" aria-label="${esc(labelFor(f, false))}" style="--w:${f.w}px;--sway:${f.sway};--sway-delay:-${(i * 0.7).toFixed(1)}s">${flowerSVG(f)}</button>`
    ).join('');

    function showNote(f) {
      const idx = FLOWERS.findIndex((x) => x.id === f.id) + 1;
      noteTag.textContent = `Flor ${idx} de ${total} · ${f.name}`;
      noteTitle.textContent = f.title;
      noteText.textContent = f.text;
      noteBody.classList.remove('is-in');
      void noteBody.offsetWidth;
      noteBody.classList.add('is-in');
    }

    function updateCount() {
      if (blossomed.size === total) {
        countEl.textContent = `${total} de ${total} flores descubiertas · ¡meta cumplida!`;
      } else {
        countEl.textContent = `${blossomed.size} de ${total} flores descubiertas`;
      }
    }

    function celebrate() {
      if (celebrated) return;
      celebrated = true;
      if (doneEl) doneEl.hidden = false;
      if (stageEl) stageEl.classList.add('is-done');
      if (bloomAllBtn) bloomAllBtn.disabled = true;

      const r = noteEl.getBoundingClientRect();
      const noteVisible = r.bottom > 90 && r.top < window.innerHeight - 60;
      const bx = noteVisible ? r.left + r.width / 2 : window.innerWidth / 2;
      const by = noteVisible ? Math.max(120, r.top + r.height / 2) : window.innerHeight * 0.4;
      fx.burstPetals(bx, by, 56);

      window.setTimeout(() => {
        const f = flowersEl.getBoundingClientRect();
        fx.burstPetals(
          f.left + f.width / 2,
          Math.max(140, Math.min(window.innerHeight - 120, f.top + f.height * 0.35)),
          44
        );
      }, 240);
    }

    function ensureNoteVisible() {
      const r = noteEl.getBoundingClientRect();
      if (r.top < 76 || r.bottom > window.innerHeight - 90) {
        noteEl.scrollIntoView({
          behavior: reduceMotion.matches ? 'auto' : 'smooth',
          block: 'center',
        });
      }
    }

    function blossom(btn, f, { silent = false } = {}) {
      if (btn.classList.contains('is-blossomed')) return false;
      btn.classList.add('is-blossomed');
      btn.setAttribute('aria-pressed', 'true');
      btn.setAttribute('aria-label', labelFor(f, true));
      blossomed.add(f.id);
      updateCount();
      if (!silent) {
        showNote(f);
        if (blossomed.size === total) celebrate();
      }
      return true;
    }

    flowersEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.flower');
      if (!btn) return;
      const f = FLOWERS.find((x) => x.id === btn.dataset.id);
      if (!f) return;

      if (btn.classList.contains('is-blossomed')) {
        showNote(f);
        ensureNoteVisible();
        return;
      }

      blossom(btn, f);
      ensureNoteVisible();
    });

    if (bloomAllBtn) {
      bloomAllBtn.addEventListener('click', () => {
        const pending = $$('.flower', flowersEl).filter((b) => !b.classList.contains('is-blossomed'));
        if (!pending.length) return;
        bloomAllBtn.disabled = true;
        pending.forEach((btn, i) => {
          window.setTimeout(() => {
            const f = FLOWERS.find((x) => x.id === btn.dataset.id);
            if (!f) return;
            blossom(btn, f, { silent: true });
            showNote(f);
            if (i === pending.length - 1) {
              updateCount();
              ensureNoteVisible();
              if (blossomed.size === total) celebrate();
            }
          }, i * 140);
        });
      });
    }

    // Estado inicial
    updateCount();
  })();

  /* ------------------------------------------------------------------------
     GALERÍA de fotos (placeholders hasta que pongas las fotos)
     ------------------------------------------------------------------------ */
  (function initGallery() {
    const wrap = $('#polaroids');
    if (!wrap) return;

    const photoIcon = `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><rect x="6" y="10" width="36" height="28" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="17" cy="20" r="3.2" fill="currentColor"/><path d="M10 34l10-10 7 7 5-5 6 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const rots = [-2.4, 1.8, -1.2, 2.2, -1.6, 1.4];

    wrap.innerHTML = CONFIG.photos
      .map((p, i) => {
        const hasSrc = typeof p.src === 'string' && p.src.trim() !== '';
        const img = hasSrc
          ? `<img src="${esc(p.src.trim())}" alt="${esc(p.caption || 'Nuestro recuerdo')}" loading="lazy" decoding="async" onerror="this.remove()">`
          : '';
        return `<figure class="polaroid" data-reveal style="--rd:${i * 70}ms;--rot:${rots[i % rots.length]}deg">
          <div class="polaroid__frame">${img}<div class="ph" aria-hidden="true">${photoIcon}<span>foto próximamente</span></div></div>
          <figcaption class="polaroid__cap">${esc(p.caption || '')}</figcaption>
        </figure>`;
      })
      .join('');

    watchReveals();
  })();

  /* ------------------------------------------------------------------------
     REPRODUCTOR: nuestra canción (Cupid - Twin Version)
     ------------------------------------------------------------------------ */
  (function initPlayer() {
    const player = $('#player');
    const audio = $('#audio');
    const btn = $('#player-btn');
    const artistEl = $('#player-artist');
    const titleEl = $('#player-title');
    const range = $('#player-range');
    if (!player || !audio || !btn || !range) return;

    const song = CONFIG.song;
    audio.src = song.src;
    if (titleEl) titleEl.innerHTML = `${esc(song.title)} <span>${esc(song.detail)}</span>`;
    if (artistEl) artistEl.textContent = song.artist;

    let isMissing = false;

    function setPlayingUI(playing) {
      player.classList.toggle('is-playing', playing);
      btn.setAttribute('aria-pressed', String(playing));
      btn.setAttribute('aria-label', playing ? 'Pausar canción' : 'Reproducir canción');
    }

    function showMissing() {
      isMissing = true;
      player.classList.add('is-missing');
      player.classList.remove('is-playing', 'is-mini');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'La canción aún no está disponible: agrega el archivo de música');
      if (artistEl) {
        artistEl.textContent = 'falta poner nuestra canción aquí';
        artistEl.title = `Coloca el archivo en ${song.src}`;
      }
    }

    function clearMissing() {
      if (!isMissing) return;
      isMissing = false;
      player.classList.remove('is-missing');
      if (artistEl) {
        artistEl.textContent = song.artist;
        artistEl.removeAttribute('title');
      }
      btn.setAttribute('aria-label', 'Reproducir canción');
      updateMini();
    }

    function updateMini() {
      const mini = !isMissing && window.scrollY > window.innerHeight * 0.72;
      player.classList.toggle('is-mini', mini);
    }

    window.addEventListener('scroll', updateMini, { passive: true });
    window.addEventListener('resize', updateMini);
    updateMini();

    async function toggleSong() {
      if (!audio.paused) {
        audio.pause();
        return;
      }
      try {
        await audio.play();
      } catch {
        showMissing();
      }
    }

    function updateRange() {
      const d = audio.duration;
      if (!d || !Number.isFinite(d)) return;
      const p = Math.min(100, Math.max(0, (audio.currentTime / d) * 100));
      range.value = String(p);
      range.style.setProperty('--p', p.toFixed(2) + '%');
    }

    btn.addEventListener('click', toggleSong);

    $$('[data-play-song]').forEach((el) => {
      el.addEventListener('click', () => {
        toggleSong();
      });
    });

    audio.addEventListener('playing', () => {
      clearMissing();
      setPlayingUI(true);
    });
    audio.addEventListener('pause', () => setPlayingUI(false));
    audio.addEventListener('ended', () => {
      setPlayingUI(false);
      audio.currentTime = 0;
      updateRange();
    });
    audio.addEventListener('timeupdate', updateRange);

    range.addEventListener('input', () => {
      range.style.setProperty('--p', range.value + '%');
      const d = audio.duration;
      if (d && Number.isFinite(d)) {
        audio.currentTime = (Number(range.value) / 100) * d;
      }
    });
  })();

  /* ------------------------------------------------------------------------
     PODIO: "Acelera el motor" (rugido sintetizado + polvo)
     ------------------------------------------------------------------------ */
  (function initRev() {
    const revBtn = $('#rev');
    const revMsg = $('#rev-msg');
    const podiumInner = $('.podium__inner');
    if (!revBtn) return;

    let audioCtx = null;

    function revEngine() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        audioCtx = audioCtx || new AC();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const t = audioCtx.currentTime;

        const out = audioCtx.createGain();
        out.gain.value = 0.0001;
        out.connect(audioCtx.destination);

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 2;
        filter.frequency.setValueAtTime(420, t);
        filter.frequency.exponentialRampToValueAtTime(1600, t + 0.22);
        filter.frequency.exponentialRampToValueAtTime(520, t + 0.95);
        filter.connect(out);

        const o1 = audioCtx.createOscillator();
        o1.type = 'sawtooth';
        const o2 = audioCtx.createOscillator();
        o2.type = 'square';
        const g2 = audioCtx.createGain();
        g2.gain.value = 0.5;
        o2.connect(g2);
        g2.connect(filter);

        const f1 = o1.frequency;
        f1.setValueAtTime(46, t);
        f1.exponentialRampToValueAtTime(150, t + 0.16);
        f1.exponentialRampToValueAtTime(72, t + 0.5);
        f1.exponentialRampToValueAtTime(170, t + 0.62);
        f1.exponentialRampToValueAtTime(44, t + 1.05);

        const f2 = o2.frequency;
        f2.setValueAtTime(23, t);
        f2.exponentialRampToValueAtTime(75, t + 0.16);
        f2.exponentialRampToValueAtTime(36, t + 0.5);
        f2.exponentialRampToValueAtTime(85, t + 0.62);
        f2.exponentialRampToValueAtTime(22, t + 1.05);

        o1.connect(filter);

        out.gain.setValueAtTime(0.0001, t);
        out.gain.exponentialRampToValueAtTime(0.16, t + 0.04);
        out.gain.setValueAtTime(0.16, t + 0.9);
        out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);

        o1.start(t);
        o2.start(t);
        o1.stop(t + 1.25);
        o2.stop(t + 1.25);
        return true;
      } catch {
        return false;
      }
    }

    revBtn.addEventListener('click', () => {
      const rect = revBtn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      fx.burstDust(cx, cy, 26);
      fx.burstPetals(cx, rect.top, 14);
      revEngine();
      if (podiumInner) {
        podiumInner.classList.remove('is-revving');
        void podiumInner.offsetWidth;
        podiumInner.classList.add('is-revving');
      }
      if (revMsg) revMsg.textContent = '¡GRRRR! Ese rugido es por ti, copiloto.';
    });
  })();
})();
