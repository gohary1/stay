import { isValidEmail, type SubscribeStatus } from "@/lib/email"

/**
 * POST /api/subscribe  { email, company }
 * "company" is a hidden honeypot field: people never see it, bots fill it in.
 *
 * Sign-ups go to Brevo when BREVO_API_KEY and BREVO_LIST_ID are set (e.g. in Vercel's environment
 * variables). Without them it answers "not_configured" (and, in development, logs the email).
 * The key is only ever read from the environment, never logged or sent to the browser.
 */
const reply = (status: SubscribeStatus, code = 200) => Response.json({ status }, { status: code })

export async function POST(request: Request) {
  let body: { email?: unknown; company?: unknown }
  try {
    body = await request.json()
  } catch {
    return reply("invalid", 400)
  }

  // honeypot filled → pretend it worked, store nothing
  if (typeof body.company === "string" && body.company.trim() !== "") return reply("ok")

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
  if (!isValidEmail(email)) return reply("invalid", 400)

  const apiKey = process.env.BREVO_API_KEY
  const listId = Number(process.env.BREVO_LIST_ID)
  if (!apiKey || !Number.isInteger(listId) || listId <= 0) {
    if (process.env.NODE_ENV === "development") {
      console.log(`[subscribe] not configured (set BREVO_API_KEY and BREVO_LIST_ID). would add: ${email}`)
    }
    return reply("not_configured", 503)
  }

  try {
    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      // updateEnabled: someone signing up twice is fine, not an error
      body: JSON.stringify({ email, listIds: [listId], updateEnabled: true }),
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
