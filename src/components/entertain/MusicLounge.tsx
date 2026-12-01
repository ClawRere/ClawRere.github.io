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
  UserCheck,
  UserPlus,
  Lock,
  LogOut,
  QrCode,
  ExternalLink,
} from 'lucide-react';
import { NETEASE_PLAYLISTS } from '@/lib/musicStore';
import {
  musicPlayerEngine,
  type UnifiedMusicState,
  type MusicPlatform,
} from '@/lib/musicPlayerEngine';
import {
  createNetEaseQRSession,
  checkNetEaseQRStatus,
  searchSongs,
  type SongItem,
  type QRSession,
} from '@/lib/musicCatalog';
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
  const [showPlaylists, setShowPlaylists] = useState(false); // 歌单默认折叠，点击展开
  const [bottomOpen, setBottomOpen] = useState(true);
  const [bottomPinned, setBottomPinned] = useState(false);
  const [showOfficialOutchain, setShowOfficialOutchain] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SongItem[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [activePlatform, setActivePlatform] = useState<MusicPlatform>('qq');
  const [accUid, setAccUid] = useState('');
  const [accNickname, setAccNickname] = useState('');
  const [accStatusMsg, setAccStatusMsg] = useState('');
  const [accLoading, setAccLoading] = useState(false);
  const [topAccountOpen, setTopAccountOpen] = useState<'none' | 'down' | 'side'>('none');
  const [nearRightMid, setNearRightMid] = useState(false);

  const [qrSession, setQrSession] = useState<QRSession | null>(null);
  const [qrStatusText, setQrStatusText] = useState('');
  const [customQrApi, setCustomQrApi] = useState('');

  const drawerHoverRef = useRef(false);
  const bottomHoverRef = useRef(false);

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
    const unsub = musicPlayerEngine.subscribe(setMusic);

    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      // 移动端底部默认不收起
      setBottomPinned(true);
      setBottomOpen(true);
    }

    // 刚进入页面时全部展示，1s 后自动收起（移动端仅收起左侧抽屉，底部保持展开）
    const introTimer = setTimeout(() => {
      if (!drawerHoverRef.current) setDrawerOpen(false);
      if (!isMobile && !bottomHoverRef.current) setBottomOpen(false);
    }, 1000);

    return () => {
      clearTimeout(introTimer);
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
    drawerHoverRef.current = true;
    if (drawerTimerRef.current) clearTimeout(drawerTimerRef.current);
    setDrawerOpen(true);
  };

  const scheduleHideDrawer = () => {
    drawerHoverRef.current = false;
    if (drawerPinned) return;
    if (drawerTimerRef.current) clearTimeout(drawerTimerRef.current);
    drawerTimerRef.current = setTimeout(() => setDrawerOpen(false), 450);
  };

  const revealBottom = () => {
    bottomHoverRef.current = true;
    if (bottomTimerRef.current) clearTimeout(bottomTimerRef.current);
    setBottomOpen(true);
  };

  const scheduleHideBottom = () => {
    bottomHoverRef.current = false;
    if (bottomPinned) return;
    if (bottomTimerRef.current) clearTimeout(bottomTimerRef.current);
    bottomTimerRef.current = setTimeout(() => setBottomOpen(false), 600);
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    mouseRef.current = { x: mx, y: my, active: true };
    setCursorPos({ x: e.clientX, y: e.clientY, visible: true });
    tiltX.set(e.clientX / window.innerWidth - 0.5);
    tiltY.set(e.clientY / window.innerHeight - 0.5);
    if (e.clientX <= 28) revealDrawer();
    if (window.innerHeight - e.clientY <= 48) revealBottom();
    setNearRightMid(rect.width - mx <= 210 && Math.abs(my - rect.height / 2) <= 130);
  };

  const activePlaylistName =
    NETEASE_PLAYLISTS.find((p) => p.id === music.playlistId)?.name ||
    (music.playlistId.startsWith('qq:') ? 'QQ 音乐歌单' : '精选歌单');

  const activeAccount =
    music.accounts.qq || music.accounts.netease || music.accounts.bodian || null;
  const connectedCount = activeAccount ? 1 : 0;

  const currentIdx = music.songs.findIndex((s) => s.id === music.activeSong.id);
  const nextSong =
    music.songs.length > 0
      ? music.songs[(Math.max(0, currentIdx) + 1) % music.songs.length]
      : null;

  // Real QR Code login session & polling when Account Modal is open for NetEase
  useEffect(() => {
    if (!showAccountModal || activeAccount || activePlatform !== 'netease') {
      setQrSession(null);
      setQrStatusText('');
      return;
    }
    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const initQR = async () => {
      setQrStatusText('正在生成授权二维码...');
      const session = await createNetEaseQRSession(customQrApi);
      if (cancelled) return;
      if (!session) {
        setQrSession(null);
        setQrStatusText('公共扫码接口暂不可达，可使用下方官方跳转或 UID 一键同步');
        return;
      }
      setQrSession(session);
      setQrStatusText('请使用网易云音乐 App 扫码授权（已登录 App 可直接确认）');

      pollTimer = setInterval(async () => {
        if (cancelled) return;
        const st = await checkNetEaseQRStatus(session);
        if (cancelled) return;
        if (st.code === 800) {
          setQrStatusText('二维码已过期，请点击刷新');
          if (pollTimer) clearInterval(pollTimer);
        } else if (st.code === 801) {
          setQrStatusText('等待手机 App 扫码...');
        } else if (st.code === 802) {
          setQrStatusText('已扫码，请在手机端点击「确认登录」');
        } else if (st.code === 803) {
          if (pollTimer) clearInterval(pollTimer);
          setQrStatusText('授权成功！正在获取账号歌单...');
          await musicPlayerEngine.connectAccount({
            platform: 'netease',
            uid: st.uid || 'netease-qr',
            nickname: st.nickname || '网易云扫码用户',
            cookie: st.cookie,
          });
          setShowAccountModal(false);
        }
      }, 2200);
    };

    initQR();
    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [showAccountModal, activePlatform, activeAccount, customQrApi]);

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
      const res = await searchSongs(q, !!music.accounts.qq);
      setSearchResults(res);
      setIsSearching(false);
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery, music.accounts.qq]);

  const handleConnectAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accUid.trim()) {
      setAccStatusMsg('请填写账号 ID / QQ 号');
      return;
    }
    setAccLoading(true);
    setAccStatusMsg('');
    const res = await musicPlayerEngine.connectAccount({
      platform: activePlatform,
      uid: accUid.trim(),
      nickname: accNickname.trim(),
    });
    setAccLoading(false);
    setAccStatusMsg(res.msg);
  };

  const displayedSongs = searchResults !== null ? searchResults : music.songs;

  return (
    <div
      onClick={() => {
        if (music.isPlaying) musicPlayerEngine.togglePlay();
      }}
      onMouseMove={handleStageMouseMove}
      onMouseLeave={() => {
        mouseRef.current.active = false;
        setCursorPos((c) => ({ ...c, visible: false }));
        setNearRightMid(false);
        tiltX.set(0);
        tiltY.set(0);
        scheduleHideDrawer();
        scheduleHideBottom();
      }}
      className="relative h-full w-full bg-[#05060b] text-white overflow-hidden md:cursor-none [&_*]:md:cursor-none select-none"
    >
      {/* River-Flowing Mouse-Repelling Particle Background */}
      <canvas ref={starCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Top-Right Account Info (Expandable downwards from top OR sideways from right) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-4 right-4 sm:right-6 z-30 flex flex-col items-end gap-2"
      >
        <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0a0c13]/85 backdrop-blur-xl px-3 py-1.5 shadow-lg">
          <button
            type="button"
            onClick={() => {
              if (!activeAccount) setShowAccountModal(true);
              else setTopAccountOpen((v) => (v === 'down' ? 'none' : 'down'));
            }}
            className="inline-flex items-center gap-1.5 text-xs text-white/85 hover:text-white transition-colors"
            title={activeAccount ? '向下展开账号信息' : '点击登录音乐账号'}
          >
            {activeAccount ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="max-w-[110px] truncate font-medium">
                  {activeAccount.platform === 'qq'
                    ? 'QQ'
                    : activeAccount.platform === 'netease'
                    ? '网易'
                    : '波点'}{' '}
                  · {activeAccount.nickname}
                </span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5 text-white/65" />
                <span>登录账号</span>
              </>
            )}
          </button>

          {activeAccount && (
            <button
              type="button"
              onClick={() => setTopAccountOpen((v) => (v === 'side' ? 'none' : 'side'))}
              className="pl-1.5 border-l border-white/15 text-white/60 hover:text-white transition-colors"
              title="右侧展开账号数据"
            >
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  topAccountOpen === 'side' ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}
        </div>

        {/* Top-Downward Expanded Account Panel */}
        {activeAccount && topAccountOpen === 'down' && (
          <div className="w-64 rounded-2xl border border-white/15 bg-[#0b0d14]/95 backdrop-blur-2xl p-3.5 shadow-2xl space-y-2.5 text-left">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{activeAccount.nickname}</div>
                <div className="text-[10px] font-mono text-white/45 truncate">UID: {activeAccount.uid}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  musicPlayerEngine.disconnectAccount(activeAccount.platform);
                  setTopAccountOpen('none');
                }}
                className="text-[11px] text-rose-300 hover:text-rose-200 px-2 py-1 rounded-lg bg-rose-500/15"
              >
                退出
              </button>
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {activeAccount.playlists.length > 0 ? (
                activeAccount.playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={async () => {
                      await musicPlayerEngine.loadAccountPlaylist(pl);
                      setDrawerOpen(true);
                      setTopAccountOpen('none');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/12 border border-white/8 text-xs truncate transition-colors"
                  >
                    {pl.name}
                  </button>
                ))
              ) : (
                <div className="text-[11px] text-white/45">暂无同步歌单，可用左侧搜索搜歌</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setTopAccountOpen('none');
                setShowAccountModal(true);
              }}
              className="w-full py-1.5 rounded-xl bg-white/8 hover:bg-white/15 text-[11px] text-white/80 transition-colors"
            >
              管理 / 切换唯一账号
            </button>
          </div>
        )}
      </div>

      {/* Right-Side Expanded Account Drawer */}
      {activeAccount && topAccountOpen === 'side' && (
        <aside
          onClick={(e) => e.stopPropagation()}
          className="absolute top-16 right-4 sm:right-6 bottom-24 w-64 z-30 rounded-2xl border border-white/15 bg-[#0b0d14]/95 backdrop-blur-2xl p-4 shadow-2xl flex flex-col gap-3"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{activeAccount.nickname}</div>
              <div className="text-[10px] font-mono text-emerald-300/80 truncate">仅本浏览器本地存储</div>
            </div>
            <button
              type="button"
              onClick={() => setTopAccountOpen('none')}
              className="p-1 rounded-full hover:bg-white/10 text-white/60 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {activeAccount.playlists.length > 0 ? (
              activeAccount.playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={async () => {
                    await musicPlayerEngine.loadAccountPlaylist(pl);
                    setDrawerOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/8 hover:border-white/30 text-xs transition-all"
                >
                  <div className="truncate font-medium">{pl.name}</div>
                  {pl.count !== undefined && (
                    <div className="text-[10px] text-white/40 mt-0.5">{pl.count} 首</div>
                  )}
                </button>
              ))
            ) : (
              <div className="text-xs text-white/45 py-4 text-center">暂无公开歌单</div>
            )}
          </div>
          <div className="flex gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setTopAccountOpen('none');
                setShowAccountModal(true);
              }}
              className="flex-1 py-1.5 rounded-xl bg-white/10 hover:bg-white/18 text-[11px]"
            >
              切换账号
            </button>
            <button
              type="button"
              onClick={() => {
                musicPlayerEngine.disconnectAccount(activeAccount.platform);
                setTopAccountOpen('none');
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[11px]"
            >
              退出
            </button>
          </div>
        </aside>
      )}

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

      {/* Left-Edge Docked Handle: > 歌单 */}
      {!drawerOpen && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            revealDrawer();
          }}
          onMouseEnter={revealDrawer}
          className="absolute left-2 top-1/2 -translate-y-1/2 z-30 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-medium text-white/80 backdrop-blur-md transition-all"
          title="移入或点击展开歌单"
        >
          <ChevronRight className="w-3.5 h-3.5" />
          <span>歌单</span>
        </div>
      )}

      {/* Left Floating Dark Card: Collapsible 歌单 (Left) + 歌曲清单队列 (Right) */}
      <aside
        onClick={(e) => e.stopPropagation()}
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
              onClick={() => setShowAccountModal(true)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] transition-all ${
                connectedCount > 0
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/[0.04] border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
              title="连接 QQ 音乐 / 网易云 / 波点音乐账号（仅本浏览器本地存储）"
            >
              {connectedCount > 0 ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
              <span>账号</span>
            </button>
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

        {/* Search Input inside Left Drawer */}
        <div className="px-3 py-2 border-b border-white/8 shrink-0">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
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
                      ? 'bg-white/12 border-white/45 text-white shadow-sm'
                      : 'bg-transparent border-transparent text-white/55 hover:bg-white/10 hover:border-white/30 hover:text-white hover:translate-x-1'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{pl.name}</div>
                </button>
              );
            })}
          </div>

          {/* Song Queue / Search Results Column (Dark, No Index Numbers, Border on Selected) */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {isSearching ? (
              <div className="py-8 text-center text-xs text-white/45">正在搜索全网曲库...</div>
            ) : displayedSongs.length === 0 ? (
              <div className="py-8 text-center text-xs text-white/45">未找到匹配歌曲</div>
            ) : (
              displayedSongs.map((song, idx) => {
                const active = song.id === music.activeSong.id;
                return (
                  <button
                    key={`${song.source || 'ne'}-${song.id}-${idx}`}
                    type="button"
                    onClick={() => musicPlayerEngine.playSong(song)}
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
              })
            )}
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
            ) : (
              <ImmersiveVisualizer
                isPlaying={music.isPlaying}
                currentLyric={music.lyrics[activeLyricIdx]?.text || music.activeSong.name}
                onTogglePlay={() => musicPlayerEngine.togglePlay()}
              />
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

      {/* Right-Middle Proximity Next-Song Button (Lyrics Mode) */}
      {displayMode === 'lyrics' && !showOfficialOutchain && nextSong && (
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseEnter={() => setNearRightMid(true)}
          className={`hidden sm:flex absolute right-5 sm:right-8 top-1/2 -translate-y-1/2 z-20 transition-all duration-300 ${
            nearRightMid ? 'opacity-100 translate-x-0 pointer-events-auto' : 'opacity-0 translate-x-3 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => musicPlayerEngine.playOffset(1)}
            className="flex items-center gap-2 px-3 py-2 rounded-2xl border border-white/15 bg-[#0a0c13]/85 hover:bg-white/12 hover:border-white/35 backdrop-blur-xl shadow-xl transition-all max-w-[180px]"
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

      {/* Bottom-Edge Docked Handle: > 控制台 */}
      {!bottomOpen && !bottomPinned && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            revealBottom();
          }}
          onMouseEnter={revealBottom}
          className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-medium text-white/80 backdrop-blur-md transition-all"
          title="移入或点击展开控制台"
        >
          <ChevronRight className="w-3.5 h-3.5 -rotate-90" />
          <span>控制台</span>
        </div>
      )}

      {/* Bottom Floating Pill Dock (Auto-docks & hides to bottom edge) */}
      <div
        onClick={(e) => e.stopPropagation()}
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

            <button
              type="button"
              onClick={() => setShowAccountModal(true)}
              className={`p-1.5 rounded-full transition-colors ${
                connectedCount > 0 ? 'text-emerald-300 bg-emerald-500/15' : 'text-white/55 hover:text-white hover:bg-white/10'
              }`}
              title="QQ音乐 / 网易云 / 波点音乐账号"
            >
              {connectedCount > 0 ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Right: Time */}
          <div className="hidden md:block text-[11px] font-mono text-white/45 shrink-0">
            {formatTime(music.currentTime)} / {formatTime(music.duration)}
          </div>
        </div>
      </div>

      {/* Multi-Platform Music Account Modal (仅允许登录一类账号 · 点击空白处不关闭) */}
      {showAccountModal && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 !cursor-auto [&_*]:!cursor-auto"
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#0e1018] text-white p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <span>音乐账号 · 数据中心</span>
                </h3>
                <p className="text-[11px] text-emerald-300/85 flex items-center gap-1 mt-1">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>仅允许登录一类账号 · 仅保存在当前浏览器本地，绝不同步他人</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="p-1.5 rounded-full bg-white/8 hover:bg-white/15 text-white/70 hover:text-white !cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Platform Tabs */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'qq', label: 'QQ 音乐' },
                  { id: 'netease', label: '网易云音乐' },
                  { id: 'bodian', label: '波点音乐' },
                ] as const
              ).map((tab) => {
                const isConnected = !!music.accounts[tab.id];
                const isActive = activePlatform === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActivePlatform(tab.id);
                      setAccStatusMsg('');
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all !cursor-pointer ${
                      isActive
                        ? 'bg-white/14 border-white/40 text-white'
                        : 'bg-white/[0.04] border-white/10 text-white/60 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {isConnected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                  </button>
                );
              })}
            </div>

            {/* Connected Account Data View OR Login Form */}
            {music.accounts[activePlatform] ? (
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">
                      {music.accounts[activePlatform]!.nickname}
                    </div>
                    <div className="text-[11px] font-mono text-white/45 mt-0.5">
                      账号/UID：{music.accounts[activePlatform]!.uid} · 连接于{' '}
                      {music.accounts[activePlatform]!.connectedAt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => musicPlayerEngine.disconnectAccount(activePlatform)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs text-rose-200 shrink-0 !cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>退出</span>
                  </button>
                </div>

                {/* Account Playlists Data */}
                <div className="pt-2 border-t border-white/8 space-y-2">
                  <div className="text-[11px] font-mono text-white/50">
                    账号内同步歌单 ({music.accounts[activePlatform]!.playlists.length})
                  </div>
                  {music.accounts[activePlatform]!.playlists.length > 0 ? (
                    <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                      {music.accounts[activePlatform]!.playlists.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={async () => {
                            await musicPlayerEngine.loadAccountPlaylist(pl);
                            setDrawerOpen(true);
                            setShowAccountModal(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/8 hover:border-white/30 text-left transition-all !cursor-pointer"
                        >
                          <span className="text-xs font-medium truncate">{pl.name}</span>
                          <span className="text-[10px] font-mono text-white/45 shrink-0 ml-2">
                            {pl.count ? `${pl.count} 首 · ` : ''}点击载入
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-white/45 py-2">
                      暂无公开歌单记录，可直接通过左侧搜索框搜播曲库。
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleConnectAccount} className="space-y-3">
                {/* Real App-Auth QR Code Scan + Official Platform Login Jump */}
                <div className="flex items-center gap-4 p-3 rounded-2xl border border-white/10 bg-white/[0.03]">
                  <div className="w-24 h-24 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                        activePlatform === 'netease' && qrSession
                          ? qrSession.qrUrl
                          : activePlatform === 'qq'
                          ? 'https://y.qq.com/'
                          : activePlatform === 'netease'
                          ? 'https://music.163.com/login'
                          : 'https://bodian.kuwo.cn/'
                      )}`}
                      alt="App 授权扫码登录"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="text-xs font-semibold flex items-center gap-1.5 text-white/90">
                      <QrCode className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span>
                        {activePlatform === 'qq'
                          ? 'QQ 音乐 App 扫码直接授权'
                          : activePlatform === 'netease'
                          ? '网易云 App 扫码直接授权'
                          : '波点音乐 App 扫码直接授权'}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/55 leading-relaxed">
                      {activePlatform === 'netease' && qrStatusText
                        ? qrStatusText
                        : '手机端已登录对应 App 时，扫码即可直接确认授权（无需重输密码）。'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <a
                        href={
                          activePlatform === 'qq'
                            ? 'https://y.qq.com/'
                            : activePlatform === 'netease'
                            ? 'https://music.163.com/#/login'
                            : 'https://bodian.kuwo.cn/'
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/18 border border-white/15 text-[11px] font-medium text-white transition-colors !cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>跳转平台登录</span>
                      </a>
                      {activePlatform === 'netease' && (
                        <input
                          type="text"
                          value={customQrApi}
                          onChange={(e) => setCustomQrApi(e.target.value)}
                          placeholder="可选 Mineradio API 地址"
                          className="px-2 py-1 rounded-lg bg-white/[0.05] border border-white/12 text-[10px] text-white w-36 focus:outline-none !cursor-text"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Account UID Auto-Discovery (No manual Cookie or Playlist ID) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-white/55 mb-1">
                      {activePlatform === 'qq'
                        ? 'QQ 号 / 音乐账号 *'
                        : activePlatform === 'netease'
                        ? '网易云 UID *'
                        : '波点音乐账号 / ID *'}
                    </label>
                    <input
                      type="text"
                      value={accUid}
                      onChange={(e) => setAccUid(e.target.value)}
                      placeholder={activePlatform === 'netease' ? '例如：32953014' : '输入账号 ID 自动识别歌单'}
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/12 text-xs text-white focus:outline-none focus:border-white/40 !cursor-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/55 mb-1">昵称备注（可选）</label>
                    <input
                      type="text"
                      value={accNickname}
                      onChange={(e) => setAccNickname(e.target.value)}
                      placeholder="仅本地展示"
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/12 text-xs text-white focus:outline-none focus:border-white/40 !cursor-text"
                    />
                  </div>
                </div>

                {accStatusMsg && (
                  <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 rounded-xl px-3 py-2">
                    {accStatusMsg}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAccountModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-medium text-white/80 transition-colors !cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={accLoading}
                    className="flex-1 py-2.5 rounded-xl bg-white text-zinc-950 font-semibold text-xs hover:bg-white/90 transition-colors disabled:opacity-50 !cursor-pointer"
                  >
                    {accLoading ? '正在自动识别账号歌单...' : '登录并自动获取账号歌单（仅本地保存）'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
