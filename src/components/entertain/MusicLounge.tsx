import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  ListMusic,
  Pin,
  PinOff,
  Shuffle,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  ChevronRight,
  Search,
  X,
  Maximize2,
  Minimize2,
  ArrowLeft,
  Command,
} from 'lucide-react';
import { NETEASE_PLAYLISTS } from '@/lib/musicStore';
import { musicPlayerEngine, type UnifiedMusicState } from '@/lib/musicPlayerEngine';
import { searchSongs, type SongItem } from '@/lib/musicCatalog';
import { ImmersiveVisualizer } from '@/components/entertain/ImmersiveVisualizer';

function formatTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MusicLounge: React.FC = () => {
  const [music, setMusic] = useState<UnifiedMusicState>(() => musicPlayerEngine.state);
  const [displayMode, setDisplayMode] = useState<'lyrics' | 'immersive'>('lyrics');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [drawerPinned, setDrawerPinned] = useState(false);
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [bottomOpen, setBottomOpen] = useState(true);
  const [bottomPinned, setBottomPinned] = useState(false);
  const [showOfficialOutchain, setShowOfficialOutchain] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SongItem[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [nearLeftMid, setNearLeftMid] = useState(false);
  const [nearRightMid, setNearRightMid] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const drawerHoverRef = useRef(false);
  const bottomHoverRef = useRef(false);
  const searchActiveRef = useRef(false);
  const searchFocusedRef = useRef(false);
  searchActiveRef.current = searchQuery.trim().length > 0;

  const bottomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomIntentRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drawerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drawerIntentRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPlayingRef = useRef(music.isPlaying);
  isPlayingRef.current = music.isPlaying;

  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -999,
    y: -999,
    active: false,
  });

  // Custom bouncing music-note cursor
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -100,
    y: -100,
    visible: false,
  });

  // 3D mouse-tilt for lyrics (matching About page TiltCard)
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const springX = useSpring(tiltX, { stiffness: 220, damping: 26 });
  const springY = useSpring(tiltY, { stiffness: 220, damping: 26 });
  const rotateX = useTransform(springY, [-0.5, 0.5], ['7deg', '-7deg']);
  const rotateY = useTransform(springX, [-0.5, 0.5], ['-7deg', '7deg']);

  const starCanvasRef = useRef<HTMLCanvasElement>(null);
  const lyricsBoxRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = musicPlayerEngine.subscribe((nextState) => {
      setMusic(nextState);
      if (nextState.isPlaying) {
        window.dispatchEvent(new CustomEvent('toggle-ambient-rain', { detail: false }));
      }
    });

    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      setBottomPinned(true);
      setBottomOpen(true);
      setHeaderVisible(true);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        musicPlayerEngine.togglePlay();
      }
    };

    const onHeaderVis = (e: Event) => {
      const vis = (e as CustomEvent<boolean>).detail;
      setHeaderVisible(!!vis);
    };
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('music-header-visibility', onHeaderVis);
    document.addEventListener('fullscreenchange', onFsChange);

    const introTimer = setTimeout(() => {
      if (!drawerHoverRef.current && !searchActiveRef.current) setDrawerOpen(false);
      if (!isMobile && !bottomHoverRef.current) setBottomOpen(false);
      if (!isMobile) setHeaderVisible(false);
    }, 1400);

    return () => {
      clearTimeout(introTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('music-header-visibility', onHeaderVis);
      document.removeEventListener('fullscreenchange', onFsChange);
      unsub();
    };
  }, []);

  // River-flowing beat-reactive particle canvas with mouse repulsion
  useEffect(() => {
    const canvas = starCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 240 }, (_, i) => {
      const lane = i % 3;
      const laneY = lane === 0 ? 0.34 : lane === 1 ? 0.52 : 0.68;
      return {
        x: Math.random() * canvas.width,
        yOffset: (Math.random() - 0.5) * 90,
        laneY,
        phase: Math.random() * Math.PI * 2,
        speed: 0.45 + Math.random() * 0.9,
        baseR: 0.8 + Math.random() * 1.4,
        alpha: 0.22 + Math.random() * 0.55,
        repelX: 0,
        repelY: 0,
      };
    });

    let t = 0;
    const tick = () => {
      const playing = isPlayingRef.current;
      t += playing ? 0.032 : 0.01;
      const beat = playing ? 0.55 + 0.45 * Math.abs(Math.sin(t * 2.8)) : 0.15;
      const m = mouseRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.speed * (playing ? 1.55 + beat * 0.8 : 0.45);
        if (p.x > canvas.width + 20) p.x = -20;

        const wave =
          Math.sin(p.x * 0.0045 + t * 0.9 + p.laneY * 4) * (36 + beat * 28) +
          Math.cos(p.x * 0.009 - t * 1.2 + p.phase) * (10 + beat * 16);
        const basePy = canvas.height * p.laneY + wave + p.yOffset * (playing ? 0.85 : 1.15);

        if (m.active) {
          const curX = p.x + p.repelX;
          const curY = basePy + p.repelY;
          const dx = curX - m.x;
          const dy = curY - m.y;
          const dist = Math.hypot(dx, dy);
          const repelRadius = 120;
          if (dist < repelRadius && dist > 0.5) {
            const force = ((repelRadius - dist) / repelRadius) * 8.5;
            p.repelX += (dx / dist) * force;
            p.repelY += (dy / dist) * force;
          }
        }
        p.repelX *= 0.9;
        p.repelY *= 0.9;

        const px = p.x + p.repelX;
        const py = basePy + p.repelY;
        const r = p.baseR * (playing ? 0.9 + beat * 0.85 : 0.85);
        const a = Math.min(0.95, p.alpha * (playing ? 0.75 + beat * 0.65 : 0.5));

        ctx.fillStyle = `rgba(226, 232, 240, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Debounced song search (local + online NetEase / QQ Music)
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const t = setTimeout(async () => {
      const res = await searchSongs(q, false);
      setSearchResults(res);
      setIsSearching(false);
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const activeLyricIdx = React.useMemo(() => {
    let idx = 0;
    for (let i = 0; i < music.lyrics.length; i++) {
      if (music.currentTime >= music.lyrics[i].time) idx = i;
      else break;
    }
    return idx;
  }, [music.lyrics, music.currentTime]);

  useEffect(() => {
    const box = lyricsBoxRef.current;
    const line = activeLineRef.current;
    if (!box || !line || displayMode !== 'lyrics') return;
    const targetTop = line.offsetTop - box.clientHeight * 0.38;
    box.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [activeLyricIdx, displayMode]);

  const progressPct = music.duration > 0 ? Math.min(100, (music.currentTime / music.duration) * 100) : 0;

  const activeQueue = music.playQueue.length > 0 ? music.playQueue : music.songs;
  const currentIdx = activeQueue.findIndex(
    (s) => s.id === music.activeSong.id && (s.source || 'netease') === (music.activeSong.source || 'netease')
  );
  const prevSong =
    activeQueue.length > 0
      ? activeQueue[(Math.max(0, currentIdx) - 1 + activeQueue.length) % activeQueue.length]
      : null;
  const nextSong =
    activeQueue.length > 0
      ? activeQueue[(Math.max(0, currentIdx) + 1) % activeQueue.length]
      : null;

  const playRandom = () => {
    if (music.songs.length <= 1) return;
    const idx = Math.floor(Math.random() * music.songs.length);
    musicPlayerEngine.playSong(music.songs[idx]);
  };

  // Gentle hover-intent open & smooth close (no sudden jumps)
  const revealDrawer = (immediate = false) => {
    drawerHoverRef.current = true;
    if (drawerTimerRef.current) clearTimeout(drawerTimerRef.current);
    if (drawerIntentRef.current) clearTimeout(drawerIntentRef.current);
    if (immediate) {
      setDrawerOpen(true);
    } else {
      drawerIntentRef.current = setTimeout(() => setDrawerOpen(true), 180);
    }
  };

  const scheduleHideDrawer = () => {
    drawerHoverRef.current = false;
    if (drawerIntentRef.current) clearTimeout(drawerIntentRef.current);
    if (drawerPinned || searchActiveRef.current || searchFocusedRef.current) return;
    if (drawerTimerRef.current) clearTimeout(drawerTimerRef.current);
    drawerTimerRef.current = setTimeout(() => {
      if (!searchActiveRef.current && !searchFocusedRef.current && !drawerHoverRef.current) {
        setDrawerOpen(false);
      }
    }, 850);
  };

  const revealBottom = (immediate = false) => {
    bottomHoverRef.current = true;
    if (bottomTimerRef.current) clearTimeout(bottomTimerRef.current);
    if (bottomIntentRef.current) clearTimeout(bottomIntentRef.current);
    if (immediate) {
      setBottomOpen(true);
    } else {
      bottomIntentRef.current = setTimeout(() => setBottomOpen(true), 180);
    }
  };

  const scheduleHideBottom = () => {
    bottomHoverRef.current = false;
    if (bottomIntentRef.current) clearTimeout(bottomIntentRef.current);
    if (bottomPinned) return;
    if (bottomTimerRef.current) clearTimeout(bottomTimerRef.current);
    bottomTimerRef.current = setTimeout(() => {
      if (!bottomHoverRef.current) setBottomOpen(false);
    }, 850);
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    mouseRef.current = { x: mx, y: my, active: true };
    setCursorPos({ x: e.clientX, y: e.clientY, visible: true });
    tiltX.set(e.clientX / window.innerWidth - 0.5);
    tiltY.set(e.clientY / window.innerHeight - 0.5);

    const inMidBand = Math.abs(my - rect.height / 2) <= 150;
    const centerX = rect.width / 2;
    setNearLeftMid(inMidBand && mx >= centerX - 440 && mx <= centerX - 180);
    setNearRightMid(inMidBand && mx >= centerX + 180 && mx <= centerX + 440);
  };

  const activePlaylistName =
    NETEASE_PLAYLISTS.find((p) => p.id === music.playlistId)?.name || '精选歌单';
  const displayedSongs = searchResults !== null ? searchResults : music.songs;

  return (
    <div
      onMouseMove={handleStageMouseMove}
      onMouseLeave={() => {
        mouseRef.current.active = false;
        setCursorPos((c) => ({ ...c, visible: false }));
        setNearLeftMid(false);
        setNearRightMid(false);
        tiltX.set(0);
        tiltY.set(0);
        scheduleHideDrawer();
        scheduleHideBottom();
      }}
      className="relative h-[100dvh] w-full bg-[#05060b] text-white overflow-hidden select-none"
    >
      {/* River-Flowing Mouse-Repelling Particle Background */}
      <canvas ref={starCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Top-Left: Small Home Button + Large Back Button */}
      <div className="absolute top-5 left-5 z-40 flex items-center gap-2.5">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/15 bg-[#0a0c13]/80 hover:bg-white/15 backdrop-blur-xl text-[11px] font-medium text-white/80 hover:text-white shadow transition-all min-h-[28px]"
          title="回到主站"
        >
          <span className="w-4 h-4 rounded-full bg-[#F5F2EB] text-[#0E1014] grid place-items-center font-serif font-bold text-[9px]">Y</span>
          <span>主站</span>
        </a>
        <a
          href="/entertain"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 bg-[#0a0c13]/90 hover:bg-white hover:text-[#0E1014] backdrop-blur-xl text-xs sm:text-sm font-semibold text-white shadow-lg transition-all min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回视听馆</span>
        </a>
      </div>

      {/* Mode Switch + Space Map (Cmd+K) + Fullscreen Button */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-5 right-5 z-40 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('open-command-compass'))}
          className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-white/15 bg-[#0a0c13]/85 hover:bg-white/12 hover:border-white/35 backdrop-blur-xl text-xs font-mono text-white/85 shadow-lg transition-all duration-300"
          title="呼出全站空间图 (⌘K)"
        >
          <Command className="w-3 h-3" />
          <span>K</span>
        </button>

        <button
          type="button"
          onClick={() => setDisplayMode((m) => (m === 'lyrics' ? 'immersive' : 'lyrics'))}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-[#0a0c13]/85 hover:bg-white/12 hover:border-white/35 backdrop-blur-xl text-xs font-medium text-white/90 shadow-lg transition-all duration-300"
          title={displayMode === 'lyrics' ? '切换沉浸模式' : '切换歌词模式'}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{displayMode === 'lyrics' ? '沉浸模式' : '歌词模式'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen?.().catch(() => {});
            } else {
              document.exitFullscreen?.().catch(() => {});
            }
          }}
          className="p-2 rounded-full border border-white/15 bg-[#0a0c13]/85 hover:bg-white/12 hover:border-white/35 backdrop-blur-xl text-white/85 hover:text-white shadow-lg transition-all duration-300"
          title={isFullscreen ? '退出全屏' : '全屏'}
          aria-label={isFullscreen ? '退出全屏' : '全屏'}
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Subtle non-blocking glow aura near cursor (system cursor stays 100% accurate!) */}
      {cursorPos.visible && (
        <div
          style={{
            transform: `translate3d(${cursorPos.x - 18}px, ${cursorPos.y - 18}px, 0)`,
          }}
          className="hidden md:block fixed top-0 left-0 z-[80] w-9 h-9 rounded-full bg-amber-300/12 blur-md pointer-events-none"
        />
      )}

      {/* Left-Edge Full-Height Gentle Hover Strip (160ms intent) + > 歌单 Pill */}
      {!drawerOpen && (
        <div
          onMouseEnter={() => revealDrawer(false)}
          onMouseLeave={() => {
            if (drawerIntentRef.current) clearTimeout(drawerIntentRef.current);
          }}
          className="absolute left-0 top-16 bottom-16 w-6 z-30"
        />
      )}
      <div
        onClick={(e) => {
          e.stopPropagation();
          revealDrawer(true);
        }}
        onMouseEnter={() => revealDrawer(false)}
        onMouseLeave={() => {
          if (drawerIntentRef.current) clearTimeout(drawerIntentRef.current);
        }}
        className={`absolute left-3 top-1/2 -translate-y-1/2 z-30 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-medium text-white/80 backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          drawerOpen ? 'opacity-0 -translate-x-4 pointer-events-none' : 'opacity-100 translate-x-0'
        }`}
        title="移入左边缘或点击展开歌单"
      >
        <ChevronRight className="w-3.5 h-3.5" />
        <span>歌单</span>
      </div>

      {/* Left Floating Dark Card (Always below top navbar band so never overlapped) */}
      <aside
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => revealDrawer(true)}
        onMouseLeave={scheduleHideDrawer}
        className={`absolute left-4 sm:left-6 top-16 bottom-20 z-30 rounded-2xl border border-white/15 bg-[#0a0c13]/92 backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          showPlaylists ? 'w-[340px] sm:w-[400px]' : 'w-[240px] sm:w-[270px]'
        } ${
          drawerOpen
            ? 'translate-x-0 scale-100 opacity-100'
            : '-translate-x-6 scale-95 opacity-0 pointer-events-none'
        }`}
      >
        {/* Header with Collapsible 歌单 Toggle */}
        <div className="px-3.5 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPlaylists((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-all duration-300 ${
              showPlaylists
                ? 'bg-white/12 border-white/35 text-white'
                : 'bg-white/[0.04] border-white/12 text-white/75 hover:bg-white/10 hover:text-white'
            }`}
            title={showPlaylists ? '收起歌单列表' : '点击展开歌单列表'}
          >
            <span className="truncate max-w-[115px]">{activePlaylistName}</span>
            <ChevronRight
              className={`w-3.5 h-3.5 transition-transform duration-300 ${showPlaylists ? 'rotate-90' : ''}`}
            />
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDrawerPinned((p) => !p)}
              className={`p-1.5 rounded-lg border text-xs transition-all duration-300 ${
                drawerPinned
                  ? 'bg-white/12 border-white/35 text-white'
                  : 'bg-transparent border-white/10 text-white/45 hover:text-white hover:border-white/25'
              }`}
              title={drawerPinned ? '取消固定（移开自动隐藏）' : '固定面板'}
            >
              {drawerPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={playRandom}
              className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 hover:border-white/25 text-white/70 hover:text-white transition-all duration-300"
              title="随机播放"
            >
              <Shuffle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Search Input inside Left Drawer */}
        <div className="px-3 py-2 border-b border-white/8 shrink-0">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => {
                searchFocusedRef.current = true;
                revealDrawer(true);
              }}
              onBlur={() => {
                searchFocusedRef.current = false;
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索歌曲 / 歌手（网易云 · QQ音乐）"
              className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 focus:border-white/35 text-xs text-white placeholder:text-white/35 focus:outline-none transition-colors !cursor-text"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 text-white/45 hover:text-white"
                title="清空搜索"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Body: Collapsible Playlists Column (Left) + Song Queue / Search Results (Right) */}
        <div className="flex-1 flex min-h-0">
          <div
            className={`shrink-0 overflow-y-auto overflow-x-hidden transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${
              showPlaylists
                ? 'w-32 sm:w-36 p-2 border-r border-white/10 opacity-100 space-y-1'
                : 'w-0 p-0 border-r-0 opacity-0 pointer-events-none'
            }`}
          >
            <div className="px-2 py-1 text-[10px] font-mono text-white/35 whitespace-nowrap">歌单</div>
            {NETEASE_PLAYLISTS.map((pl) => {
              const active = pl.id === music.playlistId;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => musicPlayerEngine.selectPlaylist(pl.id)}
                  className={`w-full px-2.5 py-2 rounded-xl text-left transition-all duration-200 border ${
                    active
                      ? 'bg-white/12 border-white/45 text-white shadow-sm'
                      : 'bg-transparent border-transparent text-white/55 hover:bg-white/10 hover:border-white/30 hover:text-white hover:translate-x-1'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{pl.name}</div>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {isSearching ? (
              <div className="py-8 text-center text-xs text-white/45">正在搜索全网曲库...</div>
            ) : displayedSongs.length === 0 ? (
              <div className="py-8 text-center text-xs text-white/45">未找到匹配歌曲</div>
            ) : (
              <motion.div
                key={searchResults !== null ? `search-${searchQuery}` : music.playlistId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="space-y-1"
              >
                {displayedSongs.map((song, idx) => {
                  const active = song.id === music.activeSong.id;
                  return (
                    <button
                      key={`${song.source || 'ne'}-${song.id}-${idx}`}
                      type="button"
                      onClick={() =>
                        musicPlayerEngine.playSong(
                          song,
                          searchResults !== null ? searchResults : undefined
                        )
                      }
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all duration-200 ${
                        active
                          ? 'bg-white/12 border-white/45 text-white shadow-sm'
                          : 'bg-transparent border-transparent text-white/65 hover:bg-white/10 hover:border-white/30 hover:text-white hover:translate-x-1'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate flex items-center gap-1.5">
                          <span className="truncate">{song.name}</span>
                          {searchResults !== null && (
                            <span className="px-1 py-0.2 rounded text-[9px] bg-white/10 text-white/60 shrink-0">
                              {song.source === 'tencent' ? 'QQ' : '网易'}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-white/40 truncate mt-0.5">{song.artist}</div>
                      </div>
                      {active && music.isPlaying && (
                        <span className="text-xs text-white/80 animate-pulse shrink-0">♫</span>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Center Stage (Fixed below navbar band, zero overlap and zero jump) */}
      <div className="relative z-10 h-full w-full flex flex-col items-center justify-between pt-16 pb-20">
        {/* Top Always-Visible Song Title & Artist */}
        <div className="text-center pointer-events-none px-4 max-w-md w-full shrink-0">
          <h1 className="text-lg sm:text-xl font-semibold tracking-wide text-white/95 truncate">
            {music.activeSong.name}
          </h1>
          <p className="text-xs text-white/45 truncate mt-0.5">{music.activeSong.artist}</p>
          {music.errorMsg && (
            <div className="mt-2 inline-block px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] text-white/75 backdrop-blur-md">
              {music.errorMsg}
            </div>
          )}
        </div>

        {/* Center Lyrics / Immersive Visualizer / Official Outchain */}
        <div className="flex-1 w-full flex items-center justify-center min-h-0">
          {!showOfficialOutchain ? (
            displayMode === 'lyrics' ? (
              <div className="relative w-full max-w-3xl flex items-center justify-center">
                {/* Prev Song Button hugging left side of lyrics */}
                {prevSong && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    onMouseEnter={() => setNearLeftMid(true)}
                    onMouseLeave={() => setNearLeftMid(false)}
                    className={`hidden sm:flex absolute left-2 sm:-left-6 top-1/2 -translate-y-1/2 z-20 transition-all duration-400 ease-out ${
                      nearLeftMid ? 'opacity-100 translate-x-0 pointer-events-auto' : 'opacity-0 -translate-x-2 pointer-events-none'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => musicPlayerEngine.playOffset(-1)}
                      className="flex items-center gap-2 px-3 py-2 rounded-2xl border border-white/15 bg-[#0a0c13]/85 hover:bg-white/12 hover:border-white/35 backdrop-blur-xl shadow-xl transition-all max-w-[165px]"
                      title={`上一曲：${prevSong.name}`}
                    >
                      <SkipBack className="w-3.5 h-3.5 text-white/80 shrink-0" />
                      <div className="min-w-0 text-left">
                        <div className="text-[10px] font-mono text-white/45">上一曲</div>
                        <div className="text-xs font-medium text-white/90 truncate">{prevSong.name}</div>
                      </div>
                    </button>
                  </div>
                )}

                <motion.div
                  style={{
                    rotateX,
                    rotateY,
                    transformPerspective: 900,
                    transformStyle: 'preserve-3d',
                  }}
                  className="w-full"
                >
                  <div
                    ref={lyricsBoxRef}
                    className="w-full h-[58vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] px-6 py-24 space-y-5 text-center"
                  >
                    {music.lyrics.map((line, i) => {
                      const isActive = i === activeLyricIdx;
                      return (
                        <div
                          key={`${line.time}-${i}`}
                          ref={isActive ? activeLineRef : undefined}
                          onClick={(e) => {
                            e.stopPropagation();
                            musicPlayerEngine.seek(line.time);
                          }}
                          className={`transition-all duration-300 ${
                            isActive
                              ? 'text-2xl sm:text-4xl font-bold text-white drop-shadow-[0_0_22px_rgba(255,255,255,0.65)] scale-[1.03]'
                              : 'text-base sm:text-xl font-medium text-white/30 hover:text-white/65'
                          }`}
                        >
                          {line.text}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Next Song Button hugging right side of lyrics */}
                {nextSong && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    onMouseEnter={() => setNearRightMid(true)}
                    onMouseLeave={() => setNearRightMid(false)}
                    className={`hidden sm:flex absolute right-2 sm:-right-6 top-1/2 -translate-y-1/2 z-20 transition-all duration-400 ease-out ${
                      nearRightMid ? 'opacity-100 translate-x-0 pointer-events-auto' : 'opacity-0 translate-x-2 pointer-events-none'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => musicPlayerEngine.playOffset(1)}
                      className="flex items-center gap-2 px-3 py-2 rounded-2xl border border-white/15 bg-[#0a0c13]/85 hover:bg-white/12 hover:border-white/35 backdrop-blur-xl shadow-xl transition-all max-w-[165px]"
                      title={`下一曲：${nextSong.name}`}
                    >
                      <div className="min-w-0 text-right">
                        <div className="text-[10px] font-mono text-white/45">下一曲</div>
                        <div className="text-xs font-medium text-white/90 truncate">{nextSong.name}</div>
                      </div>
                      <SkipForward className="w-3.5 h-3.5 text-white/80 shrink-0" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <ImmersiveVisualizer
                isPlaying={music.isPlaying}
                currentLyric={music.lyrics[activeLyricIdx]?.text || music.activeSong.name}
              />
            )
          ) : (
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl px-6">
              <div className="rounded-2xl overflow-hidden bg-zinc-900 shadow-2xl ring-1 ring-white/15 h-[440px]">
                <iframe
                  key={music.playlistId}
                  frameBorder="no"
                  width="100%"
                  height="440"
                  src={`https://music.163.com/outchain/player?type=0&id=${/^\d+$/.test(music.playlistId) ? music.playlistId : '711502311'}&auto=0&height=430`}
                  className="w-full h-full block"
                  title="网易云歌单官方播放器"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-Edge Full-Width Gentle Hover Strip (160ms intent) + ^ 控制台 Pill */}
      {!bottomOpen && !bottomPinned && (
        <div
          onMouseEnter={() => revealBottom(false)}
          onMouseLeave={() => {
            if (bottomIntentRef.current) clearTimeout(bottomIntentRef.current);
          }}
          className="absolute bottom-0 left-16 right-16 h-6 z-30"
        />
      )}
      <div
        onClick={(e) => {
          e.stopPropagation();
          revealBottom(true);
        }}
        onMouseEnter={() => revealBottom(false)}
        onMouseLeave={() => {
          if (bottomIntentRef.current) clearTimeout(bottomIntentRef.current);
        }}
        className={`absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-medium text-white/80 backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          bottomOpen || bottomPinned ? 'opacity-0 translate-y-4 pointer-events-none' : 'opacity-100 translate-y-0'
        }`}
        title="移入底边缘或点击展开控制台"
      >
        <ChevronRight className="w-3.5 h-3.5 -rotate-90" />
        <span>控制台</span>
      </div>

      {/* Bottom Floating Pill Dock */}
      <div
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => revealBottom(true)}
        onMouseLeave={scheduleHideBottom}
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-3xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          bottomOpen || bottomPinned
            ? 'translate-y-0 opacity-100'
            : 'translate-y-8 opacity-0 pointer-events-none'
        }`}
      >
        <div className="relative rounded-full border border-white/15 bg-[#0a0c13]/92 backdrop-blur-2xl shadow-[0_16px_50px_rgba(0,0,0,0.85)] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          {/* Sleek Top Progress Line */}
          <div
            onClick={(e) => {
              if (!music.duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              musicPlayerEngine.seek(ratio * music.duration);
            }}
            className="absolute top-0 left-7 right-7 h-[3px] rounded-full bg-white/10 overflow-hidden"
            title="点击跳转进度"
          >
            <div
              className="h-full rounded-full bg-white/75 transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Left: Playlist/Queue Toggle Button + Mini Info */}
          <div className="flex items-center gap-2 min-w-0 max-w-[175px] sm:max-w-[220px]">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className={`p-2 rounded-full border transition-all shrink-0 ${
                drawerOpen
                  ? 'bg-white/15 border-white/40 text-white'
                  : 'bg-white/6 border-white/15 text-white/75 hover:bg-white/12 hover:text-white'
              }`}
              title="展开/收起歌单与歌曲队列"
            >
              <ListMusic className="w-4 h-4" />
            </button>
            <div className="min-w-0 hidden sm:block">
              <div className="text-xs font-semibold truncate text-white/90">{music.activeSong.name}</div>
              <div className="text-[10px] text-white/45 truncate">{music.activeSong.artist}</div>
            </div>
          </div>

          {/* Center: Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => musicPlayerEngine.playOffset(-1)}
              className="p-1.5 rounded-full hover:bg-white/10 text-white/75 hover:text-white transition-colors"
              title="上一曲"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => musicPlayerEngine.togglePlay()}
              className="w-9 h-9 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
              title={music.isPlaying ? '暂停' : '播放'}
            >
              {music.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
            </button>

            <button
              type="button"
              onClick={() => musicPlayerEngine.playOffset(1)}
              className="p-1.5 rounded-full hover:bg-white/10 text-white/75 hover:text-white transition-colors"
              title="下一曲"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setDisplayMode((m) => (m === 'lyrics' ? 'immersive' : 'lyrics'))}
              className="px-2 py-1 rounded-full text-xs font-medium text-white/85 bg-white/10 hover:bg-white/15 transition-colors"
              title={displayMode === 'lyrics' ? '切换沉浸模式' : '切换歌词模式'}
            >
              {displayMode === 'lyrics' ? '词' : <Sparkles className="w-3.5 h-3.5" />}
            </button>

            <div className="hidden sm:flex items-center gap-1.5 pl-1">
              <button
                type="button"
                onClick={() => musicPlayerEngine.toggleMute()}
                className="text-white/70 hover:text-white"
                title={music.isMuted ? '取消静音' : '静音'}
              >
                {music.isMuted || music.volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={music.isMuted ? 0 : music.volume}
                onChange={(e) => musicPlayerEngine.setVolume(Number(e.target.value))}
                className="w-14 accent-white/80"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowOfficialOutchain((v) => !v)}
              className="hidden sm:inline-flex p-1.5 rounded-full text-white/55 hover:text-white hover:bg-white/10 transition-colors"
              title="切换官方外链播放器"
            >
              {showOfficialOutchain ? <ToggleRight className="w-4 h-4 text-white" /> : <ToggleLeft className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setBottomPinned((p) => !p)}
              className={`p-1.5 rounded-full transition-colors ${
                bottomPinned ? 'text-white bg-white/12' : 'text-white/55 hover:text-white hover:bg-white/10'
              }`}
              title={bottomPinned ? '取消固定底部控制栏（移开自动隐藏）' : '固定底部控制栏'}
            >
              {bottomPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Right: Time */}
          <div className="hidden md:block text-[11px] font-mono text-white/45 shrink-0">
            {formatTime(music.currentTime)} / {formatTime(music.duration)}
          </div>
        </div>
      </div>
    </div>
  );
};
