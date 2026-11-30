import React, { useState, useEffect, useRef } from 'react';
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
  const [drawerPinned, setDrawerPinned] = useState(false); // 默认自动吸附隐藏
  const [bottomOpen, setBottomOpen] = useState(false);
  const [bottomPinned, setBottomPinned] = useState(false); // 底部控制栏默认自动吸附隐藏
  const [drawerTab, setDrawerTab] = useState<'queue' | 'playlists'>('queue');
  const [showOfficialOutchain, setShowOfficialOutchain] = useState(false);

  const bottomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drawerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Custom bouncing music-note cursor
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -100,
    y: -100,
    visible: false,
  });

  const starCanvasRef = useRef<HTMLCanvasElement>(null);
  const lyricsBoxRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return musicPlayerEngine.subscribe(setMusic);
  }, []);

  // Starfield background canvas (MineRadio aesthetic)
  useEffect(() => {
    const canvas = starCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 180 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.4 + 0.3,
      a: Math.random() * 0.65 + 0.15,
      vx: (Math.random() - 0.5) * 0.12,
      vy: (Math.random() - 0.5) * 0.12,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const s of stars) {
        s.x = (s.x + s.vx + canvas.width) % canvas.width;
        s.y = (s.y + s.vy + canvas.height) % canvas.height;
        ctx.fillStyle = `rgba(255, 255, 255, ${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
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

  // Auto-scroll lyrics so active line stays slightly above center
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
    setCursorPos({ x: e.clientX, y: e.clientY, visible: true });
    if (e.clientX <= 28) revealDrawer();
    if (window.innerHeight - e.clientY <= 48) revealBottom();
  };

  return (
    <div
      onMouseMove={handleStageMouseMove}
      onMouseLeave={() => {
        setCursorPos((c) => ({ ...c, visible: false }));
        scheduleHideDrawer();
        scheduleHideBottom();
      }}
      className="relative h-screen w-full bg-[#05060b] text-white overflow-hidden md:cursor-none select-none"
    >
      {/* Starry Night Background Canvas */}
      <canvas ref={starCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Subtle Ambient Glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full blur-[150px] opacity-15 pointer-events-none transition-colors duration-700"
        style={{ background: music.activeSong.accent }}
      />

      {/* Floating Music-Note Cursor that bounces to the beat */}
      {cursorPos.visible && (
        <div
          style={{
            transform: `translate3d(${cursorPos.x - 10}px, ${cursorPos.y - 12}px, 0)`,
          }}
          className="hidden md:flex fixed top-0 left-0 z-[80] pointer-events-none items-center justify-center"
        >
          <span
            className={`text-xl font-bold drop-shadow-[0_0_10px_rgba(244,63,94,0.85)] transition-transform ${
              music.isPlaying ? 'animate-bounce text-rose-400' : 'text-white/80'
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
          className="fixed left-0 top-1/2 -translate-y-1/2 z-30 flex items-center pl-1 pr-2 py-6 cursor-pointer group"
          title="移入展开歌单 / 队列"
        >
          <div className="w-1.5 h-16 rounded-full bg-white/20 group-hover:bg-rose-400/80 group-hover:h-24 transition-all duration-300 shadow-[0_0_12px_rgba(255,255,255,0.2)]" />
        </div>
      )}

      {/* MineRadio Floating Left Card: 歌单 / 队列 */}
      <aside
        onMouseEnter={revealDrawer}
        onMouseLeave={scheduleHideDrawer}
        className={`fixed left-4 sm:left-6 top-12 bottom-24 w-72 sm:w-80 z-30 rounded-2xl border border-white/12 bg-[#0d0f17]/88 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden transition-all duration-300 ${
          drawerOpen ? 'translate-x-0 opacity-100' : '-translate-x-[115%] opacity-0 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="px-4 pt-3.5 pb-2.5 border-b border-white/8 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold tracking-wide">歌单 / 队列</div>
            <div className="text-[10px] font-mono text-white/40 mt-0.5">
              QUEUE · {drawerPinned ? '已固定显示' : '鼠标移开自动隐藏'}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDrawerPinned((p) => !p)}
              className={`p-1.5 rounded-lg border text-xs transition-colors ${
                drawerPinned
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-transparent border-white/10 text-white/50 hover:text-white'
              }`}
              title={drawerPinned ? '取消固定（移开自动隐藏）' : '固定面板'}
            >
              {drawerPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={playRandom}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-[11px] text-white/80 transition-colors"
              title="随机播放"
            >
              <Shuffle className="w-3 h-3" />
              <span>随机</span>
            </button>
          </div>
        </div>

        {/* Tabs: 当前队列 | 精选歌单 */}
        <div className="px-4 py-2.5 flex items-center gap-2 border-b border-white/8">
          <button
            type="button"
            onClick={() => setDrawerTab('queue')}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              drawerTab === 'queue'
                ? 'bg-white/15 text-white border border-white/20'
                : 'text-white/55 hover:text-white/85 border border-transparent'
            }`}
          >
            当前队列 ({music.songs.length})
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('playlists')}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              drawerTab === 'playlists'
                ? 'bg-white/15 text-white border border-white/20'
                : 'text-white/55 hover:text-white/85 border border-transparent'
            }`}
          >
            精选歌单 ({NETEASE_PLAYLISTS.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {drawerTab === 'queue'
            ? music.songs.map((song, idx) => {
                const active = song.id === music.activeSong.id;
                return (
                  <button
                    key={`${song.id}-${idx}`}
                    type="button"
                    onClick={() => musicPlayerEngine.playSong(song)}
                    className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-white/10 border-white/25 text-white shadow-sm'
                        : 'bg-white/[0.025] border-white/6 text-white/75 hover:bg-white/[0.07] hover:border-white/15'
                    }`}
                  >
                    <div
                      className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold text-white/90 border border-white/15"
                      style={{ background: song.accent }}
                    >
                      {active && music.isPlaying ? '♫' : String(idx + 1).padStart(2, '0')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{song.name}</div>
                      <div className="text-[10px] text-white/45 truncate mt-0.5">{song.artist}</div>
                    </div>
                  </button>
                );
              })
            : NETEASE_PLAYLISTS.map((pl) => {
                const active = pl.id === music.playlistId;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      musicPlayerEngine.selectPlaylist(pl.id);
                      setDrawerTab('queue');
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-rose-500/20 border-rose-400/45 text-white'
                        : 'bg-white/[0.025] border-white/6 text-white/75 hover:bg-white/[0.07] hover:border-white/15'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{pl.name}</div>
                      <div className="text-[10px] text-white/45 truncate mt-0.5">{pl.desc}</div>
                    </div>
                    {active && <span className="text-[10px] font-mono text-rose-300 shrink-0">当前</span>}
                  </button>
                );
              })}
        </div>
      </aside>

      {/* Main Center Stage */}
      <div
        className={`relative z-10 h-full w-full flex flex-col items-center justify-center pb-24 transition-all duration-300 ${
          drawerOpen ? 'lg:pl-72' : ''
        }`}
      >
        {!showOfficialOutchain ? (
          displayMode === 'lyrics' ? (
            /* MineRadio Center Glowing Auto-Scrolling Lyrics */
            <div
              ref={lyricsBoxRef}
              className="w-full max-w-3xl h-[62vh] overflow-y-auto scrollbar-none px-6 py-28 space-y-5 text-center"
            >
              {music.lyrics.map((line, i) => {
                const isActive = i === activeLyricIdx;
                return (
                  <div
                    key={`${line.time}-${i}`}
                    ref={isActive ? activeLineRef : undefined}
                    onClick={() => musicPlayerEngine.seek(line.time)}
                    className={`cursor-pointer transition-all duration-300 ${
                      isActive
                        ? 'text-2xl sm:text-4xl font-bold text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.65)] scale-[1.03]'
                        : 'text-base sm:text-xl font-medium text-white/35 hover:text-white/70'
                    }`}
                  >
                    {line.text}
                  </div>
                );
              })}
            </div>
          ) : (
            /* Immersive Vinyl / Film Box Mode */
            <div className="flex flex-col items-center justify-center text-center space-y-6 px-6">
              <div
                onClick={() => musicPlayerEngine.togglePlay()}
                className="relative w-56 h-56 sm:w-68 sm:h-68 rounded-3xl bg-gradient-to-br from-zinc-800/80 to-zinc-950/90 border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.85)] flex items-center justify-center cursor-pointer"
              >
                {music.isPlaying && (
                  <div
                    className="absolute inset-3 rounded-full blur-2xl opacity-35 animate-pulse pointer-events-none"
                    style={{ background: music.activeSong.accent }}
                  />
                )}
                <div
                  className={`w-44 h-44 sm:w-52 sm:h-52 rounded-full border-4 border-zinc-700/80 shadow-inner flex items-center justify-center ${
                    music.isPlaying ? 'animate-spin [animation-duration:7s]' : ''
                  }`}
                  style={{
                    background:
                      'repeating-radial-gradient(circle at center, #141418 0px, #141418 3px, #27272d 4px, #141418 5px)',
                  }}
                >
                  <div
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center border-2 border-white/25 shadow-lg"
                    style={{ background: music.activeSong.accent }}
                  >
                    <div className="w-4 h-4 rounded-full bg-zinc-950 border border-white/40" />
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-wide">{music.activeSong.name}</h2>
                <p className="text-xs text-white/50">{music.activeSong.artist}</p>
              </div>
            </div>
          )
        ) : (
          <div className="w-full max-w-3xl px-6">
            <div className="rounded-2xl overflow-hidden bg-white shadow-2xl ring-1 ring-white/15 h-[480px]">
              <iframe
                key={music.playlistId}
                frameBorder="no"
                width="100%"
                height="480"
                src={`https://music.163.com/outchain/player?type=0&id=${/^\d+$/.test(music.playlistId) ? music.playlistId : '711502311'}&auto=0&height=430`}
                className="w-full h-full block"
                title="网易云歌单官方播放器"
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Edge Docked Handle when Bottom Dock is Auto-Hidden */}
      {!bottomOpen && !bottomPinned && (
        <div
          onMouseEnter={revealBottom}
          className="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 px-10 pt-3 pb-1.5 cursor-pointer group"
          title="移入展开播放控制栏"
        >
          <div className="w-36 h-1.5 rounded-full bg-white/20 group-hover:bg-rose-400/80 group-hover:w-48 transition-all duration-300 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{ width: `${progressPct}%`, background: music.activeSong.accent }}
            />
          </div>
        </div>
      )}

      {/* MineRadio Bottom Floating Pill Dock (Auto-docks & hides to bottom edge) */}
      <div
        onMouseEnter={revealBottom}
        onMouseLeave={scheduleHideBottom}
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-3xl transition-all duration-300 ${
          bottomOpen || bottomPinned
            ? 'translate-y-0 opacity-100'
            : 'translate-y-[calc(100%+28px)] opacity-0 pointer-events-none'
        }`}
      >
        <div className="relative rounded-full border border-white/15 bg-[#10121b]/88 backdrop-blur-2xl shadow-[0_16px_50px_rgba(0,0,0,0.75)] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          {/* Sleek Top Progress Line */}
          <div
            onClick={(e) => {
              if (!music.duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              musicPlayerEngine.seek(ratio * music.duration);
            }}
            className="absolute top-0 left-7 right-7 h-[3px] rounded-full bg-white/10 cursor-pointer overflow-hidden"
            title="点击跳转进度"
          >
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{ width: `${progressPct}%`, background: music.activeSong.accent }}
            />
          </div>

          {/* Left: Mini Cover + Title + Artist */}
          <div className="flex items-center gap-2.5 min-w-0 max-w-[160px] sm:max-w-[200px]">
            <div
              className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold border border-white/15 ${
                music.isPlaying ? 'animate-pulse' : ''
              }`}
              style={{ background: music.activeSong.accent }}
            >
              ♪
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{music.activeSong.name}</div>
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
                drawerOpen ? 'text-rose-300 bg-white/10' : 'text-white/65 hover:text-white hover:bg-white/10'
              }`}
              title="显示/隐藏歌单队列"
            >
              <ListMusic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setDisplayMode((m) => (m === 'lyrics' ? 'immersive' : 'lyrics'))}
              className={`px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                displayMode === 'lyrics' ? 'text-white bg-white/12' : 'text-amber-300 bg-white/12'
              }`}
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
                className="w-14 accent-rose-400 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowOfficialOutchain((v) => !v)}
              className="hidden sm:inline-flex p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors"
              title="切换官方外链播放器"
            >
              {showOfficialOutchain ? <ToggleRight className="w-4 h-4 text-rose-400" /> : <ToggleLeft className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setBottomPinned((p) => !p)}
              className={`p-1.5 rounded-full transition-colors ${
                bottomPinned ? 'text-rose-300 bg-white/12' : 'text-white/55 hover:text-white hover:bg-white/10'
              }`}
              title={bottomPinned ? '取消固定底部控制栏（移开自动隐藏）' : '固定底部控制栏'}
            >
              {bottomPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Right: Time */}
          <div className="hidden md:block text-[11px] font-mono text-white/50 shrink-0">
            {formatTime(music.currentTime)} / {formatTime(music.duration)}
          </div>
        </div>
      </div>
    </div>
  );
};
