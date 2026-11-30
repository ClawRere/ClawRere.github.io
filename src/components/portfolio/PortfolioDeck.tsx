import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  FileText,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  Printer,
  BookOpen,
  Presentation,
  User,
  Bot,
  Layers,
  Target,
  Zap,
  Award,
  Share2,
} from 'lucide-react';

export interface ProjectDeckProps {
  slug: string;
  title: string;
  description: string;
  category: string;
  date: string;
  cover: string;
  demoUrl?: string | null;
  githubUrl?: string | null;
  tags?: string[];
  coCreation: {
    humanShare: number;
    aiShare: number;
    models: string[];
    humanRole: string;
    aiRole: string;
  };
  rawBody: string;
  nextProject?: { id: string; title: string } | null;
  children?: React.ReactNode;
}

type DeckTheme = 'dark' | 'warm' | 'auto';

interface ParsedSection {
  heading: string;
  bullets: string[];
  paragraph: string;
}

function parseMarkdownSections(raw: string): ParsedSection[] {
  const chunks = raw.split(/^##\s+/m).filter((c) => c.trim().length > 0);
  return chunks.map((chunk) => {
    const lines = chunk.split('\n');
    const heading = (lines[0] || '').replace(/^\d+\.\s*/, '').trim();
    const bodyLines = lines.slice(1).map((l) => l.trim()).filter(Boolean);
    const bullets = bodyLines
      .filter((l) => l.startsWith('- ') || l.startsWith('* '))
      .map((l) => l.replace(/^[-*]\s+/, '').replace(/\*\*/g, '').trim());
    const paragraph = bodyLines
      .filter((l) => !l.startsWith('- ') && !l.startsWith('* '))
      .join(' ')
      .replace(/\*\*/g, '')
      .trim();
    return { heading, bullets, paragraph };
  });
}

export const PortfolioDeck: React.FC<ProjectDeckProps> = ({
  slug,
  title,
  description,
  category,
  date,
  cover,
  demoUrl,
  githubUrl,
  tags = [],
  coCreation,
  rawBody,
  nextProject,
  children,
}) => {
  const [viewMode, setViewMode] = useState<'ppt' | 'article'>('ppt');
  const [slideIdx, setSlideIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [deckTheme, setDeckTheme] = useState<DeckTheme>('dark');
  const [showEmbeddedDemo, setShowEmbeddedDemo] = useState(false);
  const [copiedPress, setCopiedPress] = useState(false);
  const [override, setOverride] = useState<{
    subtitle?: string;
    kpi1?: string;
    kpi2?: string;
    kpi3?: string;
    speakerNote?: string;
  }>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem('portfolio_ppt_overrides');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed[slug]) setOverride(parsed[slug]);
      }
    } catch {}
  }, [slug]);

  const sections = useMemo(() => parseMarkdownSections(rawBody), [rawBody]);
  const secProblem = sections[0];
  const secArch = sections[1];
  const secFlow = sections[2];
  const secResult = sections[3] || sections[sections.length - 1];

  const isEmbeddableDemo = !!demoUrl && !demoUrl.includes('mp.weixin.qq.com');

  const pressCopyText = useMemo(() => {
    const tagStr = tags.slice(0, 5).map((t) => `#${t}`).join(' ');
    return `【作品宣发｜${title}】\n\n💡 核心定位：${override.subtitle || description}\n\n🛠 技术与共创：人机协作 ${coCreation.humanShare}% / ${coCreation.aiShare}%（${coCreation.models.join(' · ')}）\n${demoUrl ? `🔗 在线体验：${demoUrl}\n` : ''}${githubUrl ? `📦 开源仓库：${githubUrl}\n` : ''}\n${tagStr}`;
  }, [title, override.subtitle, description, coCreation, demoUrl, githubUrl, tags]);

  const slideMeta = [
    { id: 'cover', label: '01 封面海报', note: '开场破冰：一句话讲清项目定位、目标人群与核心价值。' },
    { id: 'problem', label: '02 痛点洞察', note: secProblem?.paragraph || '聚焦真实业务痛点，解释为什么需要重新设计工作流。' },
    { id: 'arch', label: '03 核心架构', note: secArch?.paragraph || '展示系统的核心分层结构与关键设计原则。' },
    { id: 'demo', label: '04 交互演示', note: secFlow?.paragraph || '拆解核心操作链路，可现场展开在线 Demo 实时演示。' },
    { id: 'cocreation', label: '05 AI 共创', note: `人类主导：${coCreation.humanRole}；AI 协同：${coCreation.aiRole}` },
    { id: 'impact', label: '06 成果指标', note: secResult?.paragraph || '量化展示交付规模、效率提升与可核对的落地结果。' },
    { id: 'press', label: '07 宣发物料', note: '一键复制公众号/小红书宣发长文案，或导出 PDF 分享给团队。' },
  ];

  const totalSlides = slideMeta.length;

  useEffect(() => {
    if (viewMode !== 'ppt') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlideIdx((i) => Math.min(totalSlides - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIdx((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'f') {
        setIsFullscreen((f) => !f);
      } else if (e.key.toLowerCase() === 'n') {
        setShowNotes((n) => !n);
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, totalSlides, isFullscreen]);

  const handleCopyPress = () => {
    navigator.clipboard.writeText(pressCopyText);
    setCopiedPress(true);
    setTimeout(() => setCopiedPress(false), 2200);
  };

  const themeBg =
    deckTheme === 'warm'
      ? 'bg-gradient-to-br from-[#faf6ef] via-[#f5eee2] to-[#efe4d2] text-charcoal-DEFAULT border-amber-900/10'
      : 'bg-gradient-to-br from-[#10121a] via-[#161924] to-[#0a0b10] text-white border-white/12';

  const subCardCls =
    deckTheme === 'warm'
      ? 'bg-white/80 border border-amber-900/10 text-charcoal-DEFAULT shadow-sm'
      : 'bg-white/[0.05] border border-white/10 text-white';

  const mutedTextCls = deckTheme === 'warm' ? 'text-charcoal-200' : 'text-white/65';

  if (viewMode === 'article') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl glass border border-charcoal-500/10 dark:border-white/10">
          <span className="text-xs font-mono text-charcoal-100 dark:text-cream-400">当前：完整图文复盘模式</span>
          <button
            type="button"
            onClick={() => setViewMode('ppt')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-terracotta text-white text-xs font-semibold shadow-sm hover:bg-terracotta/90 transition-colors"
          >
            <Presentation className="w-3.5 h-3.5" />
            切换为 HTML 宣发 PPT 模式
          </button>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-black flex flex-col justify-between p-3 sm:p-6 overflow-y-auto'
          : 'space-y-4'
      }
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-zinc-900/90 text-white border border-white/10 shadow-lg">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-terracotta/20 text-terracotta text-xs font-mono font-semibold">
            <Presentation className="w-3.5 h-3.5" />
            PITCH DECK · {slideIdx + 1}/{totalSlides}
          </span>
          <span className="hidden md:inline text-xs text-white/65 truncate max-w-[260px]">{title}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDeckTheme((t) => (t === 'dark' ? 'warm' : 'dark'))}
            className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-mono transition-colors"
            title="切换暗夜科技 / 暖色人文幻灯片主题"
          >
            {deckTheme === 'dark' ? '🌙 极简科技' : '☀️ 暖色人文'}
          </button>
          <button
            type="button"
            onClick={() => setShowNotes((n) => !n)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors ${
              showNotes ? 'bg-amber-500/25 text-amber-300' : 'bg-white/8 hover:bg-white/15'
            }`}
            title="演讲备注 (N)"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">备注</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-mono transition-colors"
            title="打印 / 导出 PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">导出</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('article')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-mono transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>图文复盘</span>
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-terracotta hover:bg-terracotta/90 text-white text-[11px] font-mono transition-colors"
            title="全屏路演 (F)"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? '退出' : '全屏'}</span>
          </button>
        </div>
      </div>

      {/* Main 16:9 Slide Stage */}
      <div
        className={`relative w-full rounded-3xl border overflow-hidden shadow-2xl transition-colors duration-300 ${themeBg} ${
          isFullscreen ? 'flex-1 min-h-[480px]' : 'min-h-[460px] sm:min-h-[540px]'
        } flex flex-col justify-between p-6 sm:p-10`}
      >
        {/* Ambient Glow */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-terracotta/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-500/15 blur-3xl" />

        {/* Slide Body */}
        <div className="relative z-10 flex-1 flex flex-col justify-center">
          {/* SLIDE 0: HERO COVER */}
          {slideIdx === 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-terracotta text-white text-xs font-mono font-semibold">
                    {category}
                  </span>
                  <span className={`text-xs font-mono ${mutedTextCls}`}>
                    {new Date(date).toLocaleDateString('zh-CN')}
                  </span>
                </div>
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.18]">
                  {title}
                </h1>
                <p className={`text-sm sm:text-base leading-relaxed ${mutedTextCls}`}>
                  {override.subtitle || description}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {tags.slice(0, 6).map((tag) => (
                    <span key={tag} className={`px-3 py-1 rounded-full text-xs font-mono ${subCardCls}`}>
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setSlideIdx(1)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold shadow-lg hover:scale-[1.02] transition-transform"
                  >
                    <span>开始宣发路演</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  {demoUrl && (
                    <a
                      href={demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium ${subCardCls} hover:border-terracotta/50 transition-colors`}
                    >
                      <span>在线 Demo</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
              <div className="lg:col-span-5">
                <div className="rounded-2xl overflow-hidden border border-white/15 shadow-2xl aspect-[4/3] bg-black/30">
                  <img src={cover} alt={title} className="w-full h-full object-cover" />
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 1: PROBLEM & INSIGHT */}
          {slideIdx === 1 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-terracotta font-mono text-xs uppercase tracking-widest">
                <Target className="w-4 h-4" />
                <span>02 / 痛点与行业洞察 · Problem & Insight</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold">
                {secProblem?.heading || '为什么我们需要重新定义这个场景？'}
              </h2>
              <p className={`text-sm sm:text-base leading-relaxed max-w-3xl ${mutedTextCls}`}>
                {secProblem?.paragraph || description}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {(secProblem?.bullets?.length
                  ? secProblem.bullets.slice(0, 3)
                  : [
                      '传统工作流割裂：讨论、决策与产出物分散在不同文档，难以追溯。',
                      'AI 黑盒不可控：通用大模型容易丢失上下文约束，缺少人工确认锚点。',
                      '展示与交付脱节：缺乏可交互的实时验证环境与标准化沉淀闭环。',
                    ]
                ).map((item, i) => (
                  <div key={i} className={`p-5 rounded-2xl space-y-2 ${subCardCls}`}>
                    <div className="text-xs font-mono text-terracotta font-bold">PAIN POINT 0{i + 1}</div>
                    <p className="text-sm leading-relaxed">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 2: SOLUTION & ARCHITECTURE */}
          {slideIdx === 2 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-amber-400 font-mono text-xs uppercase tracking-widest">
                <Layers className="w-4 h-4" />
                <span>03 / 核心方案与逻辑架构 · Architecture</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold">
                {secArch?.heading || '分层可控的产品架构设计'}
              </h2>
              <p className={`text-sm sm:text-base leading-relaxed max-w-3xl ${mutedTextCls}`}>
                {secArch?.paragraph || '将高风险决策权留在人手中，让 AI 承担结构化生成、关联影响分析与高频执行。'}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                {(secArch?.bullets?.length
                  ? secArch.bullets.slice(0, 3)
                  : [
                      '输入与语义结构化：将非结构化需求拆解为可验证的任务节点。',
                      '定向生成与影响提示：修改局部内容时自动提示上下游关联影响。',
                      '基线版本与可信溯源：每一次迭代均可回溯证据链与历史版本。',
                    ]
                ).map((item, i) => (
                  <div key={i} className={`p-5 rounded-2xl relative overflow-hidden ${subCardCls}`}>
                    <div className="w-8 h-8 rounded-xl bg-terracotta/20 text-terracotta font-mono text-xs font-bold flex items-center justify-center mb-3">
                      0{i + 1}
                    </div>
                    <p className="text-sm leading-relaxed">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 3: FEATURES & LIVE DEMO */}
          {slideIdx === 3 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase tracking-widest">
                  <Zap className="w-4 h-4" />
                  <span>04 / 核心能力与交互演示 · Live Experience</span>
                </div>
                {isEmbeddableDemo && (
                  <button
                    type="button"
                    onClick={() => setShowEmbeddedDemo((d) => !d)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-semibold shadow hover:bg-emerald-400 transition-colors"
                  >
                    {showEmbeddedDemo ? '收起实机窗口' : '▶ 展开实机交互演示'}
                  </button>
                )}
              </div>

              {showEmbeddedDemo && isEmbeddableDemo ? (
                <div className="rounded-2xl overflow-hidden border border-white/20 bg-white h-[360px] shadow-2xl">
                  <iframe src={demoUrl!} title={title} className="w-full h-full border-0" />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className={`p-6 rounded-2xl space-y-3 ${subCardCls}`}>
                    <h3 className="text-lg font-bold">{secFlow?.heading || '核心交互闭环'}</h3>
                    <p className={`text-sm leading-relaxed ${mutedTextCls}`}>
                      {secFlow?.paragraph || description}
                    </p>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-white/15 aspect-video bg-black/30 relative">
                    <img src={cover} alt={title} className="w-full h-full object-cover" />
                    {demoUrl && (
                      <a
                        href={demoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/75 text-white text-xs font-mono border border-white/20 hover:bg-terracotta transition-colors"
                      >
                        新窗口体验 <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SLIDE 4: AI CO-CREATION */}
          {slideIdx === 4 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-purple-400 font-mono text-xs uppercase tracking-widest">
                <Sparkles className="w-4 h-4" />
                <span>05 / 人机共创矩阵 · Human-AI Co-Creation</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold">人类架构直觉 × AI 工程加速</h2>

              {/* Share Bar */}
              <div className={`p-5 rounded-2xl space-y-3 ${subCardCls}`}>
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-terracotta font-semibold">人类主导 {coCreation.humanShare}%</span>
                  <span className="text-amber-400 font-semibold">AI 协同 {coCreation.aiShare}%</span>
                </div>
                <div className="h-3 rounded-full overflow-hidden bg-black/25 flex">
                  <div className="bg-terracotta h-full" style={{ width: `${coCreation.humanShare}%` }} />
                  <div className="bg-amber-400 h-full" style={{ width: `${coCreation.aiShare}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`p-5 rounded-2xl space-y-2 ${subCardCls}`}>
                  <div className="flex items-center gap-2 text-terracotta text-xs font-mono font-bold">
                    <User className="w-4 h-4" /> 人类主导职责
                  </div>
                  <p className="text-sm leading-relaxed">{coCreation.humanRole}</p>
                </div>
                <div className={`p-5 rounded-2xl space-y-2 ${subCardCls}`}>
                  <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold">
                    <Bot className="w-4 h-4" /> AI 智能体协同
                  </div>
                  <p className="text-sm leading-relaxed">{coCreation.aiRole}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {coCreation.models.map((m) => (
                  <span key={m} className="px-3 py-1 rounded-full bg-terracotta/15 text-terracotta border border-terracotta/30 text-xs font-mono">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 5: IMPACT & KPIs */}
          {slideIdx === 5 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-sky-400 font-mono text-xs uppercase tracking-widest">
                <Award className="w-4 h-4" />
                <span>06 / 核心成效与阶段成果 · Impact & Outcomes</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold">
                {secResult?.heading || '可核对的交付成果与体验沉淀'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: '人机协同占比', val: override.kpi1 || `${coCreation.humanShare}:${coCreation.aiShare}` },
                  { label: '核心技术栈', val: override.kpi2 || `${coCreation.models.length}+ 引擎` },
                  { label: '交付形态', val: override.kpi3 || (demoUrl ? '在线可交互' : '架构沉淀') },
                ].map((kpi, i) => (
                  <div key={i} className={`p-6 rounded-2xl text-center space-y-2 ${subCardCls}`}>
                    <div className="text-2xl sm:text-3xl font-extrabold text-terracotta font-mono">{kpi.val}</div>
                    <div className={`text-xs font-mono ${mutedTextCls}`}>{kpi.label}</div>
                  </div>
                ))}
              </div>
              <p className={`text-sm sm:text-base leading-relaxed ${mutedTextCls}`}>
                {secResult?.paragraph || description}
              </p>
            </div>
          )}

          {/* SLIDE 6: PRESS KIT & NEXT */}
          {slideIdx === 6 && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-rose-400 font-mono text-xs uppercase tracking-widest">
                <Share2 className="w-4 h-4" />
                <span>07 / 宣发物料与快捷分享 · Press Kit</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold">一键生成宣发短文案 & 体验直达</h2>

              <div className={`p-5 rounded-2xl space-y-3 ${subCardCls}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono opacity-75">宣发长文案（可直接用于公众号 / 小红书 / 简历附注）</span>
                  <button
                    type="button"
                    onClick={handleCopyPress}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-terracotta text-white text-xs font-mono hover:bg-terracotta/90 transition-colors"
                  >
                    {copiedPress ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedPress ? '已复制' : '一键复制'}</span>
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-xs sm:text-sm font-sans leading-relaxed opacity-90">
                  {pressCopyText}
                </pre>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap gap-2.5">
                  {demoUrl && (
                    <a
                      href={demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-terracotta text-white text-xs font-semibold"
                    >
                      打开在线 Demo <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {githubUrl && (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${subCardCls}`}
                    >
                      查看源码仓库 <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                {nextProject && (
                  <a
                    href={`/portfolio/${nextProject.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-terracotta hover:text-white text-xs font-mono transition-colors"
                  >
                    <span>下一份路演：{nextProject.title}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Prev / Next Floating Controls */}
        <div className="relative z-10 pt-5 mt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={slideIdx === 0}
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-xs font-mono transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> 上一页
          </button>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {slideMeta.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIdx(i)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap transition-all ${
                  i === slideIdx
                    ? 'bg-terracotta text-white font-semibold shadow'
                    : 'bg-white/8 opacity-70 hover:opacity-100'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={slideIdx === totalSlides - 1}
            onClick={() => setSlideIdx((i) => Math.min(totalSlides - 1, i + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-xs font-mono transition-colors"
          >
            下一页 <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Speaker Notes Drawer */}
      {showNotes && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs sm:text-sm space-y-1">
          <div className="font-mono font-bold text-amber-500">演讲者备注 · {slideMeta[slideIdx].label}</div>
          <p className="text-charcoal-DEFAULT dark:text-cream-100 leading-relaxed">
            {override.speakerNote || slideMeta[slideIdx].note}
          </p>
        </div>
      )}
    </div>
  );
};
