import { useEffect, useMemo, useState } from 'react'
import { releases } from '../releases'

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
  /** Portada fija, para mis propios discos. */
  own?: string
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

/** Si en este tiempo no contesta, se cuenta como que no respondió. */
const TIMEOUT = 10_000

async function requestJson<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  const limit = new AbortController()
  const stop = () => limit.abort()
  const timer = setTimeout(stop, TIMEOUT)
  signal?.addEventListener('abort', stop)
  try {
    return await readJson<T>(path, limit.signal)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }
}

async function readJson<T>(path: string, signal: AbortSignal): Promise<T | null> {
  const response = await fetch(`${API}${path}`, { signal })
  // 204: ListenBrainz todavía no calcula esas estadísticas.
  if (response.status === 204) return null
  if (!response.ok) throw new ListenBrainzError(response.status)
  return response.json() as Promise<T>
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

function readSaved<T>(key: string): T | undefined {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) as T : undefined
  } catch {
    return undefined
  }
}

function save(key: string, data: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch { /* Sin espacio o sin permiso para guardar: no pasa nada. */ }
}

const savedKey = (path: string) => `listenbrainz:${path}`

/**
 * ListenBrainz a ratos no responde: se vuelve a intentar y, si sigue sin contestar,
 * se usa lo último que sí cargó en este navegador.
 */
async function getJson<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  const key = savedKey(path)
  const saved = readSaved<T>(key)
  const pauses = saved === undefined ? [800, 2500] : [800]
  for (let attempt = 0; ; attempt += 1) {
    try {
      const data = await requestJson<T>(path, signal)
      if (data) save(key, data)
      return data
    } catch (error) {
      if (signal?.aborted) throw error
      if (attempt >= pauses.length) {
        if (saved !== undefined) return saved
        throw error
      }
      await wait(pauses[attempt])
    }
  }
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

const MOVE_LIKE_ME_DELI = 'https://i.scdn.co/image/ab67616d00001e025ad1f33267c30380cf641781'

/** Mis discos usan la portada y el enlace que ya tengo en Creations. */
function myRelease(artist: string, ...titles: (string | undefined)[]): { own?: string; spotify?: string } {
  if (artist.toLowerCase() !== 'allerodi') return {}
  for (const title of titles) {
    const name = title?.toLowerCase()
    if (name === 'move like me deli') return { own: MOVE_LIKE_ME_DELI }
    const release = releases.find(item => item.title.toLowerCase() === name)
    if (release) return { own: release.cover, spotify: release.spotify }
  }
  return {}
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
    own: myRelease(artist, meta.release_name, meta.track_name).own,
    url: spotifyUrl(info.spotify_id ?? info.origin_url, 'track') ?? spotifySearch(meta.track_name, artist),
    spotifyAlbum: spotifyUrl(info.spotify_album_id, 'album'),
    caa: caaOf(meta.mbid_mapping?.caa_release_mbid, meta.mbid_mapping?.caa_id),
    listenedAt: nowPlaying ? undefined : raw.listened_at,
    nowPlaying,
  }
}

type ListensPayload = { payload?: { listens?: RawListen[] } }

const listensPath = (count: number) => `${USER_PATH}/listens?count=${count}`

function toListens(data: ListensPayload | null | undefined): Listen[] {
  return (data?.payload?.listens ?? []).map(raw => toListen(raw, false)).filter((listen): listen is Listen => listen !== null)
}

/** Las escuchas que se guardaron en la visita anterior, para mostrarlas mientras llegan las nuevas. */
export function savedRecent(count: number): Listen[] | undefined {
  const saved = readSaved<ListensPayload>(savedKey(listensPath(count)))
  return saved && toListens(saved)
}

/** Lo que suena ahora (si hay) seguido de las últimas `count` escuchas. */
export async function fetchRecent(count: number, signal?: AbortSignal): Promise<Listen[]> {
  const [playing, history] = await Promise.all([
    requestJson<ListensPayload>(`${USER_PATH}/playing-now`, signal).catch(() => null),
    getJson<ListensPayload>(listensPath(count), signal),
  ])
  const now = playing?.payload?.listens?.[0]
  const live = now && toListen(now, true)
  return [...(live ? [live] : []), ...toListens(history)]
}

type TopKind = 'recordings' | 'releases'
type TopPayload = { payload?: Record<string, RawStat[] | undefined> }

const topPath = (kind: TopKind, period: MusicPeriod, count: number) =>
  `/stats${USER_PATH}/${kind}?range=${period}&count=${count}`

/** El top que se guardó en la visita anterior. */
export function savedTop(kind: TopKind, period: MusicPeriod, count: number): Ranked[] | null {
  return toRanked(readSaved<TopPayload>(savedKey(topPath(kind, period, count))), kind)
}

/** Top de canciones o álbumes del período; `null` si ListenBrainz aún no lo calcula. */
export async function fetchTop(kind: TopKind, period: MusicPeriod, count: number, signal?: AbortSignal) {
  return toRanked(await getJson<TopPayload>(topPath(kind, period, count), signal), kind)
}

function toRanked(data: TopPayload | null | undefined, kind: TopKind): Ranked[] | null {
  const items = data?.payload?.[kind]
  if (!items?.length) return null
  return items.map((stat): Ranked => {
    const name = (kind === 'recordings' ? stat.track_name : stat.release_name) ?? ''
    const artist = stat.artist_name ?? ''
    const mine = myRelease(artist, stat.release_name, name)
    const url = (kind === 'releases' ? mine.spotify : undefined) ?? spotifySearch(name, artist)
    return { name, artist, own: mine.own, url, count: stat.listen_count ?? 0, caa: caaOf(stat.caa_release_mbid, stat.caa_id) }
  })
}

const isLatin = (text: string) => /[a-z]/i.test(text)

/** El mismo artista escrito de otra forma: con o sin invitados, o en otro alfabeto. */
export function sameArtist(a: string, b: string) {
  const [one, two] = [a.toLowerCase(), b.toLowerCase()]
  return one.includes(two) || two.includes(one) || isLatin(one) !== isLatin(two)
}

/** Junta lo que ListenBrainz cuenta por separado aunque sea la misma canción o el mismo álbum. */
export function mergeRepeated(items: Ranked[], count: number): Ranked[] {
  const merged: Ranked[] = []
  for (const item of items) {
    const index = merged.findIndex(other =>
      other.name.toLowerCase() === item.name.toLowerCase() && sameArtist(other.artist, item.artist))
    if (index < 0) {
      merged.push(item)
      continue
    }
    const first = merged[index]
    merged[index] = {
      ...first,
      count: first.count + item.count,
      caa: first.caa ?? item.caa,
      spotifyAlbum: first.spotifyAlbum ?? item.spotifyAlbum,
    }
  }
  return merged.sort((a, b) => b.count - a.count).slice(0, count)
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
      own: listen.own,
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
const coverKey = (albumUrl: string) => `listenbrainz:portada:${albumUrl}`

/** Una portada guardada que ya no abre se vuelve a buscar en la siguiente visita. */
export function forgetCover(item: CoverSource) {
  try {
    if (item.spotifyAlbum) localStorage.removeItem(coverKey(item.spotifyAlbum))
  } catch { /* Sin permiso para guardar: no había nada que borrar. */ }
}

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

/** Spotify sirve cada portada en 300 y en 640 píxeles. */
const largeCover = (src: string) => src.replace('ab67616d00001e02', 'ab67616d0000b273')

/** Portada: la de Spotify si la escucha viene de ahí, si no la de Cover Art Archive. */
export function useCover(item: CoverSource | undefined, large = false): { src?: string; pending: boolean } {
  const own = item?.own
  const spotify = own ? undefined : item?.spotifyAlbum
  const saved = useMemo(() => (spotify ? readSaved<string>(coverKey(spotify)) : undefined), [spotify])
  const [fetched, setFetched] = useState<{ album: string; src?: string }>()

  useEffect(() => {
    if (!spotify || saved) return
    let active = true
    void spotifyCover(spotify).then(src => {
      if (src) save(coverKey(spotify), src)
      if (active) setFetched({ album: spotify, src })
    })
    return () => { active = false }
  }, [spotify, saved])

  const found = spotify && saved ? { album: spotify, src: saved } : fetched

  const caa = item?.caa ? `https://coverartarchive.org/release/${item.caa.mbid}/${item.caa.id}-${large ? 500 : 250}.jpg` : undefined
  if (own) return { src: large ? largeCover(own) : own, pending: false }
  if (!spotify) return { src: caa, pending: false }
  if (found?.album !== spotify) return { pending: true }
  const src = found.src && large ? largeCover(found.src) : found.src
  return { src: src ?? caa, pending: false }
}
