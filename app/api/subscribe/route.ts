import { isValidEmail, type SubscribeStatus } from "@/lib/email"

/**
 * POST /api/subscribe  { email, company }
 * "company" is a hidden honeypot field: people never see it, bots fill it in.
 *
 * Sign-ups use Brevo's double opt-in: Brevo emails a "confirm" link, and only people who click it
 * join the list. That way nobody can sign up someone else's address.
 * Needs BREVO_API_KEY, BREVO_LIST_ID and BREVO_DOI_TEMPLATE_ID (e.g. in Vercel's environment
 * variables; see README). Without them it answers "not_configured" (and, in development, logs the email).
 * The key is only ever read from the environment, never logged or sent to the browser.
 *
 * Guards, in order: same-origin only, JSON only, small bodies only, a per-visitor rate limit, the honeypot.
 */
const reply = (status: SubscribeStatus, code = 200) => Response.json({ status }, { status: code })

const MAX_BODY = 2048 // bytes; a real sign-up is well under 200
const LIMIT = 5 // tries …
const WINDOW_MS = 10 * 60 * 1000 // … per 10 minutes, per visitor

// Simple in-memory limit. On Vercel each server instance keeps its own count, so it's a speed bump
// against scripts hammering the form, not a hard guarantee (double opt-in is the real protection).
const hits = new Map<string, { count: number; reset: number }>()
function limited(key: string) {
  const now = Date.now()
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k)
  const entry = hits.get(key)
  if (!entry || entry.reset <= now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS })
    return false
  }
  entry.count++
  return entry.count > LIMIT
}

/** the browser's Origin must match the host it posted to (blocks other sites posting here) */
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply("invalid", 403)
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return reply("invalid", 415)
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return reply("invalid", 413)

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown"
  if (limited(ip)) return reply("too_many", 429)

  let body: { email?: unknown; company?: unknown }
  try {
    const text = await request.text()
    if (text.length > MAX_BODY) return reply("invalid", 413)
    body = JSON.parse(text)
  } catch {
    return reply("invalid", 400)
  }
  if (!body || typeof body !== "object") return reply("invalid", 400)

  // honeypot filled → pretend it worked, store nothing
  if (typeof body.company === "string" && body.company.trim() !== "") return reply("ok")

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
  if (!isValidEmail(email)) return reply("invalid", 400)

  const apiKey = process.env.BREVO_API_KEY
  const listId = Number(process.env.BREVO_LIST_ID)
  const templateId = Number(process.env.BREVO_DOI_TEMPLATE_ID)
  if (!apiKey || !Number.isInteger(listId) || listId <= 0 || !Number.isInteger(templateId) || templateId <= 0) {
    if (process.env.NODE_ENV === "development") {
      console.log(
        `[subscribe] not configured (set BREVO_API_KEY, BREVO_LIST_ID and BREVO_DOI_TEMPLATE_ID). would add: ${email}`,
      )
    }
    return reply("not_configured", 503)
  }

  // after clicking "confirm" in the email, people land back on the homepage (same site they signed up on)
  const redirectionUrl = process.env.BREVO_DOI_REDIRECT_URL || new URL("/", request.headers.get("origin")!).toString()

  try {
    const res = await fetch("https://api.brevo.com/v3/contacts/doubleOptinConfirmation", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ email, includeListIds: [listId], templateId, redirectionUrl }),
      signal: AbortSignal.timeout(8000),
    })
    if (res.ok) return reply("ok")
    console.error(`[subscribe] Brevo answered ${res.status}`)
    return reply("error", 502)
  } catch {
    console.error("[subscribe] could not reach Brevo")
    return reply("error", 502)
  }
}
