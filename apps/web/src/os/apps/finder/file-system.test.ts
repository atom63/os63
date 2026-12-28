import { createVfsTextFile, loadVfsRoot, resetVfs } from '@/services/vfs'
import { beforeEach, describe, expect, it } from 'vitest'
import { getFolderByPath, getSidebarFolders } from './file-system'

describe('Finder folders', () => {
  beforeEach(() => {
    localStorage.clear()
    resetVfs()
  })

  it('shows the pictures of the system after the files people saved, and never saves them', () => {
    createVfsTextFile({
      content: '<svg />',
      folderPath: '/Pictures',
      name: 'mine.svg',
      type: 'image',
    })

    expect(getFolderByPath('/Pictures')?.children?.map(item => item.name)).toEqual([
      'mine.svg',
      'Daybreak Light.webp',
      'Daybreak Dark.webp',
    ])
    const fromHome = getFolderByPath('/')?.children?.find(item => item.path === '/Pictures')
    expect(fromHome?.children).toHaveLength(3)
    const saved = loadVfsRoot().children?.find(item => item.path === '/Pictures')
    expect(saved?.children?.map(item => item.name)).toEqual(['mine.svg'])
  })

  it('has no Slides folder while Slides is put away', () => {
    expect(getSidebarFolders().map(folder => folder.name)).not.toContain('Slides')
    expect(getFolderByPath('/Slides')).toBeNull()
  })

  it('lists the apps on the desktop in Applications, and keeps the Trash out of Home', () => {
    const names = (path: string) => getFolderByPath(path)?.children?.map(item => item.name)
    expect(names('/Applications')).toEqual(['Finder', 'Preview', 'Notes', 'Settings'])
    expect(names('/')).not.toContain('Trash')
    expect(getFolderByPath('/Trash')).not.toBeNull()
  })
})
