/* Shared interactive behaviour for ChinaZHJ.github.io (Haojie Zhang)
   - Crisp white / dark theme toggle
   - EN / 中文 bilingual switcher
   - Subtle interactive nuclear-track / particle constellation mouse canvas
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

  /* Subtle Interactive Particle / Femtoscopy Node Canvas */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    const canvas = document.createElement('canvas');
    canvas.id = 'nb-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -9999, y: -9999, active: false };
    const particles = [];

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function initParticles() {
      particles.length = 0;
      const count = Math.min(48, Math.max(22, Math.floor((W * H) / 32000)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.32,
          vy: (Math.random() - 0.5) * 0.32,
          r: 1.3 + Math.random() * 1.4,
          hue: i % 3 === 0 ? 'cyan' : 'blue'
        });
      }
    }

    resize();
    initParticles();
    window.addEventListener('resize', function () { resize(); initParticles(); });

    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    }, { passive: true });

    window.addEventListener('mouseleave', function () {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
    });

    function tick() {
      ctx.clearRect(0, 0, W, H);
      const dark = currentTheme() === 'dark';
      const blueRGB = dark ? '96, 165, 250' : '37, 99, 235';
      const cyanRGB = dark ? '34, 211, 238' : '8, 145, 178';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10;
        if (p.y > H + 10) p.y = -10;

        /* Gentle cursor interaction */
        if (mouse.active) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 155 && dist > 1) {
            const force = (1 - dist / 155) * 0.014;
            p.x += dx * force;
            p.y += dy * force;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = 'rgba(' + blueRGB + ', ' + ((1 - dist / 155) * (dark ? 0.24 : 0.16)).toFixed(3) + ')';
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        /* Subtle particle-to-particle correlation links */
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(' + blueRGB + ', ' + ((1 - dist / 120) * (dark ? 0.12 : 0.075)).toFixed(3) + ')';
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        const rgb = p.hue === 'cyan' ? cyanRGB : blueRGB;
        ctx.fillStyle = 'rgba(' + rgb + ', ' + (dark ? 0.36 : 0.24) + ')';
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }
})();
