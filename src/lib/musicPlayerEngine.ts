import { NETEASE_PLAYLISTS } from '@/lib/musicStore';
import {
  PLAYLIST_SONGS_MAP,
  fetchPlaylistSongs,
  fetchQQPlaylistSongs,
  fetchNetEaseUserPlaylists,
  resolveSongAudioById,
  fetchSongLyrics,
  type SongItem,
  type LyricLine,
  type UserPlaylistSummary,
} from '@/lib/musicCatalog';

export type MusicPlatform = 'qq' | 'netease' | 'bodian';

export interface MusicAccountRecord {
  platform: MusicPlatform;
  uid: string;
  nickname: string;
  cookie?: string;
  playlistId?: string;
  playlists: UserPlaylistSummary[];
  connectedAt: string;
}

export interface UnifiedMusicState {
  playlistId: string;
  songs: SongItem[];
  playQueue: SongItem[];
  activeSong: SongItem;
  audioUrl: string;
  lyrics: LyricLine[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  errorMsg: string;
  accounts: Record<MusicPlatform, MusicAccountRecord | null>;
}

type Listener = (state: UnifiedMusicState) => void;

const DEFAULT_PL = NETEASE_PLAYLISTS[0].id;
const DEFAULT_SONGS = PLAYLIST_SONGS_MAP[DEFAULT_PL] || [];
const DEFAULT_SONG = DEFAULT_SONGS[0];

class MusicPlayerEngine {
  private audio: HTMLAudioElement | null = null;
  private listeners = new Set<Listener>();
  private initialized = false;
  private playRequestSeq = 0;
  private skipTimer: ReturnType<typeof setTimeout> | null = null;
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null;

  public state: UnifiedMusicState = {
    playlistId: DEFAULT_PL,
    songs: DEFAULT_SONGS,
    playQueue: DEFAULT_SONGS,
    activeSong: DEFAULT_SONG,
    audioUrl: '',
    lyrics: [{ time: 0, text: '轻点曲目即刻聆听 ♪' }],
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.3,
    isMuted: false,
    errorMsg: '',
    accounts: { qq: null, netease: null, bodian: null },
  };

  private clearTimers() {
    if (this.skipTimer) {
      clearTimeout(this.skipTimer);
      this.skipTimer = null;
    }
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  private scheduleAutoSkip(reason: string, delayMs: number) {
    if (this.skipTimer) clearTimeout(this.skipTimer);
    this.emit({ isPlaying: false, errorMsg: reason });
    this.skipTimer = setTimeout(() => {
      this.skipTimer = null;
      this.playOffset(1);
    }, delayMs);
  }

  private ensureInit() {
    if (typeof window === 'undefined' || this.initialized) return;
    this.initialized = true;

    const win = window as any;
    const savedVol = localStorage.getItem('larry_music_volume');
    const initialVol = savedVol !== null ? Math.max(0, Math.min(1, Number(savedVol))) : 0.3;
    const savedPl = localStorage.getItem('larry_netease_playlist_id');
    const initPl = savedPl && NETEASE_PLAYLISTS.some((p) => p.id === savedPl) ? savedPl : DEFAULT_PL;
    let savedAccounts: Record<MusicPlatform, MusicAccountRecord | null> = {
      qq: null,
      netease: null,
      bodian: null,
    };
    try {
      const rawAcc = localStorage.getItem('larry_music_accounts');
      if (rawAcc) savedAccounts = { ...savedAccounts, ...JSON.parse(rawAcc) };
    } catch {}

    if (win.__larryUnifiedAudio instanceof HTMLAudioElement) {
      this.audio = win.__larryUnifiedAudio;
      if (win.__larryUnifiedState) {
        this.state = { ...this.state, ...win.__larryUnifiedState };
      }
      this.state.isPlaying = !this.audio.paused;
      this.state.currentTime = this.audio.currentTime || 0;
      this.state.duration = this.audio.duration || 0;
    } else {
      this.audio = new Audio();
      this.audio.volume = initialVol;
      win.__larryUnifiedAudio = this.audio;
      const initSongs = PLAYLIST_SONGS_MAP[initPl] || DEFAULT_SONGS;
      this.state = {
        ...this.state,
        playlistId: initPl,
        songs: initSongs,
        playQueue: initSongs,
        activeSong: initSongs[0] || DEFAULT_SONG,
        volume: initialVol,
        accounts: savedAccounts,
      };
      win.__larryUnifiedState = this.state;
      this.selectPlaylist(initPl);
      // Preload lyrics for the initial paused song so lyrics are immediately visible on entry
      if (this.state.activeSong) {
        fetchSongLyrics(this.state.activeSong).then((lrc) => {
          if (!this.state.isPlaying && lrc.length > 0) {
            this.emit({ lyrics: lrc });
          }
        });
      }
    }

    const audio = this.audio;
    audio.ontimeupdate = () => {
      if (audio.currentTime > 0 && this.watchdogTimer) {
        clearTimeout(this.watchdogTimer);
        this.watchdogTimer = null;
      }
      this.emit({ currentTime: audio.currentTime || 0, duration: audio.duration || 0, errorMsg: '' });
    };
    audio.onplaying = () => {
      this.clearTimers();
      this.emit({ isPlaying: true, errorMsg: '' });
    };
    audio.onloadedmetadata = () => {
      this.emit({ duration: audio.duration || 0 });
    };
    audio.onplay = () => this.emit({ isPlaying: true });
    audio.onpause = () => this.emit({ isPlaying: false });
    audio.onended = () => {
      this.clearTimers();
      this.playOffset(1);
    };
    audio.onerror = () => {
      if (this.state.songs.length > 1) {
        this.scheduleAutoSkip('当前曲目无法播放，即将切换下一首', 1800);
      } else {
        this.emit({ isPlaying: false, errorMsg: '当前曲目无法播放' });
      }
    };
  }

  private emit(partial: Partial<UnifiedMusicState>) {
    this.state = { ...this.state, ...partial };
    if (typeof window !== 'undefined') {
      (window as any).__larryUnifiedState = this.state;
    }
    this.listeners.forEach((fn) => fn(this.state));
  }

  public subscribe(fn: Listener) {
    this.ensureInit();
    this.listeners.add(fn);
    fn(this.state);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public async selectPlaylist(id: string) {
    this.ensureInit();
    localStorage.setItem('larry_netease_playlist_id', id);
    const immediate = PLAYLIST_SONGS_MAP[id] || this.state.songs;
    this.emit({ playlistId: id, songs: immediate });
    const list = await fetchPlaylistSongs(id);
    if (this.state.playlistId === id && list.length > 0) {
      this.emit({ songs: list });
    }
  }

  public async playSong(song: SongItem, queueOverride?: SongItem[]) {
    this.ensureInit();
    this.clearTimers();
    const seq = ++this.playRequestSeq;
    const nextQueue = queueOverride && queueOverride.length > 0 ? queueOverride : this.state.songs;
    this.emit({ activeSong: song, playQueue: nextQueue, errorMsg: '' });

    // 30s timeout watchdog: if track fails to start within 30s, auto-skip to next
    this.watchdogTimer = setTimeout(() => {
      if (seq !== this.playRequestSeq) return;
      if (this.audio && (this.audio.paused || this.audio.currentTime === 0) && this.state.songs.length > 1) {
        this.scheduleAutoSkip('加载超时，自动切换下一首', 1200);
      }
    }, 30000);

    const [url, lrc] = await Promise.all([
      resolveSongAudioById(song.id, song.source || 'netease', song.playUrl),
      fetchSongLyrics(song),
    ]);
    if (seq !== this.playRequestSeq) return;
    this.emit({ lyrics: lrc, audioUrl: url });

    if (!url) {
      if (this.state.songs.length > 1) {
        this.scheduleAutoSkip('暂无可用音源，即将切换下一首', 1800);
      } else {
        this.emit({ isPlaying: false, errorMsg: '暂无可用音源' });
      }
      return;
    }

    if (this.audio) {
      this.audio.src = url;
      this.audio.volume = this.state.isMuted ? 0 : this.state.volume;
      this.audio.load();
      this.audio
        .play()
        .then(() => {
          this.emit({ isPlaying: true, errorMsg: '' });
        })
        .catch((err) => {
          if (err?.name === 'NotAllowedError') {
            this.clearTimers();
            this.emit({ isPlaying: false, errorMsg: '请点击播放按钮开始聆听' });
          } else if (this.state.songs.length > 1) {
            this.scheduleAutoSkip('当前曲目无法播放，即将切换下一首', 1800);
          } else {
            this.emit({ isPlaying: false, errorMsg: '当前曲目无法播放' });
          }
        });
    }
  }

  public togglePlay() {
    this.ensureInit();
    if (!this.state.audioUrl) {
      this.playSong(this.state.activeSong);
      return;
    }
    if (!this.audio) return;
    if (this.audio.paused) {
      this.audio
        .play()
        .then(() => this.emit({ isPlaying: true, errorMsg: '' }))
        .catch(() => {
          if (this.state.songs.length > 1) {
            this.scheduleAutoSkip('当前曲目无法播放，即将切换下一首', 1800);
          }
        });
    } else {
      this.clearTimers();
      this.audio.pause();
      this.emit({ isPlaying: false });
    }
  }

  public playOffset(delta: number) {
    this.ensureInit();
    const { playQueue, songs, activeSong } = this.state;
    const queue = playQueue.length > 0 ? playQueue : songs;
    if (queue.length === 0) return;
    const idx = queue.findIndex((s) => s.id === activeSong.id && (s.source || 'netease') === (activeSong.source || 'netease'));
    const nextIdx = (idx + delta + queue.length) % queue.length;
    this.playSong(queue[nextIdx], queue);
  }

  public setVolume(val: number) {
    this.ensureInit();
    const clamped = Math.max(0, Math.min(1, val));
    if (this.audio) {
      this.audio.volume = clamped;
      this.audio.muted = false;
    }
    localStorage.setItem('larry_music_volume', String(clamped));
    this.emit({ volume: clamped, isMuted: false });
  }

  public toggleMute() {
    this.ensureInit();
    const nextMuted = !this.state.isMuted;
    if (this.audio) {
      this.audio.muted = nextMuted;
      this.audio.volume = nextMuted ? 0 : this.state.volume;
    }
    this.emit({ isMuted: nextMuted });
  }

  public seek(time: number) {
    this.ensureInit();
    if (this.audio && isFinite(time)) {
      this.audio.currentTime = time;
      this.emit({ currentTime: time });
    }
  }

  public async connectAccount(params: {
    platform: MusicPlatform;
    uid: string;
    nickname?: string;
    cookie?: string;
    playlistId?: string;
  }): Promise<{ ok: boolean; msg: string; playlists: UserPlaylistSummary[] }> {
    this.ensureInit();
    const { platform, uid, nickname, cookie, playlistId } = params;
    // Extract numeric ID if user pasted a NetEase or QQ Music share URL
    const rawInput = (playlistId || uid || '').trim();
    const idMatch = rawInput.match(/[?&]id=(\d+)/) || rawInput.match(/playlist\/(\d+)/) || rawInput.match(/^(\d{5,})$/);
    const extractedId = idMatch ? idMatch[1] : rawInput;

    let playlists: UserPlaylistSummary[] = [];

    if (platform === 'netease' && extractedId) {
      playlists = await fetchNetEaseUserPlaylists(extractedId);
      // Zero-backend fallback: if UID playlist list is blocked, check if extractedId is a public playlist ID directly
      if (playlists.length === 0 && /^\d+$/.test(extractedId)) {
        const directSongs = await fetchPlaylistSongs(extractedId);
        if (directSongs.length > 0 && rawInput.includes('playlist')) {
          playlists = [{ id: extractedId, name: `同步歌单 (${extractedId})`, count: directSongs.length, source: 'netease' }];
          this.emit({ playlistId: extractedId, songs: directSongs });
        }
      }
    } else if (platform === 'qq' && /^\d+$/.test(extractedId)) {
      const qqSongs = await fetchQQPlaylistSongs(extractedId);
      if (qqSongs.length > 0) {
        playlists = [{ id: extractedId, name: `QQ 同步歌单 (${extractedId})`, count: qqSongs.length, source: 'tencent' }];
        this.emit({ playlistId: `qq:${extractedId}`, songs: qqSongs });
      }
    }

    const record: MusicAccountRecord = {
      platform,
      uid: uid.trim(),
      nickname: nickname?.trim() || `${platform.toUpperCase()} 用户 ${uid.trim()}`,
      cookie: cookie?.trim() || undefined,
      playlistId: playlistId?.trim() || undefined,
      playlists,
      connectedAt: new Date().toLocaleString('zh-CN'),
    };

    // Only allow one platform account logged in at a time
    const nextAccounts: Record<MusicPlatform, MusicAccountRecord | null> = {
      qq: null,
      netease: null,
      bodian: null,
      [platform]: record,
    };
    localStorage.setItem('larry_music_accounts', JSON.stringify(nextAccounts));
    this.emit({ accounts: nextAccounts });

    return {
      ok: true,
      playlists,
      msg:
        playlists.length > 0
          ? `已连接并读取 ${playlists.length} 个歌单（仅保存在本浏览器）`
          : '账号记录已保存在本浏览器，可直接搜索歌曲或填入歌单 ID 读取',
    };
  }

  public disconnectAccount(platform: MusicPlatform) {
    this.ensureInit();
    const nextAccounts = { ...this.state.accounts, [platform]: null };
    localStorage.setItem('larry_music_accounts', JSON.stringify(nextAccounts));
    this.emit({ accounts: nextAccounts });
  }

  public async loadAccountPlaylist(pl: UserPlaylistSummary) {
    this.ensureInit();
    if (pl.source === 'tencent') {
      const list = await fetchQQPlaylistSongs(pl.id);
      if (list.length > 0) this.emit({ playlistId: `qq:${pl.id}`, songs: list });
    } else {
      const list = await fetchPlaylistSongs(pl.id);
      if (list.length > 0) this.emit({ playlistId: pl.id, songs: list });
    }
  }
}

export const musicPlayerEngine = new MusicPlayerEngine();
