// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { Summary } from './Summary'

const target = { kcal: 2200, protein: 150, carbs: 220, fat: 70 }

beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: true })))
afterEach(() => vi.unstubAllGlobals())

describe('Summary', () => {
  it('dice lo que falta', () => {
    render(<Summary consumed={{ kcal: 1560, protein: 98, carbs: 170, fat: 50 }} target={target} />)
    expect(screen.getByText('Te faltan 640 kcal')).toBeInTheDocument()
    expect(screen.getByText('1.560 de 2.200')).toBeInTheDocument()
  })
  it('al pasarse lo dice sin más', () => {
    render(<Summary consumed={{ kcal: 2320, protein: 160, carbs: 220, fat: 70 }} target={target} />)
    expect(screen.getByText('120 kcal por encima')).toBeInTheDocument()
  })
  it('sin objetivo ese día enseña lo que llevas', () => {
    render(<Summary consumed={{ kcal: 500, protein: 1, carbs: 1, fat: 1 }} target={null} />)
    expect(screen.getByText('Llevas 500 kcal')).toBeInTheDocument()
  })
})
