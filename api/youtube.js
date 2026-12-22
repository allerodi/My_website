/**
 * GET /api/youtube
 *
 * The newest videos and Shorts of the AlleRoDi channel, read from YouTube's
 * public feed (no key needed). The browser cannot read that feed directly.
 * Vercel keeps the answer for 15 minutes, so a new upload shows up on its own.
 */

const FEED = 'https://www.youtube.com/feeds/videos.xml?channel_id=UCb1e8y_PKAYFxSId35MyJbw';
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };

const decode = text => text.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, name) => ENTITIES[name]);

export function parseFeed(xml) {
  const items = xml.split('<entry>').slice(1).flatMap(entry => {
    const id = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>([^<]*)<\/title>/)?.[1];
    if (!id || !title) return [];
    return [{ id, title: decode(title).replace(/\s*#\w+/g, '').trim(), short: entry.includes(`/shorts/${id}`) }];
  });
  const pick = short => items.filter(item => item.short === short).map(({ id, title }) => ({ id, title }));
  return { videos: pick(false).slice(0, 1), shorts: pick(true).slice(0, 3) };
}

export async function GET() {
  try {
    const response = await fetch(FEED, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`YouTube: ${response.status}`);
    const latest = parseFeed(await response.text());
    if (!latest.videos.length && !latest.shorts.length) throw new Error('YouTube: empty feed');
    return new Response(JSON.stringify(latest), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=0, s-maxage=900, stale-while-revalidate=86400',
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'unavailable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
}
