import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Play,
  Maximize2,
  Minimize2,
  ExternalLink,
  Sparkles,
  User,
  Bot,
  Flame,
  Layers,
} from 'lucide-react';
import { GithubIcon } from '@/components/ui/Icons';

interface ProjectCaseInteractiveProps {
  slug: string;
  title: string;
  description: string;
  category: string;
  dateStr: string;
  cover?: string | null;
  demoUrl?: string | null;
  githubUrl?: string | null;
  resumeUrl?: string | null;
  tags: string[];
  coCreation: {
    humanShare: number;
    aiShare: number;
    models: string[];
    humanRole: string;
    aiRole: string;
  };
  headings: { id: string; text: string }[];
  children: React.ReactNode;
}

export const ProjectCaseInteractive: React.FC<ProjectCaseInteractiveProps> = ({
  slug,
  title,
  description,
  category,
  dateStr,
  cover,
  demoUrl,
  githubUrl,
  resumeUrl,
  tags,
  coCreation,
  headings,
  children,
}) => {
  const isSelfSiteLoop = Boolean(
    demoUrl && /^https?:\/\/(www\.)?clawrere\.github\.io(\/(posts|portfolio)?\/?)?$/i.test(demoUrl.trim())
  );
  const canEmbedDemo = Boolean(
    demoUrl && !isSelfSiteLoop && !demoUrl.includes('mp.weixin.qq.com') && !demoUrl.includes('show.zjer.cn')
  );
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [sandboxFull, setSandboxFull] = useState(false);
  const [sparks, setSparks] = useState(18);
  const [hasSparked, setHasSparked] = useState(false);
  const [heroTilt, setHeroTilt] = useState({ x: 0, y: 0 });
  const [spotPos, setSpotPos] = useState({ x: -200, y: -200 });
  const bentoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const key = `proj_sparks_${slug}`;
      const saved = localStorage.getItem(key);
      const base = 16 + ((slug.length * 7) % 29);
      if (saved) {
        setSparks(Number(saved));
        setHasSparked(true);
      } else {
        setSparks(base);
      }
    } catch {}
  }, [slug]);

  const handleSpark = (e: React.MouseEvent) => {
    const next = sparks + 1;
    setSparks(next);
    setHasSparked(true);
    try {
      localStorage.setItem(`proj_sparks_${slug}`, String(next));
    } catch {}
    confetti({
      particleCount: 45,
      spread: 64,
      origin: {
        x: e.clientX / (window.innerWidth || 1280),
        y: e.clientY / (window.innerHeight || 800),
      },
      colors: ['#E8744A', '#FBBF24', '#2DD4BF', '#FAF7F2'],
      scalar: 0.82,
    });
  };

  // SVG Donut Geometry for Co-Creation Ratio
  const radius = 34;
  const circ = 2 * Math.PI * radius;
  const humanStroke = (coCreation.humanShare / 100) * circ;

  return (
    <div className="space-y-12">
      {/* 1. 3D Tilt Interactive Hero Card */}
      <div
        onMouseMove={(e) => {
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          const r = e.currentTarget.getBoundingClientRect();
          const dx = (e.clientX - r.left) / r.width - 0.5;
          const dy = (e.clientY - r.top) / r.height - 0.5;
          setHeroTilt({ x: -dy * 6, y: dx * 6 });
        }}
        onMouseLeave={() => setHeroTilt({ x: 0, y: 0 })}
        style={{
          transform: `perspective(1100px) rotateX(${heroTilt.x.toFixed(2)}deg) rotateY(${heroTilt.y.toFixed(2)}deg)`,
          transition: 'transform 0.22s ease-out',
        }}
        className="relative rounded-3xl overflow-hidden border border-stone-900/12 dark:border-white/12 bg-gradient-to-br from-white/90 via-[#FAF6EE]/85 to-amber-50/40 dark:from-[#171A23]/90 dark:via-[#12141B]/90 dark:to-[#1B1725]/75 backdrop-blur-xl p-6 sm:p-10 shadow-[0_24px_60px_-20px_rgba(28,25,23,0.18)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)]"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#C85A32]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-teal-400/12 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
              <span className="px-3 py-1 rounded-full bg-[#C85A32]/12 text-[#C85A32] dark:text-[#E8744A] font-semibold uppercase tracking-wider">
                {category}
              </span>
              <span className="text-stone-400 tabular-nums">{dateStr}</span>
              {canEmbedDemo && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[11px]">
                  ● 可操作原型
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#1C1917] dark:text-[#F5F2EB] leading-[1.2] tracking-tight">
              {title}
            </h1>

            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
              {description}
            </p>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-lg bg-stone-900/[0.04] dark:bg-white/[0.06] border border-stone-900/8 dark:border-white/8 font-mono text-[11px] text-stone-600 dark:text-stone-300"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            {/* Interactive Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {canEmbedDemo && (
                <button
                  type="button"
                  onClick={() => setSandboxOpen((v) => !v)}
                  className="min-h-[42px] px-5 rounded-full bg-gradient-to-r from-[#C85A32] to-amber-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-lg hover:opacity-95 transition-all hover:-translate-y-0.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{sandboxOpen ? '收起页内交互沙盒' : '在页内直接交互体验'}</span>
                </button>
              )}
              {demoUrl && (
                <a
                  href={demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-5 rounded-full bg-[#1C1917] dark:bg-[#F5F2EB] text-[#F6F3EC] dark:text-[#0E1014] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                >
                  <span>独立窗口打开</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 rounded-full border border-stone-900/15 dark:border-white/15 text-xs sm:text-sm font-medium hover:border-[#C85A32] inline-flex items-center gap-2 transition-colors"
                >
                  <GithubIcon className="w-4 h-4" />
                  <span>源码</span>
                </a>
              )}
              {resumeUrl && (
                <a
                  href={resumeUrl}
                  className="min-h-[42px] px-4 rounded-full border border-stone-900/15 dark:border-white/15 text-xs sm:text-sm font-mono text-stone-600 dark:text-stone-300 hover:border-[#C85A32] hover:text-[#C85A32] dark:hover:text-[#E8744A] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>可核查简历档案</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Right Cover Visual Stage */}
          {cover && (
            <div className="lg:col-span-5">
              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-stone-900/12 dark:border-white/15 shadow-2xl bg-stone-950 group">
                <img
                  src={cover}
                  alt={title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                {canEmbedDemo && !sandboxOpen && (
                  <button
                    type="button"
                    onClick={() => setSandboxOpen(true)}
                    className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  >
                    <span className="px-4 py-2 rounded-full bg-white/95 text-stone-900 text-xs font-semibold shadow-xl inline-flex items-center gap-1.5">
                      <Play className="w-3.5 h-3.5 fill-current text-[#C85A32]" />
                      <span>启动实时沙盒</span>
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Inline Interactive Prototype Sandbox Drawer (macOS Window Chrome) */}
      {canEmbedDemo && sandboxOpen && demoUrl && (
        <div
          className={`${
            sandboxFull ? 'fixed inset-3 z-[150]' : 'relative w-full h-[74vh] min-h-[500px]'
          } rounded-2xl overflow-hidden border border-stone-900/15 dark:border-white/15 bg-[#111318] shadow-[0_28px_70px_rgba(0,0,0,0.45)] flex flex-col`}
        >
          <div className="px-4 py-2.5 bg-[#191C24] border-b border-white/10 flex items-center justify-between text-xs font-mono text-stone-300 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSandboxFull(false);
                  setSandboxOpen(false);
                }}
                className="w-3 h-3 rounded-full bg-rose-500 hover:opacity-80"
                title="关闭沙盒"
              />
              <button
                type="button"
                onClick={() => setSandboxFull((v) => !v)}
                className="w-3 h-3 rounded-full bg-emerald-500 hover:opacity-80"
                title="全屏切换"
              />
              <span className="ml-2 text-white/80 truncate max-w-[45vw]">{demoUrl}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSandboxFull((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center gap-1 text-[11px]"
              >
                {sandboxFull ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                <span>{sandboxFull ? '退出全屏' : '放大沙盒'}</span>
              </button>
              <a
                href={demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center gap-1 text-[11px]"
              >
                <span>新标签页</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
          <iframe src={demoUrl} title={`${title} 交互原型`} className="w-full flex-1 border-0 bg-white" />
        </div>
      )}

      {/* 3. Cursor-Spotlight Co-Creation Telemetry Bento */}
      <div
        ref={bentoRef}
        onMouseMove={(e) => {
          if (!bentoRef.current) return;
          const r = bentoRef.current.getBoundingClientRect();
          setSpotPos({ x: e.clientX - r.left, y: e.clientY - r.top });
        }}
        className="relative rounded-3xl overflow-hidden border border-stone-900/10 dark:border-white/10 bg-white/80 dark:bg-[#151821]/85 backdrop-blur-xl p-6 sm:p-8 shadow-lg"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px transition-opacity duration-300"
          style={{
            background: `radial-gradient(420px circle at ${spotPos.x}px ${spotPos.y}px, rgba(232, 116, 74, 0.14), transparent 65%)`,
          }}
        />
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Visual Dual-Ring Gauge */}
          <div className="md:col-span-4 flex items-center gap-5 border-b md:border-b-0 md:border-r border-stone-900/10 dark:border-white/10 pb-5 md:pb-0 md:pr-5">
            <div className="relative w-20 h-20 shrink-0 grid place-items-center">
              <svg viewBox="0 0 84 84" className="w-20 h-20 -rotate-90">
                <circle cx="42" cy="42" r={radius} stroke="rgba(20,184,166,0.35)" strokeWidth="7" fill="none" />
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  stroke="#C85A32"
                  strokeWidth="7"
                  strokeDasharray={`${humanStroke} ${circ}`}
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
              <span className="absolute font-mono text-xs font-bold tabular-nums">
                {coCreation.humanShare}:{coCreation.aiShare}
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#C85A32] dark:text-[#E8744A] font-semibold">
                Human × AI Telemetry
              </div>
              <div className="text-xs text-stone-600 dark:text-stone-300">
                人类架构 <strong>{coCreation.humanShare}%</strong> · AI 协同 <strong>{coCreation.aiShare}%</strong>
              </div>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {coCreation.models.map((m) => (
                  <span
                    key={m}
                    className="px-2 py-0.5 rounded-md bg-stone-900/[0.05] dark:bg-white/[0.07] font-mono text-[10px] text-stone-500 dark:text-stone-300"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Human vs AI Role Cards */}
          <div className="md:col-span-4 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#C85A32] dark:text-[#E8744A] font-semibold">
              <User className="w-3.5 h-3.5" />
              <span>HUMAN ARCHITECT · 人类定义边界</span>
            </div>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
              {coCreation.humanRole}
            </p>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
              <Bot className="w-3.5 h-3.5" />
              <span>AI CO-CREATOR · 模型加速实现</span>
            </div>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
              {coCreation.aiRole}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Two-Column Layout: Sticky Architecture TOC + Rich Editorial Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {headings.length > 0 && (
          <aside className="hidden lg:block lg:col-span-3 sticky top-24 space-y-3 p-5 rounded-2xl bg-white/60 dark:bg-white/[0.02] border border-stone-900/8 dark:border-white/8">
            <div className="font-mono text-[10.5px] uppercase tracking-widest text-stone-400 inline-flex items-center gap-1.5">
              <Layers className="w-3 h-3 text-[#C85A32]" />
              <span>复盘脉络</span>
            </div>
            <nav className="space-y-2">
              {headings.map((h, i) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className="block text-xs text-stone-600 dark:text-stone-400 hover:text-[#C85A32] dark:hover:text-[#E8744A] transition-colors leading-snug"
                >
                  <span className="font-mono text-[10px] opacity-50 mr-1.5">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {h.text}
                </a>
              ))}
            </nav>
          </aside>
        )}

        <div
          className={`${
            headings.length > 0 ? 'lg:col-span-9' : 'lg:col-span-12 max-w-3xl mx-auto'
          } p-6 sm:p-10 rounded-3xl bg-white/75 dark:bg-[#141720]/75 border border-stone-900/8 dark:border-white/8 shadow-sm`}
        >
          {children}

          {/* Interactive Spark Reaction Footer */}
          <div className="mt-12 pt-8 border-t border-stone-900/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-stone-500 dark:text-stone-400">
              喜欢这件造物的产品拆解或交互原型？点亮一枚灵感火花 ✨
            </div>
            <button
              type="button"
              onClick={handleSpark}
              className={`min-h-[42px] px-5 rounded-full font-mono text-xs font-semibold inline-flex items-center gap-2 transition-all hover:scale-105 active:scale-95 ${
                hasSparked
                  ? 'bg-gradient-to-r from-[#C85A32] to-amber-500 text-white shadow-lg'
                  : 'border border-stone-900/15 dark:border-white/15 hover:border-[#C85A32] text-stone-700 dark:text-stone-200'
              }`}
            >
              <Flame className={`w-4 h-4 ${hasSparked ? 'fill-current' : 'text-[#C85A32]'}`} />
              <span>点亮造物火花 · {sparks}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
