import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronUp,
  ExternalLink,
  Volume2,
  VolumeX,
  ListMusic,
  Music2,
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

export { NETEASE_PLAYLISTS };

export const NetEaseMusicPlayer: React.FC = () => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showLeftPlaylists, setShowLeftPlaylists] = useState(false);
  const [showRightSongs, setShowRightSongs] = useState(false);
  const [playlistId, setPlaylistId] = useState(NETEASE_PLAYLISTS[0].id);
  const [songs, setSongs] = useState<SongItem[]>(PLAYLIST_SONGS_MAP[NETEASE_PLAYLISTS[0].id]);
  const [activeSong, setActiveSong] = useState<SongItem>(PLAYLIST_SONGS_MAP[NETEASE_PLAYLISTS[0].id][0]);
  const [audioUrl, setAudioUrl] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.30); // 默认音量 30%
  const [isMuted, setIsMuted] = useState(false);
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

  const handleSelectPlaylist = async (id: string) => {
    setPlaylistId(id);
    if (externalSync) {
      window.dispatchEvent(new CustomEvent('site-music-cmd', { detail: { action: 'selectPlaylist', playlistId: id } }));
      return;
    }
    const list = await fetchPlaylistSongs(id);
    setSongs(list);
  };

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
      if (d.playlistId) setPlaylistId(d.playlistId);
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
    audio.volume = isMuted ? 0 : volume;
    if (shouldPlayRef.current) {
      audio.load();
      audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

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

  const handleVolumeChange = (val: number) => {
    setIsMuted(false);
    setVolume(val);
    if (externalSync) {
      window.dispatchEvent(new CustomEvent('site-music-cmd', { detail: { action: 'setVolume', volume: val } }));
    }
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

      {/* Upward Expanded Studio + Left Playlist Drawer + Right Song Drawer + Volume */}
      {isExpanded && (
        <div className="flex items-end gap-2">
          {/* Left Drawer: Playlists (点击左边展开选歌单) */}
          {showLeftPlaylists && (
            <div className="w-44 rounded-2xl border border-white/15 bg-zinc-950/95 backdrop-blur-2xl text-white p-2 shadow-2xl space-y-1 max-h-64 overflow-y-auto">
              <div className="px-2 py-1 text-[10px] font-mono text-white/50">选择歌单</div>
              {NETEASE_PLAYLISTS.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => handleSelectPlaylist(pl.id)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                    pl.id === playlistId ? 'bg-rose-500 text-white font-semibold' : 'hover:bg-white/10 text-white/75'
                  }`}
                >
                  {pl.name}
                </button>
              ))}
            </div>
          )}

          {/* Center Main Card: Song + Lyrics + Volume + Left/Right Expand Toggles */}
          <div className="w-[290px] rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-gradient-to-br from-zinc-900/95 via-[#14151b]/95 to-black/95 backdrop-blur-2xl text-white">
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

            {/* Lyrics Preview */}
            <div className="px-3.5 py-2.5 border-b border-white/10 bg-black/30 max-h-24 overflow-y-auto space-y-1 text-center">
              {lyrics.slice(Math.max(0, activeLyricIdx - 1), activeLyricIdx + 3).map((line, i) => (
                <div
                  key={`${line.time}-${i}`}
                  className={`text-[11px] transition-all ${
                    line.text === currentLyricText ? 'text-rose-300 font-semibold' : 'text-white/45'
                  }`}
                >
                  {line.text}
                </div>
              ))}
            </div>

            {/* Volume Control */}
            <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className="text-white/75 hover:text-white transition-colors"
                title={isMuted ? '取消静音' : '静音'}
              >
                {isMuted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="flex-1 accent-rose-400 cursor-pointer"
              />
              <span className="text-[10px] font-mono text-white/55 w-8 text-right">
                {Math.round((isMuted ? 0 : volume) * 100)}%
              </span>
            </div>

            {/* Left (Playlists) & Right (Songs) Expand Triggers */}
            <div className="p-2 flex items-center justify-between gap-2 bg-black/25">
              <button
                type="button"
                onClick={() => setShowLeftPlaylists((v) => !v)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  showLeftPlaylists ? 'bg-rose-500 text-white' : 'bg-white/8 hover:bg-white/15 text-white/80'
                }`}
              >
                <ListMusic className="w-3.5 h-3.5" />
                <span>歌单</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRightSongs((v) => !v)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  showRightSongs ? 'bg-rose-500 text-white' : 'bg-white/8 hover:bg-white/15 text-white/80'
                }`}
              >
                <Music2 className="w-3.5 h-3.5" />
                <span>歌曲</span>
              </button>
            </div>
          </div>

          {/* Right Drawer: Songs (点击右边展开选歌曲) */}
          {showRightSongs && (
            <div className="w-56 rounded-2xl border border-white/15 bg-zinc-950/95 backdrop-blur-2xl text-white p-2 shadow-2xl space-y-1 max-h-64 overflow-y-auto">
              <div className="px-2 py-1 text-[10px] font-mono text-white/50">歌曲清单</div>
              {songs.map((s, idx) => {
                const active = s.id === activeSong.id;
                return (
                  <button
                    key={`${s.id}-${idx}`}
                    type="button"
                    onClick={() => resolveCapsuleSong(s, true)}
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
          )}
        </div>
      )}

      {/* Minimal Capsule: Song Name + Prev + Play/Pause + Next | Hover Expands & Shows Lyric | Click Opens Drawer */}
      <div
        onClick={() => setIsExpanded((v) => !v)}
        style={{ transform: 'scale(var(--pill-scale, 1))', transformOrigin: 'bottom left' }}
        className="group cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-zinc-900/95 to-zinc-950/95 border border-white/15 shadow-2xl backdrop-blur-xl text-white transition-all duration-300"
        title="点击展开歌单、歌曲与音量控制"
      >
        <span className="text-xs font-medium tracking-wide max-w-[115px] truncate">
          {activeSong.name}
        </span>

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

        <span className="max-w-0 group-hover:max-w-[210px] overflow-hidden whitespace-nowrap text-[11px] text-rose-300/90 transition-all duration-300 ease-out">
          <span className="pl-1.5 border-l border-white/15">{currentLyricText}</span>
        </span>

        <ChevronUp className={`w-3.5 h-3.5 text-white/55 transition-transform shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
      </div>
    </div>
  );
};
