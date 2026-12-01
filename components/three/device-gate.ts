/**
 * Does this device get the live 3D (the hero cup and the V60 film)? One rule for both.
 *
 * Mouse devices (desktop, laptop): always. Touch-first devices (phones, tablets): yes, unless one of these
 * says "go easy". Each is read only if the browser has it (Safari has none of the first three and reports
 * 4 or 8 cores, so iPhones always get the 3D):
 * - data saver is on
 * - the connection is "slow-2g" or "2g" (a "3g" connection still gets the 3D, it just loads it later;
 *   Chrome also calls a weak 4G signal "3g")
 * - under 4 GB of memory (Chrome rounds down: a 3 GB phone reports 2)
 * - under 4 processor cores
 * Devices that fail keep the still images (hero cup still, the film's five stills).
 */
type Nav = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number }

/** why this device stays on stills (for the ?debug=1 label), or null when it gets the 3D */
export function stillReason(): string | null {
  if (typeof window === "undefined") return null
  if (!matchMedia("(pointer: coarse)").matches) return null
  const n = navigator as Nav
  if (n.connection?.saveData) return "data saver"
  const et = n.connection?.effectiveType
  if (et === "slow-2g" || et === "2g") return `connection ${et}`
  if (typeof n.deviceMemory === "number" && n.deviceMemory < 4) return `memory ${n.deviceMemory} GB`
  if (typeof n.hardwareConcurrency === "number" && n.hardwareConcurrency > 0 && n.hardwareConcurrency < 4)
    return `${n.hardwareConcurrency} cores`
  return null
}

export const wants3D = () => stillReason() === null
