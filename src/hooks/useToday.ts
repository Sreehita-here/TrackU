import { useEffect, useState } from 'react'
import { todayISO } from '../lib/dates'

/**
 * Today's date as YYYY-MM-DD, refreshed at midnight and whenever the app is
 * brought back to the front, so no manual refresh is needed (section 5).
 */
export function useToday(): string {
  const [today, setToday] = useState(todayISO)

  useEffect(() => {
    const check = () => setToday((current) => (todayISO() === current ? current : todayISO()))
    const timer = window.setInterval(check, 30_000)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  return today
}
