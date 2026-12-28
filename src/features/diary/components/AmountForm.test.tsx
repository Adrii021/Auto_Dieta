// @vitest-environment jsdom
import { onlineManager } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { scale, type Nutrients } from '@/domain/nutrition'
import type { Meal } from '@/features/settings'
import { AmountForm } from './AmountForm'

const yogurt: Nutrients = { kcal: 60, protein: 4, carbs: 5, fat: 3, sugars: null, saturated: null, fiber: null, salt: null }
const meals = [{ id: 'm1', name: 'Desayuno' }, { id: 'm2', name: 'Merienda' }] as Meal[]

function setup() {
  const onSubmit = vi.fn()
  render(
    <AmountForm
      name="Yogur"
      unit="g"
      initialAmount={100}
      serving={{ label: '1 envase', amount: 125 }}
      meals={meals}
      initialMeal="m2"
      nutrientsFor={(amount) => scale(yogurt, amount)}
      consumed={{ kcal: 2000, protein: 0, carbs: 0, fat: 0 }}
      target={{ kcal: 2100, protein: 1, carbs: 1, fat: 1 }}
      submitLabel={(meal) => `Añadir a ${meal.name}`}
      onSubmit={onSubmit}
    />,
  )
  return { onSubmit, user: userEvent.setup(), input: screen.getByLabelText('Cantidad') }
}

describe('AmountForm', () => {
  afterEach(() => onlineManager.setOnline(true))

  it('recalcula mientras se escribe, con coma decimal', async () => {
    const { user, input } = setup()
    expect(screen.getByText('Te quedarían 40 kcal')).toBeInTheDocument()
    await user.clear(input)
    await user.type(input, '187,5')
    expect(screen.getByText('Quedarías 13 kcal por encima')).toBeInTheDocument()
  })
  it('el botón de ración pone su cantidad', async () => {
    const { user, onSubmit } = setup()
    await user.click(screen.getByRole('button', { name: '1 envase, 125 g' }))
    await user.click(screen.getByRole('button', { name: 'Añadir a Merienda' }))
    expect(onSubmit).toHaveBeenCalledWith(125, 'm2')
  })
  it('no guarda una cantidad vacía o 0', async () => {
    const { user, input, onSubmit } = setup()
    await user.clear(input)
    await user.type(input, '0{Enter}')
    expect(screen.getByText('Escribe una cantidad mayor que 0')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })
  it('sin conexión avisa y conserva lo escrito', async () => {
    const { user, input, onSubmit } = setup()
    onlineManager.setOnline(false)
    await user.click(screen.getByRole('button', { name: 'Añadir a Merienda' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/sin conexión/)
    expect(input).toHaveValue('100')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
