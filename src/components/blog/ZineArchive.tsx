import React, { useState, useMemo } from 'react';
import Fuse from 'fuse.js';
import { ArrowUpRight, Archive, ChevronDown, Search, Sparkles, Flame } from 'lucide-react';

export interface ZinePostItem {
  id: string;
  title: string;
  description: string;
  category: string;
  dateStr: string;
  tags: string[];
  cover: string;
  curated: boolean;
  flagship?: boolean;
}

interface ZineArchiveProps {
  posts: ZinePostItem[];
}

const FlagshipCard: React.FC<{ post: ZinePostItem; idx: number }> = ({ post, idx }) => {
  const [spot, setSpot] = useState({ x: -200, y: -200 });

  return (
    <a
      href={`/posts/${post.id}`}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setSpot({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      className="group relative flex flex-col rounded-3xl overflow-hidden bg-white/85 dark:bg-[#151822]/90 border border-stone-900/10 dark:border-white/10 hover:border-[#C85A32]/50 shadow-[0_18px_46px_-18px_rgba(28,25,23,0.16)] dark:shadow-[0_18px_46px_-18px_rgba(0,0,0,0.65)] transition-all duration-500 hover:-translate-y-1"
    >
      {/* Cursor-following Spotlight Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: `radial-gradient(380px circle at ${spot.x}px ${spot.y}px, rgba(232, 116, 74, 0.16), transparent 65%)`,
        }}
      />

      <div className="relative aspect-[16/9] w-full overflow-hidden bg-stone-900">
        <img
          src={post.cover}
          alt={post.title}
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/img/starry-sky.jpg';
          }}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-[#C85A32] text-white font-mono text-[10px] font-bold tracking-wider inline-flex items-center gap-1 shadow">
            <Flame className="w-3 h-3 fill-current" />
            <span>FLAGSHIP 0{idx + 1}</span>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-white/90 font-mono text-[10px] border border-white/15">
            {post.category}
          </span>
        </div>
        <span className="absolute bottom-3.5 right-3.5 font-mono text-[11px] text-white/80 tabular-nums">
          {post.dateStr}
        </span>
      </div>

      <div className="relative z-20 p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] transition-colors leading-snug">
            {post.title}
          </h2>
          <p className="text-xs sm:text-[13.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
            {post.description}
          </p>
        </div>

        <div className="pt-2 flex items-center justify-between gap-2 border-t border-stone-900/8 dark:border-white/8">
          <div className="flex flex-wrap gap-1.5">
            {post.tags.slice(0, 3).map((t) => (
              <span
                key={t}
                className="px-2 py-0.5 rounded-md bg-stone-900/[0.04] dark:bg-white/[0.06] font-mono text-[10px] text-stone-500 dark:text-stone-400"
              >
                #{t}
              </span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-xs text-[#C85A32] dark:text-[#E8744A] font-semibold shrink-0 group-hover:translate-x-0.5 transition-transform">
            <span>深读</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </a>
  );
};

export const ZineArchive: React.FC<ZineArchiveProps> = ({ posts }) => {
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [query, setQuery] = useState('');

  const flagshipPosts = useMemo(() => posts.filter((p) => p.flagship), [posts]);
  const regularCurated = useMemo(() => posts.filter((p) => p.curated && !p.flagship), [posts]);
  const archivePosts = useMemo(() => posts.filter((p) => !p.curated), [posts]);

  const fuse = useMemo(
    () =>
      new Fuse(archivePosts, {
        keys: ['title', 'description', 'category', 'tags'],
        threshold: 0.38,
        ignoreLocation: true,
      }),
    [archivePosts]
  );

  const filteredArchive = useMemo(() => {
    const q = query.trim();
    if (!q) return archivePosts;
    return fuse.search(q).map((r) => r.item);
  }, [query, archivePosts, fuse]);

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-28 space-y-14">
      {/* Editorial Zine Masthead */}
      <header className="space-y-3.5 pb-8 border-b border-stone-900/12 dark:border-white/10">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C85A32] dark:text-[#E8744A] inline-flex items-center gap-1.5 font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Editorial Zine · AI PM × FDE Special Issue</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.16]">
          人机边界与 FDE 实战季刊
        </h1>
        <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-3xl leading-relaxed">
          聚焦 <strong>AI 产品经理与 FDE（前线部署工程师）</strong> 的最后一公里闭环：从 Evals 评测基线、Context 状态机架构到 48h 规格驱动原型交付。
        </p>
      </header>

      {/* Flagship 2x2 Spotlight Bento Showcase */}
      {flagshipPosts.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#C85A32] dark:text-[#E8744A] font-semibold">
              ✦ 本期主打特辑 · AI PM × FDE Flagship ({flagshipPosts.length})
            </span>
            <span className="font-mono text-[11px] text-stone-400 hidden sm:inline">
              内含实战架构图解与评测清单
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {flagshipPosts.map((post, idx) => (
              <FlagshipCard key={post.id} post={post} idx={idx} />
            ))}
          </div>
        </section>
      )}

      {/* Curated Editorial Index with Visual Art Thumbnails */}
      <section className="space-y-3">
        <div className="font-mono text-xs uppercase tracking-[0.18em] text-stone-400 dark:text-stone-500 pb-2">
          精选方法论与工程手记 ({regularCurated.length})
        </div>
        <div className="divide-y divide-stone-900/10 dark:divide-white/10">
          {regularCurated.map((post, idx) => (
            <a
              key={post.id}
              href={`/posts/${post.id}`}
              className="group py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-8 transition-colors"
            >
              <div className="flex items-start gap-4 sm:gap-5 min-w-0 flex-1">
                <span className="font-mono text-xs text-stone-400 dark:text-stone-500 shrink-0 tabular-nums pt-1.5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 font-mono text-[11px] text-stone-400 dark:text-stone-500">
                    <span className="text-[#C85A32] dark:text-[#E8744A]">{post.category}</span>
                    <span>·</span>
                    <span className="tabular-nums">{post.dateStr}</span>
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] transition-colors leading-snug">
                    {post.title}
                  </h2>
                  {post.description && (
                    <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 line-clamp-2 leading-relaxed">
                      {post.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="relative shrink-0 w-full sm:w-44 h-32 sm:h-28 rounded-xl overflow-hidden bg-stone-900/5 dark:bg-white/[0.04] border border-stone-900/10 dark:border-white/10">
                <img
                  src={post.cover}
                  alt={post.title}
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/img/starry-sky.jpg';
                  }}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/45 text-white backdrop-blur-md grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Underground Raw Archive Drawer */}
      <section className="pt-4">
        <button
          type="button"
          onClick={() => setArchiveOpen((v) => !v)}
          className="w-full py-5 px-6 rounded-2xl border border-dashed border-stone-900/18 dark:border-white/15 bg-stone-900/[0.02] dark:bg-white/[0.02] hover:border-[#C85A32]/50 flex items-center justify-between gap-4 transition-colors text-left"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-9 h-9 rounded-xl bg-stone-900/[0.06] dark:bg-white/[0.08] grid place-items-center text-stone-600 dark:text-stone-300">
              <Archive className="w-4 h-4" />
            </span>
            <div>
              <div className="font-serif text-base font-semibold">
                地下旧时光档案柜 · Raw Notes ({archivePosts.length})
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                收纳 2019–2025 年间早期技术配置备忘、Hexo 折腾记录与生活随笔
              </div>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-stone-400 transition-transform duration-300 shrink-0 ${
              archiveOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {archiveOpen && (
          <div className="mt-6 space-y-5">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="在旧档案中模糊检索（如 Python / Hexo / Whisper / 经济）..."
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-stone-900/10 dark:border-white/10 text-sm focus:outline-none focus:border-[#C85A32]"
              />
            </div>

            {filteredArchive.length === 0 ? (
              <div className="py-10 text-center text-xs font-mono text-stone-400">
                没有找到匹配的档案条目
              </div>
            ) : (
              <div className="divide-y divide-stone-900/[0.07] dark:divide-white/[0.07]">
                {filteredArchive.map((post) => (
                  <a
                    key={post.id}
                    href={`/posts/${post.id}`}
                    className="group py-3.5 flex items-baseline justify-between gap-4 hover:text-[#C85A32] dark:hover:text-[#E8744A] transition-colors"
                  >
                    <span className="text-sm text-stone-700 dark:text-stone-300 group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] truncate">
                      {post.title}
                    </span>
                    <span className="font-mono text-[11px] text-stone-400 dark:text-stone-500 shrink-0 tabular-nums">
                      {post.dateStr}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
