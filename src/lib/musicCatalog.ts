export interface SongItem {
  id: string;
  name: string;
  artist: string;
  accent: string;
  lrcUrl?: string;
  source?: 'netease' | 'tencent';
  playUrl?: string;
}

export interface LyricLine {
  time: number;
  text: string;
}

const ACCENTS = ['#f43f5e', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6'];

export const PLAYLIST_SONGS_MAP: Record<string, SongItem[]> = {
  '711502311': [
    { id: '2600493765', name: '默认精选曲目', artist: '网易云电台', accent: ACCENTS[0] },
    { id: '149297', name: 'I Still Want Your Love', artist: '专注轻音乐', accent: ACCENTS[1] },
    { id: '149294', name: 'River Flows in You', artist: 'Yiruma', accent: ACCENTS[2] },
    { id: '441552', name: 'Summer', artist: '久石让', accent: ACCENTS[3] },
    { id: '139774', name: 'The Truth That You Leave', artist: 'Pianoboy高至豪', accent: ACCENTS[4] },
    { id: '287035', name: 'Kiss The Rain', artist: 'Yiruma', accent: ACCENTS[5] },
  ],
  '9333187603': [
    { id: '2600493765', name: '默认精选曲目', artist: '网易云单曲', accent: ACCENTS[0] },
    { id: '1330348068', name: '起风了', artist: '买辣椒也用券', accent: ACCENTS[6] },
    { id: '186016', name: '晴天', artist: '周杰伦', accent: ACCENTS[4] },
    { id: '185811', name: '稻香', artist: '周杰伦', accent: ACCENTS[3] },
    { id: '185668', name: '夜曲', artist: '周杰伦', accent: ACCENTS[1] },
    { id: '28854182', name: '平凡之路', artist: '朴树', accent: ACCENTS[2] },
  ],
  '901594222': [
    { id: '185668', name: '夜曲', artist: '周杰伦', accent: ACCENTS[1] },
    { id: '186016', name: '晴天', artist: '周杰伦', accent: ACCENTS[4] },
    { id: '185811', name: '稻香', artist: '周杰伦', accent: ACCENTS[3] },
    { id: '2600493765', name: '默认精选曲目', artist: '网易云电台', accent: ACCENTS[0] },
    { id: '441552', name: 'Summer', artist: '久石让', accent: ACCENTS[7] },
  ],
  '3778678': [
    { id: '1330348068', name: '起风了', artist: '买辣椒也用券', accent: ACCENTS[6] },
    { id: '186016', name: '晴天', artist: '周杰伦', accent: ACCENTS[4] },
    { id: '2600493765', name: '默认精选曲目', artist: '网易云热歌榜', accent: ACCENTS[0] },
    { id: '185811', name: '稻香', artist: '周杰伦', accent: ACCENTS[3] },
    { id: '28854182', name: '平凡之路', artist: '朴树', accent: ACCENTS[2] },
  ],
  '2884035': [
    { id: '2600493765', name: '默认精选曲目', artist: '独立原创', accent: ACCENTS[0] },
    { id: '139774', name: 'The Truth That You Leave', artist: 'Pianoboy高至豪', accent: ACCENTS[4] },
    { id: '149297', name: 'I Still Want Your Love', artist: '轻音乐', accent: ACCENTS[1] },
    { id: '149294', name: 'River Flows in You', artist: 'Yiruma', accent: ACCENTS[2] },
  ],
  '3779629': [
    { id: '1330348068', name: '起风了', artist: '买辣椒也用券', accent: ACCENTS[6] },
    { id: '28854182', name: '平凡之路', artist: '朴树', accent: ACCENTS[2] },
    { id: '441552', name: 'Summer', artist: '久石让', accent: ACCENTS[3] },
    { id: '287035', name: 'Kiss The Rain', artist: 'Yiruma', accent: ACCENTS[5] },
  ],
  '19723756': [
    { id: '186016', name: '晴天', artist: '周杰伦', accent: ACCENTS[4] },
    { id: '185811', name: '稻香', artist: '周杰伦', accent: ACCENTS[3] },
    { id: '185668', name: '夜曲', artist: '周杰伦', accent: ACCENTS[1] },
    { id: '149297', name: 'I Still Want Your Love', artist: '专注轻音乐', accent: ACCENTS[0] },
  ],
};

export function parseLrc(raw: string): LyricLine[] {
  if (!raw || typeof raw !== 'string') return [];
  const lines: LyricLine[] = [];
  const regex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\](.*)/;
  for (const row of raw.split('\n')) {
    const m = regex.exec(row.trim());
    if (!m) continue;
    const min = Number(m[1]);
    const sec = Number(m[2]);
    const ms = m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0;
    const text = m[4].trim();
    if (text) {
      lines.push({ time: min * 60 + sec + ms, text });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

export async function fetchPlaylistSongs(playlistId: string): Promise<SongItem[]> {
  const fallback = PLAYLIST_SONGS_MAP[playlistId] || PLAYLIST_SONGS_MAP['711502311'];
  if (!/^\d+$/.test(playlistId)) {
    return fallback;
  }
  const apis = [
    `https://api.injahow.cn/meting/?type=playlist&id=${playlistId}`,
    `https://api.i-meto.com/meting/api?server=netease&type=playlist&id=${playlistId}`,
  ];
  for (const api of apis) {
    try {
      const res = await fetch(api);
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const mapped: SongItem[] = data.slice(0, 20).map((t: any, i: number) => {
          const urlStr = String(t.url || '');
          const idMatch = urlStr.match(/[?&]id=(\d+)/);
          const id = String(t.id || (idMatch ? idMatch[1] : '') || fallback[i % fallback.length].id);
          return {
            id,
            name: String(t.title || t.name || '未知曲目'),
            artist: String(t.author || t.artist || '未知歌手'),
            accent: ACCENTS[i % ACCENTS.length],
            lrcUrl: typeof t.lrc === 'string' ? t.lrc.replace(/^http:\/\//, 'https://') : undefined,
          };
        });
        if (mapped.length > 0) return mapped;
      }
    } catch {}
  }
  return fallback;
}

export async function resolveSongAudioById(songId: string, source: 'netease' | 'tencent' = 'netease', playUrl?: string): Promise<string> {
  if (playUrl && /^https?:\/\//.test(playUrl)) {
    return playUrl.replace(/^http:\/\//, 'https://');
  }
  if (source === 'tencent') {
    const qqApis = [
      `https://api.i-meto.com/meting/api?server=tencent&type=url&id=${songId}`,
      `https://api.injahow.cn/meting/?server=tencent&type=url&id=${songId}`,
    ];
    for (const u of qqApis) {
      try {
        const res = await fetch(u);
        if (res.ok && res.url && res.url !== u) return res.url;
      } catch {}
    }
    return `https://api.i-meto.com/meting/api?server=tencent&type=url&id=${songId}`;
  }
  try {
    const res = await fetch(`https://neteaseapi.iyu6.com/match?id=${songId}`);
    if (res.ok) {
      const json = await res.json();
      const matched =
        json?.url || json?.data?.url || (Array.isArray(json?.data) ? json.data[0]?.url : '');
      if (matched && typeof matched === 'string') return matched;
    }
  } catch {}
  return `https://music.163.com/song/media/outer/url?id=${songId}.mp3`;
}

export async function fetchSongLyrics(song: SongItem): Promise<LyricLine[]> {
  const srv = song.source === 'tencent' ? 'tencent' : 'netease';
  const urls = [
    song.lrcUrl,
    `https://api.i-meto.com/meting/api?server=${srv}&type=lrc&id=${song.id}`,
    `https://api.injahow.cn/meting/?server=${srv}&type=lrc&id=${song.id}`,
  ].filter(Boolean) as string[];
  for (const u of urls) {
    try {
      const res = await fetch(u);
      if (!res.ok) continue;
      const text = await res.text();
      const parsed = parseLrc(text);
      if (parsed.length > 0) return parsed;
    } catch {}
  }
  return [
    { time: 0, text: `${song.name} - ${song.artist}` },
    { time: 6, text: '纯音乐 / 沉浸聆听中 ♪' },
  ];
}

export async function fetchQQPlaylistSongs(playlistId: string): Promise<SongItem[]> {
  const apis = [
    `https://api.i-meto.com/meting/api?server=tencent&type=playlist&id=${playlistId}`,
    `https://api.injahow.cn/meting/?server=tencent&type=playlist&id=${playlistId}`,
  ];
  for (const api of apis) {
    try {
      const res = await fetch(api);
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.slice(0, 30).map((t: any, i: number) => ({
          id: String(t.id || t.songmid || i),
          name: String(t.title || t.name || '未知曲目'),
          artist: String(t.author || t.artist || 'QQ音乐'),
          accent: ACCENTS[i % ACCENTS.length],
          lrcUrl: typeof t.lrc === 'string' ? t.lrc.replace(/^http:\/\//, 'https://') : undefined,
          playUrl: typeof t.url === 'string' ? t.url.replace(/^http:\/\//, 'https://') : undefined,
          source: 'tencent' as const,
        }));
      }
    } catch {}
  }
  return [];
}

export async function searchSongs(keyword: string, preferQQ = false): Promise<SongItem[]> {
  const q = keyword.trim();
  if (!q) return [];

  // 1. Instant local match across all built-in playlists
  const localMap = new Map<string, SongItem>();
  for (const list of Object.values(PLAYLIST_SONGS_MAP)) {
    for (const s of list) {
      if (s.name.toLowerCase().includes(q.toLowerCase()) || s.artist.toLowerCase().includes(q.toLowerCase())) {
        localMap.set(`${s.source || 'netease'}-${s.id}`, s);
      }
    }
  }

  // 2. Online search (NetEase + QQ Music via Meting)
  const servers: ('netease' | 'tencent')[] = preferQQ ? ['tencent', 'netease'] : ['netease', 'tencent'];
  const remoteResults: SongItem[] = [];

  for (const srv of servers) {
    const apis = [
      `https://api.i-meto.com/meting/api?server=${srv}&type=search&id=${encodeURIComponent(q)}`,
      `https://api.injahow.cn/meting/?server=${srv}&type=search&id=${encodeURIComponent(q)}`,
    ];
    for (const api of apis) {
      try {
        const res = await fetch(api);
        if (!res.ok) continue;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          data.slice(0, 15).forEach((t: any, i: number) => {
            const urlStr = String(t.url || '');
            const idMatch = urlStr.match(/[?&]id=([^&]+)/);
            const id = String(t.id || (idMatch ? idMatch[1] : '') || `${srv}-${i}`);
            remoteResults.push({
              id,
              name: String(t.title || t.name || '未知曲目'),
              artist: String(t.author || t.artist || (srv === 'tencent' ? 'QQ音乐' : '网易云')),
              accent: ACCENTS[i % ACCENTS.length],
              lrcUrl: typeof t.lrc === 'string' ? t.lrc.replace(/^http:\/\//, 'https://') : undefined,
              playUrl: urlStr ? urlStr.replace(/^http:\/\//, 'https://') : undefined,
              source: srv,
            });
          });
          break;
        }
      } catch {}
    }
  }

  const merged = new Map<string, SongItem>(localMap);
  for (const r of remoteResults) {
    const key = `${r.source || 'netease'}-${r.id}`;
    if (!merged.has(key)) merged.set(key, r);
  }
  return Array.from(merged.values());
}

export interface UserPlaylistSummary {
  id: string;
  name: string;
  count?: number;
  source: 'netease' | 'tencent';
}

export async function fetchNetEaseUserPlaylists(uid: string): Promise<UserPlaylistSummary[]> {
  const clean = uid.trim();
  if (!clean) return [];
  const apis = [
    `https://neteaseapi.iyu6.com/user/playlist?uid=${encodeURIComponent(clean)}`,
    `https://api.i-meto.com/meting/api?server=netease&type=user&id=${encodeURIComponent(clean)}`,
  ];
  for (const api of apis) {
    try {
      const res = await fetch(api);
      if (!res.ok) continue;
      const data = await res.json();
      const arr = Array.isArray(data) ? data : Array.isArray(data?.playlist) ? data.playlist : [];
      if (arr.length > 0) {
        return arr.slice(0, 15).map((p: any) => ({
          id: String(p.id || ''),
          name: String(p.name || '未命名歌单'),
          count: typeof p.trackCount === 'number' ? p.trackCount : undefined,
          source: 'netease' as const,
        })).filter((p: UserPlaylistSummary) => p.id);
      }
    } catch {}
  }
  return [];
}

export interface QRSession {
  key: string;
  qrUrl: string;
  apiBase: string;
}

export async function createNetEaseQRSession(customApiBase?: string): Promise<QRSession | null> {
  const bases = [
    customApiBase?.trim().replace(/\/$/, ''),
    'https://netease-cloud-music-api-beta-lyart.vercel.app',
    'https://apis.netstart.cn/music',
  ].filter(Boolean) as string[];

  for (const base of bases) {
    try {
      const res = await fetch(`${base}/login/qr/key?timestamp=${Date.now()}`);
      if (!res.ok) continue;
      const json = await res.json();
      const key = json?.data?.unikey || json?.unikey;
      if (key) {
        return {
          key,
          qrUrl: `https://music.163.com/login?codekey=${encodeURIComponent(key)}`,
          apiBase: base,
        };
      }
    } catch {}
  }
  return null;
}

export async function checkNetEaseQRStatus(
  session: QRSession
): Promise<{ code: number; cookie?: string; nickname?: string; uid?: string }> {
  try {
    const res = await fetch(
      `${session.apiBase}/login/qr/check?key=${encodeURIComponent(session.key)}&timestamp=${Date.now()}`
    );
    if (!res.ok) return { code: -1 };
    const json = await res.json();
    const code = Number(json?.code ?? -1);
    const cookie = typeof json?.cookie === 'string' ? json.cookie : undefined;
    let uid: string | undefined;
    let nickname: string | undefined;
    if (code === 803 && cookie) {
      try {
        const statusRes = await fetch(
          `${session.apiBase}/login/status?timestamp=${Date.now()}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cookie }),
          }
        );
        if (statusRes.ok) {
          const st = await statusRes.json();
          uid = st?.data?.account?.id ? String(st.data.account.id) : undefined;
          nickname = st?.data?.profile?.nickname || undefined;
        }
      } catch {}
    }
    return { code, cookie, uid, nickname };
  } catch {
    return { code: -1 };
  }
}
