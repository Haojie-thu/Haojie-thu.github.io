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

  /* Minimalist Nuclear / Particle Physics Cursor Effect
     - Idle/move: subtle precision orbital ring with a single orbiting nucleon/phase dot
     - Click: clean back-to-back pair emission (like 2-gamma annihilation / nn pair) + soft wave ring */
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (finePointer && !/(^|[?&])fx=off/.test(location.search)) {
    const canvas = document.createElement('canvas');
    canvas.id = 'nb-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let tx = -200, ty = -200, cx = -200, cy = -200;
    let visible = false, phase = 0;
    const bursts = [];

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
      if (!visible) { cx = tx; cy = ty; visible = true; }
    }, { passive: true });

    window.addEventListener('mouseleave', function () { visible = false; });

    window.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      bursts.push({
        x: e.clientX,
        y: e.clientY,
        ang: Math.random() * Math.PI,
        t: 0
      });
      if (bursts.length > 6) bursts.shift();
    }, { passive: true });

    function tick() {
      ctx.clearRect(0, 0, W, H);
      const dark = currentTheme() === 'dark';
      const blue = dark ? '96, 165, 250' : '37, 99, 235';
      const cyan = dark ? '34, 211, 238' : '8, 145, 178';

      /* 1. Minimalist orbital ring gently trailing pointer */
      if (visible) {
        cx += (tx - cx) * 0.18;
        cy += (ty - cy) * 0.18;
        phase += 0.045;

        const R = 15;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + blue + ', ' + (dark ? 0.34 : 0.24) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();

        /* Single orbiting particle dot */
        const ox = cx + Math.cos(phase) * R;
        const oy = cy + Math.sin(phase) * R;
        ctx.beginPath();
        ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + cyan + ', ' + (dark ? 0.85 : 0.72) + ')';
        ctx.fill();
      }

      /* 2. Clean click vertex: back-to-back pair + subtle wave ring */
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.t += 0.042;
        if (b.t >= 1) { bursts.splice(i, 1); continue; }

        const ease = 1 - Math.pow(1 - b.t, 3);
        const alpha = (1 - b.t) * (dark ? 0.58 : 0.48);

        /* Soft expanding wave ring */
        ctx.beginPath();
        ctx.arc(b.x, b.y, 6 + ease * 28, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + blue + ', ' + (alpha * 0.75).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();

        /* Two symmetric back-to-back particle rays (2-gamma / pair recoil) */
        const r0 = 4 + ease * 6;
        const r1 = 10 + ease * 24;
        const dx = Math.cos(b.ang), dy = Math.sin(b.ang);

        ctx.strokeStyle = 'rgba(' + cyan + ', ' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x + dx * r0, b.y + dy * r0);
        ctx.lineTo(b.x + dx * r1, b.y + dy * r1);
        ctx.moveTo(b.x - dx * r0, b.y - dy * r0);
        ctx.lineTo(b.x - dx * r1, b.y - dy * r1);
        ctx.stroke();
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }
})();
