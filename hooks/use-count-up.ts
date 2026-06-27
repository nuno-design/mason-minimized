import { useEffect, useState } from "react"

/**
 * Animates a number from 0 to `end` over `duration` ms.
 * Returns a formatted string: integers stay integers, decimals keep their precision.
 */
export function useCountUp(end: number, duration = 600): string {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const start = performance.now()
    let raf: number

    function tick(now: number) {
      const t = Math.min((now - start) / duration, 1)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3)
      setCurrent(eased * end)
      if (t < 1) raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [end, duration])

  // Match the decimal precision of the target value
  const rawDecimals = end % 1 === 0 ? 0 : (end.toString().split(".")[1]?.length ?? 0)
  const decimalPlaces = Math.min(rawDecimals, 2)
  return current.toFixed(decimalPlaces)
}
