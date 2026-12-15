/**
 * POST /api/whatsapp
 *
 * Gives the WhatsApp link only to people who passed the Cloudflare Turnstile
 * check ("no soy un robot"). The number never appears in the site's code or in
 * the repository: it lives in the Vercel environment variable WHATSAPP_NUMBER.
 *
 * Environment variables (Vercel → Settings → Environment Variables):
 *   TURNSTILE_SECRET_KEY  secret key of the Turnstile widget
 *   WHATSAPP_NUMBER       number with country code, digits only (e.g. 52XXXXXXXXXX)
 */

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const GREETING = 'Hola AlleRoDi, vi tu página y me gustaría colaborar contigo.';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/** 52 + 10 digits → "+52 XX XXXX XXXX"; other lengths keep the country code apart. */
function formatNumber(digits) {
  const local = digits.slice(-10);
  const country = digits.slice(0, -10);
  return `${country ? `+${country} ` : ''}${local.slice(0, 2)} ${local.slice(2, 6)} ${local.slice(6)}`;
}

export async function POST(request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const number = (process.env.WHATSAPP_NUMBER ?? '').replace(/\D/g, '');
  if (!secret || number.length < 10) return json({ error: 'not-configured' }, 503);

  let token = '';
  try {
    ({ token = '' } = await request.json());
  } catch {
    // An empty or broken body counts as a missing token.
  }
  if (typeof token !== 'string' || !token || token.length > 2048) return json({ error: 'missing-token' }, 400);

  const form = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (ip) form.set('remoteip', ip);

  const result = await fetch(VERIFY_URL, { method: 'POST', body: form })
    .then(response => response.json())
    .catch(() => null);
  if (!result?.success) return json({ error: 'not-verified' }, 403);

  return json({
    url: `https://wa.me/${number}?text=${encodeURIComponent(GREETING)}`,
    display: formatNumber(number),
  });
}
