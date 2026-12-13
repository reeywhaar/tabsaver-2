import * as RT from '@badrap/valita'

/** Preferences from the options page, kept in storage.sync under this key */
export const SETTINGS_STORAGE_KEY = 'settings'

export const RT_Settings = RT.object({
  // Tabs list their url after the title
  showTabUrls: RT.boolean().optional(() => true),
})

export type Settings = RT.Infer<typeof RT_Settings>

export const DEFAULT_SETTINGS: Settings = RT_Settings.parse({})

/** Settings from storage, with defaults for whatever is missing or doesn't fit */
export function readSettings(stored: unknown): Settings {
  const result = RT_Settings.try(stored ?? {}, { mode: 'strip' })
  return result.ok ? result.value : DEFAULT_SETTINGS
}
