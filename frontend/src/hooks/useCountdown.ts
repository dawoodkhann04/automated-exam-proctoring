import { useEffect, useState } from "react"

/** Whole seconds from now until `endsAt` (never below 0). */
function secondsUntil(endsAt: string) {
  return Math.max(0, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 1000))
}

/**
 * Live countdown to a deadline, updated every second.
 *
 * It recalculates from the real clock each tick (instead of subtracting 1),
 * so it stays correct even if the browser pauses the page in the background.
 */
export function useCountdown(endsAt: string) {
  const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(endsAt))

  useEffect(() => {
    const timer = setInterval(() => setSecondsLeft(secondsUntil(endsAt)), 1000)
    return () => clearInterval(timer) // stop the timer when the page closes
  }, [endsAt])

  return secondsLeft
}

/** 3725 → "1:02:05", 125 → "02:05" */
export function formatCountdown(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const mm = String(minutes).padStart(2, "0")
  const ss = String(seconds).padStart(2, "0")
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}
