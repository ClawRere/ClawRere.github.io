import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
  Sun,
  Moon,
  Command,
  ArrowUpRight,
  X,
  Volume2,
  VolumeX,
} from 'lucide-react';

export interface TeleportEntry {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  href: string;
  keywords?: string;
}

const CORE_SPACES: TeleportEntry[] = [
  { id: 'space-home', title: '引力星轨 · 主展台', subtitle: '返回单屏无滚动灵感空间', category: '空间', href: '/', keywords: 'home orbital sanctuary 首页' },
  { id: 'space-portfolio', title: '造物与作品画廊', subtitle: 'AI 产品系统、Agent 与交互原型', category: '空间', href: '/portfolio', keywords: 'portfolio projects pmos 作品集' },
  { id: 'space-gallery', title: '沉浸光影壁纸馆', subtitle: '77+ 高清壁纸与氛围底景暗房', category: '空间', href: '/entertain/gallery', keywords: 'wallpaper gallery 壁纸 画廊' },
  { id: 'space-planet', title: '3D 像素星球沙盒', subtitle: 'Three.js 微缩世界与地标探索', category: '空间', href: '/planet', keywords: 'planet 3d threejs 星球' },
  { id: 'space-effects', title: '109+ 动效标本实验室', subtitle: '原生视觉特效、粒子与交互实验', category: '空间', href: '/effects', keywords: 'effects motion lab 特效 动效' },
  { id: 'space-posts', title: '独立思考季刊 · 博客', subtitle: 'AI 产品方法论、工程手记与归档', category: '空间', href: '/posts', keywords: 'blog posts articles 博客 文章' },
  { id: 'space-resume', title: '正式交互式简历 (/resume)', subtitle: '中英双语 · 给同行与合作方的可核查名片', category: '名片', href: '/resume/', keywords: 'resume cv 简历 余磊' },
  { id: 'space-music', title: '黑胶音乐暗房', subtitle: '沉浸式黑胶试听室', category: '氛围', href: '/entertain/music', keywords: 'music vinyl 音乐' },
  { id: 'space-rain', title: '雨夜白噪音院', subtitle: '雨丝与白噪音专注空间', category: '氛围', href: '/entertain/rain', keywords: 'rain white noise 雨声' },
  { id: 'space-tools', title: 'AI 工具箱与日报', subtitle: '常用工具与前沿观察', category: '工具', href: '/tools', keywords: 'tools daily 工具箱' },
  { id: 'space-links', title: '友链与灵感星图', subtitle: '108+ 精选站点与同行链接', category: '工具', href: '/links', keywords: 'links 友链 导航' },
  { id: 'space-about', title: '关于磊大大', subtitle: '产品思维、履历与生活片段', category: '名片', href: '/about', keywords: 'about 关于' },
];

// Lightweight Web Audio gentle ambient rain synthesizer (zero external network dependency)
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
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      const bufferSize = this.ctx.sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Pink-ish soft rain noise
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.015) * 0.25;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 950;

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
        try { src?.stop(); } catch {}
      }, 380);
    } catch {}
    this.source = null;
    this.playing = false;
  }

  isPlaying() {
    return this.playing;
  }
}

const ambientAudio = new AmbientAudioEngine();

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
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const allEntries = useMemo(() => {
    const seen = new Set<string>();
    const merged: TeleportEntry[] = [];
    for (const item of [...CORE_SPACES, ...entries]) {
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

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return allEntries.slice(0, 10);
    return fuse.search(q).slice(0, 10).map((r) => r.item);
  }, [query, allEntries, fuse]);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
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
      const detail = (e as CustomEvent<boolean>).detail;
      if (detail && !ambientAudio.isPlaying()) {
        ambientAudio.start();
        setSoundOn(true);
      } else if (!detail && ambientAudio.isPlaying()) {
        ambientAudio.stop();
        setSoundOn(false);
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
    const nowPlaying = ambientAudio.toggle();
    setSoundOn(nowPlaying);
    onRainToggle?.(nowPlaying);
  }, [onRainToggle]);

  const navigateTo = (href: string) => {
    setOpen(false);
    window.location.href = href;
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      e.preventDefault();
      navigateTo(results[selectedIdx].href);
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case '作品':
        return <Sparkles className="w-3.5 h-3.5 text-[#C85A32]" />;
      case '文章':
        return <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      case '名片':
        return <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      case '氛围':
        return <Music className="w-3.5 h-3.5 text-sky-500" />;
      default:
        return <Globe className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />;
    }
  };

  return (
    <>
      {showInlineHud && (
        <div className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-white/75 dark:bg-[#181B22]/80 backdrop-blur-xl border border-stone-900/10 dark:border-white/10 shadow-[0_8px_28px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.4)]">
          {/* Ambient Rain / Sound Micro-tuner */}
          <button
            type="button"
            onClick={toggleAmbientSound}
            className={`min-h-[34px] px-2.5 rounded-full inline-flex items-center gap-1.5 text-[11px] font-mono transition-colors ${
              soundOn
                ? 'bg-[#C85A32]/15 text-[#C85A32] dark:text-[#E8744A]'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-900/5 dark:hover:bg-white/10'
            }`}
            title="轻声雨夜氛围音（Web Audio 实时合成）"
            aria-label="切换氛围音"
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-70" />}
            <span className="hidden sm:inline">{soundOn ? '雨夜声中' : '氛围音'}</span>
          </button>

          <span className="w-px h-3.5 bg-stone-900/10 dark:bg-white/10" aria-hidden="true" />

          {/* Day / Night Breathing Toggle */}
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

          {/* Cmd+K Teleport Trigger */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="min-h-[34px] px-3 rounded-full inline-flex items-center gap-1.5 text-[11px] font-mono text-stone-700 dark:text-stone-200 hover:bg-stone-900/5 dark:hover:bg-white/10 transition-colors"
            title="打开全局瞬移漫游面板 (⌘K / Ctrl+K)"
            aria-label="打开全局瞬移面板"
          >
            <Command className="w-3 h-3 opacity-75" />
            <span>K 漫游</span>
          </button>
        </div>
      )}

      {/* Command Teleport Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="全局空间瞬移面板"
        >
          <div
            className="fixed inset-0 bg-stone-950/45 dark:bg-black/70 backdrop-blur-sm transition-opacity"
            onClick={() => setOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xl rounded-2xl bg-[#FAF8F3]/95 dark:bg-[#14171F]/95 backdrop-blur-2xl border border-stone-900/10 dark:border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.28)] overflow-hidden">
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-stone-900/10 dark:border-white/10">
              <Search className="w-4 h-4 text-stone-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIdx(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="瞬移至任意空间、作品、文章或 /resume..."
                className="w-full bg-transparent text-[16px] sm:text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-900/5 dark:hover:bg-white/10"
                aria-label="关闭搜索"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[52vh] overflow-y-auto p-2 space-y-0.5">
              {results.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-stone-500 dark:text-stone-400">未找到匹配的空间或内容</p>
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-xs font-mono text-[#C85A32] hover:underline"
                  >
                    清除关键词恢复全部空间
                  </button>
                </div>
              ) : (
                results.map((item, idx) => {
                  const active = idx === selectedIdx;
                  return (
                    <button
                      key={item.id + item.href}
                      type="button"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => navigateTo(item.href)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                        active
                          ? 'bg-stone-900/[0.06] dark:bg-white/[0.08]'
                          : 'hover:bg-stone-900/[0.04] dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-stone-900/[0.05] dark:bg-white/[0.06] grid place-items-center shrink-0">
                          {getCategoryIcon(item.category)}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-stone-900/[0.05] dark:bg-white/[0.08] text-stone-500 dark:text-stone-400">
                          {item.category}
                        </span>
                        <ArrowUpRight className={`w-3.5 h-3.5 transition-opacity ${active ? 'opacity-90 text-[#C85A32]' : 'opacity-30'}`} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2.5 border-t border-stone-900/10 dark:border-white/10 flex items-center justify-between text-[11px] font-mono text-stone-400">
              <span>↑↓ 选择 · Enter 直达 · Esc 关闭</span>
              <span className="hidden sm:inline">桌面暗语：rain / fire</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
