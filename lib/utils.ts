import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Teach tailwind-merge the custom type scale from app/globals.css (@theme --text-*),
// so "text-hero" isn't mistaken for a colour and dropped next to "text-roast".
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["hero", "h2", "statement", "body", "body-lg", "label"] } },
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

export const mapRange = (
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
) => ((value - inMin) / (inMax - inMin)) * (outMax - outMin) + outMin

export const debounce = <T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
) => {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

export const isTouchDevice = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(pointer: coarse)").matches

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

export const frameNumber = (index: number, padding = 3) =>
  String(index).padStart(padding, "0")
