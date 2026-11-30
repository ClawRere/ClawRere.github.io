import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  ListMusic,
  ToggleLeft,
  ToggleRight,
  Maximize2,
  Minimize2,
  ArrowLeft,
  Sparkles,
  AlignCenter,
  PanelLeftOpen,
  PanelLeftClose,
} from 'lucide-react';
import { NETEASE_PLAYLISTS } from '@/lib/musicStore';
import {
  PLAYLIST_SONGS_MAP,
  fetchPlaylistSongs,
  resolveSongAudioById,
  fetchSongLyrics,
  type SongItem,
  type LyricLine,
} from '@/lib/musicCatalog';

function formatTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MusicLounge: React.FC = () => {
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [displayMode, setDisplayMode] = useState<'lyrics' | 'immersive'>('lyrics');
  const [showSongList, setShowSongList] = useState(false); // 默认收起，只占一列
  const [playlistId, setPlaylistId] = useState(NETEASE_PLAYLISTS[0].id);
  const [songs, setSongs] = useState<SongItem[]>(PLAYLIST_SONGS_MAP[NETEASE_PLAYLISTS[0].id]);

  const [activeSong, setActiveSong] = useState<SongItem>(PLAYLIST_SONGS_MAP[NETEASE_PLAYLISTS[0].id][0]);
  const [audioUrl, setAudioUrl] = useState('');
  const [lyrics, setLyrics] = useState<LyricLine[]>([{ time: 0, text: '轻点曲目即刻聆听 ♪' }]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.30); // 默认音量 30%
  const [isMuted, setIsMuted] = useState(false);
  const [showOfficialOutchain, setShowOfficialOutchain] = useState(false);

  // Custom bouncing music-note cursor
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -100,
    y: -100,
    visible: false,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldAutoPlayRef = useRef(false);
  const lyricsBoxRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  const activeLyricIdx = React.useMemo(() => {
    let idx = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime >= lyrics[i].time) idx = i;
      else break;
    }
    return idx;
  }, [lyrics, currentTime]);

  const currentLyricText = lyrics[activeLyricIdx]?.text || activeSong.name;

  // Auto-scroll lyrics so active line stays slightly above center
  useEffect(() => {
    const box = lyricsBoxRef.current;
    const line = activeLineRef.current;
    if (!box || !line || displayMode !== 'lyrics') return;
    const targetTop = line.offsetTop - box.clientHeight * 0.36;
    box.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [activeLyricIdx, displayMode]);

  // Sync to bottom-left capsule
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('site-music-sync', {
        detail: {
          song: activeSong,
          songs,
          playlistId,
          isPlaying,
          currentLyric: currentLyricText,
          lyrics,
          activeLyricIdx,
        },
      })
    );
  }, [activeSong, songs, playlistId, isPlaying, currentLyricText, lyrics, activeLyricIdx]);

  const handleSelectPlaylist = async (id: string) => {
    setPlaylistId(id);
    localStorage.setItem('larry_netease_playlist_id', id);
    window.dispatchEvent(new CustomEvent('larry-playlist-change', { detail: id }));
    const list = await fetchPlaylistSongs(id);
    setSongs(list);
  };

  const handlePlaySong = async (song: SongItem) => {
    setActiveSong(song);
    shouldAutoPlayRef.current = true;
    const [url, lrc] = await Promise.all([resolveSongAudioById(song.id), fetchSongLyrics(song)]);
    setLyrics(lrc);
    setAudioUrl(url);
  };

  useEffect(() => {
    const saved = localStorage.getItem('larry_netease_playlist_id');
    const initPl = saved && NETEASE_PLAYLISTS.some((p) => p.id === saved) ? saved : NETEASE_PLAYLISTS[0].id;
    handleSelectPlaylist(initPl);

    const onCmd = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string; song?: SongItem; playlistId?: string; volume?: number }>).detail;
      if (!detail) return;
      if (detail.action === 'toggle') togglePlay();
      else if (detail.action === 'prev') playOffset(-1);
      else if (detail.action === 'next') playOffset(1);
      else if (detail.action === 'playSong' && detail.song) handlePlaySong(detail.song);
      else if (detail.action === 'selectPlaylist' && detail.playlistId) handleSelectPlaylist(detail.playlistId);
      else if (detail.action === 'setVolume' && typeof detail.volume === 'number') {
        setIsMuted(false);
        setVolume(detail.volume);
      }
    };
    window.addEventListener('site-music-cmd', onCmd);
    return () => window.removeEventListener('site-music-cmd', onCmd);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    audio.volume = isMuted ? 0 : volume;
    if (shouldAutoPlayRef.current) {
      audio.load();
      audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    if (!audioUrl) {
      handlePlaySong(activeSong);
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const playOffset = (delta: number) => {
    if (songs.length === 0) return;
    const idx = songs.findIndex((s) => s.id === activeSong.id);
    const nextIdx = (idx + delta + songs.length) % songs.length;
    handlePlaySong(songs[nextIdx]);
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      onMouseMove={(e) => setCursorPos({ x: e.clientX, y: e.clientY, visible: true })}
      onMouseLeave={() => setCursorPos((c) => ({ ...c, visible: false }))}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#0b0c12] text-white flex flex-col overflow-hidden md:cursor-none'
          : 'relative rounded-[2rem] border border-white/12 bg-[#0b0c12] text-white overflow-hidden shadow-2xl md:cursor-none'
      }
    >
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
              isPlaying ? 'animate-bounce text-rose-400' : 'text-white/80'
            }`}
          >
            {isPlaying ? '♫' : '♪'}
          </span>
        </div>
      )}

      <audio
        ref={audioRef}
        src={audioUrl || undefined}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime || 0);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration || 0);
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => playOffset(1)}
      />

      {/* Ambient Glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-[120px] opacity-20 pointer-events-none transition-colors duration-700"
        style={{ background: activeSong.accent }}
      />

      {/* Minimal Top Bar */}
      <div className="relative z-20 px-5 sm:px-8 py-3.5 flex items-center justify-between border-b border-white/8 shrink-0">
        <div className="flex items-center gap-2">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/15 text-xs text-white/80 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={() => setShowSongList((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all border ${
              showSongList
                ? 'bg-rose-500/25 border-rose-400/50 text-rose-200'
                : 'bg-white/8 border-white/10 text-white/80 hover:bg-white/15'
            }`}
            title="展开/收起歌单与歌曲列表"
          >
            {showSongList ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
            <span>曲库</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDisplayMode((m) => (m === 'lyrics' ? 'immersive' : 'lyrics'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/10 text-xs text-white/85 transition-colors"
          >
            {displayMode === 'immersive' ? (
              <>
                <AlignCenter className="w-3.5 h-3.5 text-rose-400" />
                <span>歌词模式</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>沉浸式</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowOfficialOutchain((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/10 text-xs text-white/75 transition-colors"
          >
            {showOfficialOutchain ? <ToggleRight className="w-3.5 h-3.5 text-rose-400" /> : <ToggleLeft className="w-3.5 h-3.5" />}
            <span>外链</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="p-2 rounded-full bg-white/8 hover:bg-white/15 text-white/85 transition-colors"
            title={isFullscreen ? '退出全屏' : '全屏'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!showOfficialOutchain ? (
        <div className="relative z-10 flex-1 flex overflow-hidden">
          {/* Collapsible 1-Column Song & Playlist Drawer (Default Collapsed!) */}
          {showSongList && (
            <aside className="w-64 sm:w-72 shrink-0 border-r border-white/10 bg-black/35 backdrop-blur-xl flex flex-col overflow-hidden">
              {/* Playlists */}
              <div className="p-3 border-b border-white/8 flex flex-wrap gap-1.5">
                {NETEASE_PLAYLISTS.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => handleSelectPlaylist(pl.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] transition-all ${
                      pl.id === playlistId
                        ? 'bg-rose-500 text-white font-semibold'
                        : 'bg-white/8 text-white/65 hover:bg-white/15'
                    }`}
                  >
                    {pl.name}
                  </button>
                ))}
              </div>
              {/* Single-Column Song List */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
                {songs.map((song, idx) => {
                  const isActive = activeSong.id === song.id;
                  return (
                    <button
                      key={`${song.id}-${idx}`}
                      type="button"
                      onClick={() => handlePlaySong(song)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-all ${
                        isActive ? 'bg-rose-500/20 text-rose-200' : 'hover:bg-white/8 text-white/75'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">{song.name}</div>
                        <div className="text-[10px] opacity-55 truncate">{song.artist}</div>
                      </div>
                      {isActive && isPlaying && <span className="text-xs text-rose-400">♪</span>}
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* Main Stage: Center Rotating Film/Vinyl Box + Right Full Auto-Scrolling Lyrics */}
          <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 overflow-hidden">
            <div
              className={`flex-1 grid grid-cols-1 ${
                displayMode === 'lyrics' ? 'lg:grid-cols-12' : ''
              } gap-8 items-center min-h-0`}
            >
              {/* Center Rotating Film/Vinyl Box */}
              <div
                className={`${
                  displayMode === 'lyrics' ? 'lg:col-span-5' : 'max-w-md mx-auto'
                } flex flex-col items-center justify-center text-center space-y-5`}
              >
                {/* Rotating Film Cassette / Vinyl Box */}
                <div
                  onClick={togglePlay}
                  className="relative w-52 h-52 sm:w-64 sm:h-64 rounded-3xl bg-gradient-to-br from-zinc-800/80 to-zinc-950/90 border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.7)] flex items-center justify-center cursor-pointer group"
                >
                  {/* Animated Ring Glow when playing */}
                  {isPlaying && (
                    <div
                      className="absolute inset-3 rounded-full blur-xl opacity-35 animate-pulse pointer-events-none"
                      style={{ background: activeSong.accent }}
                    />
                  )}
                  <div
                    className={`w-40 h-40 sm:w-48 sm:h-48 rounded-full border-4 border-zinc-700/80 shadow-inner flex items-center justify-center transition-transform ${
                      isPlaying ? 'animate-spin [animation-duration:7s]' : ''
                    }`}
                    style={{
                      background:
                        'repeating-radial-gradient(circle at center, #141418 0px, #141418 3px, #27272d 4px, #141418 5px)',
                    }}
                  >
                    <div
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center border-2 border-white/25 shadow-lg"
                      style={{ background: activeSong.accent }}
                    >
                      <div className="w-4 h-4 rounded-full bg-zinc-950 border border-white/40" />
                    </div>
                  </div>
                </div>

                {/* Minimal Title Only */}
                <div className="space-y-1 max-w-xs">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-wide truncate">{activeSong.name}</h2>
                  <p className="text-xs text-white/50 truncate">{activeSong.artist}</p>
                </div>
              </div>

              {/* Right Main Area: Full Auto-Scrolling Lyrics (Hidden in Immersive Mode) */}
              {displayMode === 'lyrics' && (
                <div
                  ref={lyricsBoxRef}
                  className="lg:col-span-7 h-full max-h-[54vh] lg:max-h-[62vh] overflow-y-auto scrollbar-none px-4 py-20 space-y-4 text-center lg:text-left"
                >
                  {lyrics.map((line, i) => {
                    const isActive = i === activeLyricIdx;
                    return (
                      <div
                        key={`${line.time}-${i}`}
                        ref={isActive ? activeLineRef : undefined}
                        onClick={() => {
                          if (audioRef.current && isFinite(line.time)) {
                            audioRef.current.currentTime = line.time;
                            setCurrentTime(line.time);
                          }
                        }}
                        className={`cursor-pointer transition-all duration-300 ${
                          isActive
                            ? 'text-lg sm:text-2xl font-bold text-rose-300 scale-[1.02] origin-left'
                            : 'text-sm sm:text-base text-white/40 hover:text-white/75'
                        }`}
                      >
                        {line.text}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Clean Bottom Playback Bar */}
            <div className="pt-4 mt-2 border-t border-white/8 max-w-3xl w-full mx-auto space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono text-white/45 w-10 text-right">{formatTime(currentTime)}</span>
                <div
                  onClick={(e) => {
                    const audio = audioRef.current;
                    if (!audio || !duration) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    audio.currentTime = ratio * duration;
                    setCurrentTime(audio.currentTime);
                  }}
                  className="flex-1 h-1.5 rounded-full bg-white/12 cursor-pointer overflow-hidden"
                >
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{ width: `${progressPct}%`, background: activeSong.accent }}
                  />
                </div>
                <span className="text-[11px] font-mono text-white/45 w-10">{formatTime(duration)}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="w-24" />
                <div className="flex items-center gap-4">
                  <button type="button" onClick={() => playOffset(-1)} className="p-2 rounded-full hover:bg-white/10 text-white/80">
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg"
                    style={{ background: activeSong.accent }}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
                  </button>
                  <button type="button" onClick={() => playOffset(1)} className="p-2 rounded-full hover:bg-white/10 text-white/80">
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 w-24 justify-end">
                  <button type="button" onClick={() => setIsMuted((m) => !m)} className="text-white/70 hover:text-white">
                    {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      setIsMuted(false);
                      setVolume(Number(e.target.value));
                    }}
                    className="w-16 accent-rose-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex-1 p-5 sm:p-8 overflow-y-auto">
          <div className="rounded-2xl overflow-hidden bg-white shadow-inner ring-1 ring-white/10 h-full min-h-[480px]">
            <iframe
              key={playlistId}
              frameBorder="no"
              width="100%"
              height="100%"
              src={`https://music.163.com/outchain/player?type=0&id=${/^\d+$/.test(playlistId) ? playlistId : '711502311'}&auto=0&height=430`}
              className="w-full h-full min-h-[480px] block"
              title="网易云歌单官方播放器"
            />
          </div>
        </div>
      )}
    </div>
  );
};
