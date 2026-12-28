import React, { useState, useMemo } from 'react';
import Fuse from 'fuse.js';
import { ArrowUpRight, Archive, ChevronDown, Search, Sparkles } from 'lucide-react';

export interface ZinePostItem {
  id: string;
  title: string;
  description: string;
  category: string;
  dateStr: string;
  tags: string[];
  curated: boolean;
}

interface ZineArchiveProps {
  posts: ZinePostItem[];
}

export const ZineArchive: React.FC<ZineArchiveProps> = ({ posts }) => {
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [query, setQuery] = useState('');

  const curatedPosts = useMemo(() => posts.filter((p) => p.curated), [posts]);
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
    <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-6 sm:pt-12 pb-24 space-y-16">
      {/* Editorial Zine Masthead */}
      <header className="space-y-4 pb-10 border-b border-stone-900/12 dark:border-white/10">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C85A32] dark:text-[#E8744A] inline-flex items-center gap-1.5">
          <Sparkles className="w-3 h-3" />
          <span>Editorial Zine · Issue №04</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.15]">
          人机边界与思考季刊
        </h1>
        <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">
          严选 {curatedPosts.length} 篇关于 AI 产品方法论、Agent 架构与思维模型的慢读手稿；其余 {archivePosts.length} 篇早期技术备忘与随笔静置在文末地下档案柜中。
        </p>
      </header>

      {/* Curated Editorial Index (High Whitespace, Zero Redundant Cover Clutter) */}
      <section className="divide-y divide-stone-900/10 dark:divide-white/10">
        {curatedPosts.map((post, idx) => (
          <a
            key={post.id}
            href={`/posts/${post.id}`}
            className="group py-7 sm:py-8 flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 sm:gap-8 transition-colors"
          >
            <div className="flex items-baseline gap-4 sm:gap-6 min-w-0">
              <span className="font-mono text-xs text-stone-400 dark:text-stone-500 shrink-0 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="space-y-1.5 min-w-0">
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917] dark:text-[#F5F2EB] group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] transition-colors leading-snug">
                  {post.title}
                </h2>
                {post.description && (
                  <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 line-clamp-1 leading-relaxed">
                    {post.description}
                  </p>
                )}
              </div>
            </div>

            <div className="pl-8 sm:pl-0 flex items-center gap-3 shrink-0 font-mono text-[11px] text-stone-400 dark:text-stone-500">
              <span>{post.category}</span>
              <span>·</span>
              <span className="tabular-nums">{post.dateStr}</span>
              <ArrowUpRight className="w-4 h-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-[#C85A32] dark:text-[#E8744A] transition-all" />
            </div>
          </a>
        ))}
      </section>

      {/* Underground Raw Archive Drawer (80+ Early Notes Preserved Without Cluttering Main Stage) */}
      <section className="pt-6">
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
