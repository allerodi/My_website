import { useEffect, useState } from 'react'

/**
 * ListenBrainz: gratis y sin API key. Lee las escuchas públicas del usuario.
 * Se puede cambiar el usuario con `VITE_LISTENBRAINZ_USER` en Vercel.
 */
export const LISTENBRAINZ_USER: string =
  (import.meta.env.VITE_LISTENBRAINZ_USER ?? '').trim() || 'allerodi'

const API = 'https://api.listenbrainz.org/1'
const USER_PATH = `/user/${encodeURIComponent(LISTENBRAINZ_USER)}`

export const PROFILE_URL = `https://listenbrainz.org/user/${encodeURIComponent(LISTENBRAINZ_USER)}/`

export type MusicPeriod = 'this_week' | 'this_month' | 'this_year'

export interface CoverSource {
  caa?: { mbid: string; id: number }
  spotifyAlbum?: string
}

export interface Listen extends CoverSource {
  track: string
  artist: string
  album?: string
  url: string
  listenedAt?: number
  nowPlaying: boolean
}

export interface Ranked extends CoverSource {
  name: string
  artist: string
  url: string
  count: number
}

export class ListenBrainzError extends Error {
  constructor(public status: number) {
    super(`ListenBrainz respondió ${status}`)
  }
}

interface RawMeta {
  track_name?: string
  artist_name?: string
  release_name?: string
  additional_info?: { spotify_id?: string; spotify_album_id?: string; origin_url?: string }
  mbid_mapping?: { caa_id?: number; caa_release_mbid?: string }
}

interface RawListen {
  listened_at?: number
  track_metadata?: RawMeta
}

interface RawStat {
  track_name?: string
  release_name?: string
  artist_name?: string
  listen_count?: number
  caa_id?: number
  caa_release_mbid?: string
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  const response = await fetch(`${API}${path}`, { signal })
  // 204: ListenBrainz todavía no calcula esas estadísticas.
  if (response.status === 204) return null
  if (!response.ok) throw new ListenBrainzError(response.status)
  return response.json() as Promise<T>
}

function spotifyUrl(value: string | undefined, kind: 'track' | 'album') {
  return value && new RegExp(`^https://open\\.spotify\\.com/${kind}/[A-Za-z0-9]+$`).test(value) ? value : undefined
}

function spotifySearch(...terms: (string | undefined)[]) {
  return `https://open.spotify.com/search/${encodeURIComponent(terms.filter(Boolean).join(' '))}`
}

function caaOf(mbid: string | undefined, id: number | undefined) {
  return mbid && id ? { mbid, id } : undefined
}

function toListen(raw: RawListen, nowPlaying: boolean): Listen | null {
  const meta = raw.track_metadata
  if (!meta?.track_name) return null
  const info = meta.additional_info ?? {}
  const artist = meta.artist_name ?? ''
  return {
    track: meta.track_name,
    artist,
    album: meta.release_name || undefined,
    url: spotifyUrl(info.spotify_id ?? info.origin_url, 'track') ?? spotifySearch(meta.track_name, artist),
    spotifyAlbum: spotifyUrl(info.spotify_album_id, 'album'),
    caa: caaOf(meta.mbid_mapping?.caa_release_mbid, meta.mbid_mapping?.caa_id),
    listenedAt: nowPlaying ? undefined : raw.listened_at,
    nowPlaying,
  }
}

type ListensPayload = { payload?: { listens?: RawListen[] } }

/** Lo que suena ahora (si hay) seguido de las últimas `count` escuchas. */
export async function fetchRecent(count: number, signal?: AbortSignal): Promise<Listen[]> {
  const [playing, history] = await Promise.all([
    getJson<ListensPayload>(`${USER_PATH}/playing-now`, signal).catch(() => null),
    getJson<ListensPayload>(`${USER_PATH}/listens?count=${count}`, signal),
  ])
  const now = playing?.payload?.listens?.[0]
  const listens = (history?.payload?.listens ?? []).map(raw => toListen(raw, false))
  return [now ? toListen(now, true) : null, ...listens].filter((listen): listen is Listen => listen !== null)
}

/** Top de canciones o álbumes del período; `null` si ListenBrainz aún no lo calcula. */
export async function fetchTop(kind: 'recordings' | 'releases', period: MusicPeriod, count: number, signal?: AbortSignal) {
  const data = await getJson<{ payload?: Record<string, RawStat[] | undefined> }>(
    `/stats${USER_PATH}/${kind}?range=${period}&count=${count}`, signal)
  const items = data?.payload?.[kind]
  if (!items?.length) return null
  return items.map((stat): Ranked => {
    const name = (kind === 'recordings' ? stat.track_name : stat.release_name) ?? ''
    const artist = stat.artist_name ?? ''
    return { name, artist, url: spotifySearch(name, artist), count: stat.listen_count ?? 0, caa: caaOf(stat.caa_release_mbid, stat.caa_id) }
  })
}

function periodStart(period: MusicPeriod, now = new Date()) {
  const start = new Date(now.getFullYear(), period === 'this_year' ? 0 : now.getMonth(), period === 'this_week' ? now.getDate() : 1)
  if (period === 'this_week') start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start.getTime() / 1000
}

/** Top calculado con las escuchas recientes, para cuando las estadísticas aún no existen. */
export function topFromListens(listens: Listen[], period: MusicPeriod, kind: 'recordings' | 'releases', count: number): Ranked[] {
  const since = periodStart(period)
  const groups = new Map<string, Ranked>()
  for (const listen of listens) {
    if (!listen.nowPlaying && (listen.listenedAt ?? 0) < since) continue
    const name = kind === 'recordings' ? listen.track : listen.album
    if (!name) continue
    const key = `${name}\u0000${listen.artist}`.toLowerCase()
    const group = groups.get(key)
    if (group) group.count += 1
    else groups.set(key, {
      name,
      artist: listen.artist,
      url: kind === 'recordings' ? listen.url : listen.spotifyAlbum ?? spotifySearch(name, listen.artist),
      count: 1,
      caa: listen.caa,
      spotifyAlbum: listen.spotifyAlbum,
    })
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, count)
}

/** Completa un top de estadísticas con los enlaces y portadas de Spotify de las escuchas recientes. */
export function withSpotify(items: Ranked[], listens: Listen[], kind: 'recordings' | 'releases'): Ranked[] {
  return items.map(item => {
    const match = listens.find(listen =>
      listen.artist.toLowerCase() === item.artist.toLowerCase() &&
      (kind === 'recordings' ? listen.track : listen.album)?.toLowerCase() === item.name.toLowerCase())
    if (!match) return item
    return {
      ...item,
      url: kind === 'recordings' ? match.url : match.spotifyAlbum ?? item.url,
      spotifyAlbum: match.spotifyAlbum,
      caa: item.caa ?? match.caa,
    }
  })
}

const spotifyCovers = new Map<string, Promise<string | undefined>>()

function spotifyCover(albumUrl: string) {
  let cover = spotifyCovers.get(albumUrl)
  if (!cover) {
    cover = fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(albumUrl)}`)
      .then(response => (response.ok ? response.json() : null))
      .then((data: { thumbnail_url?: unknown } | null) =>
        typeof data?.thumbnail_url === 'string' && data.thumbnail_url.startsWith('https://') ? data.thumbnail_url : undefined)
      .catch(() => undefined)
    spotifyCovers.set(albumUrl, cover)
  }
  return cover
}

/** Portada: la de Spotify si la escucha viene de ahí, si no la de Cover Art Archive. */
export function useCover(item: CoverSource | undefined, large = false): { src?: string; pending: boolean } {
  const spotify = item?.spotifyAlbum
  const [found, setFound] = useState<{ album: string; src?: string }>()

  useEffect(() => {
    if (!spotify) return
    let active = true
    void spotifyCover(spotify).then(src => { if (active) setFound({ album: spotify, src }) })
    return () => { active = false }
  }, [spotify])

  const caa = item?.caa ? `https://coverartarchive.org/release/${item.caa.mbid}/${item.caa.id}-${large ? 500 : 250}.jpg` : undefined
  if (!spotify) return { src: caa, pending: false }
  if (found?.album !== spotify) return { pending: true }
  const src = found.src && large ? found.src.replace('ab67616d00001e02', 'ab67616d0000b273') : found.src
  return { src: src ?? caa, pending: false }
}
