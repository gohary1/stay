"use client"

import { useId, useState, type FormEvent } from "react"
import { site } from "@/content/site"
import { isValidEmail, type SubscribeStatus } from "@/lib/email"

const t = site.footer.signup

type UiState = "idle" | "sending" | "success" | "error" | "invalid" | "not_configured" | "too_many"

const messages: Record<UiState, string> = {
  idle: "",
  sending: t.sending,
  success: t.success,
  error: t.error,
  invalid: t.invalid,
  not_configured: t.notConfigured,
  too_many: t.tooMany,
}

/** "be a regular." — email field and arrow in one rounded pill. Posts to /api/subscribe. */
export function SubscribeForm() {
  const [state, setState] = useState<UiState>("idle")
  const id = useId()
  const sending = state === "sending"

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get("email") ?? "").trim()
    if (!isValidEmail(email)) {
      setState("invalid")
      return
    }
    setState("sending")
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, company: String(data.get("company") ?? "") }),
      })
      const json = (await res.json().catch(() => ({}))) as { status?: SubscribeStatus }
      const status = json.status
      if (status === "ok") {
        setState("success")
        form.reset()
      } else if (status === "invalid" || status === "not_configured" || status === "too_many") {
        setState(status)
      } else {
        setState("error")
      }
    } catch {
      setState("error")
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full" aria-describedby={`${id}-note`}>
      <p className="font-display text-[18px] leading-tight">{t.title}</p>
      <p id={`${id}-note`} className="mt-1 font-sans text-[11px] text-cream/70">
        {t.subtitle}
      </p>

      <div className="relative mt-4 rounded-full border border-cream/40 transition-colors focus-within:border-cream">
        <label htmlFor={`${id}-email`} className="sr-only">
          {t.emailLabel}
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder={t.placeholder}
          aria-invalid={state === "invalid" || undefined}
          aria-describedby={`${id}-status`}
          onChange={() => state !== "idle" && state !== "sending" && setState("idle")}
          // 16px text so iPhones don't zoom in on tap; the pill's border shows focus instead of a ring
          className="h-12 w-full rounded-full bg-transparent pl-5 pr-14 font-sans text-[16px] text-cream placeholder:text-cream/50 focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label={sending ? t.sending : t.submit}
          className="absolute right-1 top-1 inline-flex size-10 items-center justify-center rounded-full text-cream transition-colors hover:bg-cream/10 disabled:cursor-wait"
        >
          {sending ? (
            <span
              aria-hidden="true"
              className="block size-4 animate-spin rounded-full border-2 border-cream/30 border-t-cream motion-reduce:animate-none"
            />
          ) : (
            <span aria-hidden="true" className="text-[18px] leading-none">
              →
            </span>
          )}
        </button>

        {/* honeypot: hidden from people, bots fill it in */}
        <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
          <label htmlFor={`${id}-company`}>company</label>
          <input id={`${id}-company`} name="company" type="text" tabIndex={-1} autoComplete="off" />
        </div>
      </div>

      <p id={`${id}-status`} role="status" aria-live="polite" className="mt-2 min-h-[18px] font-sans text-[11px] leading-[18px] text-cream/80">
        {messages[state]}
      </p>
    </form>
  )
}
