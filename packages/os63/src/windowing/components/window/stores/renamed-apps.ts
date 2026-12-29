/** Apps another one took over. What people saved names them by their old id. */
const RENAMED_APPS: Readonly<Record<string, string | undefined>> = {
  document: 'preview',
  'mdx-viewer': 'preview',
}

export const getCurrentAppId = (appId: string) => RENAMED_APPS[appId] ?? appId
