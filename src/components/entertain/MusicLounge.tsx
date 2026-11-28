import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Radio,
  ListMusic,
  ToggleLeft,
  ToggleRight,
  Maximize2,
  Minimize2,
  ArrowLeft,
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
  const [playlistId, setPlaylistId] = useState(NETEASE_PLAYLISTS[0].id);
  const [songs, setSongs] = useState<SongItem[]>(PLAYLIST_SONGS_MAP[NETEASE_PLAYLISTS[0].id]);
  const [loadingPlaylist, setLoadingPlaylist] = useState(false);

  const [activeSong, setActiveSong] = useState<SongItem>(PLAYLIST_SONGS_MAP[NETEASE_PLAYLISTS[0].id][0]);
  const [audioUrl, setAudioUrl] = useState('');
  const [lyrics, setLyrics] = useState<LyricLine[]>([{ time: 0, text: '点击歌曲即刻加载音源与歌词' }]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingSong, setIsLoadingSong] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [isMuted, setIsMuted] = useState(false);
  const [showOfficialOutchain, setShowOfficialOutchain] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldAutoPlayRef = useRef(false);

  // Sync active lyric index
  const activeLyricIdx = React.useMemo(() => {
    let idx = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime >= lyrics[i].time) idx = i;
      else break;
    }
    return idx;
  }, [lyrics, currentTime]);

  const currentLyricText = lyrics[activeLyricIdx]?.text || `${activeSong.name} - ${activeSong.artist}`;

  // Broadcast state to bottom-left capsule
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('site-music-sync', {
        detail: {
          song: activeSong,
          songs,
          isPlaying,
          currentLyric: currentLyricText,
          lyrics,
          activeLyricIdx,
        },
      })
    );
  }, [activeSong, songs, isPlaying, currentLyricText, lyrics, activeLyricIdx]);

  // Select playlist -> only loads song list (does NOT resolve audio URLs until user clicks a song)
  const handleSelectPlaylist = async (id: string) => {
    setPlaylistId(id);
    localStorage.setItem('larry_netease_playlist_id', id);
    window.dispatchEvent(new CustomEvent('larry-playlist-change', { detail: id }));
    setLoadingPlaylist(true);
    const list = await fetchPlaylistSongs(id);
    setSongs(list);
    setLoadingPlaylist(false);
  };

  // Click a song -> resolve audio URL by its NetEase ID + fetch lyrics -> auto-play
  const handlePlaySong = async (song: SongItem) => {
    setActiveSong(song);
    setIsLoadingSong(true);
    shouldAutoPlayRef.current = true;
    const [url, lrc] = await Promise.all([resolveSongAudioById(song.id), fetchSongLyrics(song)]);
    setLyrics(lrc);
    setAudioUrl(url);
    setIsLoadingSong(false);
  };

  useEffect(() => {
    const saved = localStorage.getItem('larry_netease_playlist_id');
    const initPl = saved && NETEASE_PLAYLISTS.some((p) => p.id === saved) ? saved : NETEASE_PLAYLISTS[0].id;
    handleSelectPlaylist(initPl);

    const onCmd = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string; song?: SongItem }>).detail;
      if (!detail) return;
      if (detail.action === 'toggle') togglePlay();
      else if (detail.action === 'prev') playOffset(-1);
      else if (detail.action === 'next') playOffset(1);
      else if (detail.action === 'playSong' && detail.song) handlePlaySong(detail.song);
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

  const currentPlaylist = NETEASE_PLAYLISTS.find((p) => p.id === playlistId) || NETEASE_PLAYLISTS[0];
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#0d0e13] text-white flex flex-col overflow-hidden'
          : 'relative rounded-[2rem] border border-white/12 bg-gradient-to-br from-zinc-900 via-[#14151b] to-black text-white overflow-hidden shadow-2xl'
      }
    >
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
        className="absolute -top-32 -left-24 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none transition-colors duration-700"
        style={{ background: activeSong.accent }}
      />
      <div className="absolute -bottom-32 -right-24 w-96 h-96 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Studio Bar */}
      <div className="relative z-10 px-5 sm:px-8 py-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/15 text-xs font-mono text-white/80 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回</span>
          </a>
          <div className="flex items-center gap-2 text-xs font-mono text-white/75">
            <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            <span className="hidden sm:inline">MINERADIO · 黑胶音乐电台</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOfficialOutchain((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] font-mono text-white/80 transition-all"
          >
            {showOfficialOutchain ? (
              <>
                <ToggleRight className="w-3.5 h-3.5 text-rose-400" />
                <span>官方外链</span>
              </>
            ) : (
              <>
                <ToggleLeft className="w-3.5 h-3.5 text-white/60" />
                <span>切换官方外链</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-mono text-white transition-all"
            title={isFullscreen ? '退出全屏' : '页面全屏'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? '退出全屏' : '全屏'}</span>
          </button>
        </div>
      </div>

      {/* Step 1: Playlist Selector Row (先列歌单) */}
      <div className="relative z-10 px-5 sm:px-8 py-3 border-b border-white/8 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0 bg-black/25">
        <span className="text-xs font-mono text-white/50 shrink-0 mr-1 flex items-center gap-1">
          <ListMusic className="w-3.5 h-3.5" /> 歌单：
        </span>
        {NETEASE_PLAYLISTS.map((pl) => (
          <button
            key={pl.id}
            type="button"
            onClick={() => handleSelectPlaylist(pl.id)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
              pl.id === playlistId
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
                : 'bg-white/8 text-white/70 hover:bg-white/15 hover:text-white'
            }`}
          >
            {pl.name}
          </button>
        ))}
      </div>

      {!showOfficialOutchain ? (
        <div className="relative z-10 flex-1 overflow-y-auto p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Vinyl Turntable + Controls + Live Lyrics */}
          <div className="lg:col-span-5 flex flex-col items-center text-center space-y-5 lg:sticky lg:top-4">
            <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
              <div
                className={`absolute -top-2 right-2 w-1.5 h-22 rounded-full bg-gradient-to-b from-zinc-300 to-zinc-500 origin-top z-20 transition-transform duration-500 shadow-md ${
                  isPlaying ? 'rotate-[24deg]' : 'rotate-[4deg]'
                }`}
              >
                <div className="w-3.5 h-3.5 rounded-full bg-zinc-200 -ml-1 -mt-1 border border-zinc-600" />
                <div className="w-2.5 h-4 rounded-sm bg-rose-400 -ml-0.5 mt-16" />
              </div>

              <div
                onClick={togglePlay}
                className={`w-40 h-40 sm:w-48 sm:h-48 rounded-full cursor-pointer shadow-[0_18px_48px_rgba(0,0,0,0.7)] border-4 border-zinc-800 flex items-center justify-center relative ${
                  isPlaying ? 'animate-spin [animation-duration:7s]' : ''
                }`}
                style={{
                  background:
                    'repeating-radial-gradient(circle at center, #18181b 0px, #18181b 3px, #27272a 4px, #18181b 5px)',
                }}
              >
                <div
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center shadow-inner border-2 border-white/20"
                  style={{ background: activeSong.accent }}
                >
                  <div className="w-4 h-4 rounded-full bg-zinc-950 border border-white/40" />
                </div>
              </div>
            </div>

            <div className="w-full max-w-sm space-y-1">
              <h2 className="text-xl sm:text-2xl font-extrabold truncate">{activeSong.name}</h2>
              <p className="text-xs sm:text-sm text-white/60 truncate">
                {activeSong.artist} · {isLoadingSong ? '正在加载音源...' : currentPlaylist.name}
              </p>
            </div>

            {/* Scrubber */}
            <div className="w-full max-w-sm space-y-1.5">
              <div
                onClick={(e) => {
                  const audio = audioRef.current;
                  if (!audio || !duration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  audio.currentTime = ratio * duration;
                  setCurrentTime(audio.currentTime);
                }}
                className="h-2 rounded-full bg-white/12 cursor-pointer overflow-hidden"
              >
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${progressPct}%`,
                    background: `linear-gradient(90deg, ${activeSong.accent}, #fb7185)`,
                  }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-white/45">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controls + Volume */}
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => playOffset(-1)}
                className="p-2.5 rounded-full bg-white/8 hover:bg-white/15 text-white/85 transition-all active:scale-95"
                title="上一首"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg transition-all hover:scale-105 active:scale-95"
                style={{ background: activeSong.accent }}
                title={isPlaying ? '暂停' : '播放'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5 fill-current" />}
              </button>
              <button
                type="button"
                onClick={() => playOffset(1)}
                className="p-2.5 rounded-full bg-white/8 hover:bg-white/15 text-white/85 transition-all active:scale-95"
                title="下一首"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/8 border border-white/10">
                <button type="button" onClick={() => setIsMuted((m) => !m)} className="text-white/75 hover:text-white">
                  {isMuted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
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

            {/* Live Synced Lyrics Box */}
            <div className="w-full max-w-sm rounded-2xl bg-white/[0.04] border border-white/8 p-3.5 max-h-36 overflow-y-auto space-y-1.5">
              {lyrics.map((line, i) => (
                <div
                  key={`${line.time}-${i}`}
                  className={`text-xs transition-all duration-300 ${
                    i === activeLyricIdx ? 'text-rose-300 font-semibold scale-[1.02]' : 'text-white/45'
                  }`}
                >
                  {line.text}
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Song List under the Selected Playlist (再列歌单下面的歌曲清单) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-white/55">
              <span>{currentPlaylist.name} · 歌曲清单（点击歌曲解析并自动播放）</span>
              <span>{loadingPlaylist ? '加载歌单中...' : `${songs.length} 首`}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {songs.map((song, idx) => {
                const isActive = activeSong.id === song.id;
                return (
                  <button
                    key={`${song.id}-${idx}`}
                    type="button"
                    onClick={() => handlePlaySong(song)}
                    className={`group flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-2xl border text-left transition-all ${
                      isActive
                        ? 'border-rose-400/60 bg-white/12 shadow-md'
                        : 'border-white/8 bg-white/[0.04] hover:bg-white/[0.09] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full text-[11px] font-mono flex items-center justify-center shrink-0 ${
                          isActive ? 'text-white font-bold' : 'bg-white/10 text-white/55'
                        }`}
                        style={isActive ? { background: song.accent } : undefined}
                      >
                        {isActive && isPlaying ? '♪' : idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold truncate text-white">{song.name}</div>
                        <div className="text-[11px] text-white/50 truncate">{song.artist}</div>
                      </div>
                    </div>
                    <Play className={`w-3.5 h-3.5 shrink-0 transition-opacity ${isActive ? 'text-rose-400 fill-current' : 'opacity-40 group-hover:opacity-90'}`} />
                  </button>
                );
              })}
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
              src={`https://music.163.com/outchain/player?type=0&id=${playlistId}&auto=0&height=430`}
              className="w-full h-full min-h-[480px] block"
              title="网易云歌单官方播放器"
            />
          </div>
        </div>
      )}
    </div>
  );
};
