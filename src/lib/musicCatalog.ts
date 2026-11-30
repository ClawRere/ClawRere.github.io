export interface SongItem {
  id: string;
  name: string;
  artist: string;
  accent: string;
  lrcUrl?: string;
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
  xuezhiqian: [
    { id: '32507038', name: '演员', artist: '薛之谦', accent: ACCENTS[0] },
    { id: '27808044', name: '丑八怪', artist: '薛之谦', accent: ACCENTS[6] },
    { id: '415792881', name: '刚刚好', artist: '薛之谦', accent: ACCENTS[5] },
    { id: '32102855', name: '绅士', artist: '薛之谦', accent: ACCENTS[1] },
    { id: '169185', name: '认真的雪', artist: '薛之谦', accent: ACCENTS[2] },
    { id: '27955658', name: '方圆几里', artist: '薛之谦', accent: ACCENTS[4] },
  ],
  lironghao: [
    { id: '27731176', name: '李白', artist: '李荣浩', accent: ACCENTS[3] },
    { id: '27731177', name: '模特', artist: '李荣浩', accent: ACCENTS[4] },
    { id: '1293886117', name: '年少有为', artist: '李荣浩', accent: ACCENTS[0] },
    { id: '1407551413', name: '麻雀', artist: '李荣浩', accent: ACCENTS[7] },
    { id: '2007720312', name: '乌梅子酱', artist: '李荣浩', accent: ACCENTS[5] },
    { id: '518686034', name: '戒烟', artist: '李荣浩', accent: ACCENTS[2] },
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

export async function resolveSongAudioById(songId: string): Promise<string> {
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
  const urls = [
    song.lrcUrl,
    `https://api.injahow.cn/meting/?type=lrc&id=${song.id}`,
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
