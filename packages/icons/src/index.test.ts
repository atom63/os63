import { expect, test } from 'vitest'
import { Icons } from './index'

test('barrel exposes the icons', () => {
  expect(Icons.close).toBeDefined()
})
