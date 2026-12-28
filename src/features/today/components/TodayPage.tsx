import { Suspense } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { addDays, isDayKey, type DayKey } from '@/domain/dates'
import type { Macros } from '@/domain/nutrition'
import { targetFor } from '@/domain/targets'
import { dayTotals, DiaryPanels, repeatEntries, useChangeDiary, useDay, useDayBefore, type Entry } from '@/features/diary'
import { foodsById, useFoods } from '@/features/foods'
import { useRecipes } from '@/features/recipes'
import { useMeals, useTargets, type Meal, type Target } from '@/features/settings'
import { todayLink } from '@/lib/links'
import { Button, QueryView, useTitle } from '@/ui'
import { useSwipe } from '../useSwipe'
import { useToday } from '../useToday'
import { DayHeader } from './DayHeader'
import { MealSection } from './MealSection'
import { Summary } from './Summary'

const toMacros = (target: Target): Macros => ({
  kcal: target.kcal,
  protein: target.protein_g,
  carbs: target.carbs_g,
  fat: target.fat_g,
})

/** Lo de ayer que todavía no se ha repetido. */
function pending(yesterday: readonly Entry[], today: readonly Entry[]): Entry[] {
  const same = (a: Entry, b: Entry) =>
    a.food_id === b.food_id && a.recipe_id === b.recipe_id && a.name === b.name && a.amount === b.amount
  return yesterday.filter((entry) => !today.some((other) => same(entry, other)))
}

export function TodayPage() {
  useTitle('Hoy')
  const today = useToday()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const requested = search.get('dia')
  const day = requested && isDayKey(requested) ? requested : today
  // Hoy va sin fecha en la URL: así, pasada la medianoche, sigue siendo hoy
  const linkDay = day === today ? undefined : day

  const goTo = (next: DayKey) => void navigate(todayLink({ day: next === today ? undefined : next }), { replace: true })
  const swipe = useSwipe((direction) => !search.has('panel') && goTo(addDays(day, direction)))

  const meals = useMeals()
  const targets = useTargets()
  const entries = useDay(day)
  const target = targetFor(targets.data ?? [], day)
  const macros = target && toMacros(target)

  return (
    <main
      {...swipe}
      className="mx-auto min-h-dvh max-w-120 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]"
    >
      <DayHeader day={day} today={today} onChange={goTo} />
      {day !== today && (
        <Button variant="plain" className="-ml-4 -mt-2 min-h-11 text-sm" onClick={() => goTo(today)}>
          Volver a hoy
        </Button>
      )}
      <QueryView query={meals}>
        {(allMeals) => (
          <QueryView query={entries}>
            {(dayEntries) => (
              <>
                <Summary consumed={dayTotals(dayEntries).total} target={macros} />
                <Meals day={day} linkDay={linkDay} meals={allMeals} entries={dayEntries} />
                <Suspense>
                  <DiaryPanels day={day} entries={dayEntries} meals={allMeals} target={macros} />
                </Suspense>
              </>
            )}
          </QueryView>
        )}
      </QueryView>
    </main>
  )
}

interface MealsProps {
  day: DayKey
  linkDay: string | undefined
  meals: readonly Meal[]
  entries: readonly Entry[]
}

function Meals({ day, linkDay, meals, entries }: MealsProps) {
  const yesterday = useDayBefore(day)
  const foods = useFoods()
  const recipes = useRecipes()
  const diary = useChangeDiary()

  return (
    <div className="mt-2 space-y-3">
      {meals.map((meal) => {
        const inMeal = (list: readonly Entry[]) => list.filter((entry) => entry.meal_id === meal.id)
        const own = inMeal(entries)
        if (meal.archived_at && own.length === 0) return null
        const missing = meal.archived_at ? [] : pending(inMeal(yesterday.data ?? []), own)
        const repeat = () => {
          const place = { entry_date: day, meal_id: meal.id }
          const rows = repeatEntries(missing, foodsById(foods.data ?? []), recipes.data ?? [], place)
          diary.add(day, rows, `${meal.name} repetida`)
        }
        return (
          <MealSection
            key={meal.id}
            meal={meal}
            day={linkDay}
            entries={own}
            onRepeat={missing.length > 0 ? repeat : undefined}
          />
        )
      })}
    </div>
  )
}
