export type CalculatorKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '.'
  | '+'
  | '−'
  | '×'
  | '÷'
  | '='
  | '%'
  | '±'
  | 'C'
  | 'Backspace'

export interface CalculatorState {
  display: string
  status: 'ready' | 'error'
}

interface InternalState {
  display: string
  left: number | null
  operator: CalculatorKey | null
  replaceDisplay: boolean
  status: 'ready' | 'error'
}

const OPERATORS = new Set<CalculatorKey>(['+', '−', '×', '÷'])

function formatResult(value: number): string {
  if (!Number.isFinite(value)) {
    return 'Error'
  }

  const formatted = Number.parseFloat(value.toPrecision(12)).toString()
  return formatted.length > 12 ? value.toExponential(6) : formatted
}

function calculate(left: number, right: number, operator: CalculatorKey) {
  switch (operator) {
    case '+':
      return left + right
    case '−':
      return left - right
    case '×':
      return left * right
    case '÷':
      return right === 0 ? Number.NaN : left / right
    default:
      return right
  }
}

export function createCalculatorEngine() {
  const state: InternalState = {
    display: '0',
    left: null,
    operator: null,
    replaceDisplay: false,
    status: 'ready',
  }

  const clear = () => {
    state.display = '0'
    state.left = null
    state.operator = null
    state.replaceDisplay = false
    state.status = 'ready'
  }

  const setError = () => {
    state.display = 'Error'
    state.left = null
    state.operator = null
    state.replaceDisplay = true
    state.status = 'error'
  }

  const commitOperator = (operator: CalculatorKey) => {
    // A second operator before any new digit changes the pending operator;
    // it must not apply the pending one to the number already on screen.
    if (state.operator && state.replaceDisplay) {
      state.operator = operator
      return
    }
    const current = Number(state.display)
    if (state.left !== null && state.operator) {
      const result = calculate(state.left, current, state.operator)
      const formatted = formatResult(result)
      if (formatted === 'Error') {
        setError()
        return
      }
      state.display = formatted
      state.left = result
    } else {
      state.left = current
    }
    state.operator = operator
    state.replaceDisplay = true
  }

  const press = (key: string) => {
    if (state.status === 'error' && key !== 'C') {
      clear()
    }

    if (key === 'C') {
      clear()
      return
    }

    if (/^\d$/.test(key)) {
      if (state.replaceDisplay || state.display === '0') {
        state.display = key
        state.replaceDisplay = false
        return
      }
      if (state.display.length < 12) {
        state.display += key
      }
      return
    }

    if (key === '.') {
      if (state.replaceDisplay) {
        state.display = '0.'
        state.replaceDisplay = false
        return
      }
      if (!state.display.includes('.')) {
        state.display += '.'
      }
      return
    }

    if (key === 'Backspace') {
      // Only digits being typed can be erased; a result is not edited in place.
      if (state.replaceDisplay) {
        return
      }
      const next = state.display.slice(0, -1)
      state.display = next === '' || next === '-' ? '0' : next
      return
    }

    if (key === '±') {
      state.display = state.display.startsWith('-') ? state.display.slice(1) : `-${state.display}`
      return
    }

    if (key === '%') {
      state.display = formatResult(Number(state.display) / 100)
      // The percentage is a result: the next digit starts a new number.
      state.replaceDisplay = true
      return
    }

    if (OPERATORS.has(key as CalculatorKey)) {
      commitOperator(key as CalculatorKey)
      return
    }

    if (key === '=' && state.left !== null && state.operator) {
      const result = calculate(state.left, Number(state.display), state.operator)
      const formatted = formatResult(result)
      if (formatted === 'Error') {
        setError()
        return
      }
      state.display = formatted
      state.left = null
      state.operator = null
      state.replaceDisplay = true
    }
  }

  return {
    getState: (): CalculatorState => ({
      display: state.display,
      status: state.status,
    }),
    press,
  }
}
