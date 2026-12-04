// BUSAN MAJI live wait status.
// GET  /api/status            -> {state, wait, people, updated}   (public, read by the landing page)
// POST /api/status {people, artists, pin}   -> saves it; wait = ceil(people / artists) x MIN_PER_PERSON (staff status page)
// POST /api/status {state:"full"|"closed", pin} -> closes for today / outside hours
//
// Storage: an Upstash Redis database connected to this Vercel project
// (Vercel dashboard > Storage > Upstash Redis > Connect). Vercel then sets
// KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / _TOKEN) for us.
// STATUS_PIN: a short staff PIN set in Vercel > Settings > Environment Variables.

const KEY = "busanmaji:status";
const STATES = ["open", "busy", "full", "closed"];
// one makeup slot is counted as about 10 minutes; several artists work at once (4 by default),
// so every full round of `artists` people in the queue adds 10 minutes
const MIN_PER_PERSON = 10;
const DEFAULT_ARTISTS = 4;

function store() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redis(cmd) {
  const s = store();
  const r = await fetch(s.url, {
    method: "POST",
    headers: { Authorization: "Bearer " + s.token, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error("store " + r.status);
  return (await r.json()).result;
}

function kstNow() {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19) + "+09:00";
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!store()) {
    // names only (never values), so setup problems can be diagnosed from the outside
    const seen = Object.keys(process.env).filter(k => /REDIS|KV_|UPSTASH|STATUS_PIN/.test(k)).sort();
    return res.status(503).json({ error: "not_configured", seen });
  }

  try {
    if (req.method === "GET") {
      const raw = await redis(["GET", KEY]);
      return res.status(200).json(raw ? JSON.parse(raw) : { state: null });
    }

    if (req.method === "POST") {
      let body = req.body;
      if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      body = body || {};
      const pin = process.env.STATUS_PIN;
      if (!pin) return res.status(503).json({ error: "pin_not_set" });
      if (String(body.pin || "") !== String(pin)) return res.status(401).json({ error: "bad_pin" });
      // staff only enter the number of people; the wait time and open/busy follow from it
      const closing = body.state === "full" || body.state === "closed";
      const n = parseInt(body.people, 10);
      if (!closing && !(n >= 0)) return res.status(400).json({ error: "bad_people" });
      const people = closing ? null : Math.min(n, 99);
      const a = parseInt(body.artists, 10);
      const artists = a >= 1 ? Math.min(a, 10) : DEFAULT_ARTISTS;
      const state = closing ? body.state : people > 0 ? "busy" : "open";
      const wait = closing ? 0 : Math.ceil(people / artists) * MIN_PER_PERSON;
      const value = { state, wait, people, artists, updated: kstNow() };
      await redis(["SET", KEY, JSON.stringify(value)]);
      return res.status(200).json(value);
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method_not_allowed" });
  } catch (e) {
    return res.status(502).json({ error: "store_error" });
  }
};
