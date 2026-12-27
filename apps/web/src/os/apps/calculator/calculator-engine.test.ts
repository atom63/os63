import { describe, expect, it } from 'vitest'
import { createCalculatorEngine } from './calculator-engine'

describe('calculator engine', () => {
  it('performs chained arithmetic with equals-controlled operations', () => {
    const calc = createCalculatorEngine()
    for (const key of ['7', '+', '5', '=', '×', '2', '=']) {
      calc.press(key)
    }
    expect(calc.getState().display).toBe('24')
  })

  it('supports decimals and sign changes', () => {
    const calc = createCalculatorEngine()
    for (const key of ['1', '.', '5', '±']) {
      calc.press(key)
    }
    expect(calc.getState().display).toBe('-1.5')
  })

  it('handles division by zero as an error state', () => {
    const calc = createCalculatorEngine()
    for (const key of ['8', '÷', '0', '=']) {
      calc.press(key)
    }
    expect(calc.getState()).toMatchObject({
      display: 'Error',
      status: 'error',
    })
  })
})
