(() => {
  // 1. Scroll Reveal (IntersectionObserver + Motion.dev Spring Physics)
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  // Progressive enhancement with Motion (github.com/motiondivision/motion + motion-primitives)
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    import('https://cdn.jsdelivr.net/npm/motion@11/+esm').then(({ animate, inView, stagger }) => {
      inView('.mockup-frame', (info) => {
        animate(info.target, { opacity: [0.3, 1], y: [20, 0], scale: [0.98, 1] }, { duration: 0.55, easing: [0.16, 1, 0.3, 1] });
      });
      inView('.flow-steps', (info) => {
        const steps = info.target.querySelectorAll('.flow-step');
        if (steps.length) {
          animate(steps, { opacity: [0, 1], y: [14, 0] }, { delay: stagger(0.06), duration: 0.4, easing: [0.16, 1, 0.3, 1] });
        }
      });
      inView('.proto-grid', (info) => {
        const items = info.target.children;
        if (items.length) {
          animate(items, { opacity: [0, 1], y: [18, 0] }, { delay: stagger(0.09), duration: 0.5, easing: [0.16, 1, 0.3, 1] });
        }
      });
      // AnimatedNumber primitive for [data-count]
      document.querySelectorAll('[data-count]').forEach(el => {
        inView(el, () => {
          const target = parseFloat(el.dataset.count || '0');
          const prefix = el.dataset.prefix || '';
          const suffix = el.dataset.suffix || '';
          animate(0, target, {
            duration: 0.9,
            easing: [0.16, 1, 0.3, 1],
            onUpdate: (latest) => {
              el.textContent = `${prefix}${Math.round(latest)}${suffix}`;
            }
          });
        });
      });
    }).catch(() => { /* Graceful fallback to CSS reveal */ });
  }

  // 2. Scroll Parallax (vertical + horizontal [data-parallax-x])
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parallaxEls = document.querySelectorAll('[data-parallax]');
  const parallaxXEls = document.querySelectorAll('[data-parallax-x]');
  if (!reduceMotion && (parallaxEls.length || parallaxXEls.length)) {
    let ticking = false;
    const updateParallax = () => {
      const y = window.scrollY || 0;
      parallaxEls.forEach(el => {
        const speed = parseFloat(el.dataset.parallax || '0');
        el.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
      });
      parallaxXEls.forEach(el => {
        const speedX = parseFloat(el.dataset.parallaxX || '0');
        el.style.transform = `translate3d(${(y * speedX).toFixed(1)}px, 0, 0)`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    }, { passive: true });
    updateParallax();
  }

  // 3. Unified 3D Tilt Card Motion
  if (!reduceMotion) {
    document.querySelectorAll('.tilt-card').forEach(card => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // 4. Copy Toast Helper
  const toastEl = document.getElementById('toast');
  let toastTimer;
  window.showResumeToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };

  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const val = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(val);
        window.showResumeToast('已复制：' + val);
      } catch {
        window.showResumeToast('联系方式：' + val);
      }
    });
  });

  // 5. Bilingual (中 / EN) Switcher (replaces PDF export across all pages)
  const printBtn = document.getElementById('print-btn');
  let langBtn = document.getElementById('lang-toggle');
  if (printBtn && !langBtn) {
    langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.id = 'lang-toggle';
    langBtn.className = 'r-btn primary mono';
    langBtn.setAttribute('aria-label', 'Switch Language 中/EN');
    langBtn.textContent = 'EN';
    printBtn.replaceWith(langBtn);
  }

  const isSubPage = window.location.pathname.includes('/projects/');
  const basePrefix = window.location.pathname.startsWith('/resume')
    ? '/resume'
    : (isSubPage ? '..' : '.');
  let enDict = null;
  let enKeysSorted = null;
  const zhTextMap = new WeakMap();
  const zhAttrMap = new WeakMap();
  let currentLang = localStorage.getItem('resume_lang') === 'en' ? 'en' : 'zh';
  let translatingDom = false;

  const loadEnDict = async () => {
    if (enDict) return enDict;
    try {
      const res = await fetch(`${basePrefix}/assets/i18n-en.json?v=20261209a`);
      if (res.ok) {
        enDict = await res.json();
        enKeysSorted = Object.keys(enDict)
          .filter(k => /[\u4e00-\u9fff]/.test(k) && k.length >= 2)
          .sort((a, b) => b.length - a.length);
      }
    } catch (_) {
      enDict = {};
      enKeysSorted = [];
    }
    return enDict || {};
  };

  const translateString = (raw, dict) => {
    const trimmed = raw.trim();
    if (!trimmed || !/[\u4e00-\u9fff]/.test(trimmed)) return raw;
    const norm = trimmed.replace(/\s+/g, ' ');
    let out = dict[trimmed] || dict[norm];
    if (!out && enKeysSorted) {
      let s = norm;
      for (let i = 0; i < enKeysSorted.length; i++) {
        const k = enKeysSorted[i];
        if (s.includes(k) && dict[k]) {
          s = s.split(k).join(dict[k]);
          if (!/[\u4e00-\u9fff]/.test(s)) break;
        }
      }
      out = s;
    }
    if (!out) return raw;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    return `${lead}${out}${trail}`;
  };

  const translateDOMToEn = (dict) => {
    translatingDom = true;
    try {
      if (!zhAttrMap.has(document)) zhAttrMap.set(document, { title: document.title });
      document.title = translateString(document.title, dict);

      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          const tag = p.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || p.id === 'lang-toggle' || p.id === 'focus-typewriter') return NodeFilter.FILTER_REJECT;
          if (!/[\u4e00-\u9fff]/.test(node.nodeValue || '')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(node => {
        if (!zhTextMap.has(node)) zhTextMap.set(node, node.nodeValue);
        node.nodeValue = translateString(node.nodeValue, dict);
      });

      document.querySelectorAll('[placeholder], [title], [aria-label]').forEach(el => {
        if (!zhAttrMap.has(el)) {
          zhAttrMap.set(el, {
            placeholder: el.getAttribute('placeholder'),
            title: el.getAttribute('title'),
            ariaLabel: el.getAttribute('aria-label')
          });
        }
        ['placeholder', 'title', 'aria-label'].forEach(attr => {
          const val = el.getAttribute(attr);
          if (val && /[\u4e00-\u9fff]/.test(val)) {
            el.setAttribute(attr, translateString(val, dict));
          }
        });
      });
    } finally {
      translatingDom = false;
    }
  };

  const restoreDOMToZh = () => {
    translatingDom = true;
    try {
      const docOrig = zhAttrMap.get(document);
      if (docOrig && docOrig.title) document.title = docOrig.title;

      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (zhTextMap.has(n)) n.nodeValue = zhTextMap.get(n);
      }
      document.querySelectorAll('[placeholder], [title], [aria-label]').forEach(el => {
        const orig = zhAttrMap.get(el);
        if (!orig) return;
        if (orig.placeholder !== null) el.setAttribute('placeholder', orig.placeholder);
        if (orig.title !== null) el.setAttribute('title', orig.title);
        if (orig.ariaLabel !== null) el.setAttribute('aria-label', orig.ariaLabel);
      });
    } finally {
      translatingDom = false;
    }
  };

  const applyLanguage = async (lang) => {
    currentLang = lang;
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    localStorage.setItem('resume_lang', lang);
    if (langBtn) langBtn.textContent = lang === 'en' ? '中文' : 'EN';

    if (lang === 'en') {
      const dict = await loadEnDict();
      translateDOMToEn(dict);
    } else {
      restoreDOMToZh();
    }
  };

  window.applyResumeLangSync = () => {
    if (currentLang === 'en' && enDict) translateDOMToEn(enDict);
  };

  let mutTimer = null;
  const i18nObserver = new MutationObserver((mutations) => {
    if (currentLang !== 'en' || translatingDom || !enDict) return;
    const onlyTypewriter = mutations.every(m => m.target && (m.target.id === 'focus-typewriter' || (m.target.parentElement && m.target.parentElement.id === 'focus-typewriter')));
    if (onlyTypewriter) return;
    clearTimeout(mutTimer);
    mutTimer = setTimeout(() => {
      if (currentLang === 'en' && enDict) translateDOMToEn(enDict);
    }, 0);
  });
  i18nObserver.observe(document.body, { childList: true, subtree: true });

  if (langBtn) {
    langBtn.addEventListener('click', async () => {
      const next = currentLang === 'en' ? 'zh' : 'en';
      await applyLanguage(next);
      window.showResumeToast(next === 'en' ? 'Switched to English' : '已切换为中文');
    });
  }
  if (currentLang === 'en') {
    applyLanguage('en');
  }

  // 6. Topbar Scroll State, Progress Bar & Live Wuhan Clock
  const topbar = document.querySelector('.topbar');
  const topbarInner = document.querySelector('.topbar-inner');
  if (topbar && topbarInner) {
    const progressEl = document.createElement('div');
    progressEl.className = 'scroll-progress';
    topbarInner.appendChild(progressEl);

    const actionsEl = topbarInner.querySelector('.topbar-actions');
    if (actionsEl && !actionsEl.querySelector('.topbar-clock')) {
      const clockEl = document.createElement('span');
      clockEl.className = 'topbar-clock mono';
      const updateClock = () => {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        clockEl.innerHTML = `<span class="pulse-dot-sm"></span>WHN ${hh}:${mm}`;
      };
      updateClock();
      setInterval(updateClock, 30000);
      actionsEl.insertBefore(clockEl, actionsEl.firstChild);
    }

    let lastScrollY = window.scrollY || 0;
    const updateScrollUI = () => {
      const y = window.scrollY || 0;
      topbar.classList.toggle('scrolled', y > 24);
      if (y > 90 && y > lastScrollY + 6) {
        topbar.classList.add('nav-hidden');
      } else if (y < lastScrollY - 4 || y <= 90) {
        topbar.classList.remove('nav-hidden');
      }
      lastScrollY = y;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0;
      progressEl.style.width = `${pct.toFixed(1)}%`;
    };
    window.addEventListener('scroll', updateScrollUI, { passive: true });
    updateScrollUI();
  }

  // 7. Breathing IP Companion + LLM Wiki / RAG AI Dialog (auto state transitions, no settings)
  if (!document.querySelector('.ip-widget')) {
    const inProjectsDir = window.location.pathname.includes('/projects/');
    const basePrefix = inProjectsDir ? '..' : '.';

    const widget = document.createElement('div');
    widget.className = 'ip-widget';
    widget.innerHTML = `
      <div class="ip-drawer" id="ip-drawer" aria-label="余磊简历 AI 助手">
        <div class="ip-drawer-head">
          <div>
            <strong style="font-size:13px;">余磊 · LLM Wiki 简历助手</strong>
            <div class="mono" style="font-size:10px;opacity:0.75;" id="ip-wiki-badge">RAG × llm.txt 知识库 · 人物设定已对齐</div>
          </div>
          <button type="button" id="ip-drawer-close" aria-label="关闭助手" style="font-size:15px;padding:2px 6px;color:#FFFDF7;">✕</button>
        </div>
        <div class="ip-chat-body" id="ip-chat-body">
          <div class="ip-msg bot">你好！我是基于 <code>llm.txt</code> 构建的余磊简历助手。你可以问我项目细节、CEM 跨行业经验或产品方法论，我会返回<strong>依据节点</strong>与<strong>直达页面链接</strong>。</div>
        </div>
        <div class="ip-quick">
          <button type="button" data-q="CEM 跨行业落地有哪些案例？">CEM 跨行业落地？</button>
          <button type="button" data-q="AI 公众号与视频创作是怎么做的？">AI 内容与视频？</button>
          <button type="button" data-q="PMOS 原型解决了什么问题？">PMOS 原型</button>
          <button type="button" data-q="怎么查看工作经历与联系方式？">经历与联系</button>
        </div>
        <form class="ip-chat-form" id="ip-chat-form">
          <input type="text" id="ip-chat-input" placeholder="检索 llm.txt 提问或输入跳转意图..." />
          <button type="submit" class="r-btn primary" style="padding:6px 12px;font-size:12px;">发送</button>
        </form>
      </div>
      <span class="ip-state-pill mono" id="ip-state-pill">● 待机中 · 点击唤起助手</span>
      <button type="button" class="ip-fab" id="ip-fab" data-state="idle" aria-label="打开余磊 AI 简历助手">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none">
          <ellipse cx="128" cy="218" rx="54" ry="8" fill="#1E1F24" opacity="0.10"/>
          <g class="ip-fists">
            <circle cx="45" cy="148" r="6.8" fill="#FAF7F2" stroke="#23252C" stroke-width="2.6"/>
            <circle cx="211" cy="142" r="6.8" fill="#FAF7F2" stroke="#23252C" stroke-width="2.6"/>
          </g>
          <path d="M56 132 C56 76 86 48 128 48 C170 48 200 76 200 132 C200 182 174 206 128 206 C82 206 56 182 56 132 Z" fill="#23252C"/>
          <path d="M74 172 C61 156 62 114 78 88 C96 60 144 58 170 82 C192 102 184 142 152 164 C122 184 86 186 74 172 Z" fill="#FAF7F2"/>
          <ellipse cx="90" cy="134" rx="9.5" ry="5.5" fill="#FDBA74" opacity="0.55"/>
          <ellipse cx="152" cy="126" rx="9.5" ry="5.5" fill="#FDBA74" opacity="0.55"/>
          <g class="ip-eyes ip-eyes-calm">
            <circle cx="101" cy="118" r="8" fill="#23252C"/>
            <circle cx="103.5" cy="115.5" r="2.6" fill="#FAF7F2"/>
            <circle cx="142" cy="112" r="8" fill="#23252C"/>
            <circle cx="144.5" cy="109.5" r="2.6" fill="#FAF7F2"/>
          </g>
          <g class="ip-eyes ip-eyes-spark" style="display:none;" stroke="#23252C" stroke-width="4.2" stroke-linecap="round" fill="none">
            <path d="M93 120 Q101 108 109 118"/>
            <path d="M134 114 Q142 102 150 112"/>
          </g>
          <g class="ip-eyes ip-eyes-think" style="display:none;" stroke="#23252C" stroke-width="4.5" stroke-linecap="round">
            <path d="M94 118 L108 115"/>
            <path d="M135 111 L149 114"/>
          </g>
          <path d="M115 129 Q123 135 130 127" stroke="#23252C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          <path d="M114 182 C132 180 148 171 156 165 C173 153 184 139 187 128 C196 142 197 168 184 186 C170 202 140 202 122 194 Z" fill="#2DD4BF"/>
          <circle cx="164" cy="174" r="5" fill="#FDBA74"/>
          <path class="ip-leaf" d="M128 48 C128 36 136 28 146 28 C146 38 138 46 128 48 Z" fill="#2DD4BF"/>
        </svg>
      </button>
    `;
    document.body.appendChild(widget);

    const ipFab = document.getElementById('ip-fab');
    const statePill = document.getElementById('ip-state-pill');
    const drawer = document.getElementById('ip-drawer');
    const chatBody = document.getElementById('ip-chat-body');
    const chatForm = document.getElementById('ip-chat-form');
    const chatInput = document.getElementById('ip-chat-input');

    const statePillText = {
      idle: '● 待机中 · 点击唤起助手',
      listening: '◎ 倾听中 · 等待提问',
      thinking: '◐ 正在检索 llm.txt...',
      spark: '✦ 检索完成 · 已附参考页面'
    };

    const setIpState = (st) => {
      ipFab.dataset.state = st;
      statePill.textContent = statePillText[st] || statePillText.idle;
      ipFab.querySelector('.ip-eyes-calm').style.display = (st === 'spark' || st === 'thinking') ? 'none' : '';
      ipFab.querySelector('.ip-eyes-spark').style.display = st === 'spark' ? '' : 'none';
      ipFab.querySelector('.ip-eyes-think').style.display = st === 'thinking' ? '' : 'none';
    };

    ipFab.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('open');
      setIpState(isOpen ? 'listening' : 'idle');
      if (isOpen) chatInput.focus();
    });
    document.getElementById('ip-drawer-close').addEventListener('click', () => {
      drawer.classList.remove('open');
      setIpState('idle');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        drawer.classList.remove('open');
        setIpState('idle');
        ipFab.focus();
      }
    });

    // Load and parse LLM Wiki nodes from llm.txt
    let wikiNodes = [];
    const loadWiki = async () => {
      if (wikiNodes.length) return wikiNodes;
      try {
        const res = await fetch(`${basePrefix}/llm.txt?v=20261202e`);
        const raw = await res.text();
        const blocks = raw.split('[WIKI_NODE:').slice(1);
        wikiNodes = blocks.map(b => {
          const headLine = b.split('\n')[0];
          const [idPart, titlePart] = headLine.replace(']', '').split('|').map(s => s.trim());
          const urlMatch = b.match(/URL:\s*(.+)/);
          const kwMatch = b.match(/关键词:\s*(.+)/);
          const sumMatch = b.match(/摘要:\s*([\s\S]+)/);
          const relUrl = (urlMatch ? urlMatch[1].trim() : '/resume/').replace('/resume/', `${basePrefix}/`);
          return {
            id: idPart,
            title: titlePart || idPart,
            url: relUrl,
            keywords: kwMatch ? kwMatch[1].trim().split(/[,，、\s]+/) : [],
            summary: sumMatch ? sumMatch[1].trim() : ''
          };
        });
      } catch {
        wikiNodes = [];
      }
      return wikiNodes;
    };

    const fallbackNodes = [
      { id: 'bestcem-ai', title: 'BestCEM AI 访谈主持人', url: `${basePrefix}/projects/bestcem-ai.html`, keywords: ['AI访谈', '访谈', 'BestCEM', '溯源'], summary: '企业级用户研究 AI 产品，拆解大纲确认、动态追问与原文溯源闭环，已有 20+ 企业使用。' },
      { id: 'industry-cxm', title: '行业定制 CXM 解决方案', url: `${basePrefix}/projects/industry-cxm.html`, keywords: ['CEM', 'CXM', '行业', '奢侈品', '汽车', '消费', '内部', '顾客'], summary: '服务消费、服饰、奢侈品、汽车、教育等 50+ 头部企业，落地内部管理提效与顾客体验提升。' },
      { id: 'ai-content-video', title: 'AI 公众号与视频创作', url: `${basePrefix}/projects/ai-content-video.html`, keywords: ['公众号', '视频', '内容', '创作', '分镜'], summary: '结合业务理解与多模态大模型构建选题、大纲、长文润色与视频分镜工作流。' },
      { id: 'pmos', title: 'PMOS｜AI 产品经理工作台', url: `${basePrefix}/projects/pmos.html`, keywords: ['PMOS', '原型', '工作台', '文档', '影响'], summary: '独立开发的可操作原型，解决修改文档后不知波及哪些原型的问题。' },
      { id: 'experience', title: '工作经历时间线', url: `${basePrefix}/experience.html`, keywords: ['经历', '履历', '工作', '公司', '丰图', '小雅'], summary: '涵盖 BestCEM、华师小雅、顺丰丰图科技、叽里呱啦与天喻教育 5 段完整职业经历。' },
      { id: 'home', title: '首页与联系方式', url: `${basePrefix}/index.html`, keywords: ['联系', '邮箱', '手机', '首页', '理念'], summary: '余磊坐标武汉，邮箱 lay945223572@gmail.com（手机号可在首页点击验证后查看）。' }
    ];

    const retrieveWiki = async (q) => {
      const nodes = (await loadWiki()).length ? wikiNodes : fallbackNodes;
      const scored = nodes.map(n => {
        let score = 0;
        n.keywords.forEach(k => { if (k && q.toLowerCase().includes(k.toLowerCase())) score += 3; });
        if (q.includes(n.title.slice(0, 4))) score += 4;
        return { node: n, score };
      }).sort((a, b) => b.score - a.score);
      const top = scored.filter(s => s.score > 0).slice(0, 2).map(s => s.node);
      return top.length ? top : [nodes[0], nodes[1] || nodes[0]];
    };

    const appendBotReply = (answerText, citedNodes) => {
      const div = document.createElement('div');
      div.className = 'ip-msg bot';
      const jumps = citedNodes.map(n => `<a class="ip-jump-btn" href="${n.url}">↗ ${n.title}</a>`).join('');
      const refs = citedNodes.map(n => n.id).join(' · ');
      div.innerHTML = `
        <div>${answerText}</div>
        <div class="ip-sources">
          <span class="mono">📄 参考 Wiki 节点：llm.txt#${refs}</span>
          <div class="ip-jump-row">${jumps}</div>
        </div>
      `;
      chatBody.appendChild(div);
      chatBody.scrollTop = chatBody.scrollHeight;
    };

    const askAssistant = async (q) => {
      if (!q) return;
      const userDiv = document.createElement('div');
      userDiv.className = 'ip-msg user';
      userDiv.textContent = q;
      chatBody.appendChild(userDiv);
      chatBody.scrollTop = chatBody.scrollHeight;

      setIpState('thinking');
      const hits = await retrieveWiki(q);
      setTimeout(() => {
        const answer = hits.map(h => `<strong>${h.title}</strong>：${h.summary.split('\n')[0]}`).join('<br/>');
        appendBotReply(answer, hits);
        setIpState('spark');
      }, 480);
    };

    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = chatInput.value.trim();
      chatInput.value = '';
      askAssistant(q);
    });
    widget.querySelectorAll('.ip-quick button').forEach(b => {
      b.addEventListener('click', () => askAssistant(b.dataset.q));
    });
  }
  // 8. Transform Static Breadcrumbs into Expandable Back-Pill
  document.querySelectorAll('.breadcrumb').forEach(bc => {
    const links = Array.from(bc.querySelectorAll('a'));
    if (!links.length) return;
    const homeHref = links[0].getAttribute('href') || './';
    const parentLink = links.length > 1 ? links[links.length - 1] : null;
    const parentHref = parentLink ? parentLink.getAttribute('href') : homeHref;
    const parentText = parentLink ? parentLink.textContent.trim() : '';

    bc.innerHTML = `
      <a class="bc-main" href="${parentHref}" data-en="← Back">← 返回</a>
      <span class="bc-drawer">
        ${parentLink ? `<a class="bc-action" href="${parentHref}" data-en="↑ ${parentText}">↑ 上一级：${parentText}</a>` : ''}
        <a class="bc-action" href="${homeHref}" data-en="⌂ Home">⌂ 返回主页</a>
      </span>
    `;
  });

  // 9. Sticky Section Jump Bar for Project Detail Pages
  const caseHero = document.querySelector('.case-hero');
  const caseJumpLinks = Array.from(document.querySelectorAll('.case-jump a[href^="#"]'));
  if (caseHero && caseJumpLinks.length) {
    const stickyNav = document.createElement('nav');
    stickyNav.className = 'case-sticky-nav';
    stickyNav.setAttribute('aria-label', '项目板块快速导航');

    const topBtn = document.createElement('a');
    topBtn.href = '#top';
    topBtn.textContent = '↑ 顶部';
    topBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    stickyNav.appendChild(topBtn);

    const targets = [];
    caseJumpLinks.forEach(a => {
      const id = a.getAttribute('href').slice(1);
      const sec = document.getElementById(id);
      if (!sec) return;
      const pill = document.createElement('a');
      pill.href = `#${id}`;
      pill.textContent = a.textContent.replace(/[↓↑]/g, '').trim();
      stickyNav.appendChild(pill);
      targets.push({ id, sec, pill });
    });

    if (targets.length) {
      document.body.appendChild(stickyNav);
      const topbarEl = document.querySelector('.topbar');
      const syncStickyNav = () => {
        const heroRect = caseHero.getBoundingClientRect();
        const show = heroRect.bottom < 40;
        stickyNav.classList.toggle('is-visible', show);
        if (topbarEl && show) {
          const tbRect = topbarEl.getBoundingClientRect();
          stickyNav.style.top = tbRect.bottom > 12 ? `${Math.round(tbRect.bottom + 10)}px` : '14px';
        }
        let activeId = targets[0].id;
        targets.forEach(t => {
          const r = t.sec.getBoundingClientRect();
          if (r.top <= 180) activeId = t.id;
        });
        targets.forEach(t => t.pill.classList.toggle('active', t.id === activeId));
      };
      window.addEventListener('scroll', syncStickyNav, { passive: true });
      syncStickyNav();
    }
  }

  // 10. Global Floating Return-to-Main-Site Pill across all /resume/*.html pages
  if (!document.getElementById('resume-back-home-pill')) {
    const backPill = document.createElement('a');
    backPill.id = 'resume-back-home-pill';
    backPill.href = '/';
    backPill.setAttribute('aria-label', '返回主站引力星轨');
    backPill.innerHTML = '<span style="width:16px;height:16px;border-radius:999px;background:#1F1B16;color:#FFFDF7;display:grid;place-items:center;font-size:9px;font-weight:700;">Y</span><span>主站</span>';
    Object.assign(backPill.style, {
      position: 'fixed',
      left: '16px',
      top: '16px',
      zIndex: '48',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '8px 14px',
      borderRadius: '999px',
      background: 'rgba(255, 253, 247, 0.92)',
      color: '#1F1B16',
      border: '1px solid rgba(31, 27, 22, 0.14)',
      boxShadow: '0 8px 24px rgba(31, 27, 22, 0.10)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      fontSize: '12px',
      fontWeight: '600',
      textDecoration: 'none',
      transition: 'transform 0.22s ease, border-color 0.22s ease, color 0.22s ease',
    });
    backPill.addEventListener('mouseenter', () => {
      backPill.style.transform = 'translateY(-2px)';
      backPill.style.borderColor = '#D94F22';
      backPill.style.color = '#D94F22';
    });
    backPill.addEventListener('mouseleave', () => {
      backPill.style.transform = 'translateY(0)';
      backPill.style.borderColor = 'rgba(31, 27, 22, 0.14)';
      backPill.style.color = '#1F1B16';
    });
    document.body.appendChild(backPill);
  }
})();
