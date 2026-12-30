import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  Copy,
  Check,
  Sparkles,
  EyeOff,
  Eye,
  ChevronLeft,
  ChevronRight,
  Command,
} from 'lucide-react';
import galleryData from '@/data/gallery.json';
import { CommandCompass } from '@/components/ui/CommandCompass';

interface GalleryImg {
  alt: string;
  url: string;
}

interface GalleryAlbum {
  id: string;
  name: string;
  desc: string;
  images: GalleryImg[];
}

export const GalleryExplorer: React.FC = () => {
  const albums = galleryData as GalleryAlbum[];
  const [activeAlbumId, setActiveAlbumId] = useState<string>(albums[0]?.id || 'wallpaper');
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [pureMode, setPureMode] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [appliedCover, setAppliedCover] = useState<boolean>(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const filmstripRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef<boolean>(false);

  const currentAlbum = albums.find((a) => a.id === activeAlbumId) || albums[0];
  const visibleImages = (currentAlbum?.images || []).filter((img) => !failedUrls[img.url]);
  const safeIdx = visibleImages.length ? Math.min(activeIdx, visibleImages.length - 1) : 0;
  const currentImg = visibleImages[safeIdx];

  const step = useCallback(
    (delta: number) => {
      if (!visibleImages.length) return;
      setActiveIdx((prev) => (prev + delta + visibleImages.length) % visibleImages.length);
    },
    [visibleImages.length]
  );

  // Keyboard navigation + H key pure appreciation mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key.toLowerCase() === 'h') {
        setPureMode((v) => !v);
      } else if (e.key === 'Escape' && pureMode) {
        setPureMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, pureMode]);

  // Keep active thumbnail centered in filmstrip
  useEffect(() => {
    const rail = filmstripRef.current;
    if (!rail) return;
    const activeThumb = rail.children[safeIdx] as HTMLElement | undefined;
    if (activeThumb) {
      activeThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [safeIdx, activeAlbumId]);

  const handleWheel = (e: React.WheelEvent) => {
    if (wheelLockRef.current) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 15) return;
    wheelLockRef.current = true;
    step(d > 0 ? 1 : -1);
    window.setTimeout(() => {
      wheelLockRef.current = false;
    }, 240);
  };

  const handleCopy = () => {
    if (!currentImg) return;
    navigator.clipboard.writeText(currentImg.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSetAsAmbient = () => {
    if (!currentImg) return;
    localStorage.setItem('blogbg', JSON.stringify({ type: 'image', value: currentImg.url }));
    document.documentElement.style.setProperty('--hero-bg', `url("${currentImg.url}") center/cover no-repeat`);
    setAppliedCover(true);
    setTimeout(() => setAppliedCover(false), 2200);
  };

  return (
    <div
      onWheel={handleWheel}
      className="relative w-full h-[100dvh] bg-[#0A0B0E] text-[#F5F2EB] overflow-hidden select-none"
    >
      {/* Hidden Global Command Palette Listener */}
      <CommandCompass showInlineHud={false} />

      {/* FULL-BLEED IMMERSIVE WALLPAPER STAGE */}
      <div
        onClick={() => setPureMode((v) => !v)}
        className="absolute inset-0 cursor-pointer"
        title={pureMode ? '点击恢复界面 (H)' : '点击进入纯享壁纸欣赏模式 (H)'}
      >
        {currentImg ? (
          <img
            key={currentImg.url}
            src={currentImg.url}
            alt={currentImg.alt}
            onError={() => {
              setFailedUrls((prev) => ({ ...prev, [currentImg.url]: true }));
              step(1);
            }}
            className="w-full h-full object-cover transition-all duration-700 ease-out"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-stone-400 font-mono text-sm">
            暂无可加载壁纸
          </div>
        )}
        {/* Soft Cinema Vignette */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
            pureMode ? 'opacity-0' : 'opacity-100'
          }`}
          style={{
            background:
              'linear-gradient(180deg, rgba(10,11,14,0.58) 0%, transparent 22%, transparent 72%, rgba(10,11,14,0.78) 100%)',
          }}
        />
      </div>

      {/* TOP HUD */}
      <header
        className={`fixed top-0 left-0 right-0 z-30 px-5 sm:px-8 pt-5 sm:pt-6 flex flex-wrap items-center justify-between gap-3 transition-all duration-500 ${
          pureMode ? 'opacity-0 -translate-y-4 pointer-events-none' : 'opacity-100 translate-y-0'
        }`}
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href="/"
            className="min-h-[28px] px-2.5 py-1 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xl border border-white/15 text-[11px] font-medium text-white/80 hover:text-white inline-flex items-center gap-1.5 transition-colors"
            title="回到主站"
          >
            <span className="w-4 h-4 rounded-full bg-[#F5F2EB] text-[#0E1014] grid place-items-center font-serif font-bold text-[9px]">Y</span>
            <span>主站</span>
          </a>
          <a
            href="/entertain"
            className="min-h-[40px] px-4 rounded-full bg-black/55 hover:bg-white hover:text-[#0E1014] backdrop-blur-xl border border-white/20 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回视听馆</span>
          </a>

          {/* Album Switcher */}
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/45 backdrop-blur-xl border border-white/15">
            {albums.map((album) => {
              const active = album.id === activeAlbumId;
              return (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => {
                    setActiveAlbumId(album.id);
                    setActiveIdx(0);
                  }}
                  className={`min-h-[30px] px-3 rounded-full text-xs font-medium transition-colors ${
                    active ? 'bg-[#F5F2EB] text-[#0A0B0E]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {album.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSetAsAmbient}
            className="min-h-[38px] px-3.5 rounded-full bg-black/45 hover:bg-[#C85A32] backdrop-blur-xl border border-white/15 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            {appliedCover ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{appliedCover ? '已设为星轨氛围底景' : '设为星轨底景'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[38px] px-3 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xl border border-white/15 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            title="复制壁纸原图链接"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copied ? '已复制' : '原图'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPureMode(true)}
            className="min-h-[38px] px-3 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xl border border-white/15 text-xs font-mono inline-flex items-center gap-1.5 transition-colors"
            title="纯享隐藏界面 (快捷键 H)"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">纯享 H</span>
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('open-command-compass'))}
            className="min-h-[38px] px-3 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xl border border-white/15 text-xs font-mono inline-flex items-center gap-1 transition-colors"
            title="全局瞬移 (⌘K)"
          >
            <Command className="w-3 h-3" />
            <span>K</span>
          </button>
        </div>
      </header>

      {/* PURE MODE SUBTLE RESTORE PILL */}
      {pureMode && (
        <button
          type="button"
          onClick={() => setPureMode(false)}
          className="fixed bottom-5 right-6 z-40 px-3 py-1.5 rounded-full bg-black/35 hover:bg-black/65 backdrop-blur-md border border-white/15 text-[11px] font-mono text-white/75 hover:text-white inline-flex items-center gap-1.5 transition-all"
        >
          <Eye className="w-3 h-3" />
          <span>按 H 或点击画面恢复</span>
        </button>
      )}

      {/* SIDE ARROWS */}
      {!pureMode && (
        <>
          <button
            type="button"
            onClick={() => step(-1)}
            className="fixed left-4 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/35 hover:bg-black/65 backdrop-blur-md border border-white/15 grid place-items-center transition-all"
            aria-label="上一张壁纸"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            className="fixed right-4 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/35 hover:bg-black/65 backdrop-blur-md border border-white/15 grid place-items-center transition-all"
            aria-label="下一张壁纸"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* BOTTOM 35MM FILMSTRIP & CAPTION */}
      <footer
        className={`fixed bottom-0 left-0 right-0 z-30 px-5 sm:px-8 pb-5 sm:pb-6 flex flex-col items-center gap-3 transition-all duration-500 ${
          pureMode ? 'opacity-0 translate-y-6 pointer-events-none' : 'opacity-100 translate-y-0'
        }`}
      >
        <div className="flex items-center gap-3 text-xs font-mono text-white/85 whitespace-nowrap">
          <span className="text-[#E8744A] font-semibold">
            {String(safeIdx + 1).padStart(2, '0')} / {String(visibleImages.length).padStart(2, '0')}
          </span>
          <span className="opacity-35">·</span>
          <span className="font-serif text-sm text-white truncate max-w-[60vw]">
            {currentImg?.alt || currentAlbum.name}
          </span>
        </div>

        {/* 35mm Filmstrip Thumbnail Rail */}
        <div
          ref={filmstripRef}
          className="flex items-center gap-2 max-w-[92vw] overflow-x-auto px-3 py-2 rounded-2xl bg-black/50 backdrop-blur-xl border border-white/12 scrollbar-none"
        >
          {visibleImages.map((img, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={`${currentAlbum.id}-${img.url}-${idx}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`relative shrink-0 w-16 h-10 rounded-lg overflow-hidden transition-all duration-300 ${
                  active
                    ? 'ring-2 ring-[#E8744A] scale-105 opacity-100'
                    : 'opacity-45 hover:opacity-85'
                }`}
                aria-label={`查看第 ${idx + 1} 张壁纸`}
              >
                <img
                  src={img.url}
                  alt={img.alt}
                  loading="lazy"
                  onError={() => setFailedUrls((prev) => ({ ...prev, [img.url]: true }))}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
};
