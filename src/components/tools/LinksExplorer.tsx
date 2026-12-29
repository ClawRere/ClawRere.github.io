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

function getFaviconFallback(link: string): string {
  try {
    if (link.startsWith('http')) {
      const host = new URL(link).hostname;
      return `https://www.google.com/s2/favicons?domain=${host}&sz=128`;
    }
  } catch {}
  return '';
}

const LinkAvatar: React.FC<{ item: LinkItem }> = ({ item }) => {
  const [failed, setFailed] = useState(false);
  const validLocalOrRemote =
    item.avatar &&
    item.avatar !== '/img/friend_404.gif' &&
    (item.avatar.startsWith('http') || item.avatar.startsWith('/img/'));
  const src = validLocalOrRemote ? item.avatar : getFaviconFallback(item.link);

  if (!src || failed) {
    return (
      <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#C85A32]/20 to-amber-500/20 border border-[#C85A32]/20 grid place-items-center font-serif font-bold text-base text-[#C85A32] dark:text-[#E8744A] shrink-0">
        {item.name.slice(0, 1)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={item.name}
      loading="lazy"
      onError={() => setFailed(true)}
      className="w-11 h-11 rounded-xl object-cover bg-stone-900/5 dark:bg-white/10 border border-stone-900/10 dark:border-white/10 shrink-0"
    />
  );
};

export const LinksExplorer: React.FC = () => {
  const groups = linksData as CategoryGroup[];
  const [activeGroup, setActiveGroup] = useState<string>('全部');
  const [query, setQuery] = useState<string>('');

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

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-28 space-y-8">
      {/* Masthead */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-stone-900/12 dark:border-white/10">
        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C85A32] dark:text-[#E8744A] inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" />
            <span>Curated Directory · {flatItems.length} Links</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
            友链与精选灵感站
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            同行朋友与常用创意站点直观陈列，支持分类筛选与实时模糊搜索。
          </p>
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索站点名或简介..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/80 dark:bg-white/[0.04] border border-stone-900/10 dark:border-white/10 text-xs focus:outline-none focus:border-[#C85A32]"
          />
        </div>
      </header>

      {/* Single-Row Clean Category Tabs */}
      <div className="flex items-center gap-5 overflow-x-auto pb-2 border-b border-stone-900/10 dark:border-white/10 scrollbar-none">
        {['全部', ...groups.map((g) => g.name)].map((name) => {
          const active = name === activeGroup;
          const count = name === '全部' ? flatItems.length : groups.find((g) => g.name === name)?.links.length || 0;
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
              {name} <span className="font-mono text-[10px] opacity-60">{count}</span>
              {active && (
                <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C85A32] dark:bg-[#E8744A]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Visual Card Grid */}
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
            恢复全部站点
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map((item, idx) => (
            <a
              key={`${item.groupName}-${item.name}-${idx}`}
              href={item.link}
              target={item.link.startsWith('http') ? '_blank' : undefined}
              rel={item.link.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="group flex items-center gap-3.5 p-4 rounded-2xl bg-white/80 dark:bg-white/[0.03] hover:bg-white dark:hover:bg-white/[0.07] border border-stone-900/[0.09] dark:border-white/[0.09] hover:border-[#C85A32]/45 shadow-[0_6px_20px_-12px_rgba(28,25,23,0.12)] hover:-translate-y-0.5 transition-all duration-300"
            >
              <LinkAvatar item={item} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-[15px] font-semibold text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] truncate transition-colors">
                    {item.name}
                  </h2>
                  <ArrowUpRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#C85A32] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-1">
                  {item.descr || item.groupName}
                </p>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};
