import React, { useState, useMemo, useCallback } from 'react';
import {
  Shuffle,
  Maximize2,
  X,
  ExternalLink,
  Sparkles,
  Box,
  Loader2,
  MousePointerClick,
  Gamepad2,
  Component,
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
      <div className="relative aspect-[16/11] w-full rounded-2xl overflow-hidden border border-stone-900/12 dark:border-white/12 shadow-[0_14px_34px_-16px_rgba(28,25,23,0.22)] dark:shadow-[0_14px_34px_-16px_rgba(0,0,0,0.65)] transition-all duration-500 group-hover:border-[#E8744A]/60 group-hover:-translate-y-1">
        {/* Stylish Gradient Poster Backdrop (Always beautiful when idle) */}
        <div
          className={`absolute inset-0 bg-gradient-to-br ${theme.bg} transition-opacity duration-500 ${
            hovered ? 'opacity-20' : 'opacity-100'
          }`}
        >
          {/* Ambient Glow Orb */}
          <div className={`absolute -right-8 -bottom-10 w-40 h-40 rounded-full blur-2xl ${theme.orb}`} />
          {/* Fine Architectural Dot Grid */}
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.45) 0.75px, transparent 0.75px)',
              backgroundSize: '18px 18px',
            }}
          />
          <div className="relative z-10 w-full h-full p-5 flex flex-col justify-between text-[#FAF8F3]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-70">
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

        {/* Lazy-mounted Live Iframe ONLY on Hover (Zero page lag!) */}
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
      <div className="pt-3 px-1 flex items-center justify-between gap-3">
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
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [showAll, setShowAll] = useState<boolean>(false);
  const [activeEffect, setActiveEffect] = useState<EffectItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['全部']);
    effects.forEach((e) => {
      if (e.category) set.add(e.category);
    });
    return Array.from(set);
  }, [effects]);

  const pool = useMemo(() => {
    if (activeCategory === '全部') return effects;
    return effects.filter((e) => e.category === activeCategory);
  }, [effects, activeCategory]);

  const displayed = useMemo(() => {
    if (showAll) return pool;
    const arr = [...pool];
    let s = (shuffleSeed + 1) * 9301 + 49297;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    if (shuffleSeed > 0) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }
    return arr.slice(0, 9);
  }, [pool, shuffleSeed, showAll]);

  const handleShuffle = useCallback(() => {
    setShowAll(false);
    setShuffleSeed((s) => s + 1);
  }, []);

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-4 sm:pt-8 pb-20 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C85A32] dark:text-[#E8744A] inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" />
            <span>Cabinet of Curiosities · {effects.length} Verified Specimens</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
            动效标本陈列室
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            已校验 {effects.length} 件可用原生动效（零 404）；静止时呈现渐变海报防卡顿，悬停即活、点击全屏把玩。
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleShuffle}
            className="min-h-[42px] px-5 rounded-full bg-[#1C1917] dark:bg-[#F5F2EB] text-[#F6F3EC] dark:text-[#0E1014] text-xs font-semibold inline-flex items-center gap-2 shadow-md hover:opacity-90 active:scale-95 transition-all"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>换一批展品</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="min-h-[42px] px-4 rounded-full border border-stone-900/12 dark:border-white/15 text-xs font-mono text-stone-600 dark:text-stone-300 hover:border-[#C85A32]/50 transition-colors"
          >
            {showAll ? '收起为 9 件策展' : `展开全部 (${pool.length})`}
          </button>
        </div>
      </div>

      {/* Editorial Bridge Banner to AI Wiki (690+ Motion & Visual Vocabulary) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#F3F1EC] via-[#FAF8F3] to-[#EFECE4] dark:from-[#151821] dark:via-[#11131A] dark:to-[#1B1615] border border-stone-900/12 dark:border-white/12 p-5 sm:p-7 shadow-[0_18px_42px_-18px_rgba(28,25,23,0.16)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5 min-w-0">
          {/* Crisp Line-Art Mini Stage Illustration */}
          <div className="hidden sm:grid shrink-0 w-20 h-20 rounded-2xl bg-[#0C1428] border border-white/15 place-items-center relative overflow-hidden shadow-inner">
            <svg viewBox="0 0 80 80" className="w-full h-full" fill="none">
              <path d="M0 20H80M0 40H80M0 60H80M20 0V80M40 0V80M60 0V80" stroke="#94A3B8" strokeOpacity="0.14" />
              <circle cx="44" cy="36" r="18" fill="#F07152" fillOpacity="0.28" />
              <rect x="18" y="22" width="44" height="34" rx="7" stroke="#F07152" strokeWidth="1.5" />
              <circle cx="44" cy="36" r="3" fill="#FFFFFF" />
              <text x="14" y="15" fill="#5EEAD4" fontFamily="ui-monospace, monospace" fontSize="8" fontWeight="700">#690</text>
            </svg>
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#C84628] dark:text-[#F07152] font-semibold">
              <span>✦ Sister Archive · 已全量并入 AI Wiki 视觉与动效术语图鉴</span>
            </div>
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#17171A] dark:text-[#EFEDE8]">
              想要用编号直呼动效、一键复制 AI 提示词？前往 AI Wiki（690+ 标本全集）
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed max-w-2xl">
              本页全部 92 件原生实战特效已与 598 条网页微交互、电影运镜、摄影布光术语合编入 <code className="font-mono text-[11.5px] px-1.5 py-0.5 rounded bg-stone-900/5 dark:bg-white/10">aiwiki.ldddd.eu.org</code>，支持 2077tech 编辑风 60fps 舞台检视与 AI Prompt 直出。
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="https://aiwiki.ldddd.eu.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-4 rounded-full bg-[#C84628] hover:bg-[#b03b20] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <span>打开 AI Wiki 图鉴 (690+)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="https://github.com/ClawRere/aiwiki"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3.5 rounded-full border border-stone-900/15 dark:border-white/15 text-xs font-mono text-stone-700 dark:text-stone-300 hover:border-[#C84628] inline-flex items-center gap-1.5 transition-colors"
          >
            <span>GitHub</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-5 overflow-x-auto pb-2 border-b border-stone-900/10 dark:border-white/10 scrollbar-none">
        {categories.map((cat) => {
          const active = cat === activeCategory;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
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

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-9">
        {displayed.map((item, idx) => (
          <SpecimenCard key={`${item.path}-${shuffleSeed}-${idx}`} item={item} index={idx} onOpen={setActiveEffect} />
        ))}
      </div>

      {/* Fullscreen Lightbox */}
      {activeEffect && (
        <div className="fixed inset-0 z-[140] bg-[#0A0B0E]/95 backdrop-blur-2xl flex flex-col">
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
