import { lazy } from 'react'

/** Se descarga aparte y se adelanta en cuanto el móvil está libre (preloadScreens). */
export const DiaryPanels = lazy(async () => ({ default: (await import('./routes')).DiaryPanels }))
export { dayTotals, repeatEntries, unitLabel, type Entry } from './entries'
export { useChangeDiary, useDay, useDayBefore } from './hooks'
