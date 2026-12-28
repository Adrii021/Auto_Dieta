import { ChevronLeft, ChevronRight, Settings } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router'
import { addDays, dayLabel, isDayKey, type DayKey } from '@/domain/dates'
import { IconButton } from '@/ui'

export function DayHeader({ day, today, onChange }: { day: DayKey; today: DayKey; onChange: (day: DayKey) => void }) {
  const picker = useRef<HTMLInputElement>(null)
  return (
    <header className="flex min-h-14 items-center">
      <IconButton icon={ChevronLeft} label="Día anterior" onClick={() => onChange(addDays(day, -1))} className="-ml-3" />
      <div className="relative min-w-0 rounded-control focus-within:outline-2 focus-within:outline-accent">
        <h1 className="flex min-h-11 items-center truncate px-1 font-semibold">{dayLabel(day, today)}</h1>
        {/* El campo de fecha del sistema, invisible encima del título: abre su propio calendario */}
        <input
          ref={picker}
          type="date"
          aria-label="Elegir día"
          value={day}
          onClick={() => {
            try {
              picker.current?.showPicker()
            } catch {
              // Donde no existe, el toque ya abre el calendario
            }
          }}
          onChange={(event) => isDayKey(event.target.value) && onChange(event.target.value)}
          className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
        />
      </div>
      <IconButton icon={ChevronRight} label="Día siguiente" onClick={() => onChange(addDays(day, 1))} />
      <div className="flex-1" />
      <Link
        to="/ajustes"
        aria-label="Ajustes"
        title="Ajustes"
        className="-mr-2 inline-flex size-11 items-center justify-center rounded-control text-muted"
      >
        <Settings size={22} aria-hidden />
      </Link>
    </header>
  )
}
