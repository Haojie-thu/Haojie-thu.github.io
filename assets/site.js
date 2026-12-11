/* Shared interactive behaviour for Haojie-thu.github.io (Haojie Zhang)
   - Crisp white / dark theme toggle
   - EN / 中文 bilingual switcher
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
    const pfx = /\/knowledge\/topics\//.test(location.pathname) ? '../../' : /\/(?:slides|knowledge|work)\//.test(location.pathname) ? '../' : '';

    const ITEMS = [
      { en: 'Home', zh: '主页', catEn: 'Page', catZh: '页面', kw: 'home index main 主页', href: pfx + 'index.html' },
      { en: 'Neutron Skin Extraction', zh: '物理分析 · 中子皮信息提取', catEn: 'Work', catZh: '工作', kw: 'neutron skin pipi rl hbt 中子皮 成像', href: pfx + 'work/neutron-skin.html' },
      { en: 'Correlation Function Analysis', zh: '物理分析 · 关联函数分析', catEn: 'Work', catZh: '工作', kw: 'correlation nn pp femtoscopy cshine 关联函数', href: pfx + 'work/correlation-analysis.html' },
      { en: 'SRC Feasibility Simulation at HIAF', zh: '物理分析 · SRC 在 HIAF 运行可行性模拟', catEn: 'Work', catZh: '工作', kw: 'src hiaf gcf inverse kinematics 短程关联', href: pfx + 'work/src-hiaf.html' },
      { en: 'CSHINE 2026 Experiment Planning (3D)', zh: '物理实验 · CSHINE2026 实验规划与全局统筹 (3D)', catEn: 'Work', catZh: '工作', kw: 'cshine 2026 2027 spectrometer 3d neutron 规划 统筹', href: pfx + 'work/cshine2026-plan.html' },
      { en: 'DAQ System Construction & Testing', zh: '物理实验 · DAQ 数据采集系统搭建与测试', catEn: 'Work', catZh: '工作', kw: 'daq vme nim caen a5818 v3718 v775 v785 数据采集', href: pfx + 'work/daq-system.html' },
      { en: 'Multiplicity Detector Development', zh: '硬件开发 · 多重度探测器开发', catEn: 'Work', catZh: '工作', kw: 'multiplicity sipm plastic scintillator 多重度 探测器', href: pfx + 'multiplicity-detector.html' },
      { en: 'FPGA Cosmic-Ray Muon Course', zh: '硬件开发 · FPGA 宇宙线课程开发', catEn: 'Work', catZh: '工作', kw: 'fpga zynq muon tdc course 缪子 宇宙线 课程', href: pfx + 'work/fpga-muon-course.html' },
      { en: 'Transport Models (UrQMD / ImQMD)', zh: '物理仿真 · 输运模型（UrQMD / ImQMD）', catEn: 'Work', catZh: '工作', kw: 'urqmd imqmd gemini transport 输运模型', href: pfx + 'work/transport-models.html' },
      { en: 'Geant4 LYSO Energy Deposition (3D)', zh: '物理仿真 · Geant4 模拟沉积 LYSO (3D)', catEn: 'Work', catZh: '工作', kw: 'geant4 lyso ylso gamma 3d optical 模拟', href: pfx + 'work/geant4-lyso.html' },
      { en: 'CEE-MWDC Track Reconstruction (3D)', zh: '物理仿真 · CEE-MWDC 子系统径迹重建 (3D)', catEn: 'Work', catZh: '工作', kw: 'cee mwdc alignment 3d ceeroot laser 径迹重建', href: pfx + 'work/cee-mwdc-tracking.html' },
      { en: 'Knowledge Base', zh: '知识库', catEn: 'Knowledge', catZh: '知识库', kw: 'knowledge 知识库', href: pfx + 'slides.html' },
      { en: 'Ar+C Data Analysis & Calibration', zh: '知识库 · Ar+C 数据分析与刻度', catEn: 'Knowledge', catZh: '知识库', kw: 'arc 2024 cshine calibration neutron tof ssdt 8be 数据分析', href: pfx + 'knowledge/topics/arc-analysis.html' },
      { en: 'Physics analysis', zh: '知识库 · 物理分析', catEn: 'Knowledge', catZh: '知识库', kw: 'hbt femtoscopy neutron skin arc 物理分析', href: pfx + 'knowledge/analysis.html' },
      { en: 'Hardware development', zh: '知识库 · 硬件开发', catEn: 'Knowledge', catZh: '知识库', kw: 'sipm fpga tdc muon multiplicity 硬件开发', href: pfx + 'knowledge/hardware.html' },
      { en: 'Phase transitions and nonlinear physics', zh: '知识库 · 相变与非线性物理', catEn: 'Knowledge', catZh: '知识库', kw: 'ising ecoevo nrabp nonlinear 相变 非线性', href: pfx + 'knowledge/nonlinear.html' },
      { en: 'Curriculum Vitae', zh: '个人简历 CV', catEn: 'CV', catZh: '简历', kw: 'cv resume pdf education 清华 南开 简历', href: pfx + 'cv.html' },
      { en: 'Publications', zh: '发表论文', catEn: 'Papers', catZh: '论文', kw: 'publications papers prc prl plb prr epja 论文', href: pfx + 'publications.html' },
      { en: 'Interactive Lab · Clinical & 3D X-Ray', zh: '交互仿真 · 临床胸片与三维 X 射线', catEn: 'Lab', catZh: '仿真', kw: 'xray 3d organ tumor chest 射线 胸片', href: pfx + 'playground.html#xray-lab' },
      { en: 'Interactive Lab · 3.0T MRI Bloch Lab', zh: '交互仿真 · 3.0T MRI 核磁共振', catEn: 'Lab', catZh: '仿真', kw: 'mri bloch t1 t2 flair brain 核磁共振', href: pfx + 'playground.html#mri-lab' },
      { en: 'Interactive Lab · 3D PET LYSO Ring', zh: '交互仿真 · 3D PET 圆柱 LYSO 反投影', catEn: 'Lab', catZh: '仿真', kw: 'pet 3d lyso gamma backprojection 扫描', href: pfx + 'playground.html#pet-lab' },
      { en: 'Interactive Lab · Heavy-Ion Collider', zh: '交互仿真 · 多核素重离子对撞机', catEn: 'Lab', catZh: '仿真', kw: 'heavy ion collider sn124 au197 pb208 u238 qgp 重离子 对撞', href: pfx + 'playground.html#hic-lab' },
      { en: 'Interactive Lab · Global Big-Science Map', zh: '交互仿真 · 全球大科学装置地图', catEn: 'Map', catZh: '地图', kw: 'map cern gsi hirfl csns bnl fermilab 地图', href: pfx + 'playground.html#facility-map' },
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
      input.placeholder = zh ? '搜索页面、论文、知识库、交互仿真或快捷操作...' : 'Search pages, labs, knowledge, papers, or actions...';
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
})();
