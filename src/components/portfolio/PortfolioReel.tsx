import React, { useState, useRef, useMemo, useEffect } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

export interface ReelProjectItem {
  id: string;
  href: string;
  title: string;
  description: string;
  category: string;
  date: string;
  cover: string;
  humanShare: number;
  aiShare: number;
  demoUrl?: string | null;
  githubUrl?: string | null;
}

interface PortfolioReelProps {
  projects: ReelProjectItem[];
}

export const PortfolioReel: React.FC<PortfolioReelProps> = ({ projects }) => {
  const [activeCategory, setActiveCategory] = useState<string>('全部');
  const railRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['全部']);
    projects.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [projects]);

  const filtered = useMemo(() => {
    if (activeCategory === '全部') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [projects, activeCategory]);

  const scrollByAmount = (dir: number) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(560, el.clientWidth * 0.78), behavior: 'smooth' });
  };

  // Native non-passive wheel listener so vertical mouse wheel glides the film-reel horizontally!
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const el = railRef.current;
      if (!el || el.scrollWidth <= el.clientWidth) return;
      // Ignore if a modal (like Cmd+K) is open
      if (document.body.style.overflow === 'hidden') return;
      if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY * 1.25;
      }
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div className="w-full h-[100dvh] overflow-hidden flex flex-col justify-between pt-14 sm:pt-16 pb-20">
      {/* Compact Editorial Header + Single-Row Text Filter (Fits strictly in 1 viewport!) */}
      <div className="max-w-[1380px] w-full mx-auto px-5 sm:px-8 pt-2 sm:pt-3 space-y-3 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="flex items-baseline gap-3 flex-wrap">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
              造物与交互展线
            </h1>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#C85A32] dark:text-[#E8744A] inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>{filtered.length} Exhibits</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/effects"
              className="text-xs font-mono text-stone-500 dark:text-stone-400 hover:text-[#C85A32] dark:hover:text-[#E8744A] transition-colors inline-flex items-center gap-1"
            >
              <span>90 件动效标本展</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <div className="hidden sm:inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollByAmount(-1)}
                className="w-9 h-9 rounded-full border border-stone-900/12 dark:border-white/15 hover:bg-stone-900/5 dark:hover:bg-white/10 grid place-items-center transition-colors"
                aria-label="向左滑动展线"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount(1)}
                className="w-9 h-9 rounded-full border border-stone-900/12 dark:border-white/15 hover:bg-stone-900/5 dark:hover:bg-white/10 grid place-items-center transition-colors"
                aria-label="向右滑动展线"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Single-line horizontally scrollable clean text tabs */}
        <div className="flex items-center gap-5 overflow-x-auto pb-1.5 border-b border-stone-900/10 dark:border-white/10 scrollbar-none">
          {categories.map((cat) => {
            const active = cat === activeCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  if (railRef.current) railRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                }}
                className={`relative pb-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#1C1917] dark:text-[#F5F2EB]'
                    : 'text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300'
                }`}
              >
                {cat}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C85A32] dark:bg-[#E8744A]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Film-Reel Gallery (Vertically centered, guaranteed full card visibility in 1 screen) */}
      <div
        ref={railRef}
        className="w-full flex-1 min-h-0 overflow-x-auto overflow-y-hidden px-5 sm:px-8 lg:px-14 flex items-center gap-7 sm:gap-9 scrollbar-none"
      >
        {filtered.map((item, idx) => (
          <article
            key={item.id}
            className="shrink-0 w-[82vw] sm:w-[385px] lg:w-[420px] group flex flex-col"
          >
            {/* Clean 16:9 Frame */}
            <a
              href={item.href}
              className="block relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-stone-900/5 dark:bg-white/[0.04] border border-stone-900/10 dark:border-white/10 shadow-[0_18px_42px_-18px_rgba(28,25,23,0.18)] dark:shadow-[0_18px_42px_-18px_rgba(0,0,0,0.6)]"
            >
              <img
                src={item.cover}
                alt={item.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
              <span className="absolute top-3 left-3 font-mono text-[10.5px] tracking-widest text-white/90 bg-black/40 backdrop-blur-md px-2.5 py-0.5 rounded-full">
                {String(idx + 1).padStart(2, '0')} / {String(filtered.length).padStart(2, '0')}
              </span>
              {item.demoUrl && !item.demoUrl.includes('mp.weixin.qq.com') && (
                <span className="absolute top-3 right-3 font-mono text-[10px] tracking-wider text-emerald-200 bg-black/45 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                  ● LIVE DEMO
                </span>
              )}
            </a>

            {/* Generous Yet Compact Caption (Zero clipping!) */}
            <div className="pt-3.5 px-1 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-stone-500 dark:text-stone-400">
                <span>{item.category}</span>
                <span>
                  Human {item.humanShare}% · AI {item.aiShare}%
                </span>
              </div>
              <h2 className="font-serif text-lg sm:text-xl font-semibold leading-snug group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] transition-colors truncate">
                <a href={item.href}>{item.title}</a>
              </h2>
              <p className="text-xs sm:text-[13px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed min-h-[2.6em]">
                {item.description}
              </p>

              <div className="pt-1 flex items-center justify-between text-xs font-mono">
                <a
                  href={item.href}
                  className="inline-flex items-center gap-1 text-[#1C1917] dark:text-[#F5F2EB] hover:text-[#C85A32] dark:hover:text-[#E8744A] font-semibold transition-colors"
                >
                  <span>展开作品手记</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
                {item.demoUrl && (
                  <a
                    href={item.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-stone-500 dark:text-stone-400 hover:text-[#C85A32] transition-colors"
                  >
                    在线体验 ↗
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
