import React, { useState, useMemo } from 'react';
import Fuse from 'fuse.js';
import { ArrowUpRight, Search, Sparkles } from 'lucide-react';
import linksData from '@/data/links.json';

interface LinkItem {
  name: string;
  link: string;
  avatar?: string;
  descr?: string;
}

interface CategoryGroup {
  name: string;
  desc?: string;
  links: LinkItem[];
}

export const LinksExplorer: React.FC = () => {
  const groups = linksData as CategoryGroup[];
  const [activeGroup, setActiveGroup] = useState<string>('全部');
  const [query, setQuery] = useState<string>('');
  const [hoveredItem, setHoveredItem] = useState<(LinkItem & { groupName: string }) | null>(null);

  const flatItems = useMemo(() => {
    const out: (LinkItem & { groupName: string })[] = [];
    groups.forEach((g) => {
      (g.links || []).forEach((item) => {
        out.push({ ...item, groupName: g.name });
      });
    });
    return out;
  }, [groups]);

  const fuse = useMemo(
    () =>
      new Fuse(flatItems, {
        keys: ['name', 'descr', 'groupName', 'link'],
        threshold: 0.36,
        ignoreLocation: true,
      }),
    [flatItems]
  );

  const visibleItems = useMemo(() => {
    const q = query.trim();
    const base = q ? fuse.search(q).map((r) => r.item) : flatItems;
    if (activeGroup === '全部') return base;
    return base.filter((i) => i.groupName === activeGroup);
  }, [query, activeGroup, flatItems, fuse]);

  const getHost = (url: string) => {
    try {
      if (url.startsWith('http')) return new URL(url).hostname.replace(/^www\./, '');
    } catch {}
    return url;
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-6 sm:pt-12 pb-36 space-y-12">
      {/* Masthead */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-stone-900/12 dark:border-white/10">
        <div className="space-y-2.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C85A32] dark:text-[#E8744A] inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" />
            <span>Typographic Credits · {flatItems.length} Constellations</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight">
            灵感星图与友链致谢
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            如独立画册扉页般排布同行者与常用站点，滑过任意名字即见注脚。
          </p>
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="检索站点或关键词..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/75 dark:bg-white/[0.04] border border-stone-900/10 dark:border-white/10 text-xs focus:outline-none focus:border-[#C85A32]"
          />
        </div>
      </header>

      {/* Single-Row Clean Category Tabs */}
      <div className="flex items-center gap-5 overflow-x-auto pb-2 border-b border-stone-900/10 dark:border-white/10 scrollbar-none">
        {['全部', ...groups.map((g) => g.name)].map((name) => {
          const active = name === activeGroup;
          return (
            <button
              key={name}
              type="button"
              onClick={() => setActiveGroup(name)}
              className={`relative pb-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'text-[#1C1917] dark:text-[#F5F2EB]'
                  : 'text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-300'
              }`}
            >
              {name}
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C85A32] dark:bg-[#E8744A]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Typographic Credits Constellation */}
      {visibleItems.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <p className="text-sm text-stone-500">未找到匹配的站点</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveGroup('全部');
            }}
            className="text-xs font-mono text-[#C85A32] hover:underline"
          >
            恢复全部星图
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-5 leading-none">
          {visibleItems.map((item, idx) => {
            const isHovered = hoveredItem?.name === item.name && hoveredItem?.link === item.link;
            const dimmed = hoveredItem !== null && !isHovered;
            return (
              <a
                key={`${item.groupName}-${item.name}-${idx}`}
                href={item.link}
                target={item.link.startsWith('http') ? '_blank' : undefined}
                rel={item.link.startsWith('http') ? 'noopener noreferrer' : undefined}
                onMouseEnter={() => setHoveredItem(item)}
                onMouseLeave={() => setHoveredItem(null)}
                onFocus={() => setHoveredItem(item)}
                onBlur={() => setHoveredItem(null)}
                className={`group inline-flex items-baseline gap-1.5 py-1 transition-all duration-300 ${
                  dimmed ? 'opacity-25' : 'opacity-100'
                }`}
              >
                <span className="font-serif text-lg sm:text-2xl font-medium text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] transition-colors">
                  {item.name}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-[#C85A32] dark:text-[#E8744A] transition-all" />
              </a>
            );
          })}
        </div>
      )}

      {/* Subtle Floating Bottom Peek Caption Bar */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] sm:max-w-xl px-5 py-3 rounded-full bg-[#1C1917]/92 dark:bg-[#F5F2EB]/94 text-[#F6F3EC] dark:text-[#0E1014] backdrop-blur-xl shadow-2xl transition-all duration-300 pointer-events-none ${
          hoveredItem ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        {hoveredItem && (
          <div className="flex items-center gap-3 text-xs whitespace-nowrap overflow-hidden">
            <span className="font-mono text-[#E8744A] dark:text-[#C85A32] font-semibold shrink-0">
              {hoveredItem.groupName}
            </span>
            <span className="opacity-35">·</span>
            <span className="truncate font-medium">
              {hoveredItem.descr || getHost(hoveredItem.link)}
            </span>
            <span className="opacity-45 font-mono text-[10.5px] hidden sm:inline shrink-0">
              {getHost(hoveredItem.link)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
