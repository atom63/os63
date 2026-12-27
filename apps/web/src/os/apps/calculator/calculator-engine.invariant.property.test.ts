import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  type CalculatorKey,
  type CalculatorState,
  createCalculatorEngine,
} from './calculator-engine'

// Implicit invariants of the calculator engine, checked over random key sequences.
// Each one held in the unit tests' happy paths but had a counterexample before
// this file landed; the counterexample is kept as a plain test beside it.

const KEYS: readonly CalculatorKey[] = [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '.',
  '+',
  '−',
  '×',
  '÷',
  '=',
  '%',
  '±',
  'C',
  'Backspace',
]
const OPERATORS: readonly CalculatorKey[] = ['+', '−', '×', '÷']

const keySequence = (maxLength = 24) => fc.array(fc.constantFrom(...KEYS), { maxLength })

function play(keys: readonly string[]): CalculatorState {
  const calc = createCalculatorEngine()
  for (const key of keys) {
    calc.press(key)
  }
  return calc.getState()
}

/** Every state a key sequence passes through, not only the last one. */
function trace(keys: readonly string[]): CalculatorState[] {
  const calc = createCalculatorEngine()
  return keys.map(key => {
    calc.press(key)
    return calc.getState()
  })
}

// A plain decimal ("-0.5", "12.") or the exponent form formatResult falls back to.
const NUMBER_DISPLAY = /^-?(\d+\.?\d*|\d(\.\d+)?e[+-]\d+)$/

describe('calculator engine invariants', () => {
  it('shows "Error" exactly when it is in the error state', () => {
    fc.assert(
      fc.property(keySequence(), keys =>
        trace(keys).every(state => (state.display === 'Error') === (state.status === 'error'))
      ),
      { numRuns: 2000 }
    )
  })

  it('always shows a finite number while ready', () => {
    fc.assert(
      fc.property(keySequence(), keys =>
        trace(keys).every(
          state =>
            state.status === 'error' ||
            (NUMBER_DISPLAY.test(state.display) && Number.isFinite(Number(state.display)))
        )
      ),
      { numRuns: 2000 }
    )
  })

  it('treats a repeated operator key as one press', () => {
    fc.assert(
      fc.property(
        keySequence(12),
        fc.constantFrom(...OPERATORS),
        keySequence(12),
        (before, operator, after) => {
          // An operator that errors (8 ÷ 0 +) resets the engine; the next key starts over.
          fc.pre(play([...before, operator]).status === 'ready')
          expect(play([...before, operator, operator, ...after])).toEqual(
            play([...before, operator, ...after])
          )
        }
      ),
      { numRuns: 2000 }
    )
  })

  it('starts a new number when a digit follows a computed result', () => {
    fc.assert(
      fc.property(
        keySequence(),
        fc.constantFrom(...OPERATORS),
        fc.constantFrom<CalculatorKey>('=', '%'),
        fc.constantFrom<CalculatorKey>('1', '2', '3', '4', '5', '6', '7', '8', '9'),
        (keys, operator, resultKey, digit) => {
          fc.pre(play([...keys, operator]).status === 'ready')
          const state = play([...keys, operator, '7', resultKey, digit])
          expect(state.display).toBe(digit)
        }
      ),
      { numRuns: 2000 }
    )
  })

  // The shrunk counterexamples fast-check found, pinned as plain cases.
  it.each([
    { keys: ['±', 'Backspace'], display: '0' },
    { keys: ['±', 'Backspace', '%'], display: '0' },
    { keys: ['9', '+', '+', '1', '='], display: '10' },
    { keys: ['1', '%', '%', '%', '%', '%', '.'], display: '0.' },
  ])('$keys shows $display', ({ keys, display }) => {
    expect(play(keys)).toEqual({ display, status: 'ready' })
  })
})
