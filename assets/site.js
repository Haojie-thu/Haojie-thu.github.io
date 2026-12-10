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

  window.copyText = function (text, btn) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(function () {
      const zh = root.lang === 'zh';
      const orig = btn.textContent;
      btn.textContent = zh ? '✓ 已复制 BibTeX' : '✓ Copied BibTeX';
      setTimeout(function () { btn.textContent = orig; }, 1500);
    });
  };

  /* Global ⌘K Command Palette */
  (function initCmdPalette() {
    const util = document.querySelector('.nb-util');
    if (util && !document.getElementById('cmd-trigger')) {
      const trig = document.createElement('button');
      trig.id = 'cmd-trigger';
      trig.type = 'button';
      trig.className = 'nb-cmd-trigger';
      trig.title = 'Quick Command Palette (⌘K / Ctrl+K)';
      trig.textContent = '⌘K';
      util.prepend(trig);
      trig.addEventListener('click', openCmd);
    }

    const overlay = document.createElement('div');
    overlay.className = 'nb-cmd-overlay';
    overlay.id = 'nb-cmd-overlay';
    overlay.innerHTML =
      '<div class="nb-cmd-modal" role="dialog" aria-modal="true" aria-label="Quick Command Palette">' +
        '<div class="nb-cmd-input-wrap">' +
          '<span style="font-family:var(--font-mono);font-size:0.8rem;color:rgb(var(--accent));">⌘</span>' +
          '<input id="nb-cmd-input" class="nb-cmd-input" type="text" placeholder="Search pages, labs, knowledge, papers, or actions..." autocomplete="off">' +
          '<span style="font-family:var(--font-mono);font-size:0.65rem;color:rgb(var(--muted));">ESC</span>' +
        '</div>' +
        '<div id="nb-cmd-list" class="nb-cmd-list"></div>' +
        '<div class="nb-cmd-foot"><span>↑↓ Navigate · ↵ Open</span><span>Haojie Zhang · THU</span></div>' +
      '</div>';
    document.body.appendChild(overlay);

    const input = document.getElementById('nb-cmd-input');
    const listEl = document.getElementById('nb-cmd-list');
    const isSubdir = /\/(?:slides|knowledge)\//.test(location.pathname);
    const pfx = isSubdir ? '../' : '';

    const ITEMS = [
      { en: 'Home', zh: '主页', catEn: 'Page', catZh: '页面', kw: 'home index main 主页', href: pfx + 'index.html' },
      { en: 'Research (CSHINE · Femtoscopy · SRC)', zh: '科研（CSHINE 费米成像 · SRC）', catEn: 'Page', catZh: '页面', kw: 'research femtoscopy imqmd gemini src 科研', href: pfx + 'research.html' },
      { en: 'DAQ & Detectors (SiPM · CSNS · MWDC)', zh: 'DAQ 与探测器（SiPM · 散裂中子源 · MWDC）', catEn: 'Page', catZh: '页面', kw: 'projects daq sipm lyso csns mwdc 探测器', href: pfx + 'projects.html' },
      { en: 'Knowledge Base', zh: '知识库', catEn: 'Knowledge', catZh: '知识库', kw: 'knowledge 知识库', href: pfx + 'slides.html' },
      { en: 'Physics simulation', zh: '物理模拟', catEn: 'Knowledge', catZh: '知识库', kw: 'imqmd gemini urqmd transport 输运', href: pfx + 'knowledge/simulation.html' },
      { en: 'Detector simulation', zh: '探测器仿真', catEn: 'Knowledge', catZh: '知识库', kw: 'lyso gamma geant4 光输运', href: pfx + 'knowledge/detectors.html' },
      { en: 'Physics analysis', zh: '物理分析', catEn: 'Knowledge', catZh: '知识库', kw: 'hbt femtoscopy neutron skin 关联函数 中子皮', href: pfx + 'knowledge/analysis.html' },
      { en: 'Algorithms', zh: '算法研究', catEn: 'Knowledge', catZh: '知识库', kw: 'richardson lucy rl ssd mwdc 重建 刻度 对准', href: pfx + 'knowledge/algorithms.html' },
      { en: 'Hardware development', zh: '硬件开发', catEn: 'Knowledge', catZh: '知识库', kw: 'sipm fpga tdc muon 缪子 多重度', href: pfx + 'knowledge/hardware.html' },
      { en: 'Nuclear and particle physics', zh: '其他核物理及粒子物理知识', catEn: 'Knowledge', catZh: '知识库', kw: 'src epja 短程关联', href: pfx + 'knowledge/nuclear.html' },
      { en: 'Talks and presentations', zh: '报告与演示', catEn: 'Knowledge', catZh: '知识库', kw: 'slides forum 汇报 博论', href: pfx + 'knowledge/other.html#talks' },
      { en: 'Curriculum Vitae (Printable A4 PDF)', zh: '个人简历 CV（支持一键打印 PDF）', catEn: 'CV', catZh: '简历', kw: 'cv resume pdf education 清华 南开 简历', href: pfx + 'cv.html' },
      { en: 'Publications (6 INSPIRE-HEP Papers)', zh: '发表论文（6 篇核物理期刊论文）', catEn: 'Papers', catZh: '论文', kw: 'publications papers prc prl plb prr epja 论文', href: pfx + 'publications.html' },
      { en: 'Playground · 01 Clinical & 3D X-Ray Tumor Hunter', zh: '趣味实验 · 01 真实临床胸片与三维 X 射线病灶搜寻', catEn: 'Lab', catZh: '实验', kw: 'xray 3d organ alara nih tumor chest 射线 胸片', href: pfx + 'playground.html#xray-lab' },
      { en: 'Playground · 02 3.0T MRI Bloch & Brain Glioma Lab', zh: '趣味实验 · 02 3.0T MRI 核磁共振与脑肿瘤成像', catEn: 'Lab', catZh: '实验', kw: 'mri bloch t1 t2 flair gd brain glioma 核磁共振', href: pfx + 'playground.html#mri-lab' },
      { en: 'Playground · 03 3D PET LYSO Ring Back-Projection', zh: '趣味实验 · 03 3D PET 圆柱 LYSO 反投影扫描', catEn: 'Lab', catZh: '实验', kw: 'pet 3d lyso gamma backprojection 扫描', href: pfx + 'playground.html#pet-lab' },
      { en: 'Playground · 04 Multi-System Heavy-Ion Collider (25 MeV/u–5 TeV)', zh: '趣味实验 · 04 多核素重离子对撞机与 QGP 沙盒', catEn: 'Lab', catZh: '实验', kw: 'heavy ion collider sn124 au197 pb208 u238 qgp jet 重离子 对撞', href: pfx + 'playground.html#hic-lab' },
      { en: 'Playground · 05 Global Big-Science Facilities Map', zh: '趣味实验 · 05 全球核与粒子物理大科学装置地图', catEn: 'Map', catZh: '地图', kw: 'map cern gsi hirfl csns bnl fermilab nobel 地图 诺奖', href: pfx + 'playground.html#facility-map' },
      { en: 'Playground · 06 5-Year Real-Data Quant Predictor', zh: '趣味实验 · 06 五年真实数据量化炒股盲测', catEn: 'Quant', catZh: '量化', kw: 'quant stock trading nvda sp500 ols ema gbm 量化 炒股', href: pfx + 'playground.html#quant-lab' },
      { en: 'Toggle Dark / Light Theme', zh: '切换深色 / 浅色模式', catEn: 'Action', catZh: '操作', kw: 'theme dark light 主题 深色 浅色', action: function () { window.toggleTheme(); } },
      { en: 'Switch Language (EN / 中文)', zh: '切换中英文（EN / 中文）', catEn: 'Action', catZh: '操作', kw: 'lang language english chinese 语言 中英文', action: function () { window.changeLang(root.lang === 'zh' ? 'en' : 'zh'); } }
    ];

    let filtered = ITEMS.slice(), activeIdx = 0;

    function renderList() {
      const zh = root.lang === 'zh';
      const q = (input.value || '').trim().toLowerCase();
      filtered = ITEMS.filter(function (it) {
        if (!q) return true;
        return (it.en + ' ' + it.zh + ' ' + it.kw).toLowerCase().indexOf(q) !== -1;
      });
      if (activeIdx >= filtered.length) activeIdx = 0;
      listEl.innerHTML = '';
      filtered.forEach(function (it, idx) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'nb-cmd-item' + (idx === activeIdx ? ' active' : '');
        b.innerHTML = '<span>' + (zh ? it.zh : it.en) + '</span><span class="nb-cmd-cat">' + (zh ? it.catZh : it.catEn) + '</span>';
        b.addEventListener('mouseenter', function () { activeIdx = idx; updateActive(); });
        b.addEventListener('click', function () { runItem(it); });
        listEl.appendChild(b);
      });
    }

    function updateActive() {
      listEl.querySelectorAll('.nb-cmd-item').forEach(function (el, i) {
        el.classList.toggle('active', i === activeIdx);
      });
    }

    function runItem(it) {
      closeCmd();
      if (it.action) it.action();
      else if (it.href) location.href = it.href;
    }

    function openCmd() {
      const zh = root.lang === 'zh';
      input.placeholder = zh ? '搜索页面、论文、知识库、小游戏或快捷操作...' : 'Search pages, labs, knowledge, papers, or actions...';
      input.value = '';
      activeIdx = 0;
      renderList();
      overlay.classList.add('open');
      setTimeout(function () { input.focus(); }, 20);
    }

    function closeCmd() {
      overlay.classList.remove('open');
    }

    input.addEventListener('input', function () { activeIdx = 0; renderList(); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeCmd(); });
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (overlay.classList.contains('open')) closeCmd(); else openCmd();
        return;
      }
      if (!overlay.classList.contains('open')) return;
      if (e.key === 'Escape') { closeCmd(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); activeIdx = (activeIdx + 1) % Math.max(1, filtered.length); updateActive(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); activeIdx = (activeIdx - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length); updateActive(); }
      else if (e.key === 'Enter' && filtered[activeIdx]) { e.preventDefault(); runItem(filtered[activeIdx]); }
    });
  })();

  /* Subtle Editorial Background Philosophy Mottoes (Delphi · Socrates · Nietzsche) */
  (function initBackgroundMottoes() {
    if (document.getElementById('nb-motto-bg')) return;
    const layer = document.createElement('div');
    layer.id = 'nb-motto-bg';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML =
      '<div class="nb-motto m1" data-rate="-0.024">' +
        '<div class="nb-motto-q">ΓΝΩΘΙ ΣΕΑΥΤΟΝ</div>' +
        '<div class="nb-motto-sub" data-en="Know thyself · Delphi I" data-zh="认识你自己 · 德尔斐神谕 I">Know thyself · Delphi I</div>' +
      '</div>' +
      '<div class="nb-motto m2" data-rate="0.020">' +
        '<div class="nb-motto-q">ΜΗΔΕΝ ΑΓΑΝ</div>' +
        '<div class="nb-motto-sub" data-en="Nothing in excess · Delphi II" data-zh="凡事勿过度 · 德尔斐神谕 II">Nothing in excess · Delphi II</div>' +
      '</div>' +
      '<div class="nb-motto m3" data-rate="-0.018">' +
        '<div class="nb-motto-q">ΕΓΓΥΑ ΠΑΡΑ Δ\' ΑΤΑ</div>' +
        '<div class="nb-motto-sub" data-en="Surety brings ruin · Delphi III" data-zh="妄诺招祸 · 德尔斐神谕 III">Surety brings ruin · Delphi III</div>' +
      '</div>' +
      '<div class="nb-motto m4" data-rate="0.022">' +
        '<div class="nb-motto-q">ἓν οἶδα ὅτι οὐδὲν οἶδα</div>' +
        '<div class="nb-motto-sub" data-en="I know that I know nothing · Socrates" data-zh="我只知道自己一无所知 · 苏格拉底">I know that I know nothing · Socrates</div>' +
      '</div>' +
      '<div class="nb-motto m5" data-rate="-0.016">' +
        '<div class="nb-motto-q">Werde, der du bist.</div>' +
        '<div class="nb-motto-sub" data-en="Become who you are · Nietzsche" data-zh="成为你自己 · 尼采">Become who you are · Nietzsche</div>' +
      '</div>';
    document.body.prepend(layer);

    /* Sync initial language for dynamically injected motto sub-lines */
    const lang = root.lang === 'zh' ? 'zh' : 'en';
    layer.querySelectorAll('[data-en][data-zh]').forEach(function (el) {
      el.textContent = el.getAttribute('data-' + lang);
    });

    /* Gentle scroll parallax drift */
    const nodes = layer.querySelectorAll('.nb-motto');
    let ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        const y = window.scrollY || 0;
        nodes.forEach(function (n) {
          const r = parseFloat(n.getAttribute('data-rate')) || 0;
          const dy = Math.max(-42, Math.min(42, y * r));
          n.style.transform = 'translate3d(0,' + dy.toFixed(1) + 'px,0)';
        });
        ticking = false;
      });
    }, { passive: true });
  })();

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
      /* Prevent accidental text highlight when clicking / double-clicking blank areas */
      const tag = e.target && e.target.tagName;
      if (e.detail >= 2 && (tag === 'BODY' || tag === 'HTML' || tag === 'MAIN' || tag === 'SECTION' || tag === 'DIV' || tag === 'CANVAS' || tag === 'SVG')) {
        e.preventDefault();
      } else if (tag === 'BODY' || tag === 'HTML' || (e.target && e.target.classList && (e.target.classList.contains('nb-wrap') || e.target.classList.contains('nb-section')))) {
        const sel = window.getSelection && window.getSelection();
        if (sel && sel.rangeCount) sel.removeAllRanges();
        e.preventDefault();
      }
      bursts.push({
        x: e.clientX,
        y: e.clientY,
        ang: Math.random() * Math.PI,
        t: 0
      });
      if (bursts.length > 6) bursts.shift();
    });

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
