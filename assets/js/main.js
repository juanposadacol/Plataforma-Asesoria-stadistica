/* =========================================================
   Asesoría Estadística — main.js
   Sin dependencias externas. Todo vanilla JS.
   ========================================================= */
(function () {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const WA = '573058605477';
  const waLink = (txt) => `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;

  /* ---------------------------------------------------------
     1. Tema claro / oscuro
  --------------------------------------------------------- */
  const root = document.documentElement;
  const saved = localStorage.getItem('ae-theme');
  if (saved) {
    root.setAttribute('data-theme', saved);
  } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    root.setAttribute('data-theme', 'light');
  }
  const syncThemeColor = () => {
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', root.getAttribute('data-theme') === 'light' ? '#f6f8fc' : '#0b1220');
  };
  syncThemeColor();

  $('#themeToggle')?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    localStorage.setItem('ae-theme', next);
    syncThemeColor();
    drawNormal();
  });

  /* ---------------------------------------------------------
     2. Reveal al hacer scroll
  --------------------------------------------------------- */
  // threshold 0: basta con que asome un píxel. Un umbral por porcentaje dejaría
  // ocultos para siempre los bloques más altos que la pantalla (el explorador de
  // técnicas en un celular, por ejemplo), que nunca llegan a ese porcentaje.
  const show = (el, delay) => {
    if (delay) el.style.transitionDelay = delay + 'ms';
    el.classList.add('is-visible');
  };

  let revealObserver = null;
  if ('IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((en, i) => {
        if (en.isIntersecting) {
          show(en.target, Math.min(i * 60, 240));
          revealObserver.unobserve(en.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -80px 0px' });
  }

  const observeReveals = () => {
    const pending = $$('.reveal:not(.is-visible)');
    if (!revealObserver) { pending.forEach(el => show(el)); return; }
    pending.forEach(el => revealObserver.observe(el));
  };
  observeReveals();

  // Red de seguridad: si algo quedó oculto pero ya pasó por pantalla, se muestra.
  const sweepReveals = () => {
    $$('.reveal:not(.is-visible)').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) show(el);
    });
  };

  /* ---------------------------------------------------------
     3. Header: sticky, menú móvil, scrollspy, progreso
  --------------------------------------------------------- */
  const header = $('#siteHeader');
  const nav    = $('#primaryNav');
  const burger = $('#burger');
  const bar    = $('#scrollProgress');

  burger?.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  });
  nav?.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      nav.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });

  const navLinks = $$('#primaryNav a');
  const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);

  const onScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle('is-stuck', y > 8);

    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';

    let current = null;
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= 120) current = s;
    }
    navLinks.forEach(a => a.classList.toggle('is-active', current && a.getAttribute('href') === '#' + current.id));

    sweepReveals();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', sweepReveals, { passive: true });
  onScroll();

  /* ---------------------------------------------------------
     4. Contadores animados
  --------------------------------------------------------- */
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const target = parseFloat(el.dataset.target);
      const suffix = el.dataset.suffix || '';
      const dur = 1400;
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString('es-CO') + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      counterObserver.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('.counter').forEach(el => counterObserver.observe(el));

  /* ---------------------------------------------------------
     5. Hero canvas — nube de puntos con recta de regresión
  --------------------------------------------------------- */
  (function heroCanvas() {
    const cv = $('#heroCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pts = [], w = 0, h = 0, dpr = 1, raf;

    const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(28, Math.min(90, Math.round(w / 16)));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2 + 1,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        a: Math.random() * 0.5 + 0.2
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const c1 = css('--accent') || '#38bdf8';
      const c2 = css('--accent-3') || '#a78bfa';

      // conexiones
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 18000) {
            ctx.globalAlpha = (1 - d2 / 18000) * 0.18;
            ctx.strokeStyle = c1;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.stroke();
          }
        }
      }
      // puntos
      pts.forEach(p => {
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.r > 2.2 ? c2 : c1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        if (!reduce) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }
      });
      ctx.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const start = () => { cancelAnimationFrame(raf); resize(); draw(); };
    start();
    window.addEventListener('resize', () => { clearTimeout(cv._t); cv._t = setTimeout(start, 180); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reduce) draw();
    });
  })();

  /* ---------------------------------------------------------
     6. Mini gráfico: curva normal interactiva
  --------------------------------------------------------- */
  const normalCv = $('#normalCanvas');
  const alphaRange = $('#alphaRange');

  function drawNormal() {
    if (!normalCv) return;
    const ctx = normalCv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = normalCv.clientWidth, h = 150;
    normalCv.width = w * dpr; normalCv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
    const accent = css('--accent') || '#38bdf8';
    const warn   = css('--accent-5') || '#f472b6';
    const grid   = css('--border') || 'rgba(255,255,255,.1)';

    const pad = 6, base = h - 20;
    const zMin = -3.6, zMax = 3.6;
    const xOf = (z) => pad + ((z - zMin) / (zMax - zMin)) * (w - pad * 2);
    const pdf = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
    const yOf = (z) => base - (pdf(z) / pdf(0)) * (base - 12);

    // eje
    ctx.strokeStyle = grid; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, base + .5); ctx.lineTo(w - pad, base + .5); ctx.stroke();

    // valor del estadístico (slider 1..99 -> z 0..3.2)
    const v = alphaRange ? Number(alphaRange.value) : 32;
    const z = (v / 99) * 3.4;

    // región de rechazo (dos colas)
    ctx.beginPath();
    ctx.moveTo(xOf(z), base);
    for (let t = z; t <= zMax; t += 0.03) ctx.lineTo(xOf(t), yOf(t));
    ctx.lineTo(xOf(zMax), base); ctx.closePath();
    ctx.fillStyle = warn + '66'; ctx.fill();

    ctx.beginPath();
    ctx.moveTo(xOf(-zMax), base);
    for (let t = -zMax; t <= -z; t += 0.03) ctx.lineTo(xOf(t), yOf(t));
    ctx.lineTo(xOf(-z), base); ctx.closePath();
    ctx.fillStyle = warn + '66'; ctx.fill();

    // curva
    ctx.beginPath();
    for (let t = zMin; t <= zMax; t += 0.02) {
      const x = xOf(t), y = yOf(t);
      t === zMin ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();

    // línea del estadístico
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = warn; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(xOf(z), 6); ctx.lineTo(xOf(z), base); ctx.stroke();
    ctx.setLineDash([]);

    // etiqueta z
    ctx.fillStyle = warn;
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('z = ' + z.toFixed(2), Math.min(Math.max(xOf(z), 24), w - 24), base + 14);

    // p-valor aproximado (dos colas)
    const p = 2 * (1 - normCdf(z));
    const label = $('#pvalLabel');
    if (label) label.textContent = 'p = ' + (p < 0.001 ? '<0.001' : p.toFixed(3));
    const foot = $('.mini-viz-foot .mono');
    if (foot) {
      foot.textContent = p < 0.05 ? 'H₀ rechazada' : 'H₀ no se rechaza';
      foot.style.color = p < 0.05 ? warn : '';
    }
  }

  // Aproximación de la función de distribución acumulada normal (Zelen & Severo)
  function normCdf(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp(-x * x / 2);
    let p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  }

  alphaRange?.addEventListener('input', drawNormal);
  window.addEventListener('resize', () => { clearTimeout(window._nt); window._nt = setTimeout(drawNormal, 150); });
  drawNormal();

  /* ---------------------------------------------------------
     7. Marquee de softwares
  --------------------------------------------------------- */
  (function marquee() {
    const track = $('#marqueeTrack');
    if (!track) return;
    const items = ['SPSS', 'R', 'R Studio', 'Python', 'Stata', 'Excel', 'Epi Info', 'Statgraphics',
      'AMOS', 'PSPP', 'JASP', 'Jamovi', 'Minitab', 'Gretl', 'Power BI'];
    const html = items.map(i => `<span>${i}</span>`).join('');
    track.innerHTML = html + html; // duplicado para el bucle continuo
  })();

  /* ---------------------------------------------------------
     8. Filtro de servicios
  --------------------------------------------------------- */
  (function serviceFilter() {
    const btns = $$('.filters [data-filter]');
    const cards = $$('#servicesGrid .card');
    if (!btns.length) return;

    btns.forEach(btn => btn.addEventListener('click', () => {
      btns.forEach(b => { b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      const f = btn.dataset.filter;
      cards.forEach(c => {
        const show = f === 'todos' || (c.dataset.cat || '').includes(f);
        c.classList.toggle('is-hidden', !show);
        if (show) { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = 'fadeUp .35s ease'; }
      });
    }));

    // brillo que sigue al cursor
    cards.forEach(card => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  })();

  /* ---------------------------------------------------------
     9. Software: grilla interactiva
  --------------------------------------------------------- */
  const SOFTWARE = [
    { id: 'spss', name: 'SPSS', tag: 'IBM Statistics', color: '#f43f5e',
      desc: 'El estándar en tesis de ciencias de la salud y sociales. Entregamos la base .sav, la sintaxis .sps y las salidas listas para copiar al documento.',
      items: ['Descriptivos, frecuencias y tablas cruzadas', 'Pruebas t, ANOVA y post hoc (Tukey, Bonferroni)', 'Chi cuadrado, correlaciones y regresiones', 'Alfa de Cronbach y análisis factorial'] },
    { id: 'r', name: 'R / R Studio', tag: 'Open source', color: '#38bdf8',
      desc: 'Máxima potencia y reproducibilidad. Te entregamos el script comentado y gráficos de calidad de publicación con ggplot2.',
      items: ['Scripts reproducibles y comentados en español', 'Gráficos con ggplot2 listos para revistas', 'Modelos mixtos, GLM y series de tiempo', 'Reportes automáticos en R Markdown'] },
    { id: 'python', name: 'Python', tag: 'pandas · sklearn', color: '#fbbf24',
      desc: 'Para análisis de grandes volúmenes, automatización y modelos de machine learning documentados en notebooks.',
      items: ['Limpieza y transformación con pandas', 'Visualización con matplotlib y seaborn', 'Modelos con scikit-learn y statsmodels', 'Notebooks explicados paso a paso'] },
    { id: 'stata', name: 'Stata', tag: 'Econometría', color: '#a78bfa',
      desc: 'Referencia en economía, epidemiología y ciencias sociales. Entregamos el archivo .do con cada comando explicado.',
      items: ['Datos de panel y efectos fijos/aleatorios', 'Modelos logit, probit y tobit', 'Análisis de supervivencia', 'Tablas de resultados exportables'] },
    { id: 'excel', name: 'Excel', tag: 'Microsoft', color: '#34d399',
      desc: 'Cuando necesitas que todo quede visible y editable. Fórmulas, tablas dinámicas y gráficos organizados por hojas.',
      items: ['Tablas dinámicas y gráficos dinámicos', 'Herramienta de análisis de datos', 'Plantillas de captura y validación', 'Tableros de indicadores'] },
    { id: 'epiinfo', name: 'Epi Info', tag: 'CDC · Salud', color: '#f472b6',
      desc: 'Diseñado para investigación epidemiológica y trabajos de campo en salud pública.',
      items: ['Diseño de formularios de captura', 'Medidas de asociación: OR y RR', 'Análisis de brotes y tablas 2x2', 'Mapas y estratificación'] },
    { id: 'jasp', name: 'JASP', tag: 'Bayesiano', color: '#38bdf8',
      desc: 'Interfaz moderna con salidas en formato APA y la opción de complementar con estadística bayesiana.',
      items: ['Resultados en formato APA automáticos', 'Factores de Bayes para tus hipótesis', 'ANOVA, regresión y correlaciones', 'Gráficos editables incluidos'] },
    { id: 'jamovi', name: 'Jamovi', tag: 'Libre', color: '#34d399',
      desc: 'Gratuito, intuitivo y con resultados que se actualizan en vivo. Ideal si necesitas seguir editando por tu cuenta.',
      items: ['Análisis que se recalculan al instante', 'Módulos para análisis avanzados', 'Salidas exportables a Word', 'Excelente para aprender'] },
    { id: 'minitab', name: 'Minitab', tag: 'Calidad', color: '#a78bfa',
      desc: 'Enfoque industrial y de control de calidad, con asistentes de diseño de experimentos.',
      items: ['Cartas de control y capacidad de proceso', 'Diseño de experimentos (DOE)', 'Six Sigma y análisis de Pareto', 'Regresión y superficie de respuesta'] },
    { id: 'amos', name: 'AMOS', tag: 'SEM', color: '#fbbf24',
      desc: 'Ecuaciones estructurales y análisis factorial confirmatorio con diagramas de ruta profesionales.',
      items: ['Modelos de ecuaciones estructurales', 'Análisis factorial confirmatorio', 'Índices de ajuste: CFI, TLI, RMSEA', 'Diagramas de ruta para el documento'] },
    { id: 'gretl', name: 'Gretl', tag: 'Econometría', color: '#f472b6',
      desc: 'Alternativa libre y ligera para econometría aplicada y series de tiempo.',
      items: ['MCO y contrastes de especificación', 'Heterocedasticidad y autocorrelación', 'Cointegración y VAR', 'Pronósticos con ARIMA'] },
    { id: 'powerbi', name: 'Power BI', tag: 'Tableros', color: '#fbbf24',
      desc: 'Convierte tus resultados en tableros interactivos para presentar ante comités o directivas.',
      items: ['Modelado de datos y medidas DAX', 'Tableros interactivos y filtros', 'Conexión a Excel, SQL y web', 'Publicación y actualización automática'] }
  ];

  (function softwareSection() {
    const grid = $('#softwareGrid');
    const detail = $('#softwareDetail');
    if (!grid || !detail) return;

    grid.innerHTML = SOFTWARE.map((s, i) => `
      <button class="soft-btn${i === 0 ? ' is-active' : ''}" data-id="${s.id}" style="--sc:${s.color}"
              role="tab" aria-selected="${i === 0}">
        <span class="soft-dot" aria-hidden="true"></span>
        <b>${s.name}</b>
        <small>${s.tag}</small>
      </button>`).join('');

    const render = (s) => {
      detail.style.setProperty('--sc', s.color);
      detail.innerHTML = `
        <div class="sd-anim">
          <div class="sd-head">
            <span class="sd-badge">${s.name.slice(0, 2).toUpperCase()}</span>
            <div><h3>${s.name}</h3><p>${s.tag}</p></div>
          </div>
          <p>${s.desc}</p>
          <ul class="sd-list">${s.items.map(i => `<li>${i}</li>`).join('')}</ul>
          <a class="btn btn-wa btn-sm" target="_blank" rel="noopener"
             href="${waLink('Hola, necesito un análisis estadístico en ' + s.name + '.')}">
            Solicitar análisis en ${s.name}
          </a>
        </div>`;
    };
    render(SOFTWARE[0]);

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.soft-btn');
      if (!btn) return;
      $$('.soft-btn', grid).forEach(b => { b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      render(SOFTWARE.find(s => s.id === btn.dataset.id));
    });
  })();

  /* ---------------------------------------------------------
     10. Explorador de técnicas
  --------------------------------------------------------- */
  const CATS = {
    desc:  { label: 'Descriptiva',        color: '#38bdf8' },
    prob:  { label: 'Probabilidad',       color: '#a78bfa' },
    inf:   { label: 'Inferencia',         color: '#34d399' },
    nopar: { label: 'No paramétrica',     color: '#fbbf24' },
    reg:   { label: 'Correlación y regresión', color: '#f472b6' },
    multi: { label: 'Multivariada',       color: '#38bdf8' },
    bio:   { label: 'Bioestadística',     color: '#34d399' },
    econ:  { label: 'Series y econometría', color: '#a78bfa' },
    ml:    { label: 'Machine Learning',   color: '#f472b6' },
    inst:  { label: 'Instrumentos y diseño', color: '#fbbf24' }
  };

  const TECHNIQUES = [
    ['Media, mediana y moda', 'desc', 'Medidas de tendencia central'],
    ['Varianza y desviación estándar', 'desc', 'Medidas de dispersión'],
    ['Cuartiles y percentiles', 'desc', 'Medidas de posición'],
    ['Asimetría y curtosis', 'desc', 'Forma de la distribución'],
    ['Tablas de frecuencia', 'desc', 'Simples y agrupadas'],
    ['Tablas cruzadas / contingencia', 'desc', 'Relación entre categorías'],
    ['Histograma', 'desc', 'Distribución de una variable'],
    ['Diagrama de caja y bigotes', 'desc', 'Box plot y valores atípicos'],
    ['Diagrama de dispersión', 'desc', 'Relación entre dos variables'],
    ['Diagramas de barras y circulares', 'desc', 'Gráficos para categorías'],
    ['Diagramas de error', 'desc', 'Media con intervalo de confianza'],
    ['Coeficiente de variación', 'desc', 'Dispersión relativa'],

    ['Axiomas de probabilidad', 'prob', 'Fundamentos'],
    ['Probabilidad condicional', 'prob', 'P(A|B)'],
    ['Teorema de Bayes', 'prob', 'Probabilidad inversa'],
    ['Eventos independientes', 'prob', 'Regla del producto'],
    ['Combinaciones y permutaciones', 'prob', 'Análisis combinatorio'],
    ['Distribución binomial', 'prob', 'Variable discreta'],
    ['Distribución de Poisson', 'prob', 'Conteo de eventos'],
    ['Distribución normal', 'prob', 'Variable continua'],
    ['Distribución exponencial', 'prob', 'Tiempos de espera'],
    ['Distribuciones Gamma y Weibull', 'prob', 'Modelos de confiabilidad'],
    ['Distribución t y Chi cuadrado', 'prob', 'Distribuciones muestrales'],
    ['Función de densidad (FDP)', 'prob', 'Variables continuas'],

    ['Intervalos de confianza', 'inf', 'Media, proporción y varianza'],
    ['Pruebas de hipótesis', 'inf', 'Una y dos colas'],
    ['t de Student muestras independientes', 'inf', 'Comparar dos grupos'],
    ['t de Student muestras pareadas', 'inf', 'Antes y después'],
    ['ANOVA de un factor', 'inf', 'Tres o más grupos'],
    ['ANOVA factorial y de medidas repetidas', 'inf', 'Varios factores'],
    ['Pruebas post hoc', 'inf', 'Tukey, Bonferroni, Scheffé'],
    ['Prueba Z de proporciones', 'inf', 'Comparación de proporciones'],
    ['Prueba de normalidad', 'inf', 'Kolmogorov-Smirnov, Shapiro-Wilk'],
    ['Prueba de Anderson-Darling', 'inf', 'Bondad de ajuste'],
    ['Prueba de Levene', 'inf', 'Homogeneidad de varianzas'],
    ['Bondad de ajuste', 'inf', 'Ajuste a una distribución'],
    ['Cálculo del tamaño de muestra', 'inf', 'Potencia y precisión'],
    ['Tipos de muestreo', 'inf', 'Aleatorio, estratificado, por conglomerados'],

    ['Chi cuadrado de independencia', 'nopar', 'Variables categóricas'],
    ['Prueba exacta de Fisher', 'nopar', 'Muestras pequeñas'],
    ['U de Mann-Whitney', 'nopar', 'Dos grupos independientes'],
    ['Wilcoxon', 'nopar', 'Dos muestras relacionadas'],
    ['Kruskal-Wallis', 'nopar', 'Tres o más grupos'],
    ['Friedman', 'nopar', 'Medidas repetidas'],
    ['McNemar', 'nopar', 'Proporciones pareadas'],
    ['Q de Cochran', 'nopar', 'Varias medidas dicotómicas'],
    ['Prueba de rachas', 'nopar', 'Aleatoriedad'],

    ['Correlación de Pearson', 'reg', 'Relación lineal'],
    ['Correlación de Spearman', 'reg', 'Relación por rangos'],
    ['Tau de Kendall', 'reg', 'Concordancia ordinal'],
    ['Matriz de correlaciones', 'reg', 'Varias variables a la vez'],
    ['Regresión lineal simple', 'reg', 'Un predictor'],
    ['Regresión lineal múltiple', 'reg', 'Varios predictores'],
    ['Regresión logística binaria', 'reg', 'Odds Ratio (OR)'],
    ['Regresión logística multinomial y ordinal', 'reg', 'Más de dos categorías'],
    ['Regresión de Poisson', 'reg', 'Variables de conteo'],
    ['Diagnóstico de supuestos', 'reg', 'Multicolinealidad, residuos'],

    ['Análisis de componentes principales (ACP)', 'multi', 'Reducción de dimensiones'],
    ['Análisis factorial exploratorio', 'multi', 'Estructura latente'],
    ['Análisis factorial confirmatorio', 'multi', 'Validación de modelo'],
    ['Análisis de conglomerados (cluster)', 'multi', 'Agrupación de casos'],
    ['Análisis discriminante', 'multi', 'Clasificación de grupos'],
    ['MANOVA', 'multi', 'Varias variables dependientes'],
    ['Análisis de correspondencias', 'multi', 'Categorías en mapas'],
    ['Ecuaciones estructurales (SEM)', 'multi', 'Modelos causales'],

    ['Odds Ratio y Riesgo Relativo', 'bio', 'Medidas de asociación'],
    ['Sensibilidad y especificidad', 'bio', 'Pruebas diagnósticas'],
    ['Curvas ROC', 'bio', 'Capacidad discriminante'],
    ['Kaplan-Meier y log-rank', 'bio', 'Análisis de supervivencia'],
    ['Regresión de Cox', 'bio', 'Riesgos proporcionales'],
    ['Estudios de cohorte y casos-controles', 'bio', 'Diseño epidemiológico'],
    ['Índice Kappa de Cohen', 'bio', 'Concordancia entre evaluadores'],

    ['Series de tiempo', 'econ', 'Tendencia y estacionalidad'],
    ['Modelos ARIMA y SARIMA', 'econ', 'Pronósticos'],
    ['Pruebas de raíz unitaria', 'econ', 'Dickey-Fuller'],
    ['Datos de panel', 'econ', 'Efectos fijos y aleatorios'],
    ['Cointegración y VAR', 'econ', 'Relaciones de largo plazo'],
    ['Números índice y deflactación', 'econ', 'Series económicas'],

    ['Árboles de decisión y random forest', 'ml', 'Modelos predictivos'],
    ['Máquinas de soporte vectorial (SVM)', 'ml', 'Clasificación'],
    ['K-means y clustering jerárquico', 'ml', 'Segmentación'],
    ['Validación cruzada y métricas', 'ml', 'Precisión, recall, F1'],
    ['Redes neuronales básicas', 'ml', 'Modelos no lineales'],

    ['Alfa de Cronbach', 'inst', 'Confiabilidad interna'],
    ['Omega de McDonald', 'inst', 'Confiabilidad alternativa'],
    ['KMO y prueba de Bartlett', 'inst', 'Adecuación factorial'],
    ['Validez de contenido (V de Aiken)', 'inst', 'Juicio de expertos'],
    ['Diseño completamente aleatorio', 'inst', 'Experimentos'],
    ['Diseño de bloques al azar', 'inst', 'Control de variabilidad'],
    ['Diseños factoriales', 'inst', 'Interacción de factores'],
    ['Análisis mixtos (cuali-cuanti)', 'inst', 'Métodos combinados']
  ].map(([n, c, d]) => ({ n, c, d }));

  (function techExplorer() {
    const grid = $('#techGrid');
    const input = $('#techSearch');
    const filters = $('#techFilters');
    const empty = $('#techEmpty');
    const count = $('#techCount');
    const clear = $('#techClear');
    if (!grid) return;

    let activeCat = 'todas';
    let query = '';

    filters.innerHTML = `<button class="filter is-active" data-cat="todas">Todas</button>` +
      Object.entries(CATS).map(([k, v]) => `<button class="filter" data-cat="${k}">${v.label}</button>`).join('');

    const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    const highlight = (text, q) => {
      if (!q) return text;
      const i = norm(text).indexOf(norm(q));
      if (i < 0) return text;
      return text.slice(0, i) + '<mark>' + text.slice(i, i + q.length) + '</mark>' + text.slice(i + q.length);
    };

    const render = () => {
      const list = TECHNIQUES.filter(t => {
        const okCat = activeCat === 'todas' || t.c === activeCat;
        const okQ = !query || norm(t.n).includes(norm(query)) || norm(t.d).includes(norm(query)) || norm(CATS[t.c].label).includes(norm(query));
        return okCat && okQ;
      });

      grid.innerHTML = list.map((t, i) => `
        <a class="tech-item" style="--tc:${CATS[t.c].color}; animation-delay:${Math.min(i * 12, 260)}ms"
           href="${waLink('Hola, necesito realizar: ' + t.n + '.')}" target="_blank" rel="noopener">
          <span class="tdot" aria-hidden="true"></span>
          <span>${highlight(t.n, query)}<small>${t.d}</small></span>
        </a>`).join('');

      empty.hidden = list.length > 0;
      count.textContent = `${list.length} de ${TECHNIQUES.length} técnicas`;
      clear.hidden = !query;
    };
    render();

    filters.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      $$('[data-cat]', filters).forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active');
      activeCat = b.dataset.cat;
      render();
    });

    let deb;
    input.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => { query = input.value.trim(); render(); }, 120);
    });
    clear.addEventListener('click', () => { input.value = ''; query = ''; render(); input.focus(); });

    // total de técnicas en el contador del hero
    const techCounter = $('.counter[data-count="tech"]');
    if (techCounter) techCounter.dataset.target = String(Math.floor(TECHNIQUES.length / 10) * 10);
  })();

  /* ---------------------------------------------------------
     11. Asistente: ¿qué prueba estadística necesito?
  --------------------------------------------------------- */
  const R = (name, why, soft, alt) => ({ result: { name, why, soft, alt } });

  const TREE = {
    start: {
      q: '¿Cuál es el objetivo principal de tu análisis?',
      hint: 'Piensa en lo que dice tu objetivo general o tu hipótesis.',
      opts: [
        { t: 'Comparar grupos', d: 'Saber si dos o más grupos difieren entre sí', next: 'cmp_var' },
        { t: 'Relacionar variables', d: 'Ver si dos variables se asocian entre sí', next: 'rel_var' },
        { t: 'Predecir o explicar', d: 'Modelar una variable a partir de otras', next: 'pred_var' },
        { t: 'Describir o validar', d: 'Resumir datos o evaluar un instrumento', next: 'desc_obj' }
      ]
    },

    cmp_var: {
      q: '¿Cómo es la variable que vas a comparar?',
      hint: 'Es la variable de resultado o dependiente.',
      opts: [
        { t: 'Cuantitativa', d: 'Peso, edad, puntaje, ingresos…', next: 'cmp_cuanti' },
        { t: 'Cualitativa', d: 'Sí/no, categorías, niveles…', next: 'cmp_cuali' }
      ]
    },
    cmp_cuanti: {
      q: '¿Cuántos grupos comparas y cómo son?',
      hint: 'Independientes = personas distintas. Relacionados = las mismas personas medidas varias veces.',
      opts: [
        { t: '2 grupos independientes', d: 'Ej: hombres vs. mujeres', next: 'r_t_ind' },
        { t: '2 medidas relacionadas', d: 'Ej: antes y después del tratamiento', next: 'r_t_par' },
        { t: '3 o más grupos', d: 'Ej: tres tratamientos distintos', next: 'r_anova' }
      ]
    },
    cmp_cuali: {
      q: '¿Cómo están conformados los grupos?',
      hint: 'Se comparan proporciones o frecuencias.',
      opts: [
        { t: 'Grupos independientes', d: 'Muestras distintas entre sí', next: 'r_chi' },
        { t: 'Medidas relacionadas', d: 'Los mismos sujetos, dos momentos', next: 'r_mcnemar' },
        { t: '3 o más momentos', d: 'Varias medidas dicotómicas repetidas', next: 'r_cochran' }
      ]
    },

    rel_var: {
      q: '¿Qué tipo de variables quieres relacionar?',
      hint: 'La naturaleza de las variables define el coeficiente.',
      opts: [
        { t: 'Ambas cuantitativas', d: 'Edad e ingresos, talla y peso…', next: 'rel_norm' },
        { t: 'Al menos una ordinal', d: 'Escalas tipo Likert, rangos', next: 'r_spearman' },
        { t: 'Ambas cualitativas', d: 'Sexo y preferencia, sí/no', next: 'r_chi_v' }
      ]
    },
    rel_norm: {
      q: '¿Tus datos siguen una distribución normal?',
      hint: 'Se verifica con Kolmogorov-Smirnov o Shapiro-Wilk. Si no lo sabes, nosotros lo comprobamos.',
      opts: [
        { t: 'Sí, son normales', d: 'La prueba de normalidad no fue significativa', next: 'r_pearson' },
        { t: 'No o no lo sé', d: 'Datos sesgados, con atípicos o muestra pequeña', next: 'r_spearman' }
      ]
    },

    pred_var: {
      q: '¿Cómo es la variable que quieres predecir?',
      hint: 'Es tu variable dependiente o desenlace.',
      opts: [
        { t: 'Cuantitativa continua', d: 'Ingreso, rendimiento, puntaje', next: 'r_reglin' },
        { t: 'Dicotómica (sí / no)', d: 'Enfermo o sano, aprueba o no', next: 'r_reglog' },
        { t: 'Conteo de eventos', d: 'Número de casos, visitas, fallas', next: 'r_poisson' },
        { t: 'Medida en el tiempo', d: 'Ventas mensuales, casos por semana', next: 'r_arima' }
      ]
    },

    desc_obj: {
      q: '¿Qué necesitas exactamente?',
      hint: 'Análisis de apoyo frecuentes en tesis.',
      opts: [
        { t: 'Caracterizar la muestra', d: 'Tablas, gráficos y descriptivos', next: 'r_desc' },
        { t: 'Validar un instrumento', d: 'Confiabilidad de una encuesta o escala', next: 'r_cronbach' },
        { t: 'Reducir muchas variables', d: 'Agrupar ítems en dimensiones', next: 'r_acp' },
        { t: 'Agrupar casos o perfiles', d: 'Encontrar segmentos en los datos', next: 'r_cluster' }
      ]
    },

    /* --- resultados --- */
    r_t_ind: R('Prueba t de Student para muestras independientes',
      'Compara la media de una variable cuantitativa entre dos grupos distintos. Antes verificamos normalidad (Shapiro-Wilk) y homogeneidad de varianzas (Levene).',
      'SPSS · R · JASP · Jamovi', 'Si no hay normalidad: U de Mann-Whitney.'),
    r_t_par: R('Prueba t de Student para muestras relacionadas',
      'Compara la media del mismo grupo en dos momentos (pre y post). Se analiza la diferencia entre pares.',
      'SPSS · R · JASP', 'Si no hay normalidad: prueba de Wilcoxon.'),
    r_anova: R('ANOVA de un factor con pruebas post hoc',
      'Compara las medias de tres o más grupos y, si resulta significativa, identifica cuáles difieren mediante Tukey o Bonferroni.',
      'SPSS · R · Minitab · Stata', 'Si no hay normalidad: Kruskal-Wallis con Dunn.'),
    r_chi: R('Chi cuadrado de independencia',
      'Evalúa si existe asociación entre dos variables categóricas mediante una tabla de contingencia y frecuencias esperadas.',
      'SPSS · R · Epi Info', 'Si hay celdas con frecuencia esperada menor a 5: prueba exacta de Fisher.'),
    r_mcnemar: R('Prueba de McNemar',
      'Compara proporciones en los mismos sujetos medidos en dos momentos, por ejemplo antes y después de una intervención.',
      'SPSS · R', 'Con más de dos momentos: Q de Cochran.'),
    r_cochran: R('Q de Cochran',
      'Extiende McNemar a tres o más medidas dicotómicas repetidas sobre los mismos sujetos.',
      'SPSS · R', 'Complementa con comparaciones por pares ajustadas.'),
    r_pearson: R('Correlación de Pearson',
      'Mide la fuerza y dirección de la relación lineal entre dos variables cuantitativas con distribución normal.',
      'SPSS · R · Excel · JASP', 'Acompáñala con un diagrama de dispersión y el coeficiente de determinación R².'),
    r_spearman: R('Correlación de Spearman (rho)',
      'Coeficiente basado en rangos: no exige normalidad y funciona con variables ordinales o con valores atípicos.',
      'SPSS · R · Jamovi', 'Alternativa: Tau de Kendall cuando hay muchos empates.'),
    r_chi_v: R('Chi cuadrado con V de Cramer',
      'Determina si dos variables categóricas están asociadas y cuantifica la intensidad de esa asociación.',
      'SPSS · R · Epi Info', 'En tablas 2x2 reporta además el Odds Ratio.'),
    r_reglin: R('Regresión lineal múltiple',
      'Modela una variable cuantitativa a partir de varios predictores y estima el efecto de cada uno controlando los demás.',
      'SPSS · R · Stata · Python', 'Verificamos linealidad, normalidad de residuos, homocedasticidad y multicolinealidad (VIF).'),
    r_reglog: R('Regresión logística binaria',
      'Estima la probabilidad de que ocurra un evento y entrega Odds Ratio con intervalos de confianza para cada factor.',
      'SPSS · Stata · R · Epi Info', 'Con más de dos categorías: logística multinomial u ordinal.'),
    r_poisson: R('Regresión de Poisson',
      'Modela variables de conteo, como número de casos o eventos en un periodo determinado.',
      'Stata · R · Python', 'Si hay sobredispersión: regresión binomial negativa.'),
    r_arima: R('Análisis de series de tiempo (ARIMA)',
      'Descompone tendencia y estacionalidad, evalúa estacionariedad y genera pronósticos con intervalos de predicción.',
      'R · Stata · Gretl · Python', 'Con estacionalidad marcada: SARIMA o suavizamiento exponencial.'),
    r_desc: R('Estadística descriptiva completa',
      'Tablas de frecuencia, medidas de tendencia central y dispersión, gráficos y tablas cruzadas para caracterizar tu muestra.',
      'SPSS · Excel · R', 'Se entrega en formato de tablas APA listas para el documento.'),
    r_cronbach: R('Alfa de Cronbach y análisis factorial',
      'Evalúa la consistencia interna de tu instrumento y confirma su estructura de dimensiones.',
      'SPSS · AMOS · R · JASP', 'Complementa con KMO, Bartlett y omega de McDonald.'),
    r_acp: R('Análisis de componentes principales (ACP)',
      'Reduce muchas variables correlacionadas a pocos componentes que conservan la mayor parte de la información.',
      'SPSS · R · Python', 'Si buscas dimensiones teóricas: análisis factorial exploratorio.'),
    r_cluster: R('Análisis de conglomerados (cluster)',
      'Agrupa casos con características similares para identificar perfiles o segmentos dentro de tus datos.',
      'SPSS · R · Python', 'Métodos: jerárquico (dendrograma) o K-means.')
  };

  (function wizard() {
    const body = $('#wizardBody');
    const bar  = $('#wizardBar');
    const step = $('#wizardStep');
    const back = $('#wizardBack');
    const reset = $('#wizardReset');
    if (!body) return;

    let path = ['start'];

    const render = () => {
      const id = path[path.length - 1];
      const node = TREE[id];
      const depth = path.length;

      if (node.result) {
        const r = node.result;
        bar.style.width = '100%';
        step.textContent = 'Resultado';
        back.hidden = false; reset.hidden = false;
        body.innerHTML = `
          <div class="wz-result">
            <span class="res-badge">Prueba sugerida</span>
            <h3>${r.name}</h3>
            <p class="res-why">${r.why}</p>
            <div class="res-meta">
              <div><span>Software recomendado</span><b>${r.soft}</b></div>
              <div><span>Si no se cumplen los supuestos</span><b>${r.alt}</b></div>
            </div>
            <a class="btn btn-wa" target="_blank" rel="noopener"
               href="${waLink('Hola, según el asistente de la página necesito: ' + r.name + '. ¿Me pueden ayudar con este análisis?')}">
              Solicitar este análisis por WhatsApp
            </a>
          </div>`;
        return;
      }

      bar.style.width = Math.min(depth * 33, 90) + '%';
      step.textContent = 'Paso ' + depth;
      back.hidden = depth === 1;
      reset.hidden = depth === 1;

      body.innerHTML = `
        <div class="sd-anim">
          <h3>${node.q}</h3>
          <p>${node.hint}</p>
          <div class="wz-options">
            ${node.opts.map(o => `
              <button type="button" class="wz-opt" data-next="${o.next}">
                <b>${o.t}</b><small>${o.d}</small>
              </button>`).join('')}
          </div>
        </div>`;
    };

    body.addEventListener('click', (e) => {
      const b = e.target.closest('.wz-opt');
      if (!b) return;
      path.push(b.dataset.next);
      render();
    });
    back.addEventListener('click', () => { if (path.length > 1) { path.pop(); render(); } });
    reset.addEventListener('click', () => { path = ['start']; render(); });

    render();
  })();

  /* ---------------------------------------------------------
     12. Carrusel de casos
  --------------------------------------------------------- */
  const CASES = [
    { txt: 'Tesis de maestría en enfermería con 380 encuestas: depuración de la base, descriptivos, pruebas de normalidad, Chi cuadrado y regresión logística con Odds Ratio. Entrega en SPSS con tablas APA.',
      who: 'Tesis de maestría', meta: 'Ciencias de la salud · SPSS', ini: 'MS' },
    { txt: 'Artículo para revista indexada: validación de un instrumento de 24 ítems con alfa de Cronbach, KMO, Bartlett y análisis factorial confirmatorio con índices de ajuste CFI, TLI y RMSEA.',
      who: 'Artículo científico', meta: 'Psicometría · AMOS y SPSS', ini: 'AC' },
    { txt: 'Trabajo de grado en economía: modelo de datos de panel con efectos fijos, pruebas de especificación de Hausman y contrastes de heterocedasticidad, con el archivo .do documentado.',
      who: 'Trabajo de grado', meta: 'Econometría · Stata', ini: 'EC' },
    { txt: 'Proyecto empresarial: segmentación de 12.000 clientes con K-means, perfilamiento de cada segmento y tablero interactivo para presentar los resultados a la gerencia.',
      who: 'Proyecto empresarial', meta: 'Data Science · Python y Power BI', ini: 'DS' },
    { txt: 'Capacitación para un grupo de docentes: ocho sesiones virtuales de estadística aplicada en R Studio, con scripts comentados y ejercicios sobre sus propias bases de datos.',
      who: 'Capacitación', meta: 'Clases virtuales · R Studio', ini: 'CL' }
  ];

  (function carousel() {
    const track = $('#testiTrack');
    const dots  = $('#testiDots');
    if (!track) return;

    track.innerHTML = CASES.map(c => `
      <article class="testi-card">
        <p class="quote">${c.txt}</p>
        <div class="testi-who">
          <span class="testi-avatar" aria-hidden="true">${c.ini}</span>
          <span>
            <b>${c.who}</b>
            <small>${c.meta}</small>
          </span>
        </div>
      </article>`).join('');

    dots.innerHTML = CASES.map((_, i) =>
      `<button type="button" class="${i === 0 ? 'is-active' : ''}" data-i="${i}" aria-label="Ir al caso ${i + 1}"></button>`).join('');

    let idx = 0, timer;
    const go = (i) => {
      idx = (i + CASES.length) % CASES.length;
      track.style.transform = `translateX(-${idx * 100}%)`;
      $$('button', dots).forEach((d, k) => d.classList.toggle('is-active', k === idx));
    };
    const auto = () => { clearInterval(timer); timer = setInterval(() => go(idx + 1), 7000); };

    $('#testiNext').addEventListener('click', () => { go(idx + 1); auto(); });
    $('#testiPrev').addEventListener('click', () => { go(idx - 1); auto(); });
    dots.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (b) { go(Number(b.dataset.i)); auto(); }
    });

    // gestos táctiles
    let x0 = null;
    track.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) { go(idx + (dx < 0 ? 1 : -1)); auto(); }
      x0 = null;
    });

    auto();
  })();

  /* ---------------------------------------------------------
     13. FAQ
  --------------------------------------------------------- */
  const FAQ = [
    ['¿Cuánto cuesta un análisis estadístico?',
     'El valor depende del número de variables, del tamaño de la base de datos, de las pruebas requeridas y del tiempo de entrega. Envíanos tus objetivos y tu base por WhatsApp y recibirás una cotización sin compromiso.'],
    ['¿Cuánto tiempo tarda la entrega?',
     'El tiempo mínimo para evaluar la viabilidad de un trabajo es de cinco días. Un análisis descriptivo sencillo puede estar listo en pocos días, mientras que modelos multivariados o de ecuaciones estructurales requieren más tiempo. Siempre acordamos la fecha antes de comenzar.'],
    ['No tengo la base de datos organizada, ¿pueden ayudarme?',
     'Sí. La depuración, codificación y estructuración de la base hace parte del servicio. También podemos diseñar el formulario de captura para que recojas la información correctamente desde el inicio.'],
    ['¿Me explican los resultados para poder sustentar?',
     'Siempre. Entregamos la interpretación escrita de cada tabla y, además, realizamos una sesión de acompañamiento para que puedas responder con seguridad las preguntas del jurado.'],
    ['¿Atienden fuera de Colombia?',
     'Sí. Trabajamos de forma virtual con investigadores de México, Chile, Perú, Ecuador, Bolivia, Costa Rica y España, además de toda Colombia.'],
    ['¿Las clases son individuales o grupales?',
     'Ofrecemos ambas modalidades, presenciales o virtuales. Las clases se ajustan a tu ritmo, a tu programa académico y al software que necesites aprender.'],
    ['¿Qué me entregan al final del trabajo?',
     'Recibes la base de datos depurada, el archivo de sintaxis o script, las tablas y gráficos en formato editable y un documento con la interpretación de cada resultado.'],
    ['¿La información que envío es confidencial?',
     'Sí. Tus datos y los de tu investigación se usan únicamente para realizar el análisis solicitado y no se comparten con terceros.']
  ];

  (function faq() {
    const wrap = $('#faqList');
    if (!wrap) return;
    wrap.innerHTML = FAQ.map(([q, a], i) => `
      <div class="acc-item">
        <button class="acc-btn" type="button" aria-expanded="false" aria-controls="faq-p${i}">
          <span>${q}</span>
          <span class="acc-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
          </span>
        </button>
        <div class="acc-panel" id="faq-p${i}"><p>${a}</p></div>
      </div>`).join('');

    wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.acc-btn');
      if (!btn) return;
      const item = btn.parentElement;
      const panel = btn.nextElementSibling;
      const open = item.classList.contains('is-open');

      $$('.acc-item.is-open', wrap).forEach(it => {
        it.classList.remove('is-open');
        it.querySelector('.acc-btn').setAttribute('aria-expanded', 'false');
        it.querySelector('.acc-panel').style.maxHeight = null;
      });

      if (!open) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  })();

  /* ---------------------------------------------------------
     14. Formulario -> WhatsApp
  --------------------------------------------------------- */
  (function quoteForm() {
    const form = $('#quoteForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const nombre = (d.get('nombre') || '').toString().trim();
      if (!nombre) { $('#qName').focus(); return; }

      const fecha = d.get('fecha');
      const lineas = [
        'Hola, soy ' + nombre + ' y quiero cotizar un servicio.',
        '',
        '• Servicio: ' + d.get('servicio'),
        '• Software: ' + d.get('software'),
        d.get('area') ? '• Área: ' + d.get('area') : null,
        fecha ? '• Fecha de entrega: ' + fecha : null,
        d.get('mensaje') ? '' : null,
        d.get('mensaje') ? 'Detalle: ' + d.get('mensaje') : null
      ].filter(Boolean);

      // Se abre WhatsApp de inmediato (debe ocurrir dentro del gesto del usuario
      // para que el navegador no bloquee la ventana emergente).
      window.open(waLink(lineas.join('\n')), '_blank', 'noopener');

      // En paralelo se guarda una copia en Netlify Forms para no perder el contacto.
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(d).toString()
      }).catch(() => { /* si falla, la solicitud ya viajó por WhatsApp */ });

      form.reset();
    });
  })();

  /* ---------------------------------------------------------
     15. Detalles finales
  --------------------------------------------------------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Cierra el menú móvil con Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav?.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.focus();
    }
  });

  // Vuelve a observar elementos añadidos dinámicamente y repasa por si el
  // cambio de altura al cargar las fuentes dejó algún bloque sin mostrar.
  setTimeout(observeReveals, 400);
  window.addEventListener('load', sweepReveals);
})();
