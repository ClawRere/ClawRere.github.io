import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { ChevronLeft, ChevronRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { CommandCompass, type TeleportEntry } from '@/components/ui/CommandCompass';

interface ArtifactItem {
  id: string;
  num: string;
  tag: string;
  kicker: string;
  title: string;
  desc: string;
  cta: string;
  href: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  dayGlow: string;
  nightGlow: string;
}

const ARTIFACTS: ArtifactItem[] = [
  {
    id: 'prism',
    num: '01',
    tag: '01 · 造物展台',
    kicker: '01 / 05 · REMOTION & PORTFOLIO',
    title: '造物与动效光刻展台',
    desc: '三层悬浮光刻介质随聚焦错位浮起，内嵌代码级动态光轨；点击进入作品画廊与 109+ 动效标本馆。',
    cta: '进入造物展台',
    href: '/portfolio',
    secondaryHref: '/effects',
    secondaryLabel: '109+ 动效标本',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(200, 90, 50, 0.11), transparent 48%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(232, 116, 74, 0.18), transparent 48%)',
  },
  {
    id: 'gallery',
    num: '02',
    tag: '02 · 沉浸壁纸馆',
    kicker: '02 / 05 · IMMERSIVE WALLPAPER GALLERY',
    title: '沉浸光影壁纸画廊',
    desc: '阳极黑画框侧面抽出 35mm 透射胶片，收纳 77+ 高清光影壁纸并支持一键设为全站微光氛围底景。',
    cta: '进入壁纸暗房',
    href: '/entertain/gallery',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(59, 105, 120, 0.13), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(99, 102, 241, 0.20), transparent 50%)',
  },
  {
    id: 'planet',
    num: '03',
    tag: '03 · 精修微缩星球',
    kicker: '03 / 05 · 3D MINIATURE PLANET',
    title: '微缩像素星球世界',
    desc: '半透明大气光环与北极暖光木屋，点击触发空间引力跃迁，坠入 Three.js 3D 沙盒星球。',
    cta: '坠入 3D 星球',
    href: '/planet',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(20, 184, 166, 0.12), transparent 50%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(45, 212, 191, 0.18), transparent 50%)',
  },
  {
    id: 'folio',
    num: '04',
    tag: '04 · 独立季刊',
    kicker: '04 / 05 · EDITORIAL ZINE & NOTES',
    title: '独立思考季刊（布面手稿）',
    desc: '深炭布面书匣轻展棉纸内页与丝带书签，沉淀 AI 产品边界、Agent 架构与数字花园随笔。',
    cta: '翻阅思考季刊',
    href: '/posts',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(180, 83, 9, 0.10), transparent 48%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(245, 158, 11, 0.15), transparent 48%)',
  },
  {
    id: 'envelope',
    num: '05',
    tag: '05 · 烫金名片',
    kicker: '05 / 05 · FORMAL CREDENTIALS (/resume)',
    title: '压纹信封与棉纸烫金名片',
    desc: '聚焦时厚棉纸名片自深墨信封优雅滑出，唯一通往给同行与合作方的中英双语可核查简历站。',
    cta: '递出正式简历',
    href: '/resume/',
    secondaryHref: '/about',
    secondaryLabel: '关于我',
    dayGlow: 'radial-gradient(circle at 50% 46%, rgba(194, 142, 14, 0.12), transparent 48%)',
    nightGlow: 'radial-gradient(circle at 50% 46%, rgba(234, 179, 8, 0.16), transparent 48%)',
  },
];

// Live 60fps programmatic kinetic canvas (Remotion-style procedural motion inside Artifact 01)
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

      const t = frame * (active ? 0.032 : 0.012);

      // Subtle architectural wave lines
      for (let l = 0; l < 4; l++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const y =
            h * 0.54 +
            Math.sin(x * 0.024 + t + l * 0.85) * (12 + l * 3) +
            Math.cos(x * 0.012 - t * 0.7) * 6;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          l === 0
            ? 'rgba(232, 116, 74, 0.72)'
            : l === 1
            ? 'rgba(251, 191, 36, 0.42)'
            : 'rgba(94, 234, 212, 0.30)';
        ctx.lineWidth = l === 0 ? 1.8 : 1.1;
        ctx.stroke();
      }

      // Orbiting kinetic dot on primary curve
      const dotX = ((t * 36) % (w - 24)) + 12;
      const dotY = h * 0.54 + Math.sin(dotX * 0.024 + t) * 12 + Math.cos(dotX * 0.012 - t * 0.7) * 6;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#F6F3EC';
      ctx.fill();

      frame += 1;
      if (!reducedMotion) {
        raf = requestAnimationFrame(draw);
      }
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

interface OrbitalSanctuaryProps {
  teleportEntries?: TeleportEntry[];
  projectCount?: number;
  postCount?: number;
}

export const OrbitalSanctuary: React.FC<OrbitalSanctuaryProps> = ({
  teleportEntries = [],
  projectCount = 17,
  postCount = 99,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [stageWidth, setStageWidth] = useState(1280);
  const [isDark, setIsDark] = useState(false);
  const [petCount, setPetCount] = useState(0);
  const [warpingPlanet, setWarpingPlanet] = useState(false);
  const [rainActive, setRainActive] = useState(false);
  const [easterToast, setEasterToast] = useState<string | null>(null);
  const [savedWallpaper, setSavedWallpaper] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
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

  // Sync dark mode & optional subtle wallpaper tint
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

  // Measure viewport width for responsive orbital radii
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

  // Keyboard navigation + hidden easter egg words ('rain', 'fire')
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
        if (cur) window.location.href = cur.href;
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
            particleCount: 55,
            spread: 68,
            origin: { y: 0.56 },
            colors: ['#E8744A', '#FBBF24', '#FAF7F2', '#2DD4BF'],
            ticks: 160,
            scalar: 0.85,
          });
          showToast('✨ 暗语触发：暖金砂烟花绽放');
          keyBufferRef.current = '';
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, step, showToast]);

  // Wheel rotation
  const handleWheel = (e: React.WheelEvent) => {
    if (wheelLockRef.current) return;
    const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dominant) < 12) return;
    wheelLockRef.current = true;
    step(dominant > 0 ? 1 : -1);
    window.setTimeout(() => {
      wheelLockRef.current = false;
    }, 300);
  };

  // Touch / Mouse drag swipe
  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartXRef.current = e.clientX;
  };
  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) > 42) {
      step(dx < 0 ? 1 : -1);
    }
  };

  // Cat Easter Egg: pet 3 times → gravity warp to /planet
  const handlePetCat = () => {
    const next = petCount + 1;
    if (next >= 3) {
      setPetCount(3);
      setWarpingPlanet(true);
      showToast('🪐 派派醒了！引力坍缩，正在跃迁至 3D 像素星球...');
      window.setTimeout(() => {
        window.location.href = '/planet';
      }, 820);
    } else {
      setPetCount(next);
      showToast(next === 1 ? '🐱 派派轻轻甩了甩尾巴 (1/3)' : '🐱 派派发出呼噜声，再摸一下试试？ (2/3)');
    }
  };

  const activeItem = ARTIFACTS[activeIndex];
  const isMobile = stageWidth < 640;
  const rx = isMobile ? Math.min(148, stageWidth * 0.42) : Math.min(390, stageWidth * 0.32);
  const ry = isMobile ? 54 : 86;

  return (
    <div
      ref={stageRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`orbital-sanctuary relative w-full h-[100dvh] min-h-[600px] overflow-hidden select-none flex flex-col justify-between transition-all duration-700 ${
        isDark ? 'bg-[#0E1014] text-[#F5F2EB]' : 'bg-[#F6F3EC] text-[#1C1917]'
      } ${warpingPlanet ? 'scale-[0.86] opacity-0 blur-md' : 'scale-100 opacity-100'}`}
    >
      {/* Subtle reactive ambient wallpaper tint (only 8% atmospheric bloom if user set a wallpaper) */}
      {savedWallpaper && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-700"
          style={{
            backgroundImage: `url("${savedWallpaper}")`,
            opacity: isDark ? 0.08 : 0.05,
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

      {/* Delicate Paper Micro-Grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35 dark:opacity-20"
        style={{
          backgroundImage: 'radial-gradient(rgba(120, 113, 108, 0.20) 0.75px, transparent 0.75px)',
          backgroundSize: '22px 22px',
        }}
      />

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
          <span className="orbital-firefly" style={{ left: '42%', top: '38%', animationDelay: '0s' }} />
          <span className="orbital-firefly" style={{ left: '58%', top: '44%', animationDelay: '1.6s' }} />
          <span className="orbital-firefly" style={{ left: '48%', top: '62%', animationDelay: '3.1s' }} />
        </div>
      )}

      {/* TOP BORDERLESS HUD */}
      <header className="relative z-30 w-full max-w-[1380px] mx-auto px-5 sm:px-8 pt-5 sm:pt-7 flex items-center justify-between gap-4">
        <a
          href="/"
          className="inline-flex items-center gap-2.5 group"
          aria-label="磊大大 · Orbital Sanctuary"
        >
          <span className="w-8 h-8 rounded-full bg-[#1C1917] dark:bg-[#F5F2EB] text-[#F6F3EC] dark:text-[#0E1014] grid place-items-center font-serif font-bold text-sm shadow-sm transition-transform duration-300 group-hover:scale-105">
            Y
          </span>
          <div className="leading-tight">
            <div className="font-serif text-sm sm:text-[15px] font-semibold tracking-wide">
              磊大大 <span className="opacity-45 font-normal">· Atelier</span>
            </div>
            <div className="text-[10px] font-mono tracking-widest uppercase text-stone-500 dark:text-stone-400 hidden sm:block">
              Orbital Sanctuary · 30.52°N
            </div>
          </div>
        </a>

        <CommandCompass
          entries={teleportEntries}
          showInlineHud={true}
          onRainToggle={(playing) => setRainActive(playing)}
        />
      </header>

      {/* CENTER 3D-DEPTH ORBITAL STAGE */}
      <main className="relative z-20 flex-1 w-full flex items-center justify-center [perspective:1200px]">
        {/* Dashed Elliptical Orbit Guide */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-stone-900/[0.11] dark:border-white/[0.10]"
          style={{
            width: `${rx * 2.15}px`,
            height: `${ry * 2.4}px`,
            transform: 'translate(-50%, -48%) rotateX(58deg)',
          }}
        />

        {/* Grounded Front Spotlight Disc */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 w-[260px] h-[54px] rounded-full blur-xl opacity-75"
          style={{
            transform: `translate(-50%, ${ry + 36}px)`,
            background: isDark
              ? 'radial-gradient(ellipse at center, rgba(232,116,74,0.22), transparent 72%)'
              : 'radial-gradient(ellipse at center, rgba(28,25,23,0.10), transparent 72%)',
          }}
        />

        {/* 5 Layered Composite Artifacts on Orbit */}
        {ARTIFACTS.map((item, i) => {
          let diff = i - activeIndex;
          while (diff > ARTIFACTS.length / 2) diff -= ARTIFACTS.length;
          while (diff < -ARTIFACTS.length / 2) diff += ARTIFACTS.length;

          const angle = Math.PI / 2 + diff * ((Math.PI * 2) / ARTIFACTS.length);
          const x = Math.cos(angle) * rx;
          const y = Math.sin(angle) * ry;
          const depth = (Math.sin(angle) + 1) / 2; // 0 (back) .. 1 (front-center)
          const isCenter = i === activeIndex;

          const scale = isCenter ? (isMobile ? 1.04 : 1.18) : (isMobile ? 0.56 : 0.66) + depth * 0.22;
          const opacity = isCenter ? 1 : 0.30 + depth * 0.38;
          const blur = isCenter ? 0 : (1 - depth) * 1.8;
          const zIndex = isCenter ? 25 : Math.round(depth * 15);

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              aria-label={`${item.title} — ${isCenter ? '当前居中，按回车进入' : '点击旋转至居中'}`}
              onClick={() => {
                if (isCenter) {
                  window.location.href = item.href;
                } else {
                  setActiveIndex(i);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isCenter) window.location.href = item.href;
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
                <div className="relative w-[176px] h-[126px]">
                  <div className="orbital-layer-back absolute inset-[12px_16px_4px_4px] rounded-2xl bg-gradient-to-br from-[#C85A32]/25 via-amber-500/10 to-teal-400/15 border border-[#C85A32]/30 backdrop-blur-sm" />
                  <div className="orbital-layer-mid absolute inset-[6px_8px_10px_12px] rounded-2xl bg-gradient-to-br from-[#1C1A18] via-[#262320] to-[#141312] border border-white/15 shadow-[0_24px_44px_-14px_rgba(0,0,0,0.48)] overflow-hidden p-3.5 flex flex-col justify-between text-[#F6F3EC]">
                    <RemotionMiniStage active={isCenter} />
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="font-mono text-[9px] tracking-widest opacity-65">REMOTION · LAB</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E8744A] animate-pulse" />
                    </div>
                    <div className="relative z-10 font-serif text-[14px] font-semibold leading-snug tracking-tight">
                      造物与动效<br />光刻展台
                    </div>
                  </div>
                  <div className="orbital-layer-front absolute -right-1.5 -top-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F3]/92 text-[#1C1917] font-mono text-[9px] font-bold shadow-[0_10px_22px_rgba(0,0,0,0.2)] border border-stone-900/10">
                    {projectCount} WORKS · 60FPS
                  </div>
                </div>
              )}

              {/* 02 · Immersive Wallpaper Gallery Frame + Sliding 35mm Translucent Film */}
              {item.id === 'gallery' && (
                <div className="relative w-[172px] h-[126px] flex items-center justify-center">
                  {/* Sliding 35mm Film Slide */}
                  <div className="orbital-film-slide absolute right-3 w-[94px] h-[90px] rounded-lg bg-gradient-to-br from-[#0F172A] via-[#312E81] to-[#BE123C] border-2 border-[#27272A] shadow-[0_14px_28px_rgba(15,23,42,0.38)] p-1.5 flex flex-col justify-between">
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
                  {/* Anodized Gallery Frame + Passe-partout Mat */}
                  <div className="orbital-gal-frame relative z-10 w-[124px] h-[108px] rounded-[11px] bg-[#1C1917] p-[7px] shadow-[0_24px_40px_-12px_rgba(0,0,0,0.44),inset_0_1px_0_rgba(255,255,255,0.22)] -translate-x-2.5">
                    <div className="w-full h-full rounded-[5px] bg-[#FAF8F4] p-[7px]">
                      <div
                        className="w-full h-full rounded-[3px] relative overflow-hidden"
                        style={{
                          background:
                            'radial-gradient(circle at 72% 26%, #FDE68A 0 11px, transparent 12px), linear-gradient(180deg, #1E3A5F 0%, #3B6978 52%, #D97757 78%, #1C1917 78%)',
                        }}
                      >
                        <div className="absolute inset-x-0 bottom-0 h-[26%] bg-gradient-to-t from-black/50 to-transparent" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 03 · Refined Miniature Diorama Planet */}
              {item.id === 'planet' && (
                <div className="relative w-[148px] h-[126px] grid place-items-center">
                  <div className="absolute w-[118px] h-[118px] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.26),transparent_68%)]" />
                  <div className="orbital-pl-ring absolute w-[144px] h-[38px] rounded-full border-[1.5px] border-teal-300/55 -rotate-[16deg]" />
                  <div
                    className="orbital-pl-sphere relative w-[92px] h-[92px] rounded-full shadow-[0_22px_36px_-10px_rgba(17,94,89,0.5),inset_-10px_-12px_22px_rgba(0,0,0,0.38)]"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 28%, #99F6E4 0%, #14B8A6 36%, #115E59 74%, #0F172A 100%)',
                    }}
                  >
                    {/* North Pole Glowing Miniature Warm-Wood Cabin */}
                    <div className="absolute left-1/2 -top-3 -translate-x-1/2 w-[20px] h-[15px] rounded-[2px] bg-[#FEF3C7] border-t-[5px] border-[#C85A32] shadow-md">
                      <span className="block w-[5px] h-[5px] mx-auto mt-[3px] rounded-[1px] bg-amber-400 shadow-[0_0_8px_#FBBF24]" />
                    </div>
                  </div>
                  <div className="orbital-pl-moon absolute right-2 top-5 w-3 h-3 rounded-full bg-amber-200 shadow-[0_0_12px_rgba(253,230,138,0.85)]" />
                </div>
              )}

              {/* 04 · Hardcover Linen Folio & Sliding Cotton Pages */}
              {item.id === 'folio' && (
                <div className="relative w-[138px] h-[126px] grid place-items-center">
                  <div className="orbital-folio-ribbon absolute top-2 right-7 w-2.5 h-9 bg-[#C85A32] rounded-b-[3px] shadow-sm" />
                  <div className="orbital-folio-page absolute w-[88px] h-[110px] rounded-r-xl rounded-l-[4px] bg-[#FFFDF8] border border-stone-900/12 shadow-[0_12px_24px_rgba(0,0,0,0.12)] p-3 flex flex-col gap-1.5">
                    <span className="h-[3px] w-[68%] rounded-full bg-stone-900/20" />
                    <span className="h-[3px] w-[90%] rounded-full bg-stone-900/14" />
                    <span className="h-[3px] w-[78%] rounded-full bg-stone-900/14" />
                    <span className="h-[3px] w-[55%] rounded-full bg-stone-900/14" />
                    <span className="mt-auto font-mono text-[8px] text-stone-400">{postCount} NOTES</span>
                  </div>
                  <div className="orbital-folio-cover relative z-10 w-[92px] h-[114px] rounded-r-xl rounded-l-[4px] bg-gradient-to-br from-[#2E2B27] to-[#171513] border-l-[5px] border-[#4A453F] shadow-[0_22px_36px_-10px_rgba(0,0,0,0.44)] p-3.5 text-[#F5F2EB] flex flex-col justify-between">
                    <span className="font-mono text-[8px] tracking-widest opacity-60">ISSUE №04</span>
                    <div className="font-serif text-[13px] font-semibold leading-snug">
                      人机边界<br />思考季刊
                    </div>
                  </div>
                </div>
              )}

              {/* 05 · Letterpress Cotton Envelope & Gold-Foil Namecard (/resume) */}
              {item.id === 'envelope' && (
                <div className="relative w-[158px] h-[122px] flex items-end justify-center">
                  <div className="absolute bottom-1.5 w-[142px] h-[84px] rounded-xl bg-[#221F1C] border border-white/10 shadow-[0_22px_36px_-12px_rgba(0,0,0,0.46)]" />
                  <div className="orbital-cotton-card relative z-10 w-[122px] h-[76px] mb-5 rounded-lg bg-gradient-to-br from-[#FFFDF9] via-[#FAF4E8] to-[#F3E9D6] border border-[#C28E0E]/50 shadow-[0_12px_26px_rgba(0,0,0,0.20)] p-2.5 text-[#1C1917] flex flex-col justify-between overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[8px] font-bold tracking-wider text-[#B45309]">YU LEI · CV</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C28E0E]" />
                    </div>
                    <div className="font-serif text-[15px] font-bold tracking-wide">余 磊</div>
                    <div className="font-mono text-[8px] text-stone-500">AI &amp; SaaS Product</div>
                  </div>
                  <div className="absolute z-20 bottom-1.5 w-[142px] h-[48px] rounded-b-xl bg-gradient-to-b from-[#2E2A26] to-[#1A1815] border-t border-white/12 flex items-center justify-center">
                    <span className="w-5 h-5 rounded-full -translate-y-5 bg-[radial-gradient(circle_at_35%_30%,#E06D48,#9A3412)] border border-[#FFF5EB]/40 shadow-[0_4px_10px_rgba(0,0,0,0.4)] grid place-items-center text-[9px] font-serif text-[#FFFDF7]">
                      余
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

      {/* BOTTOM FOCAL CAPTION + ORBIT CONTROLS + CAT EASTER EGG */}
      <footer className="relative z-30 w-full max-w-[1380px] mx-auto px-5 sm:px-8 pb-5 sm:pb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-xl space-y-1">
          <div className="font-mono text-[11px] tracking-widest uppercase text-[#C85A32] dark:text-[#E8744A] font-semibold flex items-center gap-2">
            <Sparkles className="w-3 h-3" />
            <span>{activeItem.kicker}</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-[28px] font-semibold tracking-tight leading-snug">
            {activeItem.title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-2">
            {activeItem.desc}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
          {/* Prev / Next Orbit Step Buttons (Accessible >= 44px touch target) */}
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => step(-1)}
              className="w-11 h-11 rounded-full border border-stone-900/12 dark:border-white/15 bg-white/70 dark:bg-white/[0.05] hover:bg-stone-900/5 dark:hover:bg-white/10 grid place-items-center transition-colors"
              aria-label="上一件展品"
              title="上一件 (← 或滚轮)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              className="w-11 h-11 rounded-full border border-stone-900/12 dark:border-white/15 bg-white/70 dark:bg-white/[0.05] hover:bg-stone-900/5 dark:hover:bg-white/10 grid place-items-center transition-colors"
              aria-label="下一件展品"
              title="下一件 (→ 或滚轮)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {activeItem.secondaryHref && activeItem.secondaryLabel && (
            <a
              href={activeItem.secondaryHref}
              className="min-h-[44px] px-4 rounded-full border border-stone-900/12 dark:border-white/15 bg-white/60 dark:bg-white/[0.05] hover:border-[#C85A32]/50 text-xs font-medium inline-flex items-center transition-colors"
            >
              {activeItem.secondaryLabel}
            </a>
          )}

          <a
            href={activeItem.href}
            className="min-h-[44px] px-5 rounded-full bg-[#1C1917] dark:bg-[#F5F2EB] text-[#F6F3EC] dark:text-[#0E1014] hover:opacity-90 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-md transition-all duration-300 hover:-translate-y-0.5"
          >
            <span>{activeItem.cta}</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>

          {/* Sleeping Cat Easter Egg */}
          <button
            type="button"
            onClick={handlePetCat}
            className="hidden lg:inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full text-[11px] font-mono text-stone-500 dark:text-stone-400 hover:text-[#C85A32] dark:hover:text-[#E8744A] transition-colors"
            title="悄悄摸摸派派..."
          >
            <span>🐱</span>
            <span>{petCount === 0 ? '派派打盹中' : `派派 (${petCount}/3)`}</span>
          </button>
        </div>
      </footer>

      {/* Subtle Easter Egg Toast */}
      {easterToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#1C1917]/90 dark:bg-[#F5F2EB]/92 text-[#F6F3EC] dark:text-[#0E1014] text-xs font-mono shadow-xl backdrop-blur-md">
          {easterToast}
        </div>
      )}
    </div>
  );
};
