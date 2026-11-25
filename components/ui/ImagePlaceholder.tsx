import { cn } from "@/lib/utils"

/**
 * Oat box with a dashed caramel border and a handwritten label.
 * When the real photo exists, swap this for <Image src=… alt=… fill /> inside the same wrapper.
 * `src` + `alt` are kept on the element (data-src) so it's easy to find what goes where.
 */
export function ImagePlaceholder({
  label,
  src,
  alt,
  className,
}: {
  label: string
  src?: string
  alt?: string
  className?: string
}) {
  return (
    <div
      role="img"
      aria-label={alt ?? label}
      data-src={src}
      className={cn(
        "flex items-center justify-center border-2 border-dashed border-caramel bg-oat p-6 text-center",
        className,
      )}
    >
      <span className="max-w-[22ch] font-hand text-[22px] font-bold leading-tight text-roast/80">{label}</span>
    </div>
  )
}
