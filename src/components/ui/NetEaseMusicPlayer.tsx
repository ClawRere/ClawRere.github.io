import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, ChevronUp, ExternalLink } from 'lucide-react';
import { NETEASE_PLAYLISTS } from '@/lib/musicStore';
import {
  PLAYLIST_SONGS_MAP,
  resolveSongAudioById,
  fetchSongLyrics,
  type SongItem,
  type LyricLine,
} from '@/lib/musicCatalog';

export { NETEASE_PLAYLISTS };

export const NetEaseMusicPlayer: React.FC = () => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [songs, setSongs] = useState<SongItem[]>(PLAYLIST_SONGS_MAP[NETEASE_PLAYLISTS[0].id]);
  const [activeSong, setActiveSong] = useState<SongItem>(PLAYLIST_SONGS_MAP[NETEASE_PLAYLISTS[0].id][0]);
  const [audioUrl, setAudioUrl] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [lyrics, setLyrics] = useState<LyricLine[]>([{ time: 0, text: '轻点播放或切换曲目 ♪' }]);
  const [currentTime, setCurrentTime] = useState(0);
  const [externalSync, setExternalSync] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldPlayRef = useRef(false);

  const activeLyricIdx = React.useMemo(() => {
    let idx = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime >= lyrics[i].time) idx = i;
      else break;
    }
    return idx;
  }, [lyrics, currentTime]);

  const currentLyricText = lyrics[activeLyricIdx]?.text || `${activeSong.name} - ${activeSong.artist}`;

  const resolveCapsuleSong = async (song: SongItem, autoPlay: boolean) => {
    if (externalSync) {
      window.dispatchEvent(new CustomEvent('site-music-cmd', { detail: { action: 'playSong', song } }));
      return;
    }
    setActiveSong(song);
    shouldPlayRef.current = autoPlay;
    const [url, lrc] = await Promise.all([resolveSongAudioById(song.id), fetchSongLyrics(song)]);
    setLyrics(lrc);
    setAudioUrl(url);
  };

  useEffect(() => {
    if (localStorage.getItem('show_music') === 'false') setIsEnabled(false);

    const onSync = (e: Event) => {
      const d = (e as CustomEvent<any>).detail;
      if (!d) return;
      setExternalSync(true);
      if (d.song) setActiveSong(d.song);
      if (Array.isArray(d.songs) && d.songs.length > 0) setSongs(d.songs);
      if (typeof d.isPlaying === 'boolean') setIsPlaying(d.isPlaying);
      if (Array.isArray(d.lyrics) && d.lyrics.length > 0) setLyrics(d.lyrics);
    };
    window.addEventListener('site-music-sync', onSync);
    return () => window.removeEventListener('site-music-sync', onSync);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (shouldPlayRef.current) {
      audio.load();
      audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [audioUrl]);

  if (!isEnabled) return null;

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (externalSync) {
      window.dispatchEvent(new CustomEvent('site-music-cmd', { detail: { action: 'toggle' } }));
      return;
    }
    if (!audioUrl) {
      resolveCapsuleSong(activeSong, true);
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

  const handleOffset = (delta: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (externalSync) {
      window.dispatchEvent(new CustomEvent('site-music-cmd', { detail: { action: delta > 0 ? 'next' : 'prev' } }));
      return;
    }
    const idx = songs.findIndex((s) => s.id === activeSong.id);
    const next = songs[(idx + delta + songs.length) % songs.length];
    resolveCapsuleSong(next, true);
  };

  return (
    <div className="fixed bottom-5 left-4 z-40 flex flex-col items-start gap-2.5">
      <audio
        ref={audioRef}
        src={audioUrl || undefined}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime || 0);
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => handleOffset(1)}
      />

      {/* Click Upward Drawer: Lyrics + Song List */}
      <div
        className={`w-[320px] rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-gradient-to-br from-zinc-900/95 via-[#14151b]/95 to-black/95 backdrop-blur-2xl text-white transition-all duration-300 origin-bottom-left ${
          isExpanded
            ? 'opacity-100 scale-100 pointer-events-auto'
            : 'opacity-0 scale-95 pointer-events-none h-0 border-0 shadow-none'
        }`}
        aria-hidden={!isExpanded}
      >
        <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-white/10">
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">{activeSong.name}</div>
            <div className="text-[10px] text-white/55 truncate">{activeSong.artist}</div>
          </div>
          <a
            href="/entertain/music"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-rose-300 transition-colors shrink-0"
            title="进入音乐馆全屏"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Synced Lyrics Section */}
        <div className="px-3.5 py-2.5 border-b border-white/10 bg-black/30 max-h-28 overflow-y-auto space-y-1 text-center">
          {lyrics.map((line, i) => (
            <div
              key={`${line.time}-${i}`}
              className={`text-[11px] transition-all ${
                i === activeLyricIdx ? 'text-rose-300 font-semibold' : 'text-white/45'
              }`}
            >
              {line.text}
            </div>
          ))}
        </div>

        {/* Song List Section */}
        <div className="p-2 max-h-44 overflow-y-auto space-y-1">
          {songs.map((s, idx) => {
            const active = s.id === activeSong.id;
            return (
              <button
                key={`${s.id}-${idx}`}
                type="button"
                onClick={() => resolveCapsuleSong(s, true)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  active ? 'bg-rose-500/20 text-rose-200 font-medium' : 'hover:bg-white/8 text-white/75'
                }`}
              >
                <span className="truncate">{s.name}</span>
                <span className="text-[10px] opacity-60 shrink-0 ml-2">{s.artist}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimal Capsule: Song Name + Prev + Play/Pause + Next | Hover Expands & Shows Lyric | Click Opens Drawer */}
      <div
        onClick={() => setIsExpanded((v) => !v)}
        style={{ transform: 'scale(var(--pill-scale, 1))', transformOrigin: 'bottom left' }}
        className="group cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-zinc-900/95 to-zinc-950/95 border border-white/15 shadow-2xl backdrop-blur-xl text-white transition-all duration-300"
        title="点击展开歌曲列表与歌词"
      >
        {/* Song Name */}
        <span className="text-xs font-medium tracking-wide max-w-[115px] truncate">
          {activeSong.name}
        </span>

        {/* Prev / Pause / Next */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={(e) => handleOffset(-1, e)}
            className="p-1 rounded-full hover:bg-white/15 text-white/80 hover:text-white transition-colors"
            title="上一曲"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleTogglePlay}
            className="w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center transition-colors"
            title={isPlaying ? '暂停' : '播放'}
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5 fill-current" />}
          </button>
          <button
            type="button"
            onClick={(e) => handleOffset(1, e)}
            className="p-1 rounded-full hover:bg-white/15 text-white/80 hover:text-white transition-colors"
            title="下一曲"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hover-to-Lengthen Lyric Strip */}
        <span className="max-w-0 group-hover:max-w-[210px] overflow-hidden whitespace-nowrap text-[11px] text-rose-300/90 transition-all duration-300 ease-out">
          <span className="pl-1.5 border-l border-white/15">{currentLyricText}</span>
        </span>

        <ChevronUp className={`w-3.5 h-3.5 text-white/55 transition-transform shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
      </div>
    </div>
  );
};
