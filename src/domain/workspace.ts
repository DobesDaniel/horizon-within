export type Mode = 'demo' | 'local'
export const accents = ['teal', 'blue', 'violet', 'green', 'amber', 'rose'] as const
export const themes = ['system', 'light', 'dark'] as const
export const languages = ['en', 'cs'] as const

export type Preferences = {
  accent: typeof accents[number]
  theme: typeof themes[number]
  language: typeof languages[number]
}
export type Workspace = { mode: Mode, preferences: Preferences }

export function defaults(): Preferences {
  return { accent: 'teal', theme: 'system', language: 'en' }
}

export function readPreferences(value: unknown): Preferences {
  if (typeof value !== 'object' || !value) throw new Error('Invalid preferences')
  const { accent, theme, language } = value as Preferences
  if (!accents.includes(accent) || !themes.includes(theme) || !languages.includes(language)) {
    throw new Error('Unsupported preference')
  }
  return { accent, theme, language }
}
