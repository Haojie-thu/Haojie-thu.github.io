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

  /* Bubble-Chamber Collision Tracks Mouse Effect
     - Mouse move: delicate fading charged-particle ionization trail
     - Click: heavy-ion / bubble-chamber collision vertex with magnetically curved
       positive/negative charged tracks, straight neutral tracks, and a soft ripple
     - Ambient: occasional faint cosmic-ray muon track drifting quietly across */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (!reduceMotion && finePointer && !/(^|[?&])fx=off/.test(location.search)) {
    const canvas = document.createElement('canvas');
    canvas.id = 'nb-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);

    const trail = [];     // cursor ionization points
    const tracks = [];    // bubble-chamber curved/straight tracks
    const ripples = [];   // expanding vertex rings
    let lastMouse = null;
    let lastCosmic = performance.now();

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    function spawnCollision(x, y) {
      ripples.push({ x: x, y: y, r: 2, maxR: 62 + Math.random() * 26, alpha: 0.42 });

      const nCharged = 7 + Math.floor(Math.random() * 5);
      for (let i = 0; i < nCharged; i++) {
        const angle = (Math.PI * 2 * i) / nCharged + (Math.random() - 0.5) * 0.45;
        const speed = 2.4 + Math.random() * 3.4;
        const charge = Math.random() < 0.5 ? 1 : -1;
        const curvature = charge * (0.012 + Math.random() * 0.036); // Lorentz bending
        const maxSteps = 34 + Math.floor(Math.random() * 34);
        tracks.push({
          pts: [{ x: x, y: y }],
          x: x,
          y: y,
          angle: angle,
          speed: speed,
          curvature: curvature,
          steps: 0,
          maxSteps: maxSteps,
          life: 1.0,
          decay: 0.011 + Math.random() * 0.007,
          width: 0.9 + Math.random() * 0.85,
          neutral: false,
          hue: charge > 0 ? 'blue' : 'cyan'
        });
      }

      /* 2 straight neutral tracks (neutron / gamma) */
      for (let j = 0; j < 2; j++) {
        const angle = Math.random() * Math.PI * 2;
        tracks.push({
          pts: [{ x: x, y: y }],
          x: x,
          y: y,
          angle: angle,
          speed: 4.5 + Math.random() * 2.0,
          curvature: 0,
          steps: 0,
          maxSteps: 28 + Math.floor(Math.random() * 20),
          life: 0.9,
          decay: 0.014,
          width: 0.9,
          neutral: true,
          hue: 'slate'
        });
      }
    }

    function spawnCosmicMuon() {
      const startX = Math.random() * W;
      const angle = Math.PI * (0.36 + Math.random() * 0.28);
      tracks.push({
        pts: [{ x: startX, y: -10 }],
        x: startX,
        y: -10,
        angle: angle,
        speed: 6.5,
        curvature: (Math.random() - 0.5) * 0.0012,
        steps: 0,
        maxSteps: Math.ceil(H / 5.5),
        life: 0.42,
        decay: 0.006,
        width: 0.85,
        neutral: false,
        hue: 'cyan'
      });
    }

    window.addEventListener('mousemove', function (e) {
      const now = performance.now();
      if (lastMouse) {
        const dx = e.clientX - lastMouse.x;
        const dy = e.clientY - lastMouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          trail.push({ x: e.clientX, y: e.clientY, life: 1.0 });
          if (trail.length > 42) trail.shift();
          /* Occasional tiny delta-ray curl on fast cursor motion */
          if (dist > 28 && Math.random() < 0.22 && tracks.length < 40) {
            const ang = Math.atan2(dy, dx) + (Math.random() < 0.5 ? 0.65 : -0.65);
            tracks.push({
              pts: [{ x: e.clientX, y: e.clientY }],
              x: e.clientX,
              y: e.clientY,
              angle: ang,
              speed: 1.9 + Math.random() * 1.4,
              curvature: (Math.random() < 0.5 ? 1 : -1) * (0.065 + Math.random() * 0.05),
              steps: 0,
              maxSteps: 18 + Math.floor(Math.random() * 14),
              life: 0.72,
              decay: 0.022,
              width: 0.85,
              neutral: false,
              hue: 'cyan'
            });
          }
          lastMouse = { x: e.clientX, y: e.clientY, t: now };
        }
      } else {
        lastMouse = { x: e.clientX, y: e.clientY, t: now };
      }
    }, { passive: true });

    window.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      spawnCollision(e.clientX, e.clientY);
    }, { passive: true });

    function tick(now) {
      ctx.clearRect(0, 0, W, H);
      const dark = currentTheme() === 'dark';
      const colors = {
        blue: dark ? '96, 165, 250' : '37, 99, 235',
        cyan: dark ? '34, 211, 238' : '8, 145, 178',
        slate: dark ? '148, 163, 184' : '100, 116, 139'
      };

      /* Ambient cosmic-ray muon every ~6.5 seconds */
      if (now - lastCosmic > 6500 && tracks.length < 18) {
        lastCosmic = now;
        spawnCosmicMuon();
      }

      /* 1. Draw silky cursor ionization trail */
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.036;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const a = Math.min(p0.life, p1.life) * (dark ? 0.38 : 0.28);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = 'rgba(' + colors.blue + ', ' + a.toFixed(3) + ')';
          ctx.lineWidth = 1.1 + p1.life * 1.1;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }

      /* 2. Draw expanding collision ripples */
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR - rp.r) * 0.085 + 0.45;
        rp.alpha *= 0.94;
        if (rp.alpha < 0.01) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + colors.blue + ', ' + rp.alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      /* 3. Advance & draw bubble-chamber tracks */
      for (let i = tracks.length - 1; i >= 0; i--) {
        const tr = tracks[i];
        if (tr.steps < tr.maxSteps) {
          tr.angle += tr.curvature;
          tr.speed *= 0.986; // energy loss dE/dx
          tr.x += Math.cos(tr.angle) * tr.speed;
          tr.y += Math.sin(tr.angle) * tr.speed;
          tr.pts.push({ x: tr.x, y: tr.y });
          tr.steps++;
        } else {
          tr.life -= tr.decay;
        }
        if (tr.life <= 0) {
          tracks.splice(i, 1);
          continue;
        }

        if (tr.pts.length > 1) {
          ctx.beginPath();
          ctx.moveTo(tr.pts[0].x, tr.pts[0].y);
          for (let k = 1; k < tr.pts.length; k++) {
            ctx.lineTo(tr.pts[k].x, tr.pts[k].y);
          }
          ctx.save();
          if (tr.neutral) ctx.setLineDash([4, 4]);
          const alpha = tr.life * (dark ? 0.52 : 0.42);
          ctx.strokeStyle = 'rgba(' + colors[tr.hue] + ', ' + alpha.toFixed(3) + ')';
          ctx.lineWidth = tr.width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();

          /* Subtle ionization head dot while track is still propagating */
          if (tr.steps < tr.maxSteps && !tr.neutral) {
            const head = tr.pts[tr.pts.length - 1];
            ctx.beginPath();
            ctx.arc(head.x, head.y, 1.7, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(' + colors[tr.hue] + ', ' + (alpha * 1.4).toFixed(3) + ')';
            ctx.fill();
          }
        }
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }
})();
