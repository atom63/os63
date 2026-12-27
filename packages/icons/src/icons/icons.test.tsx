import { expect, test } from 'vitest'
import { fileTypeIcons, Icons } from './index'

test('tier-1 exposes the Icons abstraction', () => {
  expect(Icons.close).toBeDefined()
  expect(Icons.check).toBeDefined()
  expect(Icons.radioButtonChecked).toBeDefined()
  expect(Icons.radioButtonPartial).toBeDefined()
  expect(Icons.radioButtonEmpty).toBeDefined()
  expect(Icons.nearMe).toBeDefined()
  expect(Icons.viewHeadline).toBeDefined()
  expect(Icons.viewStream).toBeDefined()
  expect(Icons.imagesMode).toBeDefined()
  expect(Icons.borderVertical).toBeDefined()
  expect(Icons.windows).toBeDefined()
  expect(Icons.microsoft).toBeDefined()
  expect(Icons.xiaohongshu).toBeDefined()
  expect(Icons.adplist).toBeDefined()
})

test('tier-1 exposes file-type icons', () => {
  expect(fileTypeIcons).toBeDefined()
})
