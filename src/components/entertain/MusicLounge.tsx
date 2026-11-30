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
} from 'lucide-react';
import { NETEASE_PLAYLISTS } from '@/lib/musicStore';
import { musicPlayerEngine, type UnifiedMusicState } from '@/lib/musicPlayerEngine';

function formatTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MusicLounge: React.FC = () => {
  const [music, setMusic] = useState<UnifiedMusicState>(() => musicPlayerEngine.state);
  const [displayMode, setDisplayMode] = useState<'lyrics' | 'immersive'>('lyrics');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPinned, setDrawerPinned] = useState(false);
  const [showPlaylists, setShowPlaylists] = useState(false); // 歌单默认折叠，点击展开
  const [bottomOpen, setBottomOpen] = useState(false);
  const [bottomPinned, setBottomPinned] = useState(false);
  const [showOfficialOutchain, setShowOfficialOutchain] = useState(false);

  const bottomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drawerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
  const springX = useSpring(tiltX, { stiffness: 260, damping: 24 });
  const springY = useSpring(tiltY, { stiffness: 260, damping: 24 });
  const rotateX = useTransform(springY, [-0.5, 0.5], ['8deg', '-8deg']);
  const rotateY = useTransform(springX, [-0.5, 0.5], ['-8deg', '8deg']);

  const starCanvasRef = useRef<HTMLCanvasElement>(null);
  const lyricsBoxRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    return musicPlayerEngine.subscribe(setMusic);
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

        // Mouse repulsion: particles smoothly part away from cursor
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

  const playRandom = () => {
    if (music.songs.length <= 1) return;
    const idx = Math.floor(Math.random() * music.songs.length);
    musicPlayerEngine.playSong(music.songs[idx]);
  };

  const revealDrawer = () => {
    if (drawerTimerRef.current) clearTimeout(drawerTimerRef.current);
    setDrawerOpen(true);
  };

  const scheduleHideDrawer = () => {
    if (drawerPinned) return;
    if (drawerTimerRef.current) clearTimeout(drawerTimerRef.current);
    drawerTimerRef.current = setTimeout(() => setDrawerOpen(false), 600);
  };

  const revealBottom = () => {
    if (bottomTimerRef.current) clearTimeout(bottomTimerRef.current);
    setBottomOpen(true);
  };

  const scheduleHideBottom = () => {
    if (bottomPinned) return;
    if (bottomTimerRef.current) clearTimeout(bottomTimerRef.current);
    bottomTimerRef.current = setTimeout(() => setBottomOpen(false), 1200);
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
    setCursorPos({ x: e.clientX, y: e.clientY, visible: true });
    tiltX.set(e.clientX / window.innerWidth - 0.5);
    tiltY.set(e.clientY / window.innerHeight - 0.5);
    if (e.clientX <= 28) revealDrawer();
    if (window.innerHeight - e.clientY <= 48) revealBottom();
  };

  const activePlaylistName =
    NETEASE_PLAYLISTS.find((p) => p.id === music.playlistId)?.name || '精选歌单';

  return (
    <div
      onMouseMove={handleStageMouseMove}
      onMouseLeave={() => {
        mouseRef.current.active = false;
        setCursorPos((c) => ({ ...c, visible: false }));
        tiltX.set(0);
        tiltY.set(0);
        scheduleHideDrawer();
        scheduleHideBottom();
      }}
      className="relative h-full w-full bg-[#05060b] text-white overflow-hidden md:cursor-none [&_*]:md:cursor-none select-none"
    >
      {/* River-Flowing Mouse-Repelling Particle Background */}
      <canvas ref={starCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Floating Music-Note Cursor (OS mouse hidden everywhere on desktop) */}
      {cursorPos.visible && (
        <div
          style={{
            transform: `translate3d(${cursorPos.x - 10}px, ${cursorPos.y - 12}px, 0)`,
          }}
          className="hidden md:flex fixed top-0 left-0 z-[80] pointer-events-none items-center justify-center"
        >
          <span
            className={`text-xl font-bold drop-shadow-[0_0_10px_rgba(255,255,255,0.65)] transition-transform ${
              music.isPlaying ? 'animate-bounce text-white' : 'text-white/70'
            }`}
          >
            {music.isPlaying ? '♫' : '♪'}
          </span>
        </div>
      )}

      {/* Left-Edge Docked Handle when Drawer is Auto-Hidden */}
      {!drawerOpen && (
        <div
          onMouseEnter={revealDrawer}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-30 flex items-center pl-1 pr-2 py-6 group"
          title="移入展开歌曲队列"
        >
          <div className="w-1.5 h-16 rounded-full bg-white/20 group-hover:bg-white/60 group-hover:h-24 transition-all duration-300" />
        </div>
      )}

      {/* Left Floating Dark Card: Collapsible 歌单 (Left) + 歌曲清单队列 (Right) */}
      <aside
        onMouseEnter={revealDrawer}
        onMouseLeave={scheduleHideDrawer}
        className={`absolute left-4 sm:left-6 top-6 bottom-20 z-30 rounded-2xl border border-white/15 bg-[#0a0c13]/92 backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden transition-all duration-300 ease-out ${
          showPlaylists ? 'w-[340px] sm:w-[400px]' : 'w-[240px] sm:w-[270px]'
        } ${
          drawerOpen
            ? 'translate-x-0 scale-100 opacity-100'
            : '-translate-x-[115%] scale-95 opacity-0 pointer-events-none'
        }`}
      >
        {/* Header with Collapsible 歌单 Toggle */}
        <div className="px-3.5 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPlaylists((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-all ${
              showPlaylists
                ? 'bg-white/12 border-white/35 text-white'
                : 'bg-white/[0.04] border-white/12 text-white/75 hover:bg-white/10 hover:text-white'
            }`}
            title={showPlaylists ? '收起歌单列表' : '点击展开歌单列表'}
          >
            <span>{activePlaylistName}</span>
            <ChevronRight
              className={`w-3.5 h-3.5 transition-transform duration-300 ${showPlaylists ? 'rotate-90' : ''}`}
            />
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDrawerPinned((p) => !p)}
              className={`p-1.5 rounded-lg border text-xs transition-all ${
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
              className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 hover:border-white/25 text-white/70 hover:text-white transition-all"
              title="随机播放"
            >
              <Shuffle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Body: Collapsible Playlists Column (Left) + Song Queue (Right) */}
        <div className="flex-1 flex min-h-0">
          {/* Collapsible Playlists Column */}
          <div
            className={`shrink-0 overflow-y-auto overflow-x-hidden transition-all duration-300 ease-out [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${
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
                      ? 'bg-white/10 border-white/45 text-white shadow-sm'
                      : 'bg-transparent border-transparent text-white/55 hover:bg-white/[0.04] hover:border-white/12 hover:text-white/85'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{pl.name}</div>
                </button>
              );
            })}
          </div>

          {/* Song Queue Column (Dark, No Index Numbers, Border on Selected) */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {music.songs.map((song, idx) => {
              const active = song.id === music.activeSong.id;
              return (
                <button
                  key={`${song.id}-${idx}`}
                  type="button"
                  onClick={() => musicPlayerEngine.playSong(song)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all duration-200 ${
                    active
                      ? 'bg-white/10 border-white/45 text-white shadow-sm'
                      : 'bg-transparent border-transparent text-white/65 hover:bg-white/[0.04] hover:border-white/12 hover:text-white/90'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{song.name}</div>
                    <div className="text-[10px] text-white/40 truncate mt-0.5">{song.artist}</div>
                  </div>
                  {active && music.isPlaying && (
                    <span className="text-xs text-white/80 animate-pulse shrink-0">♫</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Center Stage (Top Title + Lyrics shift right together when drawer opens) */}
      <div
        className={`relative z-10 h-full w-full flex flex-col items-center justify-between pt-5 pb-20 transition-all duration-300 ease-out ${
          drawerOpen ? (showPlaylists ? 'lg:pl-[410px]' : 'lg:pl-[280px]') : ''
        }`}
      >
        {/* Top Always-Visible Song Title & Artist (Moves together with lyrics) */}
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

        {/* Center Lyrics / Vinyl / Official Outchain */}
        <div className="flex-1 w-full flex items-center justify-center min-h-0">
          {!showOfficialOutchain ? (
            displayMode === 'lyrics' ? (
              <motion.div
                style={{
                  rotateX,
                  rotateY,
                  transformPerspective: 900,
                  transformStyle: 'preserve-3d',
                }}
                className="w-full max-w-3xl"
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
                        onClick={() => musicPlayerEngine.seek(line.time)}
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
            ) : (
              <motion.div
                style={{
                  rotateX,
                  rotateY,
                  transformPerspective: 900,
                }}
                className="flex flex-col items-center justify-center text-center px-6"
              >
                <div
                  onClick={() => musicPlayerEngine.togglePlay()}
                  className="relative w-56 h-56 sm:w-64 sm:h-64 rounded-3xl bg-gradient-to-br from-zinc-900/90 to-black/95 border border-white/12 shadow-[0_24px_70px_rgba(0,0,0,0.85)] flex items-center justify-center"
                >
                  <div
                    className={`w-44 h-44 sm:w-52 sm:h-52 rounded-full border-4 border-zinc-800 shadow-inner flex items-center justify-center ${
                      music.isPlaying ? 'animate-spin [animation-duration:7s]' : ''
                    }`}
                    style={{
                      background:
                        'repeating-radial-gradient(circle at center, #111216 0px, #111216 3px, #23242b 4px, #111216 5px)',
                    }}
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-zinc-800 flex items-center justify-center border border-white/20 shadow-lg">
                      <div className="w-4 h-4 rounded-full bg-zinc-950 border border-white/35" />
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          ) : (
            <div className="w-full max-w-3xl px-6">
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

      {/* Bottom-Edge Docked Handle when Bottom Dock is Auto-Hidden */}
      {!bottomOpen && !bottomPinned && (
        <div
          onMouseEnter={revealBottom}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 z-30 px-10 pt-3 pb-1.5 group"
          title="移入展开播放控制栏"
        >
          <div className="w-36 h-1.5 rounded-full bg-white/20 group-hover:bg-white/55 group-hover:w-48 transition-all duration-300 overflow-hidden">
            <div
              className="h-full rounded-full bg-white/75 transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Bottom Floating Pill Dock (Auto-docks & hides to bottom edge) */}
      <div
        onMouseEnter={revealBottom}
        onMouseLeave={scheduleHideBottom}
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-3xl transition-all duration-300 ${
          bottomOpen || bottomPinned
            ? 'translate-y-0 opacity-100'
            : 'translate-y-[calc(100%+28px)] opacity-0 pointer-events-none'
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

          {/* Left: Mini Dark Icon + Title + Artist */}
          <div className="flex items-center gap-2.5 min-w-0 max-w-[160px] sm:max-w-[200px]">
            <div
              className={`w-9 h-9 rounded-lg shrink-0 bg-white/8 border border-white/15 flex items-center justify-center text-xs text-white/80 ${
                music.isPlaying ? 'animate-pulse' : ''
              }`}
            >
              ♪
            </div>
            <div className="min-w-0">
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
              onClick={() => setDrawerOpen((v) => !v)}
              className={`p-1.5 rounded-full transition-colors ${
                drawerOpen ? 'text-white bg-white/12' : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
              title="显示/隐藏歌单队列"
            >
              <ListMusic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setDisplayMode((m) => (m === 'lyrics' ? 'immersive' : 'lyrics'))}
              className="px-2 py-1 rounded-full text-xs font-medium text-white/85 bg-white/10 hover:bg-white/15 transition-colors"
              title={displayMode === 'lyrics' ? '切换沉浸式胶片' : '切换歌词模式'}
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
