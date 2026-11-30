/**
 * Hand-drawn map for the Visit section: a few wobbly maadi streets, the nile, trees and a stay. pin.
 * A sketch, not to scale. In Visit it sits inside a link to the real Google Maps location, so the
 * link carries the words for screen readers and the drawing itself is hidden from them.
 * Brand colours only (cream, oat, caramel, roast). The pin bobs gently; reduced motion: it stands still (.map-pin in globals.css).
 */
export function VisitMap({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 500"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* paper */}
      <rect width="400" height="500" className="fill-oat" />

      {/* the nile, down the left edge */}
      <path d="M0 0h58c-14 70 22 120 6 190-14 64 18 120 4 190-8 44 10 84 18 120H0Z" className="fill-cream" />
      <g className="stroke-caramel" strokeWidth={2}>
        <path d="M14 70c8-5 16 5 24 0" />
        <path d="M22 160c8-5 16 5 24 0" />
        <path d="M12 250c8-5 16 5 24 0" />
        <path d="M24 340c8-5 16 5 24 0" />
        <path d="M14 430c8-5 16 5 24 0" />
      </g>
      <path d="M58 0c-14 70 22 120 6 190-14 64 18 120 4 190-8 44 10 84 18 120" className="stroke-roast" strokeWidth={2.4} />

      {/* streets: cream fill drawn wide, then a thin roast edge each side */}
      <g className="stroke-roast" strokeWidth={30}>
        <path d="M70 120c90-14 200 10 340-6" />
        <path d="M66 330c110 12 220-16 344 4" />
        <path d="M150 -10c-10 120 14 260-2 520" />
        <path d="M300 -10c12 150-14 330 8 520" />
        <path d="M150 230c50-6 100 8 152-2" />
      </g>
      <g className="stroke-cream" strokeWidth={26}>
        <path d="M70 120c90-14 200 10 340-6" />
        <path d="M66 330c110 12 220-16 344 4" />
        <path d="M150 -10c-10 120 14 260-2 520" />
        <path d="M300 -10c12 150-14 330 8 520" />
        <path d="M150 230c50-6 100 8 152-2" />
      </g>
      {/* dashed centre lines */}
      <g className="stroke-caramel" strokeWidth={2} strokeDasharray="8 10">
        <path d="M70 120c90-14 200 10 340-6" />
        <path d="M66 330c110 12 220-16 344 4" />
        <path d="M150 -10c-10 120 14 260-2 520" />
        <path d="M300 -10c12 150-14 330 8 520" />
      </g>

      {/* trees (maadi is green) */}
      <g className="fill-cream stroke-roast" strokeWidth={2}>
        {[
          [100, 60], [210, 52], [250, 70], [360, 58], [96, 200], [360, 190],
          [104, 400], [230, 400], [350, 420], [210, 460], [360, 270], [90, 268],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <path d={`M${x} ${y + 12}v10`} />
            <path d={`M${x - 11} ${y + 3}c-5-12 6-20 11-18 3-8 16-6 15 4 9 3 7 15-1 16-4 6-19 6-25-2Z`} />
          </g>
        ))}
      </g>

      {/* labels */}
      <g className="fill-roast font-hand" fontSize="22" fontWeight={700}>
        <text x="40" y="300" transform="rotate(-84 40 300)" fontSize="20">
          the nile
        </text>
        <text x="318" y="160">maadi</text>
        <text x="170" y="296" fontSize="18">
          victoria villa
        </text>
      </g>

      {/* the stay. pin: on its own street corner, bobbing */}
      <ellipse cx="226" cy="266" rx="14" ry="4" className="fill-roast" opacity={0.25} />
      <g className="map-pin">

        <path
          d="M226 262c-6-14-30-34-30-58 0-17 13-30 30-30s30 13 30 30c0 24-24 44-30 58Z"
          className="fill-roast stroke-roast"
          strokeWidth={2}
        />
        <text x="226" y="212" textAnchor="middle" className="fill-cream font-display" fontSize="18" fontWeight={700}>
          stay.
        </text>
      </g>
    </svg>
  )
}
