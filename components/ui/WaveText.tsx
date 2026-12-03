import type { CSSProperties } from "react"

/**
 * A word split into letters, for the "letter wave" hover (the "hover system" block in app/globals.css).
 * Put it inside a link that has the `wave-host` class AND an aria-label with the plain word: the letters are
 * hidden from screen readers, so they hear "our corner", not single letters. Spaces keep their width.
 */
export function WaveText({ text }: { text: string }) {
  return (
    <span aria-hidden="true" className="wave">
      {Array.from(text).map((c, i) => (
        <span key={i} className="wave-l" style={{ "--i": i } as CSSProperties}>
          {c === " " ? " " : c}
        </span>
      ))}
    </span>
  )
}
