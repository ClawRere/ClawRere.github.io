import React, { useState, useEffect, useRef, useCallback } from 'react';
import { navigate } from 'astro:transitions/client';
import confetti from 'canvas-confetti';
import { Sparkles } from 'lucide-react';
import { CommandCompass, type TeleportEntry } from '@/components/ui/CommandCompass';

interface ArtifactItem {
  id: string;
  num: string;
  tag: string;
  kicker: string;
  title: string;
  desc: string;
  href: string;
  dayGlow: string;
  nightGlow: string;
}

const ARTIFACTS: ArtifactItem[] = [
  {
    id: 'prism',
    num: '01',
    tag: '01 · 造物展线',
    kicker: '01 / 08 · AI SYSTEMS & INTERACTIVE PROTOTYPES',
    title: '造物与交互光刻展线',
    desc: '三层悬浮光刻介质随聚焦立体错位，收录 AI 产品系统、Agent 工作流与页内可交互原型。',
    href: '/portfolio',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(200, 90, 50, 0.13), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(232, 116, 74, 0.20), transparent 50%)',
  },
  {
    id: 'crystal',
    num: '02',
    tag: '02 · 动效标本',
    kicker: '02 / 08 · 90+ NATIVE MOTION SPECIMENS',
    title: '全息棱镜与动效标本室',
    desc: '双层玻璃舱包裹自转发光星核，完整陈列 90 件本机零 404 原生前端交互、粒子与 3D 动效标本。',
    href: '/effects',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(99, 102, 241, 0.12), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(129, 140, 248, 0.22), transparent 50%)',
  },
  {
    id: 'gallery',
    num: '03',
    tag: '03 · 沉浸壁纸',
    kicker: '03 / 08 · 35MM WALLPAPER DARKROOM',
    title: '沉浸光影壁纸暗房',
    desc: '阳极黑装裱框侧面滑出 35mm 透射胶片，收录 77+ 高清光影壁纸，支持 H 键纯享欣赏与氛围底景。',
    href: '/entertain/gallery',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(56, 189, 248, 0.12), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(56, 189, 248, 0.19), transparent 50%)',
  },
  {
    id: 'planet',
    num: '04',
    tag: '04 · 微缩星球',
    kicker: '04 / 08 · 3D PHYSICS DIORAMA HUB',
    title: '微缩物理交互星球',
    desc: '带球面刚体物理碰撞、7 大全站传送地标、灯塔光波、南极极光与跟随小猫派派的 3D 沙盒世界。',
    href: '/planet',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(20, 184, 166, 0.13), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(45, 212, 191, 0.21), transparent 50%)',
  },
  {
    id: 'folio',
    num: '05',
    tag: '05 · 思考季刊',
    kicker: '05 / 08 · AI PM & FDE FLAGSHIP ZINE',
    title: '人机边界与 FDE 思考季刊',
    desc: '深炭亚麻书匣轻展棉纸手稿与丝带书签，主打 AI 产品经理、FDE 前线落地与 Evals 评测实战。',
    href: '/posts',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(180, 83, 9, 0.11), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(245, 158, 11, 0.17), transparent 50%)',
  },
  {
    id: 'vinyl',
    num: '06',
    tag: '06 · 黑胶音室',
    kicker: '06 / 08 · VINYL LOUNGE & SOUNDSCAPE',
    title: '暗金黑胶沉浸试听室',
    desc: '聚焦与悬停时高光黑胶唱片自暗金封套滑出并恒速旋转，进入沉浸黑胶歌词律动与白噪音空间。',
    href: '/entertain/music',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(225, 29, 72, 0.10), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(244, 63, 94, 0.18), transparent 50%)',
  },
  {
    id: 'letterbox',
    num: '07',
    tag: '07 · 灵感回响',
    kicker: '07 / 08 · GUESTBOOK & CONSTELLATION LINKS',
    title: '翡翠信匣与互动留言板',
    desc: '微光信匣弹出火漆信笺与灵感邮戳，连接互动留言板、精选友链星图与我的造物桌面。',
    href: '/messageboard',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(16, 185, 129, 0.11), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(52, 211, 153, 0.18), transparent 50%)',
  },
  {
    id: 'envelope',
    num: '08',
    tag: '08 · 烫金简历',
    kicker: '08 / 08 · VERIFIABLE BILINGUAL RESUME (/resume)',
    title: '压纹信封与棉纸烫金简历',
    desc: '聚焦时厚棉纸「简历」金卡自深墨信封优雅滑出，通往给同行与合作方的中英双语可核查简历站。',
    href: '/resume/',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(194, 142, 14, 0.13), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(234, 179, 8, 0.19), transparent 50%)',
  },
];

const FORTUNE_QUOTES = [
  '✦ 造物箴言：AI 时代的护城河不在生成速度，而在 Evals 基线与最后一公里的工作流契合。',
  '✦ FDE 笔记：带着能跑通真实脏数据的原型去客户现场，胜过五十页静态架构 PPT。',
  '✦ 交互美学：留白不是空无一物，而是让唯一的主角拥有呼吸的磁场。',
  '✦ 产品边界：把发散检索交给模型，把不可逆的修改确认权留在人的指尖。',
  '✦ 桌面彩蛋：试着在键盘盲敲 rain 或 fire，唤醒画布里的隐藏天气与金砂焰火。',
];

// Live 60fps programmatic kinetic wave inside Artifact 01
const RemotionMiniStage: React.FC<{ active: boolean }> = ({ active }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let frame = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const t = frame * (active ? 0.036 : 0.014);
      for (let l = 0; l < 4; l++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const y =
            h * 0.54 +
            Math.sin(x * 0.025 + t + l * 0.85) * (12 + l * 3) +
            Math.cos(x * 0.013 - t * 0.7) * 6;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          l === 0
            ? 'rgba(232, 116, 74, 0.78)'
            : l === 1
            ? 'rgba(251, 191, 36, 0.45)'
            : 'rgba(94, 234, 212, 0.34)';
        ctx.lineWidth = l === 0 ? 1.8 : 1.1;
        ctx.stroke();
      }

      const dotX = ((t * 38) % (w - 24)) + 12;
      const dotY = h * 0.54 + Math.sin(dotX * 0.025 + t) * 12 + Math.cos(dotX * 0.013 - t * 0.7) * 6;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#F6F3EC';
      ctx.fill();

      frame += 1;
      if (!reducedMotion) raf = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(raf);
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      width={220}
      height={110}
      className="absolute inset-0 w-full h-full opacity-90 pointer-events-none"
      aria-hidden="true"
    />
  );
};

// Interactive Full-Screen Stardust Trail, Ambient Constellation Mesh & Click Ripples
const StardustBackdrop: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const ambientNodes = Array.from({ length: 26 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: 1 + Math.random() * 1.4,
    }));

    const trail: { x: number; y: number; vx: number; vy: number; life: number; hue: string }[] = [];
    const ripples: { x: number; y: number; r: number; alpha: number }[] = [];

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    let lastSpawn = 0;
    const onMove = (e: MouseEvent) => {
      const now = performance.now();
      if (now - lastSpawn < 24) return;
      lastSpawn = now;
      const colors = isDark
        ? ['232,116,74', '251,191,36', '94,234,212']
        : ['200,90,50', '180,83,9', '20,184,166'];
      trail.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 0.9,
        vy: (Math.random() - 0.5) * 0.9 - 0.35,
        life: 1,
        hue: colors[Math.floor(Math.random() * colors.length)],
      });
    };

    const onClick = (e: MouseEvent) => {
      ripples.push({ x: e.clientX, y: e.clientY, r: 4, alpha: 0.45 });
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('click', onClick, { passive: true });

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, w, h);

      // 1. Subtle drifting constellation mesh
      const nodeColor = isDark ? '245,242,235' : '28,25,23';
      for (let i = 0; i < ambientNodes.length; i++) {
        const n = ambientNodes[i];
        n.x = (n.x + n.vx + w) % w;
        n.y = (n.y + n.vy + h) % h;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${nodeColor}, ${isDark ? 0.16 : 0.11})`;
        ctx.fill();

        for (let j = i + 1; j < ambientNodes.length; j++) {
          const m = ambientNodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 18000) {
            const a = (1 - distSq / 18000) * (isDark ? 0.08 : 0.05);
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = `rgba(${nodeColor}, ${a.toFixed(3)})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      // 2. Cursor stardust trail
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.024;
        if (p.life <= 0) {
          trail.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.life * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.hue}, ${(p.life * 0.65).toFixed(2)})`;
        ctx.fill();
      }

      // 3. Click gravity ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 2.6;
        rp.alpha *= 0.94;
        if (rp.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = isDark
          ? `rgba(232,116,74,${rp.alpha.toFixed(3)})`
          : `rgba(200,90,50,${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      raf = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('click', onClick);
    };
  }, [isDark]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10" aria-hidden="true" />;
};

interface OrbitalSanctuaryProps {
  teleportEntries?: TeleportEntry[];
  projectCount?: number;
  postCount?: number;
  linkCount?: number;
  effectCount?: number;
}

export const OrbitalSanctuary: React.FC<OrbitalSanctuaryProps> = ({
  teleportEntries = [],
  projectCount = 15,
  postCount = 82,
  linkCount = 102,
  effectCount = 90,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [stageWidth, setStageWidth] = useState(1280);
  const [isDark, setIsDark] = useState(false);
  const [rainActive, setRainActive] = useState(false);
  const [easterToast, setEasterToast] = useState<string | null>(null);
  const [savedWallpaper, setSavedWallpaper] = useState<string | null>(null);
  const [hudVisible, setHudVisible] = useState(true);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement>(null);
  const hudTimerRef = useRef<number | null>(null);
  const wheelLockRef = useRef(false);
  const dragStartXRef = useRef<number | null>(null);
  const keyBufferRef = useRef('');

  const showToast = useCallback((msg: string) => {
    setEasterToast(msg);
    window.clearTimeout((showToast as unknown as { _t?: number })._t);
    (showToast as unknown as { _t?: number })._t = window.setTimeout(() => {
      setEasterToast(null);
    }, 3200);
  }, []);

  const goSpace = useCallback((href: string) => {
    if (href.startsWith('/resume') || href.startsWith('http')) {
      window.location.href = href;
    } else {
      navigate(href);
    }
  }, []);

  useEffect(() => {
    const syncTheme = () => setIsDark(document.documentElement.classList.contains('dark'));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    try {
      const bgRaw = localStorage.getItem('blogbg');
      if (bgRaw) {
        const parsed = JSON.parse(bgRaw);
        if (parsed?.type === 'image' && parsed?.value) {
          setSavedWallpaper(parsed.value);
        }
      }
    } catch {}

    return () => observer.disconnect();
  }, []);

  // Auto-hide top HUD after idle on desktop hover devices ONLY; keep always visible on mobile/touch & while Space Map is open!
  const pulseHud = useCallback(() => {
    setHudVisible(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    const isTouchOrSmall =
      typeof window !== 'undefined' &&
      (window.innerWidth < 768 || window.matchMedia('(hover: none)').matches);
    if (isTouchOrSmall) return;
    hudTimerRef.current = window.setTimeout(() => {
      if (document.documentElement.classList.contains('compass-open')) return;
      setHudVisible(false);
    }, 3000);
  }, []);

  useEffect(() => {
    pulseHud();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onMove = (e: MouseEvent) => {
      if (e.clientY <= 105) pulseHud();
      if (reduced) return;
      const nx = (e.clientX / (window.innerWidth || 1280) - 0.5) * 2;
      const ny = (e.clientY / (window.innerHeight || 800) - 0.5) * 2;
      setTilt({ x: nx * 5.5, y: -ny * 4.5 });
    };
    const onCompassChange = (e: Event) => {
      if ((e as CustomEvent<boolean>).detail) {
        setHudVisible(true);
        if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
      } else {
        pulseHud();
      }
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('compass-open-change', onCompassChange);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('compass-open-change', onCompassChange);
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, [pulseHud]);

  useEffect(() => {
    const updateSize = () => {
      setStageWidth(stageRef.current?.clientWidth || window.innerWidth);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const step = useCallback((delta: number) => {
    setActiveIndex((prev) => (prev + delta + ARTIFACTS.length) % ARTIFACTS.length);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
        return;
      }
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
        const cur = ARTIFACTS[activeIndex];
        if (cur) goSpace(cur.href);
        return;
      }

      if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
        keyBufferRef.current = (keyBufferRef.current + e.key.toLowerCase()).slice(-8);
        if (keyBufferRef.current.endsWith('rain')) {
          setRainActive((prev) => {
            const next = !prev;
            window.dispatchEvent(new CustomEvent('toggle-ambient-rain', { detail: next }));
            showToast(next ? '🌧️ 暗语触发：细雨与白噪音已落入画布' : '☁️ 细雨已收起');
            return next;
          });
          keyBufferRef.current = '';
        } else if (keyBufferRef.current.endsWith('fire')) {
          confetti({
            particleCount: 65,
            spread: 74,
            origin: { y: 0.55 },
            colors: ['#E8744A', '#FBBF24', '#FAF7F2', '#2DD4BF'],
            ticks: 165,
            scalar: 0.88,
          });
          showToast('✨ 暗语触发：暖金砂焰火绽放');
          keyBufferRef.current = '';
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, step, showToast, goSpace]);

  const handleWheel = (e: React.WheelEvent) => {
    if (wheelLockRef.current) return;
    const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dominant) < 12) return;
    wheelLockRef.current = true;
    step(dominant > 0 ? 1 : -1);
    window.setTimeout(() => {
      wheelLockRef.current = false;
    }, 260);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartXRef.current = e.clientX;
  };
  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) > 40) {
      step(dx < 0 ? 1 : -1);
    }
  };

  const drawFortune = (e: React.MouseEvent) => {
    e.stopPropagation();
    setQuoteIdx((prev) => (prev + 1) % FORTUNE_QUOTES.length);
    confetti({
      particleCount: 22,
      spread: 48,
      origin: {
        x: e.clientX / (window.innerWidth || 1280),
        y: e.clientY / (window.innerHeight || 800),
      },
      colors: ['#E8744A', '#FBBF24', '#2DD4BF'],
      scalar: 0.65,
      ticks: 110,
    });
  };

  const activeItem = ARTIFACTS[activeIndex];
  const isMobile = stageWidth < 640;
  const rx = isMobile ? Math.min(156, stageWidth * 0.43) : Math.min(440, stageWidth * 0.35);
  const ry = isMobile ? 64 : 108;

  return (
    <div
      ref={stageRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`orbital-sanctuary relative w-full h-[100dvh] min-h-[600px] overflow-hidden select-none flex flex-col justify-between transition-colors duration-700 ${
        isDark ? 'bg-[#0E1014] text-[#F5F2EB]' : 'bg-[#F6F3EC] text-[#1C1917]'
      }`}
    >
      {/* Subtle reactive ambient wallpaper tint */}
      {savedWallpaper && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-700"
          style={{
            backgroundImage: `url("${savedWallpaper}")`,
            opacity: isDark ? 0.09 : 0.06,
            filter: 'blur(36px) saturate(1.1)',
          }}
        />
      )}

      {/* Reactive Center Spotlight Bloom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{ background: isDark ? activeItem.nightGlow : activeItem.dayGlow }}
      />

      {/* Interactive Stardust, Constellation Mesh & Click Gravity Ripples */}
      <StardustBackdrop isDark={isDark} />

      {/* Ambient Rain Easter Egg Layer */}
      {rainActive && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden opacity-45">
          {Array.from({ length: 28 }).map((_, i) => (
            <span
              key={i}
              className="orbital-rain-drop"
              style={{
                left: `${(i * 37) % 100}%`,
                animationDelay: `${(i % 7) * 0.28}s`,
                animationDuration: `${0.9 + (i % 4) * 0.22}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Nighttime Subtle Fireflies */}
      {isDark && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          <span className="orbital-firefly" style={{ left: '38%', top: '34%', animationDelay: '0s' }} />
          <span className="orbital-firefly" style={{ left: '62%', top: '42%', animationDelay: '1.6s' }} />
          <span className="orbital-firefly" style={{ left: '49%', top: '64%', animationDelay: '3.1s' }} />
        </div>
      )}

      {/* TOP BORDERLESS HUD (auto-hides when idle, reveals on top hover) */}
      <header
        onMouseEnter={pulseHud}
        className={`relative z-30 w-full max-w-[1380px] mx-auto px-5 sm:px-8 pt-5 sm:pt-7 flex items-center justify-between gap-4 transition-all duration-500 ease-out ${
          hudVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              goSpace('/about');
            }}
            className="inline-flex items-center gap-2.5 group shrink-0"
            title="关于磊大大"
          >
            <span className="w-8 h-8 rounded-full bg-[#1C1917] dark:bg-[#F5F2EB] text-[#F6F3EC] dark:text-[#0E1014] grid place-items-center font-serif font-bold text-sm shadow-sm transition-transform duration-300 group-hover:scale-105">
              Y
            </span>
            <div className="leading-tight">
              <div className="font-serif text-sm sm:text-[15px] font-semibold tracking-wide">
                磊大大 <span className="opacity-45 font-normal">· Atelier</span>
              </div>
              <div className="text-[10px] font-mono tracking-widest uppercase text-stone-500 dark:text-stone-400 hidden sm:block">
                AI PM × FDE · 30.52°N
              </div>
            </div>
          </a>

          {/* Interactive Spark Fortune Pill */}
          <button
            type="button"
            onClick={drawFortune}
            className="hidden lg:inline-flex items-center gap-2 max-w-md px-3.5 py-1.5 rounded-full bg-white/60 dark:bg-white/[0.04] hover:bg-white/90 dark:hover:bg-white/[0.08] border border-stone-900/10 dark:border-white/10 text-[11px] text-stone-600 dark:text-stone-300 truncate transition-all"
            title="点击抽取下一条造物灵感签"
          >
            <span className="truncate">{FORTUNE_QUOTES[quoteIdx]}</span>
          </button>
        </div>

        <CommandCompass
          entries={teleportEntries}
          showInlineHud={true}
          onRainToggle={(playing) => setRainActive(playing)}
        />
      </header>

      {/* CENTER 3D-GYRO ORBITAL STAGE (8 Rich Multi-Layer Kinetic Artifacts) */}
      <main
        className="relative z-20 flex-1 w-full flex items-center justify-center [perspective:1200px]"
        style={{
          transform: `rotateX(${tilt.y.toFixed(2)}deg) rotateY(${tilt.x.toFixed(2)}deg)`,
          transition: 'transform 0.25s ease-out',
        }}
      >
        {/* Outer & Inner Dashed Elliptical Orbit Guides */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 rounded-full border border-dashed border-stone-900/[0.12] dark:border-white/[0.11]"
          style={{
            width: `${rx * 2.12}px`,
            height: `${ry * 2.32}px`,
            transform: 'translate(-50%, -48%) rotateX(58deg)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 rounded-full border border-stone-900/[0.05] dark:border-white/[0.05]"
          style={{
            width: `${rx * 1.38}px`,
            height: `${ry * 1.45}px`,
            transform: 'translate(-50%, -48%) rotateX(58deg)',
          }}
        />

        {/* Grounded Front Spotlight Disc */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 w-[280px] h-[58px] rounded-full blur-xl opacity-80"
          style={{
            transform: `translate(-50%, ${ry + 32}px)`,
            background: isDark
              ? 'radial-gradient(ellipse at center, rgba(232,116,74,0.25), transparent 72%)'
              : 'radial-gradient(ellipse at center, rgba(28,25,23,0.11), transparent 72%)',
          }}
        />

        {/* 8 Layered Composite Artifacts on 3D Orbit */}
        {ARTIFACTS.map((item, i) => {
          let diff = i - activeIndex;
          while (diff > ARTIFACTS.length / 2) diff -= ARTIFACTS.length;
          while (diff < -ARTIFACTS.length / 2) diff += ARTIFACTS.length;

          const angle = Math.PI / 2 + diff * ((Math.PI * 2) / ARTIFACTS.length);
          const x = Math.cos(angle) * rx;
          const y = Math.sin(angle) * ry;
          const depth = (Math.sin(angle) + 1) / 2; // 0 (back) .. 1 (front-center)
          const isCenter = i === activeIndex;

          const scale = isCenter ? (isMobile ? 1.02 : 1.18) : (isMobile ? 0.50 : 0.60) + depth * 0.25;
          const opacity = isCenter ? 1 : 0.24 + depth * 0.44;
          const blur = isCenter ? 0 : (1 - depth) * 1.9;
          const zIndex = isCenter ? 30 : Math.round(depth * 18);

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              aria-label={`${item.title} — ${isCenter ? '当前居中，点击进入' : '点击旋转至居中'}`}
              onClick={() => {
                if (isCenter) goSpace(item.href);
                else setActiveIndex(i);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isCenter) goSpace(item.href);
                  else setActiveIndex(i);
                }
              }}
              className={`orbital-node group absolute left-1/2 top-1/2 cursor-pointer flex flex-col items-center focus:outline-none ${
                isCenter ? 'is-center' : ''
              }`}
              style={{
                transform: `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${(y - 12).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                opacity: Number(opacity.toFixed(2)),
                filter: blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : 'none',
                zIndex,
              }}
            >
              {/* 01 · Layered Glass Prism & Live Remotion Kinetic Stage */}
              {item.id === 'prism' && (
                <div className="relative w-[172px] h-[122px]">
                  <div className="orbital-layer-back absolute inset-[12px_16px_4px_4px] rounded-2xl bg-gradient-to-br from-[#C85A32]/25 via-amber-500/10 to-teal-400/15 border border-[#C85A32]/30 backdrop-blur-sm" />
                  <div className="orbital-layer-mid absolute inset-[6px_8px_10px_12px] rounded-2xl bg-gradient-to-br from-[#1C1A18] via-[#262320] to-[#141312] border border-white/15 shadow-[0_24px_44px_-14px_rgba(0,0,0,0.48)] overflow-hidden p-3.5 flex flex-col justify-between text-[#F6F3EC]">
                    <RemotionMiniStage active={isCenter} />
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="font-mono text-[9px] tracking-widest opacity-65">PROTOTYPE · LAB</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E8744A] animate-pulse" />
                    </div>
                    <div className="relative z-10 font-serif text-[14px] font-semibold leading-snug tracking-tight">
                      造物与交互<br />光刻展线
                    </div>
                  </div>
                  <div className="orbital-layer-front absolute -right-1.5 -top-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F3]/95 text-[#1C1917] font-mono text-[9px] font-bold shadow-[0_10px_22px_rgba(0,0,0,0.2)] border border-stone-900/10">
                    {projectCount} WORKS
                  </div>
                </div>
              )}

              {/* 02 · Holographic Motion Specimen Chamber (/effects) */}
              {item.id === 'crystal' && (
                <div className="relative w-[144px] h-[122px] grid place-items-center">
                  <div className="orbital-layer-back absolute w-[108px] h-[108px] rounded-2xl rotate-12 bg-gradient-to-br from-indigo-500/20 via-cyan-400/15 to-fuchsia-500/20 border border-indigo-400/35 backdrop-blur-sm" />
                  <div className="orbital-layer-mid relative z-10 w-[104px] h-[104px] rounded-2xl bg-gradient-to-br from-[#131524] via-[#1E1B4B] to-[#0F172A] border border-indigo-300/25 shadow-[0_22px_40px_-12px_rgba(30,27,75,0.6)] grid place-items-center overflow-hidden">
                    <div className="absolute w-20 h-20 rounded-full bg-cyan-400/25 blur-xl animate-pulse" />
                    {/* Spinning Sacred Geometry Core */}
                    <div className="relative w-12 h-12 border border-cyan-300/70 rotate-45 animate-[spin_9s_linear_infinite] grid place-items-center">
                      <div className="w-7 h-7 border border-amber-300/80 rotate-45 grid place-items-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-200 shadow-[0_0_12px_#67E8F9]" />
                      </div>
                    </div>
                  </div>
                  <div className="orbital-layer-front absolute -right-1 top-1 px-2 py-0.5 rounded-full bg-indigo-500 text-white font-mono text-[8.5px] font-bold shadow-lg">
                    {effectCount} FX
                  </div>
                </div>
              )}

              {/* 03 · Immersive Wallpaper Gallery Frame + Sliding 35mm Film */}
              {item.id === 'gallery' && (
                <div className="relative w-[168px] h-[122px] flex items-center justify-center">
                  <div className="orbital-film-slide absolute right-3 w-[92px] h-[88px] rounded-lg bg-gradient-to-br from-[#0F172A] via-[#312E81] to-[#BE123C] border-2 border-[#27272A] shadow-[0_14px_28px_rgba(15,23,42,0.38)] p-1.5 flex flex-col justify-between">
                    <div className="flex justify-between opacity-55">
                      {[0, 1, 2, 3, 4].map((k) => (
                        <span key={k} className="w-1.5 h-1 rounded-[1px] bg-white" />
                      ))}
                    </div>
                    <div className="text-center font-mono text-[8px] text-white/90 tracking-widest">
                      35MM · 77+
                    </div>
                    <div className="flex justify-between opacity-55">
                      {[0, 1, 2, 3, 4].map((k) => (
                        <span key={k} className="w-1.5 h-1 rounded-[1px] bg-white" />
                      ))}
                    </div>
                  </div>
                  <div className="orbital-gal-frame relative z-10 w-[122px] h-[106px] rounded-[11px] bg-[#1C1917] p-[7px] shadow-[0_24px_40px_-12px_rgba(0,0,0,0.44),inset_0_1px_0_rgba(255,255,255,0.22)] -translate-x-2.5">
                    <div className="w-full h-full rounded-[5px] bg-[#FAF8F4] p-[7px]">
                      <div
                        className="w-full h-full rounded-[3px] relative overflow-hidden"
                        style={{
                          background:
                            'radial-gradient(circle at 72% 26%, #FDE68A 0 11px, transparent 12px), linear-gradient(180deg, #1E3A5F 0%, #3B6978 52%, #D97757 78%, #1C1917 78%)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 04 · Refined Miniature Diorama Planet */}
              {item.id === 'planet' && (
                <div className="relative w-[146px] h-[122px] grid place-items-center">
                  <div className="absolute w-[114px] h-[114px] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.26),transparent_68%)]" />
                  <div className="orbital-pl-ring absolute w-[140px] h-[36px] rounded-full border-[1.5px] border-teal-300/55 -rotate-[16deg]" />
                  <div
                    className="orbital-pl-sphere relative w-[90px] h-[90px] rounded-full shadow-[0_22px_36px_-10px_rgba(17,94,89,0.5),inset_-10px_-12px_22px_rgba(0,0,0,0.38)]"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 28%, #99F6E4 0%, #14B8A6 36%, #115E59 74%, #0F172A 100%)',
                    }}
                  >
                    <div className="absolute left-1/2 -top-3 -translate-x-1/2 w-[20px] h-[15px] rounded-[2px] bg-[#FEF3C7] border-t-[5px] border-[#C85A32] shadow-md">
                      <span className="block w-[5px] h-[5px] mx-auto mt-[3px] rounded-[1px] bg-amber-400 shadow-[0_0_8px_#FBBF24]" />
                    </div>
                  </div>
                  <div className="orbital-pl-moon absolute right-2 top-5 w-3 h-3 rounded-full bg-amber-200 shadow-[0_0_12px_rgba(253,230,138,0.85)]" />
                </div>
              )}

              {/* 05 · Hardcover Linen Folio & Sliding Cotton Pages (/posts) */}
              {item.id === 'folio' && (
                <div className="relative w-[138px] h-[122px] grid place-items-center">
                  <div className="orbital-folio-ribbon absolute top-2 right-7 w-2.5 h-9 bg-[#C85A32] rounded-b-[3px] shadow-sm" />
                  <div className="orbital-folio-page absolute w-[88px] h-[108px] rounded-r-xl rounded-l-[4px] bg-[#FFFDF8] border border-stone-900/12 shadow-[0_12px_24px_rgba(0,0,0,0.12)] p-3 flex flex-col gap-1.5">
                    <span className="h-[3px] w-[68%] rounded-full bg-[#C85A32]/50" />
                    <span className="h-[3px] w-[90%] rounded-full bg-stone-900/16" />
                    <span className="h-[3px] w-[78%] rounded-full bg-stone-900/14" />
                    <span className="mt-auto font-mono text-[7.5px] text-[#C85A32] font-bold">AI PM × FDE</span>
                  </div>
                  <div className="orbital-folio-cover relative z-10 w-[92px] h-[112px] rounded-r-xl rounded-l-[4px] bg-gradient-to-br from-[#2E2B27] to-[#171513] border-l-[5px] border-[#4A453F] shadow-[0_22px_36px_-10px_rgba(0,0,0,0.44)] p-3.5 text-[#F5F2EB] flex flex-col justify-between">
                    <span className="font-mono text-[8px] tracking-widest opacity-60">{postCount} ESSAYS</span>
                    <div className="font-serif text-[13px] font-semibold leading-snug">
                      人机边界<br />思考季刊
                    </div>
                  </div>
                </div>
              )}

              {/* 06 · Dark-Gold Vinyl Sleeve + Sliding Spinning Record (/entertain/music) */}
              {item.id === 'vinyl' && (
                <div className="relative w-[162px] h-[122px] flex items-center justify-center">
                  {/* Sliding & Spinning Vinyl Disc */}
                  <div
                    className="orbital-vinyl-disc absolute right-4 w-[94px] h-[94px] rounded-full shadow-[0_14px_28px_rgba(0,0,0,0.45)] grid place-items-center"
                    style={{
                      background:
                        'repeating-radial-gradient(circle, #141416 0 3px, #242428 3px 5px)',
                    }}
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E8744A] to-[#B45309] border-2 border-[#FFFDF7]/50 grid place-items-center animate-[spin_6s_linear_infinite]">
                      <span className="w-2 h-2 rounded-full bg-[#141416]" />
                    </div>
                  </div>
                  {/* Luxury Dark-Gold Sleeve */}
                  <div className="orbital-gal-frame relative z-10 w-[104px] h-[104px] rounded-xl bg-gradient-to-br from-[#26211E] via-[#191614] to-[#0E0D0C] border border-amber-200/20 shadow-[0_22px_38px_-12px_rgba(0,0,0,0.5)] -translate-x-4 p-3.5 flex flex-col justify-between text-[#FAF4E8]">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[8px] tracking-widest text-amber-300/80">RAGA · LP</span>
                      <span className="inline-flex items-end gap-[2px] h-2.5">
                        <i className="w-[2px] bg-[#E8744A] animate-sound-1" />
                        <i className="w-[2px] bg-[#E8744A] animate-sound-2" />
                        <i className="w-[2px] bg-[#E8744A] animate-sound-3" />
                      </span>
                    </div>
                    <div className="font-serif italic text-[14px] font-semibold leading-tight">
                      Midnight<br />Soundscape
                    </div>
                  </div>
                </div>
              )}

              {/* 07 · Emerald Postbox & Pop-up Wax Note (/messageboard) */}
              {item.id === 'letterbox' && (
                <div className="relative w-[150px] h-[122px] flex items-end justify-center">
                  <div className="absolute bottom-2 w-[128px] h-[78px] rounded-2xl bg-gradient-to-br from-[#064E3B] to-[#022C22] border border-emerald-300/25 shadow-[0_20px_36px_-12px_rgba(2,44,34,0.55)]" />
                  <div className="orbital-cotton-card relative z-10 w-[108px] h-[72px] mb-5 rounded-xl bg-[#FFFDF8] border border-emerald-600/25 shadow-lg p-2.5 text-[#1C1917] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[7.5px] text-emerald-700 font-bold">GUESTBOOK</span>
                      <span className="text-[10px]">💌</span>
                    </div>
                    <div className="font-serif text-[12.5px] font-semibold leading-tight">留言与友链回响</div>
                    <div className="h-[2px] w-10 bg-emerald-500/40 rounded-full" />
                  </div>
                  <div className="absolute z-20 bottom-2 w-[128px] h-[42px] rounded-b-2xl bg-gradient-to-b from-[#065F46] to-[#064E3B] border-t border-emerald-200/20 flex items-center justify-center">
                    <span className="font-mono text-[8px] tracking-widest text-emerald-100/80">{linkCount} LINKS</span>
                  </div>
                </div>
              )}

              {/* 08 · Letterpress Cotton Envelope & Gold-Foil RESUME Card (/resume) */}
              {item.id === 'envelope' && (
                <div className="relative w-[158px] h-[122px] flex items-end justify-center">
                  <div className="absolute bottom-1.5 w-[142px] h-[84px] rounded-xl bg-[#221F1C] border border-white/10 shadow-[0_22px_36px_-12px_rgba(0,0,0,0.46)]" />
                  <div className="orbital-cotton-card orbital-gold-shimmer relative z-10 w-[122px] h-[76px] mb-5 rounded-lg bg-gradient-to-br from-[#FFFDF9] via-[#FAF4E8] to-[#F3E9D6] border border-[#C28E0E]/55 shadow-[0_12px_26px_rgba(0,0,0,0.22)] p-2.5 text-[#1C1917] flex flex-col justify-between overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[8px] font-bold tracking-wider text-[#B45309]">RESUME · EN/CN</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C28E0E]" />
                    </div>
                    <div className="font-serif text-[16px] font-bold tracking-[0.22em] text-[#1C1917]">简 历</div>
                    <div className="font-mono text-[7.5px] text-stone-500">AI PM &amp; FDE · 50+ CEM</div>
                  </div>
                  <div className="absolute z-20 bottom-1.5 w-[142px] h-[48px] rounded-b-xl bg-gradient-to-b from-[#2E2A26] to-[#1A1815] border-t border-white/12 flex items-center justify-center">
                    <span className="w-5 h-5 rounded-full -translate-y-5 bg-[radial-gradient(circle_at_35%_30%,#E06D48,#9A3412)] border border-[#FFF5EB]/40 shadow-[0_4px_10px_rgba(0,0,0,0.4)] grid place-items-center text-[9px] font-serif text-[#FFFDF7]">
                      ✦
                    </span>
                  </div>
                </div>
              )}

              <span
                className={`mt-3 font-mono text-[11px] tracking-wider whitespace-nowrap transition-colors duration-300 ${
                  isCenter
                    ? 'text-[#1C1917] dark:text-[#F5F2EB] font-semibold'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                {item.tag}
              </span>
            </div>
          );
        })}
      </main>

      {/* BOTTOM CONSTELLATION DIAL + CENTERED SINGLE-LINE CAPTION */}
      <footer className="relative z-30 w-full px-5 sm:px-8 pb-6 sm:pb-8 flex flex-col items-center justify-center text-center gap-3">
        {/* 8-Star Constellation Quick Dial */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/55 dark:bg-white/[0.04] backdrop-blur-md border border-stone-900/8 dark:border-white/10">
          {ARTIFACTS.map((art, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? 'w-6 bg-[#C85A32] dark:bg-[#E8744A]'
                    : 'w-2 bg-stone-400/45 hover:bg-stone-600 dark:hover:bg-stone-200'
                }`}
                title={art.tag}
                aria-label={`切换至 ${art.tag}`}
              />
            );
          })}
        </div>

        <a
          href={activeItem.href}
          onClick={(e) => {
            e.preventDefault();
            goSpace(activeItem.href);
          }}
          className="group inline-flex flex-col items-center max-w-full transition-opacity duration-300 hover:opacity-85"
          title={`点击进入：${activeItem.title}`}
        >
          <div className="font-mono text-[10.5px] tracking-[0.18em] uppercase text-[#C85A32] dark:text-[#E8744A] font-semibold inline-flex items-center gap-1.5 mb-1 whitespace-nowrap">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>{activeItem.kicker}</span>
          </div>
          <h1 className="font-serif text-xl sm:text-[26px] font-semibold tracking-tight leading-none whitespace-nowrap">
            {activeItem.title}
          </h1>
          <p className="mt-2 text-xs sm:text-[13px] text-stone-600 dark:text-stone-400 whitespace-normal sm:whitespace-nowrap line-clamp-2 sm:line-clamp-none overflow-hidden text-ellipsis max-w-lg sm:max-w-[92vw]">
            {activeItem.id === 'prism'
              ? `三层悬浮光刻介质随聚焦立体错位，收录 ${projectCount} 件 AI 产品系统、Agent 工作流与页内可交互原型。`
              : activeItem.desc}
          </p>
        </a>
      </footer>

      {/* Subtle Easter Egg Toast */}
      {easterToast && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#1C1917]/90 dark:bg-[#F5F2EB]/92 text-[#F6F3EC] dark:text-[#0E1014] text-xs font-mono shadow-xl backdrop-blur-md">
          {easterToast}
        </div>
      )}
    </div>
  );
};
