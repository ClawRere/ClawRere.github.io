import React, { useState, useMemo, useCallback } from 'react';
import { Shuffle, Maximize2, X, ExternalLink, Sparkles } from 'lucide-react';
import effectsData from '@/data/effects.json';

interface EffectItem {
  title: string;
  path: string;
  image: string;
  category: string;
}

const SpecimenCard: React.FC<{
  item: EffectItem;
  index: number;
  onOpen: (item: EffectItem) => void;
}> = ({ item, index, onOpen }) => {
  const [hovered, setHovered] = useState(false);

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
      {/* Clean Borderless Stage: Live Demo on Hover, No Heavy Colored Doors */}
      <div className="relative aspect-[16/11] w-full rounded-2xl overflow-hidden bg-stone-900/[0.04] dark:bg-white/[0.03] border border-stone-900/10 dark:border-white/10 transition-all duration-500 group-hover:border-[#C85A32]/45 group-hover:shadow-[0_20px_44px_-18px_rgba(28,25,23,0.22)] dark:group-hover:shadow-[0_20px_44px_-18px_rgba(0,0,0,0.65)]">
        {hovered ? (
          <iframe
            src={item.path}
            title={item.title}
            scrolling="no"
            className="w-[200%] h-[200%] scale-50 origin-top-left border-0 bg-[#0E1014] pointer-events-none"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center transition-opacity duration-300">
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-stone-400 dark:text-stone-500 mb-2">
              SPECIMEN №{String(index + 1).padStart(2, '0')}
            </span>
            <span className="font-serif text-lg font-medium text-stone-700 dark:text-stone-200 line-clamp-1">
              {item.title}
            </span>
            <span className="mt-2 text-[11px] font-mono text-[#C85A32] dark:text-[#E8744A] opacity-75">
              悬停激活实时演示
            </span>
          </div>
        )}

        <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/45 text-white backdrop-blur-md grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="w-3.5 h-3.5" />
        </span>
      </div>

      {/* Minimal One-Line Caption Only (Zero Code Clutter) */}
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

export const EffectsShowcase: React.FC = () => {
  const allEffects = effectsData as EffectItem[];
  const [activeCategory, setActiveCategory] = useState<string>('全部');
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [showAll, setShowAll] = useState<boolean>(false);
  const [activeEffect, setActiveEffect] = useState<EffectItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['全部']);
    allEffects.forEach((e) => {
      if (e.category) set.add(e.category);
    });
    return Array.from(set);
  }, [allEffects]);

  const pool = useMemo(() => {
    if (activeCategory === '全部') return allEffects;
    return allEffects.filter((e) => e.category === activeCategory);
  }, [allEffects, activeCategory]);

  const displayed = useMemo(() => {
    if (showAll) return pool;
    // Deterministic Fisher-Yates shuffle based on shuffleSeed to curate 9 specimens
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
            <span>Cabinet of Curiosities · {allEffects.length} Specimens</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
            动效标本陈列室
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            每次只策展 9 件无边框原生动效标本，悬停即活、点击全屏把玩；按洗牌键换一批展出。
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

      {/* Minimal Category Text Tabs */}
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

      {/* Breathable 3-Column Specimen Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-9">
        {displayed.map((item, idx) => (
          <SpecimenCard key={`${item.path}-${shuffleSeed}-${idx}`} item={item} index={idx} onOpen={setActiveEffect} />
        ))}
      </div>

      {/* Fullscreen Immersive Specimen Lightbox */}
      {activeEffect && (
        <div className="fixed inset-0 z-[130] bg-[#0A0B0E]/95 backdrop-blur-2xl flex flex-col">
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
