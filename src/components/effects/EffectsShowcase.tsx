import React, { useState, useMemo } from 'react';
import {
  Dices,
  Maximize2,
  X,
  ExternalLink,
  Sparkles,
  Box,
  Loader2,
  MousePointerClick,
  Gamepad2,
  Component,
  Search,
} from 'lucide-react';

export interface EffectItem {
  title: string;
  path: string;
  image: string;
  category: string;
}

const POSTER_THEMES: Record<
  string,
  { bg: string; orb: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  '3D视觉': {
    bg: 'from-[#1e1b4b] via-[#312e81] to-[#0f172a]',
    orb: 'bg-cyan-400/30',
    Icon: Box,
  },
  '趣味动效': {
    bg: 'from-[#431407] via-[#9a3412] to-[#1c1917]',
    orb: 'bg-amber-400/35',
    Icon: Sparkles,
  },
  '加载动画': {
    bg: 'from-[#0c4a6e] via-[#1e3a8a] to-[#0f172a]',
    orb: 'bg-sky-400/35',
    Icon: Loader2,
  },
  'UI交互': {
    bg: 'from-[#064e3b] via-[#115e59] to-[#0f172a]',
    orb: 'bg-teal-300/30',
    Icon: MousePointerClick,
  },
  '互动游戏': {
    bg: 'from-[#4c0519] via-[#9f1239] to-[#1c1917]',
    orb: 'bg-rose-400/35',
    Icon: Gamepad2,
  },
  '实用组件': {
    bg: 'from-[#2e1065] via-[#581c87] to-[#18181b]',
    orb: 'bg-fuchsia-400/30',
    Icon: Component,
  },
};

const SpecimenCard: React.FC<{
  item: EffectItem;
  index: number;
  onOpen: (item: EffectItem) => void;
}> = ({ item, index, onOpen }) => {
  const [hovered, setHovered] = useState(false);
  const theme = POSTER_THEMES[item.category] || POSTER_THEMES['趣味动效'];
  const CatIcon = theme.Icon;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => onOpen(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(item);
        }
      }}
      className="group cursor-pointer flex flex-col focus:outline-none"
    >
      {/* Rich Editorial Gradient Poster Cover (idle, zero lag) -> Live Iframe on Hover */}
      <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-stone-900/12 dark:border-white/12 shadow-[0_14px_34px_-16px_rgba(28,25,23,0.22)] dark:shadow-[0_14px_34px_-16px_rgba(0,0,0,0.65)] transition-all duration-500 group-hover:border-[#E8744A]/60 group-hover:-translate-y-1">
        <div
          className={`absolute inset-0 bg-gradient-to-br ${theme.bg} transition-opacity duration-500 ${
            hovered ? 'opacity-20' : 'opacity-100'
          }`}
        >
          <div className={`absolute -right-8 -bottom-10 w-40 h-40 rounded-full blur-2xl ${theme.orb}`} />
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.45) 0.75px, transparent 0.75px)',
              backgroundSize: '18px 18px',
            }}
          />
          <div className="relative z-10 w-full h-full p-5 flex flex-col justify-between text-[#FAF8F3]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-70 tabular-nums">
                №{String(index + 1).padStart(2, '0')} · {item.category}
              </span>
              <span className="w-8 h-8 rounded-full bg-white/12 backdrop-blur-md grid place-items-center border border-white/15">
                <CatIcon className="w-3.5 h-3.5 text-white/90" />
              </span>
            </div>
            <div className="space-y-1">
              <div className="font-serif text-lg sm:text-xl font-semibold leading-snug line-clamp-2 drop-shadow-sm">
                {item.title}
              </div>
              <div className="font-mono text-[10.5px] text-white/65">
                悬停唤醒实时演示 · 点击全屏体验
              </div>
            </div>
          </div>
        </div>

        {/* Lazy-mounted Live Iframe ONLY on Hover (Zero page lag even with all 90 cards displayed!) */}
        {hovered && (
          <iframe
            src={item.path}
            title={item.title}
            scrolling="no"
            className="relative z-20 w-[200%] h-[200%] scale-50 origin-top-left border-0 bg-[#0E1014] pointer-events-none"
          />
        )}

        <span className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-black/55 text-white backdrop-blur-md grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="w-3.5 h-3.5" />
        </span>
      </div>

      {/* Minimal One-Line Caption Below */}
      <div className="pt-2.5 px-1 flex items-center justify-between gap-3">
        <h2 className="font-serif text-sm sm:text-[15px] font-medium text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] transition-colors truncate">
          {item.title}
        </h2>
        <span className="font-mono text-[10.5px] text-stone-400 dark:text-stone-500 shrink-0">
          {item.category}
        </span>
      </div>
    </div>
  );
};

interface EffectsShowcaseProps {
  effects: EffectItem[];
}

export const EffectsShowcase: React.FC<EffectsShowcaseProps> = ({ effects }) => {
  const [activeCategory, setActiveCategory] = useState<string>('全部');
  const [query, setQuery] = useState<string>('');
  const [activeEffect, setActiveEffect] = useState<EffectItem | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    effects.forEach((e) => {
      const c = e.category || '趣味动效';
      counts.set(c, (counts.get(c) || 0) + 1);
    });
    return [
      { name: '全部', count: effects.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [effects]);

  const displayed = useMemo(() => {
    const q = query.trim().toLowerCase();
    return effects.filter((e) => {
      if (activeCategory !== '全部' && e.category !== activeCategory) return false;
      if (q && !`${e.title} ${e.category} ${e.path}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [effects, activeCategory, query]);

  const openRandomEffect = () => {
    if (!displayed.length) return;
    const pick = displayed[Math.floor(Math.random() * displayed.length)];
    setActiveEffect(pick);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-4 sm:pt-8 pb-24 space-y-8">
      {/* Header: Local Native Effects First + Subtle Compact AI Wiki Pill */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C85A32] dark:text-[#E8744A] inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" />
            <span>Native Motion Lab · {effects.length} Verified Specimens</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
            动效标本陈列室
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            完整陈列本机全部 {effects.length} 件可用原生动效（零 404）；静止时呈现轻量渐变海报防卡顿，悬停即刻运行、点击全屏把玩。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜本机动效（如 3D、时钟、猫）..."
              className="w-full min-h-[38px] pl-9 pr-3 rounded-full bg-white/80 dark:bg-white/[0.04] border border-stone-900/12 dark:border-white/15 text-xs focus:outline-none focus:border-[#C85A32]"
            />
          </div>

          <button
            type="button"
            onClick={openRandomEffect}
            className="min-h-[38px] px-4 rounded-full bg-[#1C1917] dark:bg-[#F5F2EB] text-[#F6F3EC] dark:text-[#0E1014] text-xs font-medium inline-flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity"
            title="从当前列表中随机抽一件直接全屏试玩"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>随机试玩一件</span>
          </button>

          <a
            href="https://aiwiki.ldddd.eu.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] px-3.5 rounded-full border border-stone-900/12 dark:border-white/15 text-xs font-mono text-stone-600 dark:text-stone-300 hover:border-[#C85A32] hover:text-[#C85A32] dark:hover:text-[#E8744A] inline-flex items-center gap-1.5 transition-colors"
            title="前往姊妹站 AI Wiki 视觉与动效术语词典"
          >
            <span>AI Wiki 术语库</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Category Filter Tabs with Exact Counts */}
      <div className="flex items-center justify-between gap-4 border-b border-stone-900/10 dark:border-white/10">
        <div className="flex items-center gap-5 overflow-x-auto pb-2.5 scrollbar-none">
          {categories.map((cat) => {
            const active = cat.name === activeCategory;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setActiveCategory(cat.name)}
                className={`relative pb-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                  active
                    ? 'text-[#1C1917] dark:text-[#F5F2EB]'
                    : 'text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300'
                }`}
              >
                <span>{cat.name}</span>
                <span className="font-mono text-[10.5px] opacity-65 tabular-nums">{cat.count}</span>
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C85A32] dark:bg-[#E8744A]" />
                )}
              </button>
            );
          })}
        </div>

        <span className="hidden md:inline font-mono text-[11px] text-stone-400 shrink-0 pb-2 tabular-nums">
          当前展示 {displayed.length} / {effects.length} 件本机动效
        </span>
      </div>

      {/* Full Complete Grid (All Native Effects Visible Directly!) */}
      {displayed.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <p className="text-sm text-stone-500">未找到匹配的本机动效</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveCategory('全部');
            }}
            className="text-xs font-mono text-[#C85A32] hover:underline"
          >
            恢复显示全部 {effects.length} 件动效
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-8">
          {displayed.map((item, idx) => (
            <SpecimenCard key={item.path} item={item} index={idx} onOpen={setActiveEffect} />
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {activeEffect && (
        <div className="fixed inset-0 z-[180] bg-[#0A0B0E]/95 backdrop-blur-2xl flex flex-col">
          <div className="px-5 sm:px-8 py-4 flex items-center justify-between border-b border-white/10 text-[#F5F2EB]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-mono text-[11px] text-[#E8744A]">{activeEffect.category}</span>
              <span className="opacity-30">/</span>
              <h2 className="font-serif text-base sm:text-lg font-medium truncate">{activeEffect.title}</h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={activeEffect.path}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-mono inline-flex items-center gap-1.5 transition-colors"
              >
                <span>独立窗口</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setActiveEffect(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center transition-colors"
                aria-label="关闭全屏预览"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 w-full relative">
            <iframe src={activeEffect.path} title={activeEffect.title} className="w-full h-full border-0 bg-[#0A0B0E]" />
          </div>
        </div>
      )}
    </div>
  );
};
