import { createThemeProvider } from '@atom63/ui-react/theme'

export const { ThemeProvider, useTheme } = createThemeProvider({
  storageKey: 'theme',
  defaultTheme: 'dark',
  modes: ['light', 'dark', 'system'],
  viewTransition: true,
})
