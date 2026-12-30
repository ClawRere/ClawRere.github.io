import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'astro:transitions/client';
import Fuse from 'fuse.js';
import {
  Search,
  Sparkles,
  Image as ImageIcon,
  Globe,
  BookOpen,
  FileText,
  Music,
  CloudRain,
  Flame,
  Sun,
  Moon,
  Command,
  ArrowUpRight,
  X,
  Volume2,
  VolumeX,
  MessageSquare,
  Link2,
  Wrench,
  User,
  Layers,
  Gamepad2,
} from 'lucide-react';

export interface TeleportEntry {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  href: string;
  keywords?: string;
}

interface SpaceGroup {
  label: string;
  accent: string;
  items: {
    title: string;
    subtitle: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const HIERARCHICAL_SPACES: SpaceGroup[] = [
  {
    label: '核心空间 · Core Spaces',
    accent: 'text-[#C85A32] dark:text-[#E8744A]',
    items: [
      { title: '引力星轨首页', subtitle: '单屏立体展览台', href: '/', icon: Sparkles },
      { title: '3D 微缩星球', subtitle: '物理交互与立体入口', href: '/planet', icon: Globe },
      { title: '造物作品展线', subtitle: 'AI 产品系统与原型', href: '/portfolio', icon: Layers },
      { title: '独立思考季刊', subtitle: 'AI PM × FDE 深度特辑', href: '/posts', icon: BookOpen },
      { title: '关于磊大大', subtitle: '产品思维、履历与派派', href: '/about', icon: User },
    ],
  },
  {
    label: '沉浸视听与动效馆 · Immersion',
    accent: 'text-sky-600 dark:text-sky-400',
    items: [
      { title: '动效标本陈列室', subtitle: '本机原生交互视效全集', href: '/effects', icon: Sparkles },
      { title: '沉浸壁纸暗房', subtitle: '高清光影壁纸与 35mm 胶片', href: '/entertain/gallery', icon: ImageIcon },
      { title: '黑胶音乐馆', subtitle: '沉浸歌词律动试听室', href: '/entertain/music', icon: Music },
      { title: '烟花模拟器', subtitle: '全屏交互粒子烟花秀', href: '/entertain/fireworks', icon: Flame },
      { title: '雨夜电影院', subtitle: '雨丝滑落与专注白噪音', href: '/entertain/rain', icon: CloudRain },
      { title: '视听娱乐总览', subtitle: '全部休闲实验空间汇总', href: '/entertain', icon: Gamepad2 },
    ],
  },
  {
    label: '工具、社区与正式名片 · Identity & Desk',
    accent: 'text-emerald-600 dark:text-emerald-400',
    items: [
      { title: '正式交互简历', subtitle: '中英双语可核查履历 (/resume)', href: '/resume/', icon: FileText },
      { title: 'AI Wiki 动效词典', subtitle: '视觉与动效术语图鉴 ↗', href: 'https://aiwiki.ldddd.eu.org/', icon: BookOpen },
      { title: '互动留言板', subtitle: '天气卡片与 5s 阅后即焚', href: '/messageboard', icon: MessageSquare },
      { title: '友链与灵感星图', subtitle: '精选同行与创意导航墙', href: '/links', icon: Link2 },
      { title: '造物桌面 & 日报', subtitle: '日常工具栈与前沿速递', href: '/tools', icon: Wrench },
    ],
  },
];

const FLAT_CORE_ENTRIES: TeleportEntry[] = HIERARCHICAL_SPACES.flatMap((g) =>
  g.items.map((item, idx) => ({
    id: `core-${g.label}-${idx}`,
    title: item.title,
    subtitle: item.subtitle,
    category: g.label.split(' · ')[0],
    href: item.href,
    keywords: `${item.title} ${item.subtitle} ${item.href}`,
  }))
);

// Singleton Web Audio engine attached to window so it NEVER resets across Astro View Transitions!
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private playing = false;

  toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  start() {
    if (this.playing) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const bufferSize = this.ctx.sampleRate * 4;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.015) * 0.25;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 920;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.16, this.ctx.currentTime + 0.8);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start();

      this.source = source;
      this.gain = gain;
      this.playing = true;
      localStorage.setItem('global_ambient_sound_on', '1');
      window.dispatchEvent(new CustomEvent('ambient-sound-sync', { detail: true }));
    } catch {
      this.playing = false;
    }
  }

  stop() {
    try {
      if (this.gain && this.ctx) {
        this.gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);
      }
      const src = this.source;
      setTimeout(() => {
        try {
          src?.stop();
        } catch {}
      }, 380);
    } catch {}
    this.source = null;
    this.playing = false;
    localStorage.setItem('global_ambient_sound_on', '0');
    window.dispatchEvent(new CustomEvent('ambient-sound-sync', { detail: false }));
  }

  isPlaying() {
    return this.playing;
  }
}

function getGlobalAmbientAudio(): AmbientAudioEngine {
  if (typeof window === 'undefined') return new AmbientAudioEngine();
  const w = window as unknown as { __globalAmbientAudio?: AmbientAudioEngine };
  if (!w.__globalAmbientAudio) {
    w.__globalAmbientAudio = new AmbientAudioEngine();
  }
  return w.__globalAmbientAudio;
}

interface CommandCompassProps {
  entries?: TeleportEntry[];
  showInlineHud?: boolean;
  onRainToggle?: (active: boolean) => void;
}

export const CommandCompass: React.FC<CommandCompassProps> = ({
  entries = [],
  showInlineHud = true,
  onRainToggle,
}) => {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const allEntries = useMemo(() => {
    const seen = new Set<string>();
    const merged: TeleportEntry[] = [];
    for (const item of [...FLAT_CORE_ENTRIES, ...entries]) {
      if (!seen.has(item.href)) {
        seen.add(item.href);
        merged.push(item);
      }
    }
    return merged;
  }, [entries]);

  const fuse = useMemo(
    () =>
      new Fuse(allEntries, {
        keys: ['title', 'subtitle', 'category', 'keywords'],
        threshold: 0.38,
        ignoreLocation: true,
      }),
    [allEntries]
  );

  const searchResults = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return fuse.search(q).slice(0, 12).map((r) => r.item);
  }, [query, fuse]);

  // Lock background page scroll AND prevent any parent HUD auto-hide while Space Map is open!
  useEffect(() => {
    document.documentElement.classList.toggle('compass-open', open);
    window.dispatchEvent(new CustomEvent('compass-open-change', { detail: open }));
    if (!open) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.classList.remove('compass-open');
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [open]);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const engine = getGlobalAmbientAudio();
    setSoundOn(engine.isPlaying());

    const onSync = (e: Event) => {
      setSoundOn(Boolean((e as CustomEvent<boolean>).detail));
    };
    window.addEventListener('ambient-sound-sync', onSync);

    const tryAutoResume = () => {
      if (localStorage.getItem('global_ambient_sound_on') === '1' && !engine.isPlaying()) {
        engine.start();
      }
      window.removeEventListener('pointerdown', tryAutoResume);
    };
    if (localStorage.getItem('global_ambient_sound_on') === '1' && !engine.isPlaying()) {
      window.addEventListener('pointerdown', tryAutoResume, { once: true });
    }

    return () => {
      window.removeEventListener('ambient-sound-sync', onSync);
      window.removeEventListener('pointerdown', tryAutoResume);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);
    const onCustomAmbient = (e: Event) => {
      const engine = getGlobalAmbientAudio();
      const detail = (e as CustomEvent<boolean>).detail;
      if (detail && !engine.isPlaying()) {
        engine.start();
      } else if (!detail && engine.isPlaying()) {
        engine.stop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('open-command-compass', onCustomOpen);
    window.addEventListener('toggle-ambient-rain', onCustomAmbient);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('open-command-compass', onCustomOpen);
      window.removeEventListener('toggle-ambient-rain', onCustomAmbient);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const toggleTheme = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', nextDark);
    localStorage.setItem('theme', nextDark ? 'dark' : 'light');
    setIsDark(nextDark);
  }, []);

  const toggleAmbientSound = useCallback(() => {
    const nowPlaying = getGlobalAmbientAudio().toggle();
    setSoundOn(nowPlaying);
    onRainToggle?.(nowPlaying);
  }, [onRainToggle]);

  const navigateTo = (href: string) => {
    setOpen(false);
    if (href.startsWith('http')) {
      window.open(href, '_blank', 'noopener,noreferrer');
    } else if (href.startsWith('/resume')) {
      window.location.href = href;
    } else {
      navigate(href);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (!searchResults.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter' && searchResults[selectedIdx]) {
      e.preventDefault();
      navigateTo(searchResults[selectedIdx].href);
    }
  };

  // Render modal into document.body via Portal so parent HUD auto-hide NEVER hides or shifts the open Space Map!
  const modalOverlay =
    open && mounted
      ? createPortal(
          <div
            onWheel={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[220] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="全站空间导航地图"
          >
            <div
              className="fixed inset-0 bg-stone-950/60 dark:bg-black/78 backdrop-blur-md transition-opacity"
              onClick={() => setOpen(false)}
            />
            <div className="relative z-10 w-full max-w-[1160px] rounded-3xl bg-[#FAF8F3]/97 dark:bg-[#13161E]/97 backdrop-blur-2xl border border-stone-900/12 dark:border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.42)] overflow-hidden">
              {/* Top Search & Title Bar */}
              <div className="flex items-center gap-3 px-5 sm:px-6 py-3.5 border-b border-stone-900/10 dark:border-white/10">
                <Search className="w-4 h-4 text-[#C85A32] shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIdx(0);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="直接点选下方全部 16 个空间，或输入关键词检索作品与文章..."
                  className="w-full bg-transparent text-[15px] sm:text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-2.5 py-1 rounded-full text-xs font-mono text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white bg-stone-900/5 dark:bg-white/10 inline-flex items-center gap-1 shrink-0 transition-colors"
                  aria-label="关闭空间地图"
                >
                  <span>关闭</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Body: All 3 Columns Fully Expanded Side-by-Side (Zero Vertical Scroll on Desktop!) */}
              <div className="p-4 sm:p-6 max-h-[calc(100dvh-7.5rem)] md:max-h-none overflow-y-auto md:overflow-visible">
                {query.trim() ? (
                  searchResults.length === 0 ? (
                    <div className="py-10 text-center space-y-2">
                      <p className="text-sm text-stone-500 dark:text-stone-400">未找到匹配内容</p>
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="text-xs font-mono text-[#C85A32] hover:underline"
                      >
                        清空搜索返回全景空间图
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {searchResults.map((item, idx) => {
                        const active = idx === selectedIdx;
                        return (
                          <button
                            key={item.id + item.href}
                            type="button"
                            onMouseEnter={() => setSelectedIdx(idx)}
                            onClick={() => navigateTo(item.href)}
                            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-left border transition-all ${
                              active
                                ? 'bg-white dark:bg-white/[0.1] border-[#C85A32]/50 shadow-sm'
                                : 'bg-white/60 dark:bg-white/[0.03] border-stone-900/[0.07] dark:border-white/[0.07] hover:border-[#C85A32]/35'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                                {item.title}
                              </div>
                              <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                                {item.subtitle}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-stone-900/[0.06] dark:bg-white/[0.08] text-stone-500 dark:text-stone-400">
                                {item.category}
                              </span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#C85A32]" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {HIERARCHICAL_SPACES.map((group) => (
                      <div key={group.label} className="space-y-2.5">
                        <div className={`font-mono text-[11px] uppercase tracking-[0.15em] font-semibold px-1 ${group.accent}`}>
                          {group.label}
                        </div>
                        <div className="space-y-2">
                          {group.items.map((item) => {
                            const Icon = item.icon;
                            return (
                              <button
                                key={item.href}
                                type="button"
                                onClick={() => navigateTo(item.href)}
                                className="w-full group flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-white/75 dark:bg-white/[0.035] hover:bg-white dark:hover:bg-white/[0.09] border border-stone-900/[0.08] dark:border-white/[0.08] hover:border-[#C85A32]/45 text-left transition-all"
                              >
                                <span className="w-8 h-8 rounded-xl bg-stone-900/[0.05] dark:bg-white/[0.07] grid place-items-center shrink-0 text-stone-700 dark:text-stone-200 group-hover:text-[#C85A32] dark:group-hover:text-[#E8744A] transition-colors">
                                  <Icon className="w-4 h-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs sm:text-[13px] font-semibold text-stone-900 dark:text-stone-100 flex items-center justify-between gap-1">
                                    <span className="truncate">{item.title}</span>
                                    <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#C85A32] shrink-0 transition-opacity" />
                                  </div>
                                  <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                                    {item.subtitle}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Compact Footer */}
              <div className="px-6 py-2.5 border-t border-stone-900/10 dark:border-white/10 flex items-center justify-between text-[11px] font-mono text-stone-400">
                <span>全景展开 16 个空间 · 展开期间常驻不自动隐藏 · 按 Esc 关闭</span>
                <span className="hidden sm:inline">快捷键 ⌘K / Ctrl+K · 首页彩蛋暗语：rain / fire</span>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {showInlineHud && (
        <div className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-white/75 dark:bg-[#181B22]/80 backdrop-blur-xl border border-stone-900/10 dark:border-white/10 shadow-[0_8px_28px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.4)]">
          <button
            type="button"
            onClick={toggleAmbientSound}
            className={`min-h-[34px] px-2.5 rounded-full inline-flex items-center gap-1.5 text-[11px] font-mono transition-colors ${
              soundOn
                ? 'bg-[#C85A32]/15 text-[#C85A32] dark:text-[#E8744A]'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-900/5 dark:hover:bg-white/10'
            }`}
            title="轻声雨夜氛围音"
            aria-label="切换氛围音"
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-70" />}
            <span className="hidden sm:inline">{soundOn ? '雨夜声中' : '氛围音'}</span>
          </button>

          <span className="w-px h-3.5 bg-stone-900/10 dark:bg-white/10" aria-hidden="true" />

          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[34px] min-w-[34px] px-2 rounded-full inline-flex items-center justify-center gap-1.5 text-[11px] font-mono text-stone-600 dark:text-stone-300 hover:bg-stone-900/5 dark:hover:bg-white/10 transition-colors"
            title={isDark ? '切换至白昼·纸感美术馆' : '切换至夜晚·微光暗房'}
            aria-label="切换昼夜模式"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-stone-700" />}
            <span className="hidden md:inline">{isDark ? '美术馆' : '暗房'}</span>
          </button>

          <span className="w-px h-3.5 bg-stone-900/10 dark:bg-white/10" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="min-h-[34px] px-3 rounded-full inline-flex items-center gap-1.5 text-[11px] font-mono text-stone-700 dark:text-stone-200 hover:bg-stone-900/5 dark:hover:bg-white/10 transition-colors"
            title="打开全站空间地图 (⌘K / Ctrl+K)"
            aria-label="打开全站空间地图"
          >
            <Command className="w-3 h-3 opacity-75" />
            <span>K 空间图</span>
          </button>
        </div>
      )}

      {modalOverlay}
    </>
  );
};
