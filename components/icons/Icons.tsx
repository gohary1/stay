/**
 * Thin hand-drawn line icons. Stroke follows currentColor.
 * Paths are slightly uneven on purpose, to feel drawn rather than drafted.
 */
type IconProps = { className?: string; title?: string }

function Svg({ className, title, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  )
}

export function CupIcon(props: IconProps) {
  return (
    <Svg {...props}>
      {/* steam */}
      <path d="M18.5 6.5c-1.6 1.9 1.4 3.4-.2 5.6" />
      <path d="M24.2 5c-1.8 2.2 1.6 3.7-.1 6.4" />
      <path d="M29.8 6.8c-1.5 1.8 1.3 3.2-.3 5.3" />
      {/* cup body */}
      <path d="M10.2 17.4c4.6-.6 22.8-.7 27.2.1-.3 9.2-2.1 17.6-6.3 20.4-3.4 2.2-11.2 2.1-14.4-.2-4.1-3-6.1-11.2-6.5-20.3Z" />
      {/* handle */}
      <path d="M37.2 21.2c3.3-.9 5.6.6 5.3 3.4-.3 3-3 4.6-6.8 4.4" />
      {/* saucer */}
      <path d="M7.4 42.3c7.6 1.2 25.4 1.1 33.4-.2" />
    </Svg>
  )
}

export function HouseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.8 22.6 23.6 8.2c.3-.3.7-.3 1 0l16.8 14.1" />
      <path d="M11.4 19.4c-.2 6.5-.1 13.4.3 20.1 7.2.5 17.6.4 24.8-.1.3-6.7.4-13.6.1-20.3" />
      <path d="M20.2 39.4c-.2-3.8-.1-7.6.3-10.4 2.3-.4 5-.4 7.2 0 .4 2.9.4 6.6.2 10.4" />
      <path d="M31.4 13.6V8.4h3.8v8.6" />
    </Svg>
  )
}
