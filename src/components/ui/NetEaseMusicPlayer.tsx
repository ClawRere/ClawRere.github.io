import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ExternalLink,
  Volume2,
  VolumeX,
  ListMusic,
  Music2,
} from 'lucide-react';
import { NETEASE_PLAYLISTS } from '@/lib/musicStore';
import { musicPlayerEngine, type UnifiedMusicState } from '@/lib/musicPlayerEngine';

export { NETEASE_PLAYLISTS };

export const NetEaseMusicPlayer: React.FC = () => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [isOnMusicPage, setIsOnMusicPage] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'playlists' | 'songs'>('none');
  const [music, setMusic] = useState<UnifiedMusicState>(() => musicPlayerEngine.state);
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelAutoClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleAutoClose = () => {
    cancelAutoClose();
    closeTimerRef.current = setTimeout(() => setActiveDrawer('none'), 800);
  };

  useEffect(() => {
    if (localStorage.getItem('show_music') === 'false') setIsEnabled(false);

    const checkRoute = () => {
      const onMusic = window.location.pathname.startsWith('/entertain/music');
      setIsOnMusicPage(onMusic);
      if (onMusic) setActiveDrawer('none');
    };
    checkRoute();
    document.addEventListener('astro:page-load', checkRoute);

    const unsub = musicPlayerEngine.subscribe(setMusic);
    return () => {
      document.removeEventListener('astro:page-load', checkRoute);
      unsub();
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

  const currentLyricText =
    music.lyrics[activeLyricIdx]?.text || `${music.activeSong.name} - ${music.activeSong.artist}`;
  const progressPct = music.duration > 0 ? Math.min(100, (music.currentTime / music.duration) * 100) : 0;

  if (!isEnabled) return null;

  return (
    <div
      onMouseEnter={cancelAutoClose}
      onMouseLeave={scheduleAutoClose}
      className={`fixed left-4 z-50 flex-col items-start gap-2 ${
        isOnMusicPage ? 'hidden md:flex bottom-5' : 'flex bottom-5'
      }`}
    >
      {/* Direct Left Drawer: Playlists (点击胶囊左边直接展开歌单清单) */}
      {activeDrawer === 'playlists' && (
        <div className="w-60 rounded-2xl border border-white/15 bg-zinc-950/95 backdrop-blur-2xl text-white p-2.5 shadow-2xl space-y-2">
          <div className="flex items-center justify-between px-1.5 pb-1 border-b border-white/10">
            <span className="text-[11px] font-mono text-white/60">歌单清单</span>
            <a
              href="/entertain/music"
              onClick={() => setActiveDrawer('none')}
              className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200 transition-colors"
              title="进入音乐馆（保持当前播放不断音）"
            >
              <span>进入音乐馆</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="space-y-1 max-h-56 overflow-y-auto">
            {NETEASE_PLAYLISTS.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => musicPlayerEngine.selectPlaylist(pl.id)}
                className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                  pl.id === music.playlistId ? 'bg-rose-500 text-white font-semibold' : 'hover:bg-white/10 text-white/75'
                }`}
              >
                <div className="truncate">{pl.name}</div>
                <div className="text-[10px] opacity-60 truncate">{pl.desc}</div>
              </button>
            ))}
          </div>
          <div className="pt-1.5 border-t border-white/10 flex items-center gap-2 px-1">
            <button
              type="button"
              onClick={() => musicPlayerEngine.toggleMute()}
              className="text-white/75 hover:text-white"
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
              className="flex-1 accent-rose-400 cursor-pointer"
            />
            <span className="text-[10px] font-mono text-white/55 w-8 text-right">
              {Math.round((music.isMuted ? 0 : music.volume) * 100)}%
            </span>
          </div>
        </div>
      )}

      {/* Direct Right Drawer: Songs (点击胶囊右边直接展开歌曲清单) */}
      {activeDrawer === 'songs' && (
        <div className="w-64 rounded-2xl border border-white/15 bg-zinc-950/95 backdrop-blur-2xl text-white p-2.5 shadow-2xl space-y-2">
          <div className="flex items-center justify-between px-1.5 pb-1 border-b border-white/10">
            <span className="text-[11px] font-mono text-white/60">歌曲清单</span>
            <a
              href="/entertain/music"
              onClick={() => setActiveDrawer('none')}
              className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200 transition-colors"
              title="进入音乐馆（保持当前播放不断音）"
            >
              <span>进入音乐馆</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="space-y-1 max-h-56 overflow-y-auto">
            {music.songs.map((s, idx) => {
              const active = s.id === music.activeSong.id;
              return (
                <button
                  key={`${s.id}-${idx}`}
                  type="button"
                  onClick={() => musicPlayerEngine.playSong(s)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left text-xs transition-colors ${
                    active ? 'bg-rose-500/20 text-rose-200 font-medium' : 'hover:bg-white/10 text-white/75'
                  }`}
                >
                  <span className="truncate">{s.name}</span>
                  <span className="text-[10px] opacity-55 shrink-0 ml-2">{s.artist}</span>
                </button>
              );
            })}
          </div>
          <div className="pt-1.5 border-t border-white/10 flex items-center gap-2 px-1">
            <button
              type="button"
              onClick={() => musicPlayerEngine.toggleMute()}
              className="text-white/75 hover:text-white"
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
              className="flex-1 accent-rose-400 cursor-pointer"
            />
            <span className="text-[10px] font-mono text-white/55 w-8 text-right">
              {Math.round((music.isMuted ? 0 : music.volume) * 100)}%
            </span>
          </div>
        </div>
      )}

      {/* Minimal Capsule: Prominent Glowing Edge + Interactive Motion */}
      <div
        style={{ transform: 'scale(var(--pill-scale, 1))', transformOrigin: 'bottom left' }}
        className={`relative group flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-zinc-900/95 via-[#141622]/95 to-zinc-950/95 border border-white/35 ring-1 ring-white/20 backdrop-blur-2xl text-white transition-all duration-300 ease-out overflow-hidden hover:scale-[1.03] hover:border-white/60 hover:ring-rose-400/45 active:scale-[0.98] ${
          music.isPlaying
            ? 'shadow-[0_10px_34px_rgba(0,0,0,0.75),0_0_24px_rgba(244,63,94,0.28)]'
            : 'shadow-[0_10px_30px_rgba(0,0,0,0.7),0_0_16px_rgba(255,255,255,0.12)]'
        }`}
      >
        {/* Real-time synced progress bar */}
        <div
          className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-white/10 pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-rose-400 transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Left Zone: Click to directly open 歌单清单 */}
        <button
          type="button"
          onClick={() => setActiveDrawer((d) => (d === 'playlists' ? 'none' : 'playlists'))}
          className={`flex items-center gap-1.5 pl-1.5 pr-2 py-0.5 rounded-full text-xs font-medium transition-colors ${
            activeDrawer === 'playlists' ? 'bg-rose-500/25 text-rose-200' : 'hover:bg-white/10 text-white/90'
          }`}
          title="点击展开歌单清单"
        >
          <ListMusic className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span className="max-w-[105px] truncate">{music.activeSong.name}</span>
        </button>

        {/* Center Zone: Prev / Play-Pause / Next */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => musicPlayerEngine.playOffset(-1)}
            className="p-1 rounded-full hover:bg-white/15 text-white/80 hover:text-white transition-colors"
            title="上一曲"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => musicPlayerEngine.togglePlay()}
            className="w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center transition-colors"
            title={music.isPlaying ? '暂停' : '播放'}
          >
            {music.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5 fill-current" />}
          </button>
          <button
            type="button"
            onClick={() => musicPlayerEngine.playOffset(1)}
            className="p-1 rounded-full hover:bg-white/15 text-white/80 hover:text-white transition-colors"
            title="下一曲"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right Zone: Button on left of lyrics; clicking anywhere on right (collapsed or expanded) opens 歌曲清单 */}
        <button
          type="button"
          onClick={() => setActiveDrawer((d) => (d === 'songs' ? 'none' : 'songs'))}
          className={`flex items-center gap-1 pl-2 pr-2 py-0.5 rounded-full text-xs transition-colors shrink-0 ${
            activeDrawer === 'songs' ? 'bg-rose-500/25 text-rose-200' : 'hover:bg-white/10 text-white/75 hover:text-white'
          }`}
          title="点击展开歌曲清单"
        >
          <Music2 className="w-3.5 h-3.5 shrink-0" />
          <span className="max-w-0 group-hover:max-w-[200px] overflow-hidden whitespace-nowrap text-[11px] text-rose-300/90 transition-all duration-300 ease-out">
            <span className="pl-1.5 border-l border-white/15">{music.errorMsg || currentLyricText}</span>
          </span>
        </button>
      </div>
    </div>
  );
};
