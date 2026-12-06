/* Shared interactive behaviour for Haojie-thu.github.io (Haojie Zhang)
   - Crisp white / dark theme toggle
   - EN / 中文 bilingual switcher
   - Cursor-warped drifting graph-paper lattice (inspired by luozichen.github.io/assets/grid-warp.js)
     bends smoothly toward the pointer like a potential well, and repels outward on click/hold
   - Cursor spotlight glow on modular cards
   - Scroll reveal, BibTeX toggle/copy, back-to-top */

(function () {
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function currentTheme() {
    const saved = root.getAttribute('data-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function syncThemeUI() {
    const mode = currentTheme();
    if (themeMeta) {
      themeMeta.setAttribute('content', mode === 'dark' ? '#0d1017' : '#fdfdfe');
    }
    if (!themeBtn) return;
    const next = mode === 'dark' ? 'light' : 'dark';
    const zh = root.lang === 'zh';
    const text = zh
      ? (next === 'dark' ? '切换到深色模式' : '切换到浅色模式')
      : ('Switch to ' + next + ' mode');
    themeBtn.setAttribute('aria-label', text);
    themeBtn.setAttribute('title', text);
  }

  window.toggleTheme = function () {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncThemeUI();
  };

  /* Bilingual EN / 中文 switcher */
  window.changeLang = function (lang) {
    const target = lang === 'zh' ? 'zh' : 'en';
    root.lang = target;
    document.querySelectorAll('[data-en][data-zh]').forEach(function (el) {
      const val = el.getAttribute('data-' + target);
      if (val !== null) {
        if (el.hasAttribute('data-html')) el.innerHTML = val;
        else el.textContent = val;
      }
    });
    const btnEn = document.getElementById('btn-en');
    const btnZh = document.getElementById('btn-zh');
    if (btnEn && btnZh) {
      btnEn.classList.toggle('on', target === 'en');
      btnZh.classList.toggle('on', target === 'zh');
      btnEn.setAttribute('aria-pressed', String(target === 'en'));
      btnZh.setAttribute('aria-pressed', String(target === 'zh'));
    }
    try { localStorage.setItem('preferred-lang', target); } catch (e) {}
    root.removeAttribute('data-lang-pending');
    syncThemeUI();
  };

  let savedLang = 'en';
  try {
    const stored = localStorage.getItem('preferred-lang');
    if (stored === 'zh' || stored === 'en') savedLang = stored;
  } catch (e) {}
  window.changeLang(savedLang);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) {}
    if (!saved) syncThemeUI();
  });

  /* Scroll reveal */
  const reveals = document.querySelectorAll('.nb-reveal');
  if (reveals.length) {
    if (!('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('in'); });
    } else {
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
      reveals.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 1.15) el.classList.add('in');
        else io.observe(el);
      });
    }
  }

  /* Back-to-top chip */
  const totop = document.getElementById('totop');
  if (totop) {
    window.addEventListener('scroll', function () {
      totop.classList.toggle('on', window.scrollY > 420);
    }, { passive: true });
  }

  /* BibTeX toggle & copy */
  window.toggleBib = function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('open');
  };

  window.copyBib = function (id, btn) {
    const el = document.getElementById(id);
    if (!el || !navigator.clipboard) return;
    navigator.clipboard.writeText(el.textContent.trim()).then(function () {
      const zh = root.lang === 'zh';
      const orig = btn.textContent;
      btn.textContent = zh ? '已复制' : 'Copied';
      setTimeout(function () { btn.textContent = orig; }, 1400);
    });
  };

  /* Mouse Spotlight Effect on Modular Cards */
  document.querySelectorAll('.nb-card, .nb-pub').forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
      card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
    });
  });

  /* Cursor-Warped Drifting Graph-Paper Lattice (inspired by luozichen.github.io)
     Bends grid lines smoothly toward the cursor like a gravitational well;
     clicking/holding pushes the lattice outward with an elastic rebound. */
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (finePointer && !/(^|[?&])warp=off/.test(location.search)) {
    const canvas = document.createElement('canvas');
    canvas.id = 'nb-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d');
    const STEP = 28;
    const MAJOR = 56;
    const DRIFT_X = 9;
    const DRIFT_Y = 6;
    const SAMPLE = 14;
    const CORE = 230;
    const RMAX = 560;
    const PULL = 36;

    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let ox = 0, oy = 0;
    let tx = -1e5, ty = -1e5;
    let cx = tx, cy = ty;
    let ts = 0, cs = 0;
    let pointerIn = false, pressing = false;
    let lastT = performance.now();

    /* Continuity of drift across page navigations */
    try {
      const saved = JSON.parse(sessionStorage.getItem('nb-grid-drift') || 'null');
      if (saved) {
        const dt = Math.max(0, Math.min(30000, Date.now() - saved.t)) / 1000;
        ox = ((saved.x + DRIFT_X * dt) % MAJOR + MAJOR) % MAJOR;
        oy = ((saved.y + DRIFT_Y * dt) % MAJOR + MAJOR) % MAJOR;
      }
    } catch (e) {}

    window.addEventListener('pagehide', function () {
      try { sessionStorage.setItem('nb-grid-drift', JSON.stringify({ x: ox, y: oy, t: Date.now() })); } catch (e) {}
    });

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize);

    window.addEventListener('mousemove', function (e) {
      tx = e.clientX;
      ty = e.clientY;
      if (!pointerIn) {
        cx = tx;
        cy = ty;
        pointerIn = true;
      }
      ts = pressing ? -1.25 : 1.0;
    }, { passive: true });

    window.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      pressing = true;
      tx = e.clientX;
      ty = e.clientY;
      ts = -1.25;
    }, { passive: true });

    window.addEventListener('mouseup', function () {
      pressing = false;
      ts = pointerIn ? 1.0 : 0;
    }, { passive: true });

    window.addEventListener('mouseleave', function () {
      pointerIn = false;
      pressing = false;
      ts = 0;
    });

    function warp(x, y) {
      if (Math.abs(cs) < 0.002) return [x, y];
      const dx = x - cx;
      const dy = y - cy;
      const r2 = dx * dx + dy * dy;
      if (r2 >= RMAX * RMAX || r2 < 0.01) return [x, y];
      const r = Math.sqrt(r2);
      const u = r / RMAX;
      const fade = (1 - u) * (1 - u);
      const disp = -cs * PULL * fade * (r / (r + CORE * 0.45));
      const scale = disp / r;
      return [x + dx * scale, y + dy * scale];
    }

    function draw(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;

      ox = (ox + DRIFT_X * dt) % MAJOR;
      oy = (oy + DRIFT_Y * dt) % MAJOR;

      const posAlpha = 1 - Math.exp(-dt / 0.06);
      const strTau = pressing ? 0.03 : 0.09;
      const strAlpha = 1 - Math.exp(-dt / strTau);
      cx += (tx - cx) * posAlpha;
      cy += (ty - cy) * posAlpha;
      cs += (ts - cs) * strAlpha;

      ctx.clearRect(0, 0, W, H);
      const dark = currentTheme() === 'dark';
      const minorColor = dark ? 'rgba(96, 165, 250, 0.065)' : 'rgba(37, 99, 235, 0.065)';
      const majorColor = dark ? 'rgba(96, 165, 250, 0.13)' : 'rgba(37, 99, 235, 0.125)';

      const startX = (ox % STEP) - STEP;
      const startY = (oy % STEP) - STEP;
      const majorModX = Math.round(ox / STEP) % 2;
      const majorModY = Math.round(oy / STEP) % 2;

      /* Vertical lines */
      let colIdx = 0;
      for (let gx = startX; gx <= W + STEP; gx += STEP, colIdx++) {
        const isMajor = ((colIdx + majorModX) & 1) === 0;
        ctx.beginPath();
        const nearWell = Math.abs(cs) >= 0.002 && Math.abs(gx - cx) < RMAX;
        if (!nearWell) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
        } else {
          for (let gy = 0; gy <= H + SAMPLE; gy += SAMPLE) {
            const p = warp(gx, gy);
            if (gy === 0) ctx.moveTo(p[0], p[1]);
            else ctx.lineTo(p[0], p[1]);
          }
        }
        ctx.strokeStyle = isMajor ? majorColor : minorColor;
        ctx.lineWidth = isMajor ? 1 : 0.75;
        ctx.stroke();
      }

      /* Horizontal lines */
      let rowIdx = 0;
      for (let gy = startY; gy <= H + STEP; gy += STEP, rowIdx++) {
        const isMajor = ((rowIdx + majorModY) & 1) === 0;
        ctx.beginPath();
        const nearWell = Math.abs(cs) >= 0.002 && Math.abs(gy - cy) < RMAX;
        if (!nearWell) {
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
        } else {
          for (let gx = 0; gx <= W + SAMPLE; gx += SAMPLE) {
            const p = warp(gx, gy);
            if (gx === 0) ctx.moveTo(p[0], p[1]);
            else ctx.lineTo(p[0], p[1]);
          }
        }
        ctx.strokeStyle = isMajor ? majorColor : minorColor;
        ctx.lineWidth = isMajor ? 1 : 0.75;
        ctx.stroke();
      }

      /* Subtle cursor halo ring */
      if (Math.abs(cs) > 0.05) {
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 180);
        if (pressing) {
          grad.addColorStop(0, dark ? 'rgba(34, 211, 238, 0.14)' : 'rgba(8, 145, 178, 0.10)');
        } else {
          grad.addColorStop(0, dark ? 'rgba(96, 165, 250, 0.10)' : 'rgba(37, 99, 235, 0.07)');
        }
        grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 180, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }
})();
