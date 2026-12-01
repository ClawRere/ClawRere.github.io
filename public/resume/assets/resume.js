(() => {
  // 1. Scroll Reveal (IntersectionObserver)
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

  // 2. Scroll Parallax (lchenchen.com inspired layered depth)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parallaxEls = document.querySelectorAll('[data-parallax]');
  if (!reduceMotion && parallaxEls.length) {
    let ticking = false;
    const updateParallax = () => {
      const y = window.scrollY || 0;
      parallaxEls.forEach(el => {
        const speed = parseFloat(el.dataset.parallax || '0');
        el.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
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

  // 5. Print PDF Button
  const printBtn = document.getElementById('print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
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

    const updateScrollUI = () => {
      const y = window.scrollY || 0;
      topbar.classList.toggle('scrolled', y > 24);
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0;
      progressEl.style.width = `${pct.toFixed(1)}%`;
    };
    window.addEventListener('scroll', updateScrollUI, { passive: true });
    updateScrollUI();
  }

  // 7. Floating Bottom-Right IP Companion (hover only, reserved for future AI)
  if (!document.querySelector('.ip-fab')) {
    const ipFab = document.createElement('div');
    ipFab.className = 'ip-fab';
    ipFab.setAttribute('aria-hidden', 'true');
    ipFab.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none">
      <ellipse cx="128" cy="218" rx="54" ry="8" fill="#1E1F24" opacity="0.10"/>
      <circle cx="45" cy="148" r="6.8" fill="#FAF7F2" stroke="#23252C" stroke-width="2.6"/>
      <circle cx="211" cy="142" r="6.8" fill="#FAF7F2" stroke="#23252C" stroke-width="2.6"/>
      <path d="M56 132 C56 76 86 48 128 48 C170 48 200 76 200 132 C200 182 174 206 128 206 C82 206 56 182 56 132 Z" fill="#23252C"/>
      <path d="M74 172 C61 156 62 114 78 88 C96 60 144 58 170 82 C192 102 184 142 152 164 C122 184 86 186 74 172 Z" fill="#FAF7F2"/>
      <ellipse cx="90" cy="134" rx="9.5" ry="5.5" fill="#FDBA74" opacity="0.55"/>
      <ellipse cx="152" cy="126" rx="9.5" ry="5.5" fill="#FDBA74" opacity="0.55"/>
      <circle cx="101" cy="118" r="8" fill="#23252C"/>
      <circle cx="103.5" cy="115.5" r="2.6" fill="#FAF7F2"/>
      <circle cx="142" cy="112" r="8" fill="#23252C"/>
      <circle cx="144.5" cy="109.5" r="2.6" fill="#FAF7F2"/>
      <path d="M115 129 Q123 135 130 127" stroke="#23252C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
      <path d="M114 182 C132 180 148 171 156 165 C173 153 184 139 187 128 C196 142 197 168 184 186 C170 202 140 202 122 194 Z" fill="#2DD4BF"/>
      <circle cx="164" cy="174" r="5" fill="#FDBA74"/>
      <path d="M128 48 C128 36 136 28 146 28 C146 38 138 46 128 48 Z" fill="#2DD4BF"/>
    </svg>`;
    document.body.appendChild(ipFab);
  }
})();
